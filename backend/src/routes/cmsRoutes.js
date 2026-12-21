const router = require("express").Router();
const Page = require("../models/Page");
const Site = require("../models/SiteSettings");
const { protect, superAdminOnly } = require("../middleware/authMiddleware");
const { wrap, found, id, HttpError, bad } = require("../utils/http");
const {
  GROUPS,
  definitions,
  pageFields,
  siteFields,
  validatePage,
  validateSite,
} = require("../cms/schema");
const { baseSite } = require("../cms/catalog");
const svc = require("../cms/service");
const audit = require("../utils/audit");
const projection =
  "title slug sectionGroup departmentCode menuLabel menuOrder parentSlug showInMenu isPublished membersOnly cmsVersion cmsManaged updatedAt";
const get = async (req) =>
  found(await Page.findById(id(req.params.id)).select("+cmsDraft +cmsHistory"));
const detail = (p) => ({
  id: p._id,
  version: p.cmsVersion || 0,
  isPublished: p.isPublished,
  draft: p.cmsDraft || svc.pageSnapshot(p),
  published: p.isPublished ? svc.pageSnapshot(p) : null,
  history: p.cmsHistory || [],
});
router.get(
  "/public/site",
  wrap(async (_req, res) => {
    const s = await Site.findOne({ key: "site" }).select("published");
    res.json(s?.published || baseSite());
  }),
);
router.get(
  "/public/navigation",
  wrap(async (_req, res) =>
    res.json(
      await Page.find({
        isPublished: true,
        membersOnly: false,
        showInMenu: { $ne: false },
      })
        .select(projection + " externalUrl")
        .sort({ menuOrder: 1, title: 1 })
        .lean(),
    ),
  ),
);
router.use(protect, superAdminOnly);
router.get("/schema", (_req, res) =>
  res.json({
    groups: GROUPS,
    sectionTypes: definitions,
    pageFields,
    siteFields,
  }),
);
router.post(
  "/initialize",
  wrap(async (req, res) => {
    await svc.initCatalog(req.user._id);
    res.json({
      message: "Missing pages initialized; existing CMS edits preserved",
    });
  }),
);
router.get(
  "/pages",
  wrap(async (_req, res) => {
    const p = await Page.find()
      .select(projection + " +cmsDraft")
      .sort({ menuOrder: 1, title: 1 })
      .lean();
    res.json(
      p.map((x) => ({
        ...Object.fromEntries(
          Object.entries(x).filter(([k]) => k !== "cmsDraft"),
        ),
        draftTitle: x.cmsDraft?.title || x.title,
        draftGroup: x.cmsDraft?.sectionGroup || x.sectionGroup,
        draftOrder: x.cmsDraft?.menuOrder ?? x.menuOrder,
        draftParent: x.cmsDraft?.parentSlug ?? x.parentSlug,
      })),
    );
  }),
);
router.post(
  "/pages",
  wrap(async (req, res) => {
    const s = validatePage(req.body);
    if (s.slug === "home") bad("Home already exists or can be initialized");
    const p = await Page.create({
      ...svc.publishedFields(s),
      isPublished: false,
      cmsDraft: s,
      cmsVersion: 1,
      createdBy: req.user._id,
      updatedBy: req.user._id,
    });
    await audit(req, "CMS_CREATE", p._id);
    res.status(201).json(detail(p));
  }),
);
router.get(
  "/pages/:id",
  wrap(async (req, res) => res.json(detail(await get(req)))),
);
router.put(
  "/pages/:id/draft",
  wrap(async (req, res) => {
    const p = await get(req);
    svc.checkVersion(req.body.version, p.cmsVersion || 0);
    const s = validatePage(req.body.draft);
    if ((p.slug === "home") !== (s.slug === "home"))
      bad("Home slug cannot be changed");
    p.cmsDraft = s;
    p.cmsManaged = true;
    p.cmsVersion = (p.cmsVersion || 0) + 1;
    p.updatedBy = req.user._id;
    await p.save();
    res.json(detail(p));
  }),
);
router.post(
  "/pages/:id/publish",
  wrap(async (req, res) => {
    const p = await get(req);
    svc.checkVersion(req.body.version, p.cmsVersion || 0);
    const snap = validatePage(p.cmsDraft || svc.pageSnapshot(p));
    await svc.validateParent(snap, p._id);
    if (snap.slug !== p.slug && (await Page.exists({ parentSlug: p.slug })))
      bad("Move child pages before changing the parent slug");
    if (p.isPublished)
      p.cmsHistory = svc.append(
        p.cmsHistory,
        svc.historyRecord(svc.pageSnapshot(p), req.user._id, "publish"),
      );
    p.set({
      ...svc.publishedFields(snap),
      isPublished: true,
      cmsDraft: snap,
      cmsVersion: (p.cmsVersion || 0) + 1,
      updatedBy: req.user._id,
    });
    await p.save();
    await audit(req, "CMS_PUBLISH", p._id);
    res.json(detail(p));
  }),
);
router.post(
  "/pages/:id/unpublish",
  wrap(async (req, res) => {
    const p = await get(req);
    svc.checkVersion(req.body.version, p.cmsVersion || 0);
    if (p.isPublished)
      p.cmsHistory = svc.append(
        p.cmsHistory,
        svc.historyRecord(svc.pageSnapshot(p), req.user._id, "unpublish"),
      );
    p.isPublished = false;
    p.cmsVersion = (p.cmsVersion || 0) + 1;
    await p.save();
    await audit(req, "CMS_UNPUBLISH", p._id);
    res.json(detail(p));
  }),
);
router.post(
  "/pages/:id/restore",
  wrap(async (req, res) => {
    const p = await get(req);
    svc.checkVersion(req.body.version, p.cmsVersion || 0);
    const entry = p.cmsHistory?.[req.body.index];
    if (!Number.isInteger(req.body.index) || !entry) bad("Invalid revision");
    p.cmsDraft = validatePage(entry.snapshot);
    p.cmsVersion = (p.cmsVersion || 0) + 1;
    await p.save();
    res.json(detail(p));
  }),
);
router.delete(
  "/pages/:id",
  wrap(async (req, res) => {
    const p = await get(req);
    svc.checkVersion(req.body.version, p.cmsVersion || 0);
    if (
      p.slug === "home" ||
      p.isPublished ||
      (await Page.exists({ parentSlug: p.slug }))
    )
      bad(
        "Unpublish and move children before deleting; Home cannot be deleted",
      );
    await p.deleteOne();
    await audit(req, "CMS_DELETE", p._id);
    res.json({ message: "Draft page deleted" });
  }),
);
const site = async () =>
  Site.findOneAndUpdate(
    { key: "site" },
    {
      $setOnInsert: {
        key: "site",
        published: baseSite(),
        draft: baseSite(),
        version: 1,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
router.get(
  "/site",
  wrap(async (_req, res) => res.json(await site())),
);
router.put(
  "/site/draft",
  wrap(async (req, res) => {
    const s = await site();
    svc.checkVersion(req.body.version, s.version);
    s.draft = validateSite(req.body.draft);
    s.version++;
    await s.save();
    res.json(s);
  }),
);
router.post(
  "/site/publish",
  wrap(async (req, res) => {
    const s = await site();
    svc.checkVersion(req.body.version, s.version);
    s.history = svc.append(
      s.history,
      svc.historyRecord(s.published, req.user._id, "publish"),
    );
    s.published = validateSite(s.draft);
    s.version++;
    await s.save();
    await audit(req, "CMS_SITE_PUBLISH", "site");
    res.json(s);
  }),
);
router.post(
  "/site/restore",
  wrap(async (req, res) => {
    const s = await site();
    svc.checkVersion(req.body.version, s.version);
    if (!Number.isInteger(req.body.index) || !s.history[req.body.index])
      bad("Invalid revision");
    s.draft = validateSite(s.history[req.body.index].snapshot);
    s.version++;
    await s.save();
    res.json(s);
  }),
);
module.exports = router;
