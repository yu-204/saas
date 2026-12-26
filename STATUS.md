# STATUS.md — Viewfolio Build & Validation Tracker

Current Phase: Phase 1 — 7-Day Validation Build

Current Day: Day 5 on day-5 from accepted main cd115ba. Independent review pending.

Development Hours Used: approximately 1.17 / 25 hours (Day 1 about 10 minutes, Day 2 about 12 minutes, Day 3 about 14 minutes including corrections, Day 4 about 15 minutes including corrections, Day 5 about 19 minutes, 23 h 50 min remaining)

Cash Spent: £0 / £200

Sprint Progress
- [x] Day 1 (3h): Foundation, schema, design tokens, seeded Alicante collection shell

- [x] Day 2 (4h): Buyer experience (collection feed, full-screen details, mobile nav)
  - [x] Independent review cleared B1 and W8. PRODUCT.md v1.2 governs.
  - [x] W11, W12 and W14 implementation submitted for retest with W1 and W6. Checkboxes record implementation only.
  - [x] W1 — Serve responsive compressed images per property, lazy-load below the fold and verify sub-5-second loading at 1.6 Mbps and 150 ms latency before outreach.
  - [x] W6 — Automate real private-link HTTP tests for active and denied links, headers and response content.

- [x] Day 3 (4h): Buyer interaction (save, reject + optional reasons, undo, persist, explicit submit)
  - [x] W15 and W16 — Back navigation regression test and neutral homes-for-sale wording.
  - [x] W5 — Use F10’s six allowed rejection reasons. Skip stores no reason.
  - [x] W5 before feedback work — Validate rejection reasons and status combinations in Zod and PostgreSQL with negative tests.
  - [x] Independent retest of B2 (queued edits, Retry and conflicts), W17 (repeated Back) and W19 (keyboard focus).

- [x] Day 4 (4h): Viewing requests (video/in-person, optional dates, local time, confirmation + two-sided demo payoff)
  - [x] **First, W18 and W7.** Build the PostgreSQL adapter against existing migrations and test locally in PGlite. Scope every query to the collection and use transactions for revision checks. Test missing links separately from storage faults. Return generic 5xx errors and log faults without tokens. Document in ARCHITECTURE.md how each explicit preference submission becomes a retained `shortlist_only` request.
  - [x] W21 — Restore pending choices by collection after a quick exit and discard pending counts on denial.
  - [x] F17 through W2 — Test that updating a property or marking it unavailable preserves historical preferences.
  - [x] W2 before Day 4 — Snapshot title, location, price and currency. Test that submitted fields stay immutable except status and email_sent_at.
  - [x] W4 before Day 4 — Scope idempotency keys and retries to the collection. Update the architecture and test isolation across collections.
  - [x] W5 before viewing requests — Test Zod and database rejection of inconsistent dates, request types and undecided flags.
  - [x] F12–F14 implemented with a fictional preview only on /demo. Database work accepted in the Day 4 review.
  - [x] B3 and W22–W24 implemented for independent retest. See the latest Codex section in REVIEW.md.

- [ ] Day 5 (4h): Private administration (agency branding, manual property entry, duplication, private links, agent summaries)
  - [ ] Independent Day 5 review and approval before merge.
  - [x] F01 — Local founder-only sign-in and server-side session verification. See README.md.
  - [x] F02–F06 and F15 — Founder forms, collection duplication, manual property entry, private links and protected submissions. W14 settings follow separately.
  - [x] W25 — Zod and PostgreSQL enforce 90 calendar days including arrival and departure. Boundary tests passed.
  - [x] Derive agency scope for all admin reads and writes from verified sessions or server-checked records. Keep founder permissions separate. Agency login waits until after Day 7.
  - [x] F17 through W3 — Preserve preferences on withdrawal. Budget, purpose and visit dates use the existing intro note.
  - [x] F02 / W14 — Verified agency upload controls, accent and background colours and approved heading fonts. See migration 0008 and ARCHITECTURE.md.
  - [x] W3 — Document and test whole-collection erasure and property withdrawal while preserving submitted requests on withdrawal.

- [ ] **After Day 5, before outreach** — [Stopwatch test](docs/briefs/PILOT_TEST.md). Time the founder and an unfamiliar user forwarding six links, building a six-home collection and building another with reused listings. Use fictional or authorised listings. Confirm the proposed 15-minute target with the owner before seeing results.

- [ ] Day 6 (3h): Operational readiness (email notifications, expiry/revocation, WhatsApp share, EN/ES/FR i18n, security verification)
  - [ ] F18 — Include link extension alongside expiry and revocation.
  - [ ] Before Day 7 decide F23 pilot request destination and cover prospect contact details in privacy wording. Confirm Moroccan pilot price and Spanish subscription price before publication.

- [ ] **Before hosting, W20** — Create a demo record only on the first choice, remove expired records and enforce shared rate limits using a platform-verified client address. Test fresh visits and spoofed forwarding headers.

- [ ] Day 7 (3h): Testing, deployment (Supabase + Vercel Pro), pricing/pilot pages, 60s demo video
  - [ ] Connect the demo receipt to the founding pilot CTA when the pricing and pilot routes exist. Replace the embedded driver with hosted PostgreSQL and rerun isolation and transaction tests before deployment.

- [ ] **Before the first pilot** — Verify browser Back, the viewing form and date entry on a real iPhone and Android phone.

- [ ] **After Day 7, before the first pilot, F24** — One founder-created login per agency. Restrict properties, collections, links and summaries to that agency. Independently test isolation including changed IDs and duplication, deny F02 changes, and enforce disabling on the next request. No pilot starts before independent approval. See PRODUCT.md v1.3.

## Day 1 handover

Local foundation implemented and self-reviewed. Stopped before Day 2. No deployment or real buyer data. Independent review accepted Day 1 code. B1 was subsequently cleared. See [review](REVIEW.md).

- Added Next.js App Router, strict TypeScript, Tailwind, local fonts, UI primitives, package lock and project configuration. See README.md for commands.
- Added app routes, components, local artwork in public/, buyer fixtures in lib/database/, guards and DTO in lib/security/, scripts/link.ts, the seven-table Supabase migration, tests and three screenshots in docs/demo/.
- npm install, lint, typecheck, six tests, production build, HTTP checks and Chromium review passed. See REVIEW.md for evidence and limitations.
- Recovered DAY1.md, SECURITY.md, CLAUDE.md, REVIEW.md, this tracker and ARCHITECTURE.md sections 3–4 from the supplied paste. Retained DAY1_REQUEST.md and MARKET_RESEARCH.md. AGENTS.md contains framework guidance and a local continuity note. The original AGENTS.md, PRODUCT.md and architecture sections 1–2 were only summarised. No ZIP was attached.
- The first three property names and prices and two other titles follow the research. Remaining listing details and sixth home are provisional. Verify these and the independent review before advancing.

## Day 2 handover

The landing page and feed now lead with buying a holiday apartment. Dates are labelled as a planned visit. Screenshots refreshed and the F07 limit tested. W13 and Day 5 branding tasks remain scheduled above.

Six Marrakech galleries, mobile navigation and collection-scoped branding are ready for independent review. The old offline HTML was removed. See README.md for the live local workflow and updated screenshots. Typecheck, lint, build, eleven tests and the separate production route test passed. See REVIEW.md for retest evidence. No deployment. Independent Day 2 review accepted. Merged at 36b423f.

## Repository handover

The [repository guide](README.md#repository-guide) links to the reorganised documents, screenshots and offline Day 1 dossier. GitHub is the shared project record. No changes to the sprint scope.

## Day 3 handover

F09–F11 implemented on day-3. Browser Back now closes details and restores the feed position. Save, remove, reject with optional reason, undo, refresh and explicit submission use server-held preferences. The local demo stores a separate submitted copy. No external messages are sent.

- UI and navigation live in components/collection.tsx and components/preferences.tsx. The API is under app/api/preferences/ with validation and scoped persistence in lib/database/preferences.ts.
- Migration 0002 validates feedback only. Migration 0001 remains untouched. W5 request validation remains for Day 4. W7 remains scheduled for the database adapter. This build extends the local file fixture only.
- Typecheck, lint, production build, 11 tests, production HTTP integration and both browser tests passed. See REVIEW.md for retest evidence and README.md for local limitations.
- No Day 4 implementation, deployment or merge. Stop for independent review.

## Day 4 handover

Day 3 was accepted and merged. The first Day 4 review accepted the database work and identified B3 and W22–W25. The first commit a8bfaa5 covers W18 and W7. Pending edits follow in 0cf10ec, then request integrity in a0e0265. Earlier milestones above are historical.

- Local PGlite applies migrations 0001–0004 and persists under .local/postgres. Day 3 JSON test data is left untouched. Use one local server and only fictional data. See README.md for the workflow.
- Save homes, then choose Request a viewing. Video and in-person requests commit selected homes, feedback snapshots and availability before the receipt. Only /demo shows the fictional preview. Pilot pricing is plain text until Day 7.
- Typecheck, lint, production build, 14 unit/database tests, production HTTP integration, 14 browser tests and a separate server restart check passed. See REVIEW.md for evidence.
- No email, operational summary, administration, hosting or merge. Keep W3, W14, W20 and the other scheduled checks at their existing milestones.

### Day 4 corrections awaiting independent retest

B3 and W22–W24 are ready on day-4. The viewing form keeps unfinished edits and its retry key through close and reopen during the current page visit. Refresh discards unsent form details and reads saved viewing status from PostgreSQL. The demo alone prefills dates. See REVIEW.md for the navigation, retry, status and date evidence.

Typecheck, lint, build, 14 unit/database tests, 2 production route checks and 18 Chromium buyer-flow tests passed. npm audit reported no known vulnerabilities. Stop for independent review. W25 remains on Day 5.

## Day 5 handover

Day 4 was accepted and merged. Day 5 is implemented on day-5 and awaits independent review. F01 was committed first in d5dbaeb. The workspace and lifecycle changes follow in 4c3039e. W14 settings were completed last. See [README](README.md#local-founder-access) for local key provisioning and the walkthrough. The app starts with the fictional Solara catalogue and no default founder credential.

- The server checks founder sessions for /admin, its submission history and all management operations. Choose a managed collection for /demo explicitly. Visitor feedback stays separate. Private links use the managed collection directly.
- Migrations 0005–0008 cover withdrawal and erasure, the trip limit, managed data and sanitised images, and agency theme settings. Migrations 0001–0004 are unchanged.
- The stop point is independent Day 5 review. No hosted account, deployment, spend, messaging, translation work, link extension or agency login. The stopwatch exercise remains a separate test with the founder and an unfamiliar user.
- Final verification passed typecheck, lint, build, 15 unit/database tests, 4 production integration checks, 18 Chromium buyer tests, npm audit and whitespace checks. Evidence is in the separate Codex Day 5 section of REVIEW.md.
