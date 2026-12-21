const routerFactory = require("express").Router;
const Event = require("../models/Event");
const Post = require("../models/ContentPost");
const Prayer = require("../models/PrayerRequest");
const Admission = require("../models/Admission");
const Form = require("../models/FormSubmission");
const Info = require("../models/SiteInfo");
const { protect, authorize, has } = require("../middleware/authMiddleware");
const {
  wrap,
  found,
  id,
  list,
  choice,
  queryString,
  HttpError,
  bad,
} = require("../utils/http");
const v = require("../utils/validate");
const audit = require("../utils/audit");
module.exports = function departmentRoutes(dept) {
  const router = routerFactory();
  const filter = { departmentCode: dept };
  router.use(protect);
  const allow = (resource, action) =>
    authorize(`${dept}.${resource}.${action}`, dept);
  function publishCheck(req, key, changed) {
    if (changed && !has(req.user, `${dept}.${key}.publish`))
      throw new HttpError(403, "Missing publish permission");
  }
  function resource(path, Model, validate, key, sort, oldKey) {
    const access = (action) => (req, res, next) => {
      const preferred = `${dept}.${key}.${action}`;
      const old =
        oldKey && ["view", "add"].includes(action)
          ? `${dept}.${oldKey}.${action}`
          : null;
      return authorize(old && has(req.user, old) ? old : preferred, dept)(
        req,
        res,
        next,
      );
    };
    router.get(
      path,
      access("view"),
      wrap(async (req, res) => {
        const q = { ...filter };
        if (key === "posts" && req.query.category !== undefined)
          q.category = choice(
            queryString(req.query.category, "category").toUpperCase(),
            v.categories,
            "category",
          );
        return list(req, res, Model, q, sort);
      }),
    );
    router.get(
      path + "/:id",
      access("view"),
      wrap(async (req, res) =>
        res.json(
          found(await Model.findOne({ ...filter, _id: id(req.params.id) })),
        ),
      ),
    );
    router.post(
      path,
      access("add"),
      wrap(async (req, res) => {
        const payload = validate(req.body, true);
        publishCheck(
          req,
          key,
          payload.isPublished === true || payload.membersOnly === true,
        );
        if (
          key === "events" &&
          payload.endDate &&
          payload.endDate < payload.eventDate
        )
          bad("endDate must be after eventDate");
        const doc = await Model.create({
          ...payload,
          ...filter,
          createdBy: req.user._id,
        });
        await audit(req, `${key.toUpperCase()}_CREATE`, doc._id);
        res.status(201).json(doc);
      }),
    );
    router.put(
      path + "/:id",
      access("edit"),
      wrap(async (req, res) => {
        const doc = found(
          await Model.findOne({ ...filter, _id: id(req.params.id) }),
        );
        const payload = validate(req.body);
        publishCheck(
          req,
          key,
          doc.isPublished ||
            Object.hasOwn(payload, "isPublished") ||
            Object.hasOwn(payload, "membersOnly"),
        );
        doc.set(payload);
        if (key === "events" && doc.endDate && doc.endDate < doc.eventDate)
          bad("endDate must be after eventDate");
        await doc.save();
        await audit(req, `${key.toUpperCase()}_UPDATE`, doc._id);
        res.json(doc);
      }),
    );
    router.delete(
      path + "/:id",
      access("delete"),
      wrap(async (req, res) => {
        const doc = found(
          await Model.findOneAndDelete({ ...filter, _id: id(req.params.id) }),
        );
        await audit(req, `${key.toUpperCase()}_DELETE`, doc._id);
        res.json({ message: "Resource deleted" });
      }),
    );
  }
  resource("/events", Event, v.event, "events", { eventDate: 1 });
  resource(
    "/posts",
    Post,
    v.post,
    "posts",
    { createdAt: -1 },
    dept === "church" ? "sermons" : "newsletters",
  );
  function inbox(path, Model, resourceName, scope, states) {
    router.get(
      path,
      allow(resourceName, "view"),
      wrap((req, res) => {
        const q = { ...scope };
        if (req.query.status !== undefined)
          q.status = choice(
            queryString(req.query.status, "status"),
            states,
            "status",
          );
        return list(req, res, Model, q, { createdAt: -1 });
      }),
    );
    router.put(
      path + "/:id",
      allow(resourceName, "manage"),
      wrap(async (req, res) => {
        const payload = v.status(req.body, states);
        if (resourceName === "prayers") delete payload.notes;
        const doc = found(
          await Model.findOneAndUpdate(
            { ...scope, _id: id(req.params.id) },
            { $set: payload },
            { new: true, runValidators: true },
          ),
        );
        await audit(req, `${resourceName.toUpperCase()}_STATUS`, doc._id);
        res.json(doc);
      }),
    );
  }
  if (dept === "church")
    inbox("/prayers", Prayer, "prayers", {}, ["NEW", "PRAYED_FOR", "ARCHIVED"]);
  else
    inbox("/admissions", Admission, "admissions", {}, [
      "INQUIRY",
      "WAITLIST",
      "REGISTERED",
      "ARCHIVED",
    ]);
  inbox("/forms", Form, "forms", filter, ["NEW", "REVIEWED", "ARCHIVED"]);
  router.put(
    "/info/:sectionKey",
    allow("info", "edit"),
    wrap(async (req, res) => {
      v.slug(req.params.sectionKey.replace(/_/g, "-")); // preserve legacy underscore section keys
      const sectionKey = req.params.sectionKey.toLowerCase();
      const payload = v.info(req.body);
      const doc = await Info.findOneAndUpdate(
        { ...filter, sectionKey },
        {
          $set: { ...payload, updatedBy: req.user._id },
          $setOnInsert: { ...filter, sectionKey },
        },
        { new: true, upsert: true, runValidators: true },
      );
      await audit(req, "INFO_UPDATE", doc._id);
      res.json(doc);
    }),
  );
  router.get(
    "/dashboard",
    allow("dashboard", "view"),
    wrap(async (req, res) => {
      const [events, posts, forms] = await Promise.all([
        Event.countDocuments(filter),
        Post.countDocuments(filter),
        Form.countDocuments({ ...filter, status: "NEW" }),
      ]);
      const response = { events, posts, newForms: forms };
      if (dept === "church" && has(req.user, "church.prayers.view"))
        response.newPrayers = await Prayer.countDocuments({ status: "NEW" });
      if (dept === "preschool" && has(req.user, "preschool.admissions.view"))
        response.newAdmissions = await Admission.countDocuments({
          status: "INQUIRY",
        });
      res.json(response);
    }),
  );
  return router;
};
