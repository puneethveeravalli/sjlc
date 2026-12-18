# Frontend API contract

Base URL: `http://localhost:5000/api`. JSON requests; request body limit 512KB. JWT from login: `Authorization: Bearer <token>` (8-hour lifetime). Standard errors: `{ "message": "..." }` with HTTP status 400 validation, 401 missing/invalid token, 403 insufficient privileges, 404 missing, 409 duplicate, 429 rate limit, 500 unknown. Lists stay JSON arrays; standard list endpoints support `?page=1&limit=20`, bounded to 100 per page, with `X-Total-Count`, `X-Page`, `X-Page-Size`. These headers are exposed to allowed frontend origins. Clients must paginate large archives. Public response fields are database record fields (including `_id`); private submissions are never exposed by public read endpoints. Public page lookup may fall back to old SiteInfo on legacy route; if a matching CMS page exists but is private/draft, no fallback. Use `/pages/public/:slug` as primary.

## Public website
| Method | Path | Query/body |
|---|---|---|
| GET | `/health` | DB readiness |
| GET | `/public/home` | `{page, events, sermons, integrations}` |
| GET | `/public/navigation` | menu-visible published page metadata, `sectionGroup`, `menuOrder` |
| GET | `/pages/public` | `group`, `dept`, pagination |
| GET | `/pages/public/:slug` | dynamic page |
| GET | `/public/page/:sectionKey` | legacy page lookup; CMS Page or SiteInfo |
| GET | `/public/info` | `dept`, pagination; legacy SiteInfo is public |
| GET | `/public/events` | `dept`, `upcoming=true`, pagination |
| GET | `/public/events/:id` | public published event |
| GET | `/public/posts` | category, dept, series, featured=true, pagination |
| GET | `/public/posts/:id` | published public post |
| GET | `/public/series` | array of sermon series labels |
| GET | `/public/search?q=visit` | `{pages,posts,events}`, max 30 per type |
| GET | `/public/integrations` | enabled approved links only |
| POST | `/public/prayer-request` | requesterName, optional email, requestText |
| POST | `/public/preschool-inquiry` | childName, childDob (ISO), program, parentName, parentEmail, parentPhone |
| POST | `/public/forms/:formType` | applicantName, email, phone?, departmentCode?, details? flat string dictionary |

Categories: `SERMON`, `BLOG`, `ANNOUNCEMENT`, `NEWSLETTER`, `CURRICULUM`, `BULLETIN`, `STAFF`, `RESOURCE`. Form types: `BAPTISM`, `CONNECT`, `ESL_VOLUNTEER`, `JOB_APPLICATION`, `GENERAL`, `NEWSLETTER`, `ALTAR_FLOWERS`, `MAINTENANCE`, `EXPENSE_VOUCHER`, `ANNOUNCEMENT`, `ENDOWMENT`. Local intake is optional; use approved external link by default when configured. Do not collect payment/card data or credentials in `details`. Submission response contains only message and ID. The frontend must not display private request details.

## Authentication and administration
| Method | Path | Who / use |
|---|---|---|
| POST | `/auth/login` | `{email,password}` → `{token,user}` |
| GET | `/auth/me` | authenticated account |
| GET | `/admin/dashboard` | super admin: totals |
| GET | `/admin/permissions` | super admin: allowed permission strings |
| GET/POST | `/admin/departments` | super admin: list/create `{name,code,description?,isActive?}` |
| GET/POST | `/admin/users` | super admin: list/create; paginated |
| PUT | `/admin/users/:id` | super admin: update; `newPassword` for changes |
| GET | `/admin/audit-logs` | super admin: paginated audit records |
| GET | `/admin/integration-keys` | super admin: predefined provider keys |
| GET | `/admin/integrations` | super admin: all configured links |
| PUT | `/admin/integrations/:key` | super admin: configure `{label,url,enabled,departmentCode}` |

User creation sample (replace `<departmentId>` with actual ID):
```json
{"fullName":"Example editor","email":"editor@example.com","password":"CHANGE-TO-A-UNIQUE-SECRET","role":"CHURCH_STAFF","department":"<departmentId>","permissions":["church.posts.view","church.posts.add","church.posts.edit","church.events.view","pages.view","pages.create","pages.edit"]}
```
Roles: `VISITOR`, `MEMBER`, `CHURCH_STAFF`, `PRESCHOOL_STAFF`, `SUPER_ADMIN`. Staff must belong to matching active department. No cross-department grants. Super admin unrestricted. `pages.publish`, `church.posts.publish`, `church.events.publish`, preschool equivalents required for publishing, changing visibility or editing live content. Grant granular permissions deliberately. Admin user lists exclude password. CCB remains separate; don't attempt to authenticate CCB with local JWT.

## Department APIs
Use `/{department}` with `church` or `preschool`. Scope is enforced server-side. `GET /dashboard` requires `{department}.dashboard.view`. Events and posts use permissions `{department}.events.{view|add|edit|delete|publish}` or `{department}.posts.{view|add|edit|delete|publish}`. Legacy `church.sermons.view/add` and `preschool.newsletters.view/add` also work for existing post views/creates. List responses accept pagination. Post filtering supports category.

| Method | Path | Operation |
|---|---|---|
| GET/POST | `/{department}/events` | list/create |
| GET/PUT/DELETE | `/{department}/events/:id` | detail/update/delete |
| GET/POST | `/{department}/posts` | list/create |
| GET/PUT/DELETE | `/{department}/posts/:id` | detail/update/delete |
| GET | `/{department}/forms` | filter status NEW/REVIEWED/ARCHIVED; forms.view |
| PUT | `/{department}/forms/:id` | `{status,notes?}`; forms.manage |
| PUT | `/{department}/info/:sectionKey` | `{title,content,contactEmail?,contactPhone?,scheduleText?}`; info.edit |
| GET | `/church/prayers` | status NEW/PRAYED_FOR/ARCHIVED; prayers.view |
| PUT | `/church/prayers/:id` | `{status}`; prayers.manage |
| GET | `/preschool/admissions` | status INQUIRY/WAITLIST/REGISTERED/ARCHIVED; admissions.view |
| PUT | `/preschool/admissions/:id` | `{status,notes?}`; admissions.manage |

Create event sample:
```json
{"title":"Example event","description":"Event description","eventDate":"2027-01-10T15:00:00Z","endDate":"2027-01-10T16:00:00Z","location":"Church campus","isPublished":false}
```
Create post sample (omit optional visibility fields if editor lacks publish permission):
```json
{"title":"Example sermon","slug":"example-sermon","category":"SERMON","body":"Approved sermon content","series":"Example series","scripture":"John 1","speakerOrAuthor":"Speaker name","publishedDate":"2027-01-10T15:00:00Z","mediaUrl":"https://example.com/media.mp3"}
```
Optional event fields: `registrationUrl`, `imageUrl`, `featured`. Optional post fields: `summary`, `imageUrl`, `featured`, `isPublished`, `membersOnly`. Both default draft. `departmentCode`, `createdBy`, status/owner fields cannot be client-overridden. For updates send only changed allowed fields. Send ISO timestamps with timezone.

## Pages (CMS)
`GET /pages`, `GET /pages/:id`, `POST /pages`, `PUT /pages/:id`, `DELETE /pages/:id` correspond to `pages.view/create/edit/delete`; publication also requires `pages.publish`. Staff are restricted to own department, general pages admin-only. List filter `group`, `dept` and pagination. Create body:
```json
{"title":"Example page","slug":"example-page","departmentCode":"church","sectionGroup":"PLAN_YOUR_VISIT","content":"Approved page content","menuLabel":"Example page","menuOrder":10,"showInMenu":true,"seoTitle":"Example page","seoDescription":"Short description"}
```
Page section groups: `HOME`, `PLAN_YOUR_VISIT`, `SERMONS_BLOGS`, `CONNECTIONS`, `ENGLISH_CLASSES`, `SCHOOL_ECEC`, `OTHER`. Optional `mediaUrl`, `externalUrl`, `isPublished`, `membersOnly`. Published public pages are discoverable in search; unpublished/private pages are excluded. Use safely rendered content; raw HTML must be sanitized, not injected.

## Members (existing local accounts; not CCB)
`GET /member/profile`, `PUT /member/profile` (`fullName`, `phone`), `GET /member/announcements`. Access restricted to MEMBER, CHURCH_STAFF, SUPER_ADMIN. For CCB use `ccb_login` integration, not these routes.

## Integration keys
`ccb_login`, `giving`, `calendar`, `worship_live`, `youtube`, `facebook`, `maps`, `amharic_worship`, `prayer_request`, `connect`, `baptism`, `newsletter`, `esl_volunteer`, `altar_flowers`, `maintenance`, `expense_voucher`, `announcement`, `endowment`, `school_registration`, `school_payment`. An administrator must add verified client-approved HTTPS URL and set `enabled:true` to expose it to public clients. No provider access credentials should be stored here. External service functionality is not recreated by the link API.

## Compatibility changes to discuss with frontend developer
Same prefixes and JWT/array data shapes. New content defaults to drafts (previously pages defaulted published). Editors creating drafts should omit publish/visibility fields unless granted publish permissions. Update published records requires publish permission. Login token now expires in 8 hours. MongoDB list results are capped and need pagination. URL fields require HTTPS. `details` must be flat string values. Unified role checks may reject previously over-permissive requests; grant explicit permissions instead of bypassing checks. No raw HTML rendering. Existing CMS Page lookup and SiteInfo legacy response shapes differ; prefer `/pages/public/:slug`.

## CMS supersedes legacy page editing
See CMS.md for the new schema-driven section editor, the ordered 40-record catalog, publishing, draft isolation, preview, revision rollback, header/navigation/footer settings, image upload and current API contracts. For CMS-managed pages legacy direct PUT/DELETE is intentionally blocked to preserve draft separation.
