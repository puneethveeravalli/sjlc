const router = require("express").Router();
const User = require("../models/User");
const Department = require("../models/Department");
const AuditLog = require("../models/AuditLog");
const Page = require("../models/Page");
const Event = require("../models/Event");
const Post = require("../models/ContentPost");
const Integration = require("../models/Integration");
const perms = require("../config/permissions");
const { protect, superAdminOnly } = require("../middleware/authMiddleware");
const {
  wrap,
  pick,
  str,
  bool,
  email,
  choice,
  id,
  found,
  dept,
  url,
  list,
  record,
  bad,
  HttpError,
  paging,
} = require("../utils/http");
const audit = require("../utils/audit");
router.use(protect, superAdminOnly);
const roles = [
  "VISITOR",
  "MEMBER",
  "CHURCH_STAFF",
  "PRESCHOOL_STAFF",
  "SUPER_ADMIN",
];
const known = new Set(Object.values(perms));
const integrationKeys = [
  "ccb_login",
  "giving",
  "calendar",
  "worship_live",
  "youtube",
  "facebook",
  "maps",
  "amharic_worship",
  "prayer_request",
  "connect",
  "baptism",
  "newsletter",
  "esl_volunteer",
  "altar_flowers",
  "maintenance",
  "expense_voucher",
  "announcement",
  "endowment",
  "school_registration",
  "school_payment",
];
const password = (v) => {
  if (typeof v !== "string" || v.length < 12 || Buffer.byteLength(v) > 72)
    bad("Password must be at least 12 characters and at most 72 UTF-8 bytes");
  return v;
};
const stringArray = (value, name) => {
  if (
    !Array.isArray(value) ||
    value.length > 100 ||
    value.some((x) => typeof x !== "string" || x.length > 100)
  )
    bad(`Invalid ${name}`);
  return [...new Set(value)];
};
router.get("/permissions", (_req, res) => res.json([...known].sort()));
router.get(
  "/departments",
  wrap((req, res) => list(req, res, Department, {}, { name: 1 })),
);
router.post(
  "/departments",
  wrap(async (req, res) => {
    const data = pick(req.body, ["name", "code", "description", "isActive"]);
    data.name = str(data.name, "name", 200, true);
    data.code = str(data.code, "code", 40, true).toLowerCase();
    if (!/^[a-z][a-z0-9-]*$/.test(data.code)) bad("Invalid department code");
    if (data.description !== undefined)
      data.description = str(data.description, "description", 1000);
    if (data.isActive !== undefined)
      data.isActive = bool(data.isActive, "isActive");
    const item = await Department.create(data);
    await audit(req, "DEPARTMENT_CREATE", item._id);
    res.status(201).json(item);
  }),
);
router.get(
  "/users",
  wrap(async (req, res) => {
    const { page, limit } = paging(req.query);
    const [users, total] = await Promise.all([
      User.find()
        .populate("department")
        .sort({ createdAt: -1, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
      User.countDocuments(),
    ]);
    res
      .set({
        "X-Total-Count": String(total),
        "X-Page": String(page),
        "X-Page-Size": String(limit),
      })
      .json(users);
  }),
);
async function applyUser(user, body, create = false) {
  const data = pick(body, [
    "fullName",
    "email",
    "phone",
    "role",
    "department",
    "permissions",
    "assignedModules",
    "isActive",
    create ? "password" : "newPassword",
  ]);
  if (create || data.fullName !== undefined)
    user.fullName = str(data.fullName, "fullName", 200, true);
  if (create || data.email !== undefined) user.email = email(data.email);
  if (data.phone !== undefined) user.phone = str(data.phone, "phone", 50);
  if (data.role !== undefined) user.role = choice(data.role, roles, "role");
  if (data.department !== undefined)
    user.department =
      data.department === null || data.department === ""
        ? null
        : id(data.department);
  if (data.isActive !== undefined)
    user.isActive = bool(data.isActive, "isActive");
  if (create || data.newPassword !== undefined)
    user.password = password(create ? data.password : data.newPassword);
  if (data.permissions !== undefined)
    user.permissions = stringArray(data.permissions, "permissions");
  if (data.assignedModules !== undefined)
    user.assignedModules = stringArray(data.assignedModules, "assignedModules");
  const department = user.department
    ? found(await Department.findById(user.department), "Department not found")
    : null;
  if (user.role === "SUPER_ADMIN") {
    user.permissions = ["*"];
    user.assignedModules = ["*"];
  } else {
    const staffDept = { CHURCH_STAFF: "church", PRESCHOOL_STAFF: "preschool" }[
      user.role
    ];
    if (
      staffDept &&
      (!department ||
        department.code !== staffDept ||
        department.isActive === false)
    )
      bad("Staff must belong to the matching active department");
    if (!staffDept) {
      user.permissions = [];
      user.assignedModules = [];
    } else {
      user.permissions = user.permissions.filter((p) => p !== "*");
      for (const permission of user.permissions)
        if (
          !known.has(permission) ||
          (!permission.startsWith(staffDept + ".") &&
            !permission.startsWith("pages."))
        )
          bad("Invalid permission for department");
    }
  }
  return user;
}
router.post(
  "/users",
  wrap(async (req, res) => {
    const user = await applyUser(new User(), req.body, true);
    await user.save();
    await audit(req, "USER_CREATE", user._id);
    res.status(201).json(await user.populate("department"));
  }),
);
router.put(
  "/users/:id",
  wrap(async (req, res) => {
    const user = found(await User.findById(id(req.params.id)));
    if (
      String(user._id) === String(req.user._id) &&
      (req.body?.isActive === false ||
        (req.body?.role !== undefined && req.body.role !== "SUPER_ADMIN") ||
        req.body?.department !== undefined)
    )
      throw new HttpError(
        400,
        "Cannot deactivate, demote or transfer your own administrator account",
      );
    await applyUser(user, req.body);
    await user.save();
    await audit(req, "USER_UPDATE", user._id);
    res.json(await user.populate("department"));
  }),
);
router.get(
  "/audit-logs",
  wrap(async (req, res) => {
    const { page, limit } = paging(req.query);
    const [rows, total] = await Promise.all([
      AuditLog.find()
        .populate("performedBy", "fullName email")
        .sort({ createdAt: -1, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
      AuditLog.countDocuments(),
    ]);
    res
      .set({
        "X-Total-Count": String(total),
        "X-Page": String(page),
        "X-Page-Size": String(limit),
      })
      .json(rows);
  }),
);
router.get(
  "/dashboard",
  wrap(async (_req, res) => {
    const [users, pages, posts, events, drafts] = await Promise.all([
      User.countDocuments(),
      Page.countDocuments(),
      Post.countDocuments(),
      Event.countDocuments(),
      Page.countDocuments({ isPublished: false }),
    ]);
    res.json({ users, pages, posts, events, draftPages: drafts });
  }),
);
router.get(
  "/integrations",
  wrap((req, res) => list(req, res, Integration, {}, { key: 1 })),
);
router.get("/integration-keys", (_req, res) => res.json(integrationKeys));
router.put(
  "/integrations/:key",
  wrap(async (req, res) => {
    const key = choice(req.params.key, integrationKeys, "integration key");
    const p = pick(req.body, ["label", "url", "enabled", "departmentCode"]);
    p.label = str(p.label, "label", 150, true);
    p.url = url(p.url);
    if (!p.url) bad("HTTPS URL required");
    p.enabled = p.enabled === undefined ? false : bool(p.enabled, "enabled");
    p.departmentCode =
      p.departmentCode === undefined ? "general" : dept(p.departmentCode, true);
    const doc = await Integration.findOneAndUpdate(
      { key },
      { $set: p, $setOnInsert: { key } },
      { upsert: true, new: true, runValidators: true },
    );
    await audit(req, "INTEGRATION_UPDATE", doc._id);
    res.json(doc);
  }),
);
module.exports = router;
