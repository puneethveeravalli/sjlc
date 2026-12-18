const {
  GROUPS,
  defaults,
  defaultValues,
  siteFields,
  validateSite,
} = require("./schema");

const sections = (...s) => s;

const page = (
  title,
  slug,
  sectionGroup,
  menuOrder,
  departmentCode = "church",
  parentSlug = "",
  extra = {},
) => ({
  title,
  slug,
  sectionGroup,
  menuOrder,
  departmentCode,
  parentSlug,
  menuLabel: title,
  showInMenu: sectionGroup !== "OTHER",
  membersOnly: false,
  seoTitle: title,
  seoDescription: "",
  externalUrl: "",
  ...extra,
});

const catalog = [
  page("Home", "home", "HOME", 0),
  page("Pastor's Welcome", "pastors-welcome", "PLAN_YOUR_VISIT", 10),
  page("Time and Location", "time-and-location", "PLAN_YOUR_VISIT", 20),
  page("What to Expect", "what-to-expect", "PLAN_YOUR_VISIT", 30),
  page("Our Team", "our-team", "PLAN_YOUR_VISIT", 40),
  page(
    "Now Hiring!",
    "now-hiring",
    "PLAN_YOUR_VISIT",
    50,
    "church",
    "our-team",
  ),
  page(
    "Lead Teacher",
    "lead-teacher",
    "PLAN_YOUR_VISIT",
    60,
    "preschool",
    "our-team",
  ),
  page("Lutheran Beliefs", "lutheran-beliefs", "PLAN_YOUR_VISIT", 70),
  page("Prayer Requests", "prayer-requests", "PLAN_YOUR_VISIT", 80),
  page("Sermons", "sermons", "SERMONS_BLOGS", 10),
  page("Blogs", "blogs", "SERMONS_BLOGS", 20),
  page("Church Events", "church-events", "CONNECTIONS", 10),
  page("Community Meal", "community-meal", "CONNECTIONS", 20),
  page("CCB Log In", "church-community-builder", "CONNECTIONS", 30),
  page("Give", "give", "CONNECTIONS", 40, "church", "", {
    menuLabel: "Give (Support the Work)",
  }),
  page("Endowment Fund", "endowment-fund", "CONNECTIONS", 50, "church", "give"),
  page("Children's Ministry", "childrens-ministry", "CONNECTIONS", 60),
  page("Music at St. John's", "music-at-st-johns", "CONNECTIONS", 70),
  page("Connect with Others", "connect-with-others", "CONNECTIONS", 80),
  page("Forms You Might Need", "forms-you-might-need", "CONNECTIONS", 90),
  page("Newsletters", "newsletters", "CONNECTIONS", 100),
  page(
    "Archived Midweek Updates",
    "archived-midweek-updates",
    "CONNECTIONS",
    110,
    "church",
    "newsletters",
  ),
  page("Join Scouts", "join-scouts", "CONNECTIONS", 120),
  page("Join Summer Camps", "join-summer-camps", "CONNECTIONS", 130),
  page("Request Baptism", "request-baptism", "CONNECTIONS", 140),
  page("Worship Online", "worship-online", "CONNECTIONS", 150),
  page(
    "Joining Jesus on His Mission",
    "joining-jesus-on-his-mission",
    "CONNECTIONS",
    160,
  ),
  page(
    "English Class Info",
    "english-class-information",
    "ENGLISH_CLASSES",
    10,
  ),
  page("Clases de Inglés", "clases-de-ingles", "ENGLISH_CLASSES", 20),
  page("ESL Volunteers", "esl-volunteers", "ENGLISH_CLASSES", 30),
  page(
    "Early Childhood Education Center",
    "ecec",
    "SCHOOL_ECEC",
    0,
    "preschool",
  ),
  page("Curriculum", "curriculum", "SCHOOL_ECEC", 10, "preschool"),
  page("ECEC Newsletters", "ecec-newsletters", "SCHOOL_ECEC", 20, "preschool"),
  page("ECEC Staff", "ecec-staff", "SCHOOL_ECEC", 30, "preschool"),
  page(
    "Mission Statement",
    "mission-statement",
    "SCHOOL_ECEC",
    40,
    "preschool",
  ),
  page("Parent Corner", "parent-corner", "SCHOOL_ECEC", 50, "preschool"),
  page(
    "Registration Information",
    "registration-information",
    "SCHOOL_ECEC",
    60,
    "preschool",
  ),
  page("Tuition & Fees", "tuition-and-fees", "SCHOOL_ECEC", 70, "preschool"),
  page("Amharic Worship", "amharic-worship", "OTHER", 10),
  page("Live Streaming (legacy)", "live-streaming", "OTHER", 20),
  page(
    "Advent and Christmas Schedule",
    "advent-and-christmas-schedule",
    "OTHER",
    30,
  ),
];

const assets = {
  home: "/images/advent_christmas-2026.png",
  events: "/images/church-events.png",
  logo: "/images/sjlc-wordmark.png",
};

function defaultSections(p, old = {}) {
 if (p.slug === "home")
    return sections(
      defaults("HERO", {
        imageUrl: old.mediaUrl || assets.home,
        imageAlt: "Seasonal church announcement",
        url: "/page/advent-and-christmas-schedule",
        height: 500,
      }),
      defaults("WORSHIP", {
        address: "5952 Franconia Road\nAlexandria, VA 22310",
        mapUrl:
          "https://maps.google.com/?q=5952+Franconia+Road+Alexandria+VA+22310",
        times: [
          { day: "Sunday", time: "10:30 AM" },
          { day: "Wednesday", time: "12:00 PM" },
        ],
      }),
      defaults("TEXT", {
        body: old.content || "Welcome to our church and community.",
        alignment: "center",
      }),
      defaults("CARDS", {
        items: [
          {
            title: "Prayer Requests",
            buttonLabel: "Make a Request",
            url: "/page/prayer-requests",
          },
          {
            title: "Church Community Builder (CCB)",
            buttonLabel: "Log in to CCB",
            url: "/page/church-community-builder",
          },
          { title: "Give to SJLC", buttonLabel: "Give", url: "/page/give" },
        ],
      }),
      defaults("EVENTS", { limit: 3, fallbackImage: assets.home }),
      defaults("POSTS", {
        heading: "Featured Sermons",
        category: "SERMON",
        limit: 3,
      }),
      defaults("CARDS", {
        heading: "Church & School",
        columns: 2,
        items: [
          {
            title: "Church Worship & Ministries",
            body: "Explore our worship and ministry programs.",
            buttonLabel: "Plan Your Visit",
            url: "/page/pastors-welcome",
          },
          {
            title: "School (ECEC)",
            body: "Explore early childhood education.",
            buttonLabel: "View Curriculum",
            url: "/page/curriculum",
          },
        ],
      }),
    );

  // Dedicated default sections for Advent and Christmas Schedule
  if (p.slug === "advent-and-christmas-schedule")
    return sections(
      defaults("HERO", {
        heading: p.title,
        imageUrl: old.mediaUrl || assets.home,
        imageAlt: "Advent and Christmas Celebration Schedule",
      }),
      defaults("CHRISTMAS_SCHEDULE", {
        heading: "Advent and Christmas Celebration Schedule",
        groups: [
          {
            dateLabel: "Sunday, November 29 – First Sunday in Advent",
            entries: [
              {
                time: "9:15 a.m.",
                label: "Cross-generational Advent Wreath-Making Event",
              },
              {
                time: "10:30 a.m.",
                label: "Worship Service (Holy Communion)",
              },
            ],
          },
          {
            dateLabel: "Wednesday, December 2",
            entries: [
              {
                time: "12 Noon",
                label: "Midweek Advent Worship (Holy Communion)",
              },
            ],
          },
          {
            dateLabel: "Friday, December 4",
            entries: [
              {
                time: "6:00 p.m.",
                label: "Women's Christmas Dinner",
              },
            ],
          },
          {
            dateLabel: "Sunday, December 6 – Second Sunday in Advent",
            entries: [
              {
                time: "10:30 a.m.",
                label: "Worship Service (Holy Communion), Fellowship Gathering",
              },
              {
                time: "1:00 p.m.",
                label: "Congregational Voter's Meeting, virtual",
              },
            ],
          },
        ],
      }),
    );

  const blocks = [
    defaults("HERO", {
      heading: p.title,
      imageUrl:
        old.mediaUrl || (p.slug === "church-events" ? assets.events : ""),
    }),
  ];
  if (old.content) blocks.push(defaults("TEXT", { body: old.content }));
  else blocks.push(defaults("TEXT", { heading: "", body: "" }));

  const feed = {
    sermons: "SERMON",
    blogs: "BLOG",
    newsletters: "NEWSLETTER",
    "archived-midweek-updates": "NEWSLETTER",
    "ecec-newsletters": "NEWSLETTER",
  };
  if (feed[p.slug])
    blocks.push(
      defaults("POSTS", {
        heading: p.title,
        category: feed[p.slug],
        department: p.departmentCode,
      }),
    );
  if (p.slug === "church-events") blocks.push(defaults("CALENDAR"));
  if (
    [
      "our-team",
      "ecec-staff",
      "childrens-ministry",
      "music-at-st-johns",
      "connect-with-others",
      "curriculum",
    ].includes(p.slug)
  )
    blocks.push(defaults("CARDS", { heading: p.title }));
  if (
    [
      "time-and-location",
      "english-class-information",
      "clases-de-ingles",
      "tuition-and-fees",
    ].includes(p.slug)
  )
    blocks.push(defaults("SCHEDULE"));
  if (
    [
      "church-community-builder",
      "give",
      "endowment-fund",
      "prayer-requests",
      "request-baptism",
      "esl-volunteers",
      "forms-you-might-need",
      "registration-information",
      "worship-online",
      "amharic-worship",
      "live-streaming",
      "parent-corner",
    ].includes(p.slug)
  )
    blocks.push(defaults("LINKS", { heading: "Resources" }));
  return blocks;
}

function baseSite() {
  return validateSite({
    ...defaultValues(siteFields),
    siteName: "St. John's Lutheran Church",
    logoUrl: assets.logo,
    logoAlt: "St. John's Lutheran Church",
    groups: GROUPS.map((g) => ({
      ...g,
      enabled: g.key !== "OTHER",
      url:
        {
          HOME: "/",
          PLAN_YOUR_VISIT: "/page/pastors-welcome",
          SERMONS_BLOGS: "/page/pastors-welcome",
          SCHOOL_ECEC: "/page/ecec",
        }[g.key] || "",
    })),
    footerTitle:
      "St. John's Lutheran Church & Early Childhood Education Center",
    footerText: "5952 Franconia Road, Alexandria, VA 22310",
    footerLinks: [
      { label: "Time & Location", url: "/page/time-and-location" },
      { label: "Prayer Requests", url: "/page/prayer-requests" },
      { label: "Portal Login", url: "/login" },
    ],
    copyright: "St. John's Lutheran Church. All rights reserved.",
  });
}

module.exports = { catalog, defaultSections, baseSite };