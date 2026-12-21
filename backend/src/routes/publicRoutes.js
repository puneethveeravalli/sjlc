const router = require("express").Router();
const Event = require("../models/Event");
const Post = require("../models/ContentPost");
const Admission = require("../models/Admission");
const Prayer = require("../models/PrayerRequest");
const Info = require("../models/SiteInfo");
const Page = require("../models/Page");
const Form = require("../models/FormSubmission");
const Integration = require("../models/Integration");
const rateLimit = require("../middleware/rateLimit");
const {
  wrap,
  list,
  found,
  id,
  dept,
  choice,
  queryString,
  literalRegex,
} = require("../utils/http");
const v = require("../utils/validate");

const publicPost = { isPublished: true, membersOnly: false };
const publicPage = { isPublished: true, membersOnly: false };
const intake = rateLimit(10, 15 * 60 * 1000);

function filterDept(req, base, allowGeneral = false) {
  const q = { ...base };
  if (req.query.dept !== undefined) {
    q.departmentCode = dept(
      queryString(req.query.dept, "dept").toLowerCase(),
      allowGeneral
    );
  }
  return q;
}

const postFilter = (req) => {
  const q = filterDept(req, publicPost);
  if (req.query.category !== undefined) {
    q.category = choice(
      queryString(req.query.category, "category").toUpperCase(),
      v.categories,
      "category"
    );
  }
  if (req.query.series !== undefined) {
    q.series = queryString(req.query.series, "series");
  }
  if (req.query.topic !== undefined) {
    q.topic = queryString(req.query.topic, "topic");
  }
  if (req.query.scripture !== undefined) {
    q.scripture = queryString(req.query.scripture, "scripture");
  }
  if (req.query.speakerOrAuthor !== undefined) {
    q.speakerOrAuthor = queryString(req.query.speakerOrAuthor, "speakerOrAuthor");
  }
  if (req.query.featured !== undefined) {
    q.featured =
      choice(req.query.featured, ["true", "false"], "featured") === "true";
  }
  return q;
};

router.get(
  "/posts",
  wrap((req, res) =>
    list(req, res, Post, postFilter(req), {
      publishedDate: -1,
      publishedAt: -1,
      createdAt: -1,
    })
  )
);

router.get(
  "/posts/:id",
  wrap(async (req, res) =>
    res.json(
      found(await Post.findOne({ ...publicPost, _id: id(req.params.id) }))
    )
  )
);

router.get(
  "/series",
  wrap(async (req, res) => {
    const rows = await Post.find({
      ...publicPost,
      category: "SERMON",
      series: { $nin: [null, ""] },
    })
      .select("series")
      .limit(10000);
    res.json([...new Set(rows.map((x) => x.series).filter(Boolean))].sort());
  })
);

router.get(
  "/events",
  wrap((req, res) => {
    const q = filterDept(req, { isPublished: true });
    if (
      req.query.upcoming !== undefined &&
      choice(req.query.upcoming, ["true", "false"], "upcoming") === "true"
    ) {
      const now = new Date();
      q.$or = [{ eventDate: { $gte: now } }, { endDate: { $gte: now } }];
    }
    return list(req, res, Event, q, { eventDate: 1 });
  })
);

router.get(
  "/events/:id",
  wrap(async (req, res) =>
    res.json(
      found(await Event.findOne({ isPublished: true, _id: id(req.params.id) }))
    )
  )
);

router.get(
  "/info",
  wrap((req, res) =>
    list(req, res, Info, filterDept(req, {}, true), { title: 1 })
  )
);

router.get(
  "/page/:sectionKey",
  wrap(async (req, res) => {
    const key = queryString(req.params.sectionKey, "sectionKey").toLowerCase();
    const page = await Page.findOne({ slug: key });
    if (page) {
      if (!page.isPublished || page.membersOnly) {
        return res.status(404).json({ message: "Page content not found" });
      }
      return res.json(page);
    }
    res.json(found(await Info.findOne({ sectionKey: key })));
  })
);

router.get(
  "/navigation",
  wrap(async (req, res) =>
    res.json(
      await Page.find({ ...publicPage, showInMenu: { $ne: false } })
        .select(
          "title slug sectionGroup menuLabel menuOrder departmentCode externalUrl"
        )
        .sort({ sectionGroup: 1, menuOrder: 1, title: 1 })
        .limit(500)
    )
  )
);

router.get(
  "/search",
  wrap(async (req, res) => {
    const term = queryString(req.query.q, "q") || "";
    if (!term) return res.json({ pages: [], posts: [], events: [] });
    const regex = literalRegex(term);
    const pages = await Page.find({
      ...publicPage,
      $or: [{ title: regex }, { content: regex }],
    })
      .limit(30)
      .lean();
    const legacy = await Info.find({
      $or: [{ title: regex }, { content: regex }],
    })
      .limit(30)
      .lean();
    const matchingSlugs = await Page.find({
      slug: { $in: legacy.map((x) => x.sectionKey) },
    }).distinct("slug");
    const [posts, events] = await Promise.all([
      Post.find({ ...publicPost, $or: [{ title: regex }, { body: regex }] })
        .limit(30)
        .lean(),
      Event.find({
        isPublished: true,
        $or: [{ title: regex }, { description: regex }],
      })
        .limit(30)
        .lean(),
    ]);
    res.json({
      pages: [
        ...pages,
        ...legacy.filter((x) => !matchingSlugs.includes(x.sectionKey)),
      ].slice(0, 30),
      posts,
      events,
    });
  })
);

router.get(
  "/integrations",
  wrap(async (_req, res) =>
    res.json(
      await Integration.find({ enabled: true })
        .select("key label url departmentCode -_id")
        .sort({ key: 1 })
        .lean()
    )
  )
);

router.get(
  "/home",
  wrap(async (_req, res) => {
    const [page, events, sermons, integrations] = await Promise.all([
      Page.findOne({ ...publicPage, slug: "home" }),
      Event.find({
        isPublished: true,
        $or: [
          { eventDate: { $gte: new Date() } },
          { endDate: { $gte: new Date() } },
        ],
      })
        .sort({ eventDate: 1 })
        .limit(6),
      Post.find({ ...publicPost, departmentCode: "church", category: "SERMON" })
        .sort({ featured: -1, publishedDate: -1, publishedAt: -1, createdAt: -1 })
        .limit(3),
      Integration.find({ enabled: true }).select(
        "key label url departmentCode -_id"
      ),
    ]);
    res.json({ page, events, sermons, integrations });
  })
);

// These existing local forms are optional alternatives to retained provider links.
router.post(
  "/preschool-inquiry",
  intake,
  wrap(async (req, res) => {
    const item = await Admission.create({
      ...v.admission(req.body),
      status: "INQUIRY",
    });
    res
      .status(201)
      .json({ message: "Preschool inquiry submitted", id: item._id });
  })
);

router.post(
  "/prayer-request",
  intake,
  wrap(async (req, res) => {
    const item = await Prayer.create({
      ...v.prayer(req.body),
      status: "NEW",
      isPublic: false,
    });
    res.status(201).json({ message: "Prayer request submitted", id: item._id });
  })
);

router.post(
  "/forms/:formType",
  intake,
  wrap(async (req, res) => {
    const type = choice(
      req.params.formType.toUpperCase(),
      v.formTypes,
      "form type"
    );
    const target =
      req.body?.departmentCode === undefined
        ? "church"
        : dept(req.body.departmentCode);
    const item = await Form.create({
      ...v.form(req.body),
      formType: type,
      departmentCode: target,
      status: "NEW",
    });
    res
      .status(201)
      .json({ message: "Form submitted successfully", id: item._id });
  })
);

module.exports = router;