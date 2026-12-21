const { randomUUID } = require("crypto");
const { HttpError, bad, str, record, choice, bool } = require("../utils/http");

const GROUPS = [
  ["HOME", "Home"],
  ["PLAN_YOUR_VISIT", "Plan Your Visit"],
  ["SERMONS_BLOGS", "Pastor's Welcome"],
  ["CONNECTIONS", "Connections"],
  ["ENGLISH_CLASSES", "English Classes"],
  ["SCHOOL_ECEC", "School (ECEC)"],
  ["OTHER", "Other pages"],
].map(([key, label]) => ({ key, label }));

const CATEGORIES = [
  "SERMON",
  "BLOG",
  "ANNOUNCEMENT",
  "NEWSLETTER",
  "CURRICULUM",
  "BULLETIN",
  "STAFF",
  "RESOURCE",
];

const field = (key, label, type = "text", defaultValue = "", extra = {}) => ({
  key,
  label,
  type,
  default: defaultValue,
  ...extra,
});
const text = (key, label, def = "") => field(key, label, "text", def);
const area = (key, label, def = "") => field(key, label, "textarea", def);
const link = (key, label, def = "") => field(key, label, "link", def);
const image = (key, label, def = "") => field(key, label, "image", def);
const number = (key, label, def, min, max) =>
  field(key, label, "number", def, { min, max });
const select = (key, label, def, options) =>
  field(key, label, "select", def, { options });
const array = (key, label, fields, def = []) =>
  field(key, label, "repeater", def, { fields });
const toggle = (key, label, def = true) => field(key, label, "boolean", def);

const buttons = array("buttons", "Buttons / links", [
  text("label", "Button text"),
  link("url", "Destination"),
  select("style", "Appearance", "primary", ["primary", "outline"]),
]);

const cardFields = [
  text("title", "Title"),
  area("body", "Description"),
  image("imageUrl", "Image"),
  text("imageAlt", "Image alternative text"),
  text("buttonLabel", "Button text"),
  link("url", "Destination"),
];

const section = (label, fields) => ({ label, fields });

const definitions = {
  HERO: section("Hero banner", [
    text("heading", "Heading"),
    area("subtitle", "Subtitle"),
    image("imageUrl", "Banner image"),
    text("imageAlt", "Image alternative text"),
    link("url", "Banner click destination (optional)"),
    number("height", "Height in pixels", 320, 160, 900),
    select("alignment", "Text alignment", "center", [
      "left",
      "center",
      "right",
    ]),
    buttons,
  ]),

  WORSHIP: section("Worship schedule", [
    text("heading", "Heading", "Worship"),
    area("address", "Address"),
    link("mapUrl", "Map link"),
    array("times", "Services", [text("day", "Day"), text("time", "Time")]),
  ]),

  TEXT: section("Text content", [
    text("heading", "Heading"),
    area("body", "Content"),
    select("alignment", "Alignment", "left", ["left", "center", "right"]),
    buttons,
  ]),

  IMAGE: section("Image / caption", [
    image("imageUrl", "Image"),
    text("imageAlt", "Alternative text"),
    area("caption", "Caption"),
    link("url", "Optional link"),
  ]),

  CARDS: section("Cards / general", [
    text("heading", "Section heading"),
    number("columns", "Columns", 3, 1, 4),
    array("items", "Cards", cardFields),
  ]),

  TEAM: section("Team / Staff members", [
    text("heading", "Section heading (e.g. Our Staff:)"),
    number("columns", "Columns", 3, 1, 4),
    array("items", "Team members", [
      text("title", "Full name"),
      text("role", "Role / Position (optional)"),
      text("email", "Email (optional)"),
      image("imageUrl", "Profile photo"),
      text("imageAlt", "Photo alt text"),
      image("heroImageUrl", "Detail page hero banner (optional — falls back to photo)"),
      area("body", "Short summary (optional)"),
      area("fullBio", "Full bio (for Read More detail page)"),
      text("buttonLabel", "Button label", "Read More"),
      link("url", "Custom link (leave blank for auto bio page)"),
    ]),
  ]),

  MINISTRIES: section("Ministries / Groups", [
    text("heading", "Section heading"),
    number("columns", "Columns", 3, 1, 4),
    array("items", "Ministries", [
      text("title", "Ministry name"),
      text("leader", "Leader / Contact (optional)"),
      text("schedule", "Meeting time (optional)"),
      image("imageUrl", "Ministry image"),
      text("imageAlt", "Image alt text"),
      area("body", "Description"),
      text("buttonLabel", "Button label", "Learn More"),
      link("url", "Destination link"),
    ]),
  ]),

  LINKS: section("Links / documents / external forms", [
    text("heading", "Heading"),
    area("body", "Instructions"),
    array("items", "Links", [
      text("label", "Label"),
      link("url", "Destination"),
      area("description", "Description"),
    ]),
  ]),

  TWO_COLUMN: section("Two-column content", [
    text("heading", "Optional section heading (full width)"),
    text("leftHeading", "Left column heading"),
    area("leftBody", "Left column text (supports **bold** and [text](url))"),
    array("leftBullets", "Left column bullet points", [
      text("text", "Bullet item (supports **bold** and [text](url))"),
    ]),
    text("rightHeading", "Right column heading"),
    area("rightBody", "Right column text (supports **bold** and [text](url))"),
    array("rightBullets", "Right column bullet points", [
      text("text", "Bullet item (supports **bold** and [text](url))"),
    ]),
  ]),

  SCHEDULE: section("Schedule / fees / table", [
    text("heading", "Heading"),
    text("leftLabel", "First column"),
    text("rightLabel", "Second column"),
    array("rows", "Rows", [text("label", "Item"), area("value", "Details")]),
  ]),

  CHRISTMAS_SCHEDULE: section("Christmas Celebration Schedule", [
    text("heading", "Main Heading", "Advent and Christmas Celebration Schedule"),
    array("groups", "Date Sections", [
      text("dateLabel", "Date Heading (e.g. Sunday, November 29 – First Sunday in Advent)"),
      array("entries", "Events / Services", [
        text("time", "Time (e.g. 9:15 a.m.)"),
        area("label", "Event / Service Description"),
      ]),
    ]),
  ]),

  HIRING: section("Now Hiring page", [
    text("introHeading", "Intro heading", "Come join our team!"),
    area("introBody", "Intro description"),
    array("jobButtons", "Open position buttons", [
      text("label", "Button label (e.g. Lead Preschool Teacher)"),
      link("url", "Destination link"),
    ]),
    image("introImageUrl", "Intro side image"),
    text("introImageAlt", "Intro image alt text"),
    text("benefitsHeading", "Benefits heading", "BENEFITS:"),
    array("benefitGroups", "Benefit groups", [
      text("groupTitle", "Group title (e.g. Part-time employees are eligible for:)"),
      array("items", "Bullet points", [
        text("text", "Benefit item"),
      ]),
    ]),
    text("compensationHeading", "Compensation heading", "COMPENSATION:"),
    area("compensationBody", "Compensation details"),
    area("contactNote", "HR contact note (supports **bold** and [links](url))"),
  ]),

  EVENTS: section("Event list", [
    text("heading", "Heading", "Upcoming Events"),
    number("limit", "Maximum events", 3, 1, 50),
    select("department", "Department", "church", ["church", "preschool"]),
    toggle("upcoming", "Only upcoming"),
    text("buttonLabel", "Event button label", "Learn More"),
    text("emptyMessage", "Empty message", "No events published."),
    image("fallbackImage", "Fallback event image"),
  ]),

 POSTS: section("Sermons", [
    text("heading", "Heading", "Sermons"),
    select("category", "Content category", "SERMON", CATEGORIES),
    select("department", "Department", "church", ["church", "preschool"]),
    number("limit", "Page size", 12, 1, 50),
    text("buttonLabel", "Details button", "Read more"),
    text("emptyMessage", "Empty message", "No sermons published."),
    array("items", "Sermons (optional inline list)", [
      text("title", "Sermon title (e.g. Advent Joy)"),
      text("publishedDate", "Date (YYYY-MM-DD)"),
      text("speakerOrAuthor", "Preacher"),
      text("scripture", "Scripture"),
      text("series", "Series"),
      text("topic", "Topic (optional)"),
      text("subtitle", "Subtitle"),
      image("imageUrl", "Thumbnail image"),
      area("body", "Full sermon text"),
    ]),
  ]),

  BLOGS: section("Blogs", [
    text("heading", "Heading", "Blogs"),
    select("department", "Department", "church", ["church", "preschool"]),
    number("limit", "Page size", 12, 1, 50),
    text("buttonLabel", "Button label", "Read More"),
    text("emptyMessage", "Empty message", "No blog posts published."),
    array("items", "Blog posts (optional inline list)", [
      text("title", "Blog title"),
      text("publishedDate", "Date (YYYY-MM-DD)"),
      text("speakerOrAuthor", "Author"),
      text("topic", "Category / Tag (optional)"),
      area("summary", "Short excerpt / summary"),
      image("imageUrl", "Featured image"),
      area("body", "Full blog content"),
    ]),
  ]),

 NEWSLETTERS: section("Newsletters / Midweek Updates", [
    text("heading", "Heading", "Archived Midweek Updates"),
    select("department", "Department", "church", ["church", "preschool"]),
    number("limit", "Page size", 50, 1, 100),
    text("emptyMessage", "Empty message", "No newsletters published."),
    array("items", "Midweek Updates (optional inline list)", [
      text("title", "Title (e.g. December 9, 2026)"),
      text("publishedDate", "Issue date (YYYY-MM-DD, e.g. 2026-12-09)"),
      text("subtitle", "Edition / Month (optional)"),
      link("mediaUrl", "PDF file URL (upload below or paste link)"),
      image("imageUrl", "Year cover image (shown at top of year column)"),
    ]),
  ]),

  CALENDAR: section("Church event calendar", [
    text("heading", "Heading", "Events"),
    text("searchPlaceholder", "Search placeholder", "Search events..."),
    text("todayLabel", "Today button", "Today"),
    text("viewLabel", "Calendar label", "Monthly view"),
    text("emptyMessage", "Empty message", "No events for this date."),
    array("events", "Calendar Events (optional inline list)", [
      text("title", "Event title"),
      text("eventDate", "Date (YYYY-MM-DD, e.g. 2026-12-20)"),
      text("startTime", "Start time (e.g. 4:00pm)"),
      text("endTime", "End time (e.g. 5:00pm)"),
      text("location", "Location (e.g. St. John's Lutheran Church)"),
      link("mapUrl", "View Map link"),
      image("imageUrl", "Event image"),
      area("description", "Event description"),
    ]),
  ]),

  VIDEO: section("Video", [
    text("heading", "Heading", ""),
    text("videoUrl", "Video URL or Uploaded Video"),
    image("posterUrl", "Thumbnail / Poster image (optional)"),
    area("caption", "Caption / Description (optional)"),
    select("alignment", "Alignment", "center", ["left", "center", "right"]),
    { key: "autoplay", label: "Autoplay (muted)", type: "boolean", default: false },
    { key: "loop", label: "Loop video", type: "boolean", default: false },
  ]),

  CONTACT: section("Contact information", [
    text("heading", "Heading"),
    area("address", "Address"),
    text("phone", "Phone"),
    text("email", "Email"),
    link("mapUrl", "Map link"),
    buttons,
  ]),
};

const pageFields = [
  text("title", "Page title"),
  text("slug", "URL slug"),
  select(
    "sectionGroup",
    "Navigation category",
    "OTHER",
    GROUPS.map((g) => g.key),
  ),
  select("departmentCode", "Department", "church", [
    "church",
    "preschool",
    "general",
  ]),
  text("menuLabel", "Navigation label"),
  number("menuOrder", "Navigation order", 0, 0, 10000),
  text("parentSlug", "Parent page slug (optional)"),
  toggle("showInMenu", "Show in navigation", true),
  toggle("membersOnly", "Members only", false),
  text("seoTitle", "SEO title"),
  area("seoDescription", "SEO description"),
  link("externalUrl", "External link (optional)"),
];



const siteFields = [
  text("siteName", "Site name"),
  image("logoUrl", "Header logo"),
  text("logoAlt", "Logo alternative text"),
  text("searchPlaceholder", "Search box placeholder", "Search"),
  text("searchButtonLabel", "Search button text", "Search"),
  text("overviewLabel", "Category landing link label", "Overview"),
  toggle("showSearch", "Show search", true),
  text("loginLabel", "Portal login label", "Portal Login"),
  text("dashboardLabel", "Dashboard link text", "My Dashboard"),
  array("groups", "Navigation categories (drag/order controls)", [
    select(
      "key",
      "Category",
      "HOME",
      GROUPS.map((g) => g.key),
    ),
    text("label", "Menu label"),
    toggle("enabled", "Visible"),
    link("url", "Landing link"),
  ]),
  area("topBarText", "Top bar text"),
  link("topBarUrl", "Top bar URL"),
  text("footerTitle", "Footer title"),
  area("footerText", "Footer description / address"),
  array("footerLinks", "Footer links", [
    text("label", "Label"),
    link("url", "Destination"),
  ]),
  link("socialCcb", "CCB / Church URL"),
  link("socialFacebook", "Facebook URL"),
  link("socialYouTube", "YouTube URL"),
  link("socialInstagram", "Instagram URL"),
  text("socialEmail", "Footer Email"),
  text("contactHeading", "Contact left heading", "Visit or Reach Out"),
  area(
    "contactSubtitle",
    "Contact left subtitle",
    "Stop by for worship, give our office a call during the week, or send us a note using the form."
  ),
  area(
    "contactAddress",
    "Contact address",
    "5952 Franconia Road\nAlexandria, VA 22310"
  ),
  text("contactPhone", "Contact phone", "(703) 971-2210"),
  text("contactEmail", "Contact email", "office@sjlc.com"),
  area(
    "contactOfficeHours",
    "Contact office hours",
    "Monday – Friday\n9:00 AM – 4:00 PM"
  ),
  area(
    "contactNote",
    "Contact bottom note",
    "Looking for a specific ministry or pastoral visit? Select the topic in the form and your message will go straight to the right team."
  ),
  text("copyright", "Copyright"),
  field("primaryColor", "Primary colour", "color", "#7a1818"),
  field("accentColor", "Accent colour", "color", "#c6a15b"),
  select("fontFamily", "Website font", "system", [
    "system",
    "serif",
    "sans-serif",
  ]),
];
const defaultValues = (fields) =>
  Object.fromEntries(fields.map((f) => [f.key, structuredClone(f.default)]));

const defaults = (type, data = {}) => ({
  id: randomUUID(),
  type,
  label: definitions[type].label,
  enabled: true,
  data: { ...defaultValues(definitions[type].fields), ...data },
});

function safeLink(value) {
  const s = str(value, "URL", 2048) || "";
  if (!s) return "";
  if (/^\/(?!\/)[a-zA-Z0-9_./?&=%#@+~-]*$/.test(s) && !s.includes("\\"))
    return s;
  try {
    const url = new URL(s);
    if (
      ["https:", "mailto:", "tel:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    )
      return s;
  } catch {}
  bad("Use a local path or HTTPS/mailto/tel URL");
}

function imageUrl(value) {
  const s = safeLink(value);
  if (s && !s.startsWith("/") && !s.startsWith("https://"))
    bad("Invalid image URL");
  return s;
}

function validateFields(fields, input) {
  record(input);
  const out = {};
  for (const f of fields) {
    const val = Object.hasOwn(input, f.key)
      ? input[f.key]
      : structuredClone(f.default);
    switch (f.type) {
      case "text":
        out[f.key] = str(val, f.label, 500) || "";
        break;
      case "textarea":
        out[f.key] = str(val, f.label, 30000) || "";
        break;
      case "boolean":
        out[f.key] = bool(val, f.label);
        break;
      case "number":
        if (!Number.isInteger(val) || val < f.min || val > f.max)
          bad("Invalid " + f.label);
        out[f.key] = val;
        break;
      case "select":
        out[f.key] = choice(val, f.options, f.label);
        break;
      case "link":
        out[f.key] = safeLink(val);
        break;
      case "image":
        out[f.key] = imageUrl(val);
        break;
      case "color":
        if (typeof val !== "string" || !/^#[0-9a-f]{6}$/i.test(val))
          bad("Invalid " + f.label);
        out[f.key] = val;
        break;
      case "repeater":
        if (!Array.isArray(val) || val.length > 50) bad("Invalid " + f.label);
        out[f.key] = val.map((v) => validateFields(f.fields, v));
        break;
      default:
        bad("Unknown field type");
    }
  }
  return out;
}

function validatePage(input) {
  const out = validateFields(pageFields, input);
  if (
    !out.title.trim() ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(out.slug) ||
    out.slug.length > 120
  )
    bad("Title and valid lowercase slug required");
  if ((out.slug === "home") !== (out.sectionGroup === "HOME"))
    bad("Home must be a single page with slug home");
  if (
    out.parentSlug &&
    (out.parentSlug === out.slug ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(out.parentSlug))
  )
    bad("Invalid parent page slug");
  if (!Array.isArray(input.sections) || input.sections.length > 60)
    bad("A page may have at most 60 sections");
  const ids = new Set();
  out.sections = input.sections.map((s) => {
    record(s);
    const type = choice(s.type, Object.keys(definitions), "section type");
    if (
      typeof s.id !== "string" ||
      !/^[a-zA-Z0-9_-]{1,80}$/.test(s.id) ||
      ids.has(s.id)
    )
      bad("Invalid or repeated section ID");
    ids.add(s.id);
    return {
      id: s.id,
      type,
      label: str(s.label, "Section label", 120) || definitions[type].label,
      enabled: bool(s.enabled, "enabled"),
      data: validateFields(definitions[type].fields, s.data),
    };
  });
  if (Buffer.byteLength(JSON.stringify(out)) > 400000) bad("Page too large");
  return out;
}

function validateSite(input) {
  const out = validateFields(siteFields, input);
  if (!out.siteName.trim()) bad("Site name required");
  if (
    out.groups.length !== GROUPS.length ||
    new Set(out.groups.map((g) => g.key)).size !== GROUPS.length
  )
    bad("Each navigation group must exist once");
  return out;
}

module.exports = {
  GROUPS,
  definitions,
  pageFields,
  siteFields,
  defaultValues,
  defaults,
  validatePage,
  validateSite,
  safeLink,
  imageUrl,
};