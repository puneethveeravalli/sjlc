# CMS API and frontend handoff

## Page hierarchy
The ordered catalog lives in `src/cms/catalog.js`; 40 records. Home is a single page. Plan Your Visit includes Pastor's Welcome, Time and Location, What to Expect, Our Team (Now Hiring/Lead Teacher nested), Lutheran Beliefs and Prayer Requests. Pastor's Welcome menu has Sermons and Blogs; its landing can target the Visit welcome page (no duplicate record). Connections includes events, meal, CCB, giving/endowment, ministries, forms and newsletter archive, scouts, camps, baptism, online worship and outreach. English Classes has 3 subpages. School (ECEC) has a landing and 7 subpages. Amharic Worship and legacy streaming live under Other pages (hidden in default public nav). The current public navigation is based on published visible pages; draft pages remain in the admin tree. Seed initializer creates missing slots, not historical content; old existing records are preserved.

## Canonical contracts
Base: `/api`. Bearer JWT required for protected routes, SUPER_ADMIN for new CMS editor. Use `Content-Type: application/json`. Errors: `{message}`; version conflicts: 409, invalid payload: 400. Page document has top-level published properties, private cmsDraft and last 10 private cmsHistory snapshots. Public queries exclude draft/revision data. Legacy /api/pages read APIs remain; edits/deletes for CMS-managed records use new CMS APIs. Live published post/event data uses existing department APIs with separate permission checks.

| Method | Route | Purpose |
|---|---|---|
| GET | /cms/schema | groups, pageFields, siteFields and sectionTypes metadata |
| POST | /cms/initialize | restore missing catalog and initialize global settings; idempotent for managed pages |
| GET | /cms/pages | sidebar index including draft title/group/order |
| POST | /cms/pages | create new draft from validated snapshot |
| GET | /cms/pages/:id | {id,version,isPublished,draft,published,history} |
| PUT | /cms/pages/:id/draft | {version,draft}; save privately |
| POST | /cms/pages/:id/publish | {version}; publish saved draft |
| POST | /cms/pages/:id/unpublish | {version}; hide from site |
| POST | /cms/pages/:id/restore | {version,index}; recreate selected revision as draft |
| DELETE | /cms/pages/:id | {version}; only unpublished non-Home page with no children |
| GET | /cms/site | current global draft, published, version, history |
| PUT | /cms/site/draft | {version,draft} |
| POST | /cms/site/publish | {version} |
| POST | /cms/site/restore | {version,index} |
| GET | /cms/public/site | published header/navigation/footer/branding only |
| GET | /cms/public/navigation | visible published pages, ordered by menuOrder |
| GET | /pages/public/:slug | published page incl. ordered sections |
| GET | /upload | uploaded image list (admin) |
| POST | /upload | multipart image, 5MB max, image signature checked (admin) |

Detailed content endpoints and existing authorization: see API.md. Admin integration storage is independent of page links; to use integration URL on a public page, set page externalUrl or editable link section after client verification. 
Page snapshot properties: title, slug, sectionGroup, departmentCode, menuLabel, menuOrder, parentSlug, showInMenu, membersOnly, seoTitle, seoDescription, externalUrl, sections.
Section envelope: {id, type, label, enabled, data}. Section type fields returned from schema, eg HERO data {heading,subtitle,imageUrl,imageAlt,height,alignment,buttons}. Field descriptors include text, textarea, link, image, number, boolean, select, color, repeater. The React Fields component builds editing controls from these. The public SectionRenderer renders the supported types; do not render raw HTML without sanitizing. To add a new section type add definition, validator coverage and rendering branch.

## Manual acceptance (development database)
- Sign in as admin; initialize. Confirm 40 catalog entries (existing custom records may increase count). Confirm sidebar category order, no Home descendants, Pastor's Welcome in Visit and separate Sermons/Blogs menu. 
- Edit homepage hero heading, upload valid image, add a Text section, reorder, hide one block. Save draft, refresh public page: published view unchanged. Publish, refresh: edited section appears, hidden one absent.
- Open a visit page, edit title + menuLabel + menuOrder and publish; confirm public header reflects order and label. Change footer and navigation settings and publish. Verify desktop/mobile layout.
- Create and publish an event; verify both event calendar and homepage feed. Unpublish event, verify it disappears. Create and publish sermon and newsletter; check dedicated feed.
- Check private member/draft pages not shown publicly. Reject unauthenticated/non-admin CMS writes, invalid links, wrong department access, and stale versions.
- Restore old revision into draft, review and publish; test second-editor conflict.
- Upload PNG, JPEG, WebP and GIF <5MB; reject incorrect file type. Ensure uploaded media accessible across server restarts.
- Confirm CCB, giving and streaming links with actual provider owner. Review admissions/prayer privacy and retention. Confirm all approved content/URLs; replace placeholders before going live.
