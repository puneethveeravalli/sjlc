# Existing source review and backend scope

## Baseline verified from uploaded archive
Backend-only CommonJS Node/Express project with a lockfile, 7 mounted route groups (`auth`, `admin`, `public`, `church`, `preschool`, `member`, `pages`) and 10 Mongoose models: Admission, AuditLog, ContentPost, Department, Event, FormSubmission, Page, PrayerRequest, SiteInfo and User. The source has departmental roles and explicit permissions. It contains a seed script and a page seed with placeholder content. No frontend, production database dump, provider credentials or full CMS export is included.

## Defects addressed
| Original observation | Enhancement |
|---|---|
| Dependency manifest vs lockfile mismatch (`npm ci` failed) | Manifest aligned to existing lockfile; `npm ci` succeeds |
| Hard-coded default admin and seed deletes every department/user | Environment-driven, insert-only seed; rotate legacy password if used |
| Second root server pointed at nonexistent config | Root launcher delegates to real backend |
| Server started before database readiness; unrestricted CORS | Await database; origin allowlist, health endpoint, secrets validation |
| Arbitrary permission could cross department boundary | Strict role/department + individual permission checks; admin exception |
| Create routes accepted publication status without publish grant | Publish checks on create/change and editing live content |
| Request body passed directly to updates | Per-resource allowlist, types, dates, enum/ID/HTTPS checks |
| Password hash could leak in created/updated user JSON | User JSON transform strips password; query excludes by default |
| Search built raw regex and ignored Page collection | Escaped, bounded query; CMS Page + legacy SiteInfo + public event/post search |
| Public form accepted status/notes / unknown fields | Server sets initial state; private prayer intake; validated payload |
| Posts lacked edit/delete/detail routes | Full CRUD, detail, filtering; legacy view/add grants remain supported |
| Form submissions never reviewed via departmental API | Scoped inbox/status endpoints |
| No designated integration management | New Integration model with allowlisted keys, approved URL, enabled state |
| Visitor could access private member data | Role check on member endpoints; church-only private post access |
| Async errors and bad query types inconsistent | Unified JSON error handling and input validation |
| Page seed overwrote and published placeholders | Draft-only, insert-only seeding |
| No automated test scripts or handoff docs | HTTP route regression suite, check script, API & Postman handoff |

## Feature coverage against prior SJLC public website inventory
| Feature area | Backend support | Pending |
|---|---|---|
| Homepage / navigation | Published page, events, sermons, integration aggregate and navigation | Frontend rendering; exact menu grouping/content |
| Dynamic informational pages, ministries, school, ESL | Pages CRUD incl. metadata, groups, public lookup | Approved content/media; SEO redirects |
| Sermons / blogs / newsletters / bulletins | ContentPost categories, CRUD, speaker/series/scripture/media/filter/pagination | Archive export; rich media/storage, full series entities optional |
| Staff / curriculum / resources | Structured categories + summary, speaker/author, images and media URLs | Staff-specific fields if UI requires them |
| Events | CRUD, time range, registration link, upcoming query | Recurrence and external CCB calendar sync if needed |
| Prayer, general forms | Local intake, private/scoped review status | Client approval, notification and retention policies |
| ECEC preschool | Inquiry and status flow, separate access | Retain actual registration/payment integration; deeper admissions workflow only if requested |
| CCB member management | Approved configurable login link; existing local member endpoints scoped | Real provider URL and contract; CCB identity/group/giving remain in external service |
| Donations | Approved configurable link only | Client's real provider URL; no independent gateway planned |
| Live streaming, map, social media | Configurable approved URL | Frontend embedding and verified provider endpoints |
| Administration | Users, departments, permissions, content CRUD, audit, summaries | Department edit, granular audit/transaction guarantees, password recovery, upload, session revocation and monitoring |

## Suggested remaining backend work (one developer, assuming access)
1. Validate MongoDB connection and existing DB migrations/indexes; get frontend contract approval (1–2 days).
2. Approve permission matrix and integration URLs, wire CCB/calendar/giving/live links (1–2 days).
3. Obtain CMS export, reconcile slugs, import approved records and media references (3–5 days, depends on data quality/volume).
4. Confirm UI-driven gaps; add uploads/storage, email notifications or specialized staff/sermon fields if required (3–5 days).
5. Test against real MongoDB, frontend integration, security/privacy acceptance, deployment and UAT (3–4 days).
Total remaining rough estimate: 11–18 working days; excludes waiting on credentials, exports or stakeholder reviews and assumes external services retained.
