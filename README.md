# SJLC MERN — section-based CMS upgrade
Enhanced from Puneeth's latest uploaded project (React admin workspace + Node/Express/MongoDB). Existing routes and event/user/department management are preserved where compatible. The public website now consumes the same database-driven page sections and published global settings as the editor. This is a development implementation, not yet a content-complete or production-certified migration.

## Setup in VS Code (Windows)
Use Node 22.12+ (Node 24 tested). Back up any existing MongoDB database and use a development DB first.

Terminal 1:
```powershell
cd backend
npm ci
Copy-Item .env.example .env
```
Edit `.env`: use your development Mongo URI, a random JWT secret at least 32 chars, administrator email, and a unique strong password (12+ chars). Do NOT copy actual secrets into Git. Keep the frontend origin in CORS_ORIGINS.
```powershell
npm run seed
npm run seed:cms
npm run dev
```
Seed is insert-only for accounts; it does not reset an existing password. If the legacy seed password was ever used, rotate it and the JWT secret. CMS seeding converts old Page records into editable sections while preserving their existing published status/content; creates missing records as drafts, except Home is initially published. It does not overwrite already-managed pages. The catalog has 40 records including Home, 37 other main navigation records and two auxiliary/legacy pages. School has an ECEC landing page.

Terminal 2:
```powershell
cd frontend
npm ci
npm run dev
```
Public site: http://localhost:5173 ; Login: http://localhost:5173/login ; Super admin: http://localhost:5173/admin ; Backend health: http://localhost:5000/api/health .

## Admin workflow
1. Login as SUPER_ADMIN, open Website pages. If the catalog is missing click Initialize / repair page catalog.
2. Select Home directly, or expand Plan Your Visit, Pastor's Welcome, Connections, English Classes, School (ECEC), Other pages. Select a page to see its own editing form.
3. Edit page metadata, hero, text, cards, worship schedule, image, links/resources, tables, event list/calendar, sermon/blog/newsletter feeds and contact data. Reorder, add, duplicate, remove or hide sections. The preview shows current in-memory draft; list/feed data still comes from published records.
4. Save draft (no public change), then Publish saved draft. Refresh the public website. History keeps the last 10 published snapshots; restoring creates a draft requiring publish. New pages must be reviewed before publication. Version checks prevent overwriting concurrent edits.
5. Header, navigation & footer manages logo, title, labels, groups/order/visibility/landing links, search, footer links, colours and font. Save then publish. Page navigation order, labels, category and optional parent slug live in each page form. Group removal is not allowed: hide it instead. Changing a parent slug requires moving child pages first; review internal links/redirects when changing any slug.
6. Existing Events, Users, Departments and Audit Logs tabs are retained. Added content collection manager, Media library, External integrations and private inbox. Links to verified external providers can be placed in a page's external URL or LINKS section. Local form submissions are handled by the existing API; no new automatic notification or payment processing is implemented.
7. Existing uploaded PNG images from the supplied source are included so old /uploads URLs continue working. New uploads are image-only and stored in backend/uploads. Keep backups; production should use managed storage and appropriate media lifecycle policies.

## Tests
Backend: `npm run check`, `npm test` (31 tests, real Express requests with mocked DB operations).
Frontend: `npm run build` and `npm run test:cms` (3 static-render checks, requires backend dependencies installed because tests read shared catalog). Browser interaction and live MongoDB acceptance tests have not been performed in this environment. Follow the manual acceptance checklist in backend/docs/CMS.md.

## What this does NOT include
The client has not supplied a complete authorized CMS export, historical sermons/newsletters/documents or CCB/payment credentials. Seeded page slots and sample section structures are not a verified full copy of sjlc.com; fill them with approved content. Existing public page designs are adapted to the dynamic renderer, not pixel-matched against the original. All client-provided images and original assets are retained; review rights and branding before deployment. Local/custom form designer, document uploads, CCB synchronization, actual payment processing, automatic email notifications, full visual parity and real DB/browser/provider acceptance are pending. Original site navigation was checked, but some local slugs and grouped overview behavior are implementation choices; validate canonical URLs and redirects with the client. Do not deploy private data or local development credentials.
