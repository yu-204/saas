# Independent engineering review log

## Day 1 — Codex self-review

Independent Claude Code review is pending. This pass used CLAUDE.md, SECURITY.md and DAY1.md.

### Blockers

No unresolved defect found in the tested Day 1 workflow. Do not use real data or deploy. The original PRODUCT.md and AGENTS.md and the first two architecture sections were absent. Exact fixture and full locked-scope conformity remain unverified.

### Warnings

- The demo uses local fictional illustrations and provisional listing details. Compare with PRODUCT.md when supplied.
- Next.js experimental authInterrupts handles the specified 403 responses. Retest after framework changes. Check redaction of URL paths in infrastructure logs before hosting.
- The SQL test uses embedded PostgreSQL. Hosted Supabase permissions, operational write handlers, snapshot immutability, rate limits, authenticated administration and notification ordering require later verification before live use.
- The official shadcn registry returned 403. Local primitives use the shadcn composition pattern with Radix and Tailwind. Unused primitives have not had interactive QA.

### Verified

- Fixed the font import, missing icon request, lint warnings and incorrect expiry/revocation status codes. Reran checks after fixes.
- Production and development HTTP checks returned 200 with six properties for a valid link, 404 for unknown and 403 for expired/revoked links. Denied responses contained no buyer name or cards. Verified generic OpenGraph title on success, robots header and meta, no-store and absence of private fields. Production also emitted private.
- Six automated tests passed. PostgreSQL rejected cross-agency collection membership, unrelated snapshot properties, duplicate request keys, reversed dates and anonymous reads.
- Chromium rendered six cards without horizontal overflow at 320, 375, 430, 768, 1024, 1280 and 1440 px. No console errors on the final run. The landing CTA navigated to /demo. Axe reported no violations on the landing page and demo at the three screenshot widths tested for the demo. This is not a full accessibility audit.

### Independent reviewer handover

Check the DTO allowlist, private route error responses and migration constraints. Compare screenshots with the locked listings once the missing source is available. Record independent findings separately.

## Day 1 — Independent Claude Code review (25 December 2026)

Reviewed commit `0f0e292`. Method: read all source and Markdown, reran every check, then tested the production build over HTTP, in Chromium and against the migration in embedded PostgreSQL (PGlite). Hosted Supabase and Vercel were not tested because neither exists yet. The offline `docs/demo/Viewfolio.html` was not reviewed.

**Decision: Day 1 code accepted. Close B1 before starting Day 2.** Findings close only after an independent retest.

### Blocker

**B1. The locked specification is not in the repository.**
- Requirement: CLAUDE.md checks scope and mobile UX against `PRODUCT.md`. DAY1_REQUEST.md says it "governs functionality".
- Evidence: `PRODUCT.md`, the original `AGENTS.md` and ARCHITECTURE.md sections 1–2 are missing from both commits. Codex disclosed this. Some listing details and the sixth home are provisional.
- Risk: Day 2 would be built, and reviewed, against assumptions.
- Close when: the owner supplies `PRODUCT.md`, it is committed, and the fixture is reconciled with it.

### Warnings

**W1. Demo photos are too heavy for mobile. Fix on Day 2, and before any outreach.**
- Evidence: `/` and `/demo` each load `public/alicante.png` (3,575,532 bytes). On a simulated 1.6 Mbps, 150 ms connection, `/demo` took 19.9 s to finish loading. It is sent with `Cache-Control: public, max-age=0`.
- Risk: outreach promises a "20-second demo". One shared sheet also cannot support real listings, which need one image per property.
- Close when: there is one compressed, responsive image per property, images below the fold load lazily, and the same test finishes in under 5 s.

**W2. Submitted viewing requests are not immutable snapshots. Fix before Day 4.**
- Requirement: ARCHITECTURE.md defines "Immutable Explicit Submissions" and a "Snapshot of Properties at Submission Time".
- Evidence: `request_properties` stores only a property ID. Changing the property's price after submission changed the price shown for the old request. A submitted request's type could also be updated.
- Close when: title, location, price and currency are copied at submission, submitted fields cannot be changed (`status` and `email_sent_at` may), and tests prove both.

**W3. Buyer data and listed properties cannot be removed. Fix before Day 5.**
- Evidence: deleting a collection failed on a foreign key. Deleting a collection property that had feedback also failed. The request-snapshot foreign key has the same restriction.
- Risk: agents cannot tidy a live shortlist, and there is no defined route for a UK GDPR erasure request or for deleting expired collections.
- Close when: there is a documented, tested deletion path for a whole buyer collection, and a way to withdraw a property that keeps submitted requests intact.

**W4. Duplicate protection is global, not per collection. Fix before Day 4.**
- Evidence: `idempotency_key` is unique across all agencies. Agency B's request was rejected because agency A had used the same key.
- Note: this follows ARCHITECTURE.md as written, so amend the document too.
- Close when: uniqueness is `(collection_id, idempotency_key)`, and a retry returns only that collection's own request.

**W5. The database accepts contradictory requests and feedback. Fix before Days 3–4.**
- Evidence: it accepted an in-person request with no dates and `dates_undecided = false`, an arrival date with no departure date, the rejection reason `zzz`, and a `saved` property that had a rejection reason.
- Requirement: SECURITY.md section 3 requires a rejection-reason enum and strict validation. Server-side Zod validation is planned; database checks should back it up.
- Close when: Zod and database checks reject invalid combinations, with tests.

**W6. Private-link behaviour has no automated regression test. Fix on Day 2.**
- Requirement: SECURITY.md section 4 requires automated tests for invalid, expired and revoked links.
- Evidence: the tests call `canRead` directly. Nothing tests the 404 and 403 responses, headers or page contents. They passed when tested by hand in this review.
- Close when: `npm test` or a separate script covers the real `/c/[token]` route.

**W7. Storage faults look like a missing link. Fix when the database adapter is added.**
- Evidence: `lib/database/index.ts` catches every error and returns `null`. A corrupted store returned 404 with nothing in the server log.
- Risk: an outage would tell every buyer that their link does not exist, with no alert.
- Close when: faults return a generic 5xx and are logged without the token.

**W8. There is no review gate.**
- Evidence: CLAUDE.md says blockers must be fixed "before commit/next day". AGENTS.md tells Codex to push to GitHub after its own verification, so work reaches `main` unreviewed.
- Close when: Codex pushes each day to a branch such as `day-2`, and it is merged after independent review.

**W9. Owner decision: the repository is public.**
- Evidence: anonymous access succeeds. It exposes the pricing, acquisition funnel, outreach scripts and unproven assumptions in MARKET_RESEARCH.md, and the author email in the commit history.
- Close when: the owner makes the repository private or records a decision to keep it public.

**W10. Planned messaging needs checking before Day 7.**
- MARKET_RESEARCH.md's agent summary shows "James Wilson", but SECURITY.md limits storage to a first name or reference.
- Its data list omits travel dates, the free-text buyer note, budget and purpose. The first two are in the schema. The last two are shown in the demo but have no column.
- Unsolicited commercial email rules differ between the UK, Spain and Morocco, and Spain may require prior consent even for businesses. This was not researched in this review. Confirm before contacting the 40 prospects.
- Outreach plans to use each prospect's branding. Mark those demos clearly as unsolicited samples that the agency has not endorsed.

### Opportunities for improvement

- `components/collection.tsx` hard-codes "Alicante", "Buyer demo" and the sunrise logo, and the private route hard-codes "Solara Homes" in its title. Take these from data before Day 5 branding.
- The whole site is `noindex`. This is right for now, but remove it from the public landing page at launch.
- README.md asks for Node.js 24, but `package.json` has no `engines` field. All checks also passed on Node.js 22.24.

### Verified

- Clean install, typecheck, lint, six of six tests and production build passed. `npm audit` reported no known vulnerabilities.
- Tokens use 32 random bytes and only the SHA-256 hash is stored.
- Private link: valid 200; replaced, unknown and malformed 404; expired and revoked 403. Denied pages contained no buyer name or listings.
- All `/c/` responses sent `noindex, nofollow`, `private, no-store` and `no-referrer`. The OpenGraph title was generic.
- No internal note, token hash or notification email appeared in any response tested.
- All seven tables have RLS enabled and deny anonymous access. Cross-agency collection properties were rejected.
- No horizontal overflow or console errors on `/` and `/demo` at 320, 360, 375, 390, 430, 768 and 1440 px. No link or button was under 44 px high.
- No excluded features found. No secrets matched a pattern search of the commit history.
- Not applicable yet: admin protection, email ordering, live duplicate submission and demo duplication. None of these features exist.

## Codex response to Day 1 review — awaiting independent retest

**W8 — workflow change.** AGENTS.md now requires a branch per day, a stop after pushing, and independent approval before merge. This is a repository instruction. GitHub branch protection settings were unchanged.

**Evidence for the reviewer.** The day-2 branch starts at main commit `a1bd905`. Compare that commit with the branch tip using `git diff --name-only a1bd905 HEAD`. Only AGENTS.md, STATUS.md and REVIEW.md should differ in this handover. Verify the daily branch instructions and confirm no daily work was pushed to main. Merge approval remains pending.

**B1 — blocked.** The tracked tree at `a1bd905` has no PRODUCT.md. No fixtures were changed. Day 2, including W1 and W6, has not started. STATUS.md records the deferred W2–W5 and W7 deadlines. No independent findings have been closed.

## Independent Claude Code review — specification reconciliation (25 December 2026)

The owner supplied `PRODUCT.md` v1.0. It is committed unaltered and is now the locked scope. Only the owner can change it. This pass compared it with the Day 1 code and the other documents. It did not rerun the application, because no code has changed since `0f0e292`.

**Decision: Day 2 may start, with W11 as its first task.** This is the independent approval required by AGENTS.md rule 2, so no separate W11 retest is needed before Day 2. W11 will be retested with the Day 2 review.

### Closed

- **B1 — closed.** The specification is in the repository. The remaining listing mismatch is tracked as W11.
- **W8 — closed.** Retested at `415fe4d`: AGENTS.md requires daily branches, a stop for review and independent approval before merge. GitHub does not enforce this, so it relies on being followed.

### Scope result

No Day 1 feature falls outside `PRODUCT.md`, and nothing on its excluded list was found.

### New warnings

**W11. The demo listings do not match the locked seed. Fix first on Day 2.**
- Requirement: section 6 lists six locations and a "2+ bed holiday apartment". F05 asks for three key features, a description and an optional agent note.
- Evidence in `lib/database/fixture.ts`: "Parkside flat" is in Benalúa and has one bedroom. "Old town house" is a townhouse in Barrio de Santa Cruz. Cabo de las Huertas and San Juan Pueblo are missing. Every listing has two features, and none has a description or agent note.
- Close when: all six locations match, every home is an apartment with at least two bedrooms within €250,000, and each has three features, a description and, where useful, an agent note. Keep the "Parkside flat" title, because MARKET_RESEARCH.md uses it in the demo payoff.

**W12. The planned gallery has no photos. Fix on Day 2 with W1.**
- Requirement: F08 needs a photo gallery for each property.
- Evidence: there is one image per property, all in a single sheet.
- Close when: each demo property has a small set of optimised images that suit its description, labelled as illustrative.

**W13. The daily plan misses parts of the specification. Update STATUS.md now, build on the day shown.**
- F18 link extension is not in the plan. Add it to Day 6.
- F23 pilot requests have no table or defined destination. Decide before Day 7, and cover the prospect's contact details in the privacy wording.
- F17 (Persistent collections) is not named in the plan. Close it through W2 and W3.

### Effect on existing findings

- **W2 and W3:** F17 confirms both. Preferences must survive a property being updated or marked unavailable.
- **W5:** F10 supplies the allowed reasons: Too expensive, Wrong location, Too small, Interior style, Missing features, Other. "Skip" means no reason given.
- **W10:** "James Wilson" is specified for the fictional demo, so it is accepted there. Real collections must still use a first name or reference only.

### Owner decisions (none blocks Day 2)

1. **Spanish subscription price.** `PRODUCT.md` gives only £99/month. DAY1_REQUEST.md and MARKET_RESEARCH.md also give €119/month. Needed before the Day 7 pricing page.
2. **Budget, purpose and travel dates.** The demo shows them on the collection, but F03 and the schema have no fields for them. Either put them in the introduction note or approve new fields. Needed before Day 5.
3. **Generated demo photos.** The specification avoids "generic AI illustrations" and F05 asks for authorised photos. Confirm that generated, labelled images are acceptable for outreach. Needed before outreach.

### Minor design differences (optional)

- Terracotta is specified for warnings but is used decoratively in the header, the demo badge and the location pin.
- Prices are bold rather than semibold, and several text greens are outside the palette.

## Independent Claude Code review — demo moved to Marrakech (25 December 2026)

**Owner decision:** the seed demo is now Marrakech instead of Alicante. `PRODUCT.md` is v1.1 and overrides the Alicante details in DAY1.md, DAY1_REQUEST.md and MARKET_RESEARCH.md. This is a content change only. No feature was added or removed, and Day 2 is still approved to start.

**Also decided:** generated photos labelled as illustrative are approved for the fictional demo. Photos from a real agency's website must not be used without its written permission. No permission is on record.

### W11 and W12 — replaced closing conditions

- Six apartments, one in each area listed in section 6, each with at least two bedrooms, at or below €250,000, in euros. Each has three features and a description, plus an agent note where useful.
- No sea views, beaches or coastal wording. Rename "Bay apartment". "Parkside flat" and the other titles may stay.
- Replace `public/alicante.png` and `public/coast.svg`. They show the sea and Alicante. Each gallery must match its listing and look like one home.
- Show "Fictional listings · Illustrative images" in the feed and the full-screen gallery.
- Use `Africa/Casablanca` for local times. Never hard-code a UTC offset, because Morocco has changed its clocks around Ramadan, which falls shortly before the demo trip.
- Update the landing page, collection introduction, README, tests and screenshots. Regenerate or remove `docs/demo/Viewfolio.html`. Leave the historical briefs unchanged.
- Read the destination from data instead of hard-coding it in components.

### New owner decision

4. **Pilot price for Morocco.** `PRODUCT.md` sets £99 for the UK and €119 for Spain, but nothing for Marrakech. Needed before Marrakech outreach and the Day 7 pricing page.

## Independent Claude Code review — agency theming and photos (25 December 2026)

**Owner decisions**

- **Photos:** there is no permission to use any agency's website photos. Use hyper-realistic generated photos for the fictional demo, labelled "Fictional listings · Illustrative images".
- **Theming:** each agency that signs up must see buyer collections that match its own brand and website.

**Scope check.** F02 (logo, brand accent colour, agent name and photo) and the "agency-branded" buyer workspace already cover per-agency branding, on Day 5. Matching more of a website's look, such as its background colour and heading font, goes beyond F02 and awaits an owner decision before Day 5. Do not build it yet. Reading themes automatically from an agency's website is excluded, because section 5 rules out website scraping. Custom domains are also excluded.

### New warning

**W14. The buyer screens cannot be re-themed. Lay the foundation on Day 2, complete with F02 on Day 5.** This replaces the earlier hard-coded branding suggestion.
- Evidence: `app/globals.css` fixes the brand colours for the whole site. `components/collection.tsx` has fixed colour values and a fixed logo icon. The buyer data does not include `brand_colour` or `logo_url`, although the schema stores both. The private route's title is hard-coded to "Solara Homes".
- Day 2: buyer screens take agency name, logo and accent colour from buyer-safe data, and use theme variables scoped to the collection. Do not add settings screens, new tables or new columns.
- Day 5: F02 lets an administrator set them. Validate the colour format and restrict logo uploads to safe image types.
- Close when: two fictional agencies with different names, logos and accents render correctly from the same code. Neither may show the other's branding, button text must meet 4.5:1 contrast for light and dark accents, and an agency with no logo or colour must fall back cleanly.

## Independent Claude Code review — theming scope agreed (25 December 2026)

**Owner decision:** F02 now includes page background colour and heading font. `PRODUCT.md` is v1.2. This settles the open theming question above and extends W14.

- **Day 2:** include background colour and heading font in the theme variables, with the current ivory and DM Sans as defaults. Use fixture data only. No new database columns or settings screens.
- **Day 5:** add the two agency fields in a new migration, update ARCHITECTURE.md and let an administrator set them. Do not edit migration 0001.
- **Fonts:** suggested approved list is DM Sans, Inter, Montserrat, Playfair Display and Lora. Self-host them, load only the selected font and store a validated list key, never free text.
- **Colours:** validate the format. Text must keep 4.5:1 contrast on any allowed background. Reject or adjust combinations that fail.
- **W14 also closes only when** the two test agencies use different backgrounds and heading fonts.
- **Day 5 budget:** the day is still capped at 4 hours. Complete F01–F06 and F15 first. If time runs short, report the background and font settings as unfinished instead of cutting access control or testing.

## Codex Day 2 handover — pending independent retest

Based on `76c2040` and PRODUCT.md v1.2. The independent sections above are unchanged.

- **W11 / W12, F07 / F08.** All six Marrakech areas have an apartment with two or more bedrooms within budget, three features, description and three locally generated views. Selected homes include Alex’s note. Both feed and full-screen gallery carry “Fictional listings · Illustrative images”. The fixture uses Africa/Casablanca. No UTC offset is assumed. Removed the old offline HTML, coastal illustration and image sheet. Compare the six updated screenshots in docs/demo with the running app.
- **W1.** Responsive WebP covers at 480, 768 and 1024 pixels. Only the first cover is eager in the feed. On fresh Chromium contexts with 1.6 Mbps download and 150 ms latency, the production /demo last initial resource finished at 3.05 s (375 × 850, 2×) and 2.57 s (1440 × 850, 1×). Mobile requested four covers and no gallery-only images. These are local measurements, not hosted performance guarantees.
- **W6.** Run `npm run build` then `npm run test:routes`. The production HTTP test uses an isolated temporary store. It checks active and replacement access, unknown, malformed and replaced links, expiry, revocation, privacy headers, robots meta, generic preview title and buyer field exclusion. The test passed.
- **W13.** STATUS.md schedules F17 with W2/W3, F18 extension and the F23 decision and privacy wording. No deferred persistence fixes were implemented.
- **W14.** Run `npm test` for the two-agency render, isolation, contrast, invalid branding and fallback checks. Also inspected Chromium computed styles with the same production CSS and two rendered fixture variants. Solara Homes used its arch logo, DM Sans, ivory and white on forest (11.99:1). Atlas Living used its mountain logo, Lora, dark slate and black on sand (14.69:1). Feed and dialog shared the scoped background and accent. The Solara network trace showed only Inter and DM Sans font files. No settings, imports from websites or schema changes.
- **Checks.** TypeScript, lint, production build and 9/9 tests passed. Chromium tested feed and dialog at 320, 360, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 px. Fixed a 6 px thumbnail overflow at 320 and repeated the sweep with zero overflow or console errors. All six galleries cycled through three decoded images. Back and Escape returned to the collection. Axe reported zero violations on both screens at 375, 768 and 1440 px. Physical device testing remains outstanding.

## Codex Day 2 follow-up — purchase wording and feed limit

The landing page now describes buying a holiday apartment in Marrakech. The feed states the apartments are for sale within the buyer’s budget and labels the dates as a planned visit. No viewing is implied to be booked.

- Added rendered copy coverage and an F07 boundary test for 15 displayed homes and rejection of a sixteenth.
- Passed 11/11 tests, production private-route HTTP test, typecheck, lint and build. Repeated the ten-width Chromium feed and gallery sweep without overflow or console errors. Axe reported zero violations on both screens at 375, 768 and 1440 px.
- Updated feed screenshots in docs/demo. On a fresh local Chromium run at 1.6 Mbps and 150 ms latency the final initial resource finished at 3.05 s on mobile and 2.55 s on desktop. Pending independent review.

## Day 2 — Independent Claude Code review (25 December 2026)

Reviewed `8e9990d` against PRODUCT.md v1.2. Method: read all changed source, reran every check, viewed all 18 photos, and tested the production build in Chromium at 320, 375, 430, 768, 1280, 1440 and 1920 px. A separate build with a second agency's branding was tested at 320, 375 and 1440 px. No physical phone, Safari or hosted environment was tested.

**Decision: Day 2 accepted. No blockers. `day-2` is approved to merge into `main`, including this review.** W15 is the first task on Day 3.

### New warnings

**W15. The browser's Back button leaves the collection. Fix first on Day 3.**
- Evidence: opening a property and using browser Back went to the page before `/demo`, not to the feed. The on-screen Back button and Escape work correctly. Opening a property adds no history entry.
- Risk: Back is the natural way out of a full-screen view, especially on a phone. A buyer arriving from WhatsApp could leave their shortlist by accident.
- Close when: browser Back closes the property and returns to the same place in the feed, a second Back leaves as normal, and the on-screen button and Escape leave no extra history entry. Do not put the private token or property details anywhere new. Add an automated test.

**W16. Buyer wording assumes every home is an apartment within budget. Fix before Day 5.**
- Evidence: `components/collection.tsx` hard-codes "apartments for sale within your budget". The wording does not check prices, and F03 and F05 have no budget or property-type field.
- Risk: an agency listing a villa or riad, or a home above budget, would show the buyer a false statement.
- Close when: the shared component uses neutral wording such as "homes for sale", or the agent's introduction note, and makes no budget claim it has not checked.

### Closed after retest

- **W1 — closed.** At 1.6 Mbps and 150 ms on a 375 px, 3x screen, `/demo` finished loading in 4.2 s (760 KB) and `/` in 2.1 s (332 KB). It was 19.9 s. This is under the 5 s limit, so recheck it once hosted.
- **W6 — closed.** `npm run test:routes` passed and tests real responses for active, unknown, malformed, replaced, expired and revoked links.
- **W11 — closed.** Six Marrakech apartments match section 6 and F05. No coastal wording or images remain.
- **W12 — closed.** Each home has three realistic photos that suit its description and look like one property. The illustrative label appears in the feed and gallery.

### Still open

- **W14 — Day 2 part passed.** The second agency showed its own name, logo, accent, dark background and Playfair Display heading, with no trace of Solara. A long agency name wrapped cleanly at 320 px. The finding stays open until the F02 settings are built on Day 5.
- **W13 — scheduling done.** All three items are in STATUS.md. It closes when they are built.
- **W2–W5, W7, W9 and W10** are unchanged.

### Verified

- Scope: F07, F08, mobile navigation and F20 only. No later-day or excluded feature found. PRODUCT.md, the migration and earlier independent findings are unchanged.
- Typecheck, lint, 11 of 11 tests, route test and production build passed. `npm audit` reported no known vulnerabilities.
- No horizontal overflow, console errors or controls under 44 px in the feed or property view at any tested width, for either brand.
- Gallery controls work. Escape closes the view and returns focus to the same card.
- No private field or value was found in the browser bundle.
- "Planned visit" and "for sale" make it clear this is a property purchase and do not imply a confirmed viewing.

## Codex Day 3 handover — pending independent retest

Base `36b423f`. The independent review above and PRODUCT.md are unchanged.

- **W15 first.** Reproduced the failure on the merged build. Browser Back from Parkside flat returned to the landing page. The new history entry contains a boolean marker only, with no new URL or property data. Run `npm run test:browser` per README.md to retest browser Back, Escape and the on-screen Back button. All three restore scroll position and card focus. A second Back leaves the feed.
- **W16.** The shared feed uses “home” or “homes for sale” without claiming a budget match. The buyer’s own budget remains labelled separately.
- **F09–F11.** Feed and detail controls share a server draft. The browser test saves, removes, rejects with and without a reason, restores a previous favourite after refresh, submits explicitly and verifies isolation in a new browser context. A subsequent draft does not overwrite the last submitted copy. No email, agent summary or viewing request is created.
- **W5 feedback only.** Strict Zod payloads and migration 0002 constrain reasons to F10 and rejected status. Skip maps to null. Production HTTP and PGlite tests reject invalid reasons and contradictions. The Day 4 checks remain deferred.
- **Access.** After `npm run build`, `npm run test:routes` runs the production server against an isolated store. Two active links exercise wrong membership and scope, stale revisions, invalid payloads, expired and revoked writes and replaced credentials. Blocked writes leave the collections unchanged. A separate Chromium check confirmed refresh, isolation and revocation while a private page was open.
- **Evidence.** Typecheck, lint, 11/11 Node tests, production build, HTTP integration and 2/2 Chromium tests passed. Production dependency audit reported zero known vulnerabilities. No horizontal overflow or console errors on the feed or detail view at 320, 360, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 px. Axe reported zero violations at 375, 768 and 1440 px and on the 375 px reason and draft states. The first pass revealed a sticky bar obscuring controls. It now becomes sticky only after a change or error. Updated evidence is in docs/demo/.
- **Limits.** Single-process local files and in-memory rate limits only. No hosted database adapter, physical phone or Safari testing. No later-day features. Independent retest requested.

## Independent Claude Code review — agency login added to scope (25 December 2026)

**Owner decision:** `PRODUCT.md` is v1.3 and adds F24, a basic agency login, after Day 7 and before the first pilot. This entry is a scope change only. It is not the Day 3 review, which is still pending.

- **Day 3 and Day 4:** no change.
- **Day 5 groundwork:** every admin read and write must take the agency from the verified session or from a record checked on the server, never from the browser alone. Keep founder access separate from agency access in the design. Do not build the agency login, agency accounts or role screens on Day 5.
- **F24 acceptance tests:** agency A cannot read, change, link to or duplicate agency B's properties, collections, links or summaries, including by changing an ID in a request. An agency cannot change F02 settings. Disabling a login takes effect on its next request. Any cross-agency access is a blocker.
- **Planning:** add F24 to STATUS.md after Day 7, and the stopwatch test after Day 5. See `docs/briefs/PILOT_TEST.md`.

## Day 3 — Independent Claude Code review (25 December 2026)

Reviewed Codex commit `b163c08` against PRODUCT.md F09–F11, SECURITY.md and the Day 2 findings. Method: read all changed source, reran every check including the browser tests, then tested the production build with fast taps, dropped requests, repeated Back presses, invalid API requests and corrupted storage. No physical phone, Safari or hosted environment was tested.

**Decision: not yet accepted. Fix B2 and W17 on `day-3`, then submit for retest. Do not merge or start Day 4.** The feature set, privacy controls and scope are sound.

### Blocker

**B2. Buyer choices are lost on slow or unreliable connections.**
- Requirement: F09 and F11 require saved preferences and auto-saved drafts. F20 makes mobile the primary experience.
- Evidence 1: with saves taking 600 ms, tapping Save on three homes within half a second recorded only one. `usePreferences` disables every choice button on the page while one save is running, so later taps do nothing.
- Evidence 2: after one dropped request, the choice was not saved and all 12 choice buttons stayed disabled after the connection returned. `error` is never cleared, so only a page refresh recovers.
- Evidence 3: with the collection open in two tabs, a choice in the second tab was lost and that tab also locked.
- Risk: a buyer on mobile data believes homes were saved when they were not, and the agent receives a wrong shortlist.
- Close when: a tap shows immediately, quick taps on different homes are all saved in order, a failed save keeps the choice and offers Retry without a refresh, and a revision conflict reloads the latest state and reapplies the buyer's latest change. "Send my preferences" must wait until all changes are saved, and must never report success if one failed. An expired or revoked link must still stop editing. Add browser tests for a slow, a dropped and a conflicting save.

### Warnings

**W17. A double tap on the on-screen Back button leaves the collection. Fix with B2.**
- Evidence: double-tapping Back in a property went to the page before `/demo`. Each tap calls `history.back()`. Double Escape was safe.
- Minor related behaviour: after refreshing with a property open, the first browser Back appears to do nothing.
- Close when: repeated taps close the property once and stay in the feed, with a test.

**W18. The real database has no scheduled day. Do this first on Day 4.**
- Evidence: preferences are stored in local files. STATUS.md mentions Supabase only under Day 7 deployment, and ties W7 to an "adapter milestone" with no date.
- Risk: viewing requests, administration, login and tenant isolation would be built and tested on temporary storage, then moved in the last three hours. The file store also needs one server with a persistent disk, which does not suit the planned Vercel hosting.
- Close when: Day 4 begins with a PostgreSQL adapter using the existing migrations, tested locally at no cost with the existing embedded PostgreSQL. It must scope every query to the collection, use transactions for revision checks, and complete W7. Record in ARCHITECTURE.md how "Send my preferences" maps to a `shortlist_only` request, so each submission is kept. The local store currently overwrites the previous one.

**W19. Keyboard and screen-reader users lose their place after each choice. Fix with B2 if practical, otherwise before Day 7.**
- Evidence: after choosing a reason, or pressing Save from the keyboard, focus moved to the page body.
- Close when: focus stays on the same control or moves to its replacement, such as Undo.

**W20. The public demo can be made to create unlimited files. Fix before hosting.**
- Evidence: 40 visits without a cookie created 40 stored records, and there is no clean-up. The IP limit trusts `x-forwarded-for`: 320 requests with changing values were never limited.
- Close when: a record is created only on the first choice, expired records are removed, and limits use a client address supplied by the hosting platform and a shared store.

### Closed after retest

- **W15 — closed.** Browser Back returns to the same place in the feed, and a second Back leaves. The double-tap defect is tracked as W17.
- **W16 — closed.** The feed says "homes for sale" and makes no budget claim.

### Still open

- **W5 — feedback part passed** in the API and the database. Viewing-request rules remain for Day 4.
- **W7 — partly met.** Corrupted storage now returns a 500 with no path, stack or token shown or logged. Complete with W18.
- **W2–W4, W9, W10, W13 and W14** are unchanged.

### Verified

- Scope: F09, F10 and F11 only. No viewing request, availability, agent summary, admin, email or excluded feature found. PRODUCT.md, migration 0001 and earlier independent findings were not changed by Codex.
- Typecheck, lint, 11 of 11 tests, route test, two browser tests and production build passed. No known vulnerabilities reported at install.
- Save, remove, reject, Skip and Undo work and survive a refresh. All six F10 reasons are present. Undo restores an earlier favourite.
- Writes are checked on the server: missing or unknown link 404, expired or revoked 403, another collection's home or scope 404, cross-site 403, unknown fields 400, oversized 413, sending nothing 400.
- Five simultaneous writes on one revision gave one success and four conflicts, with no corruption.
- No horizontal overflow or controls under 44 px at 320 and 430 px with choices and reasons open.

## Codex Day 3 corrections — awaiting independent retest

Base `e6e62e1`. Reproduced the dropped edits, missing Retry, two-tab lock, duplicate Back navigation and keyboard focus loss against the previous production build.

- **B2.** The UI renders pending choices over the last confirmed revision. Writes run in tap order. Conflicts reload the current collection and replay the edit after checking scope and membership. Three automatic conflict retries are allowed before manual Retry. A conflicting submission asks for review instead of sending unseen changes.
- **Failure recovery.** Failed saves retain pending choices in the open page and cancel queued submission. Retry is available in the feed and property view. Further taps remain editable. Press Send again once changes are saved. A denied link stops edits. Pending changes are in memory, so keep the page open until saved.
- **W17.** Back and Escape share one close guard per property opening. The regression test fires two clicks before history traversal finishes, checks the feed URL and verifies the next browser Back leaves normally.
- **W19.** Save keeps focus during the request. Selecting a reason moves focus to Undo. Undo returns focus to Save or Saved, and Cancel returns to Not for me.
- **Checks.** Typecheck, lint, production build, 11/11 Node tests, production route integration and 10/10 Chromium tests passed. Run `npm run test:browser` against the production server as described in README.md. Browser coverage includes a held first write, dropped save, two tabs with a real 409, failed submission with a later edit, stale submission, access denial, keyboard controls and repeated Back. The route suite checks actual expired and revoked credentials.
- **Additional Chromium checks.** Three taps in 130 ms with each request delayed 600 ms persisted after reload. Retry also worked in the open property dialog with no horizontal overflow at 320, 375 and 430 px. No physical device or Safari test was run.

W18, W20, the stopwatch test and F24 are scheduled only. No merge or Day 4 implementation.

## Day 3 — Independent retest (25 December 2026)

Retested `42dafcf` after reading the full change, rerunning every check and repeating the original failure tests with new ones. No physical phone, Safari or hosted environment was tested.

**Decision: Day 3 accepted. No blockers. `day-3` is approved to merge into `main`, including this review.** W18 is the first task on Day 4.

### Closed after retest

- **B2 — closed.** With 600 ms saves, three quick taps showed immediately and all three survived a refresh. With the network really off, two choices were kept, Retry failed safely, and both saved once back online without a refresh. The second-tab choice was kept alongside the first tab's. If the server saved but its reply was lost, Retry gave the right result for both a choice and Send. A choice made during Send stayed a new draft. Revoking a private link stopped editing and the later choice was not stored.
- **W17 — closed.** Double-tapping Back stayed in the feed, and another property then opened and closed normally.
- **W19 — closed.** Focus moved to Undo after a reason and stayed on Saved after a keyboard save.

### New warning

**W21. Choices still waiting to save are lost if the buyer leaves quickly. Fix on Day 4.**
- Evidence: three homes were tapped with 600 ms saves and the page showed "3 saved · Saving…". Leaving the page straight away kept two and lost one, with no warning. Only the request in progress is protected.
- Risk: smaller than B2, because it needs a slow connection and a quick exit, but it is realistic when a buyer switches back to WhatsApp.
- Close when: the final state of all waiting choices is sent together when the page is hidden or closed, or is restored on the next visit in the same browser. The count must also not present unsaved choices as saved once a link becomes inactive. If anything is kept in the browser, do not store the private token, and clear it once saved.

### Still open

- **W18 and W7** first on Day 4. **W20** before hosting. **W2, W4 and the rest of W5** on Day 4. **W3 and W14** on Day 5. **W9, W10 and W13** are unchanged.

### Verified

- Typecheck, lint, 11 of 11 tests, route test, 10 of 10 browser tests and production build passed.
- No server, API, migration, dependency or PRODUCT.md change, and no Day 4 feature. Earlier independent findings are unchanged.
- No horizontal overflow or controls under 44 px at 320 and 430 px with Retry showing. No page errors in any scenario.
- STATUS.md schedules W18, W20, W7, F24 and the stopwatch test as requested.

## Codex Day 4 evidence for independent retest

### W18 and W7

The production route suite ran against a temporary disk-backed PGlite database. It verified distinct memberships, stale revisions, revoked and expired links, two retained shortlist revisions with different choices and no duplicate on retry. Database revocation also denied the private page. Renaming feedback and corrupting the manifest produced generic 500s with token-free server errors. Missing links still returned 404. Typecheck, lint and build passed. Local development starts with fresh fictional collections, leaving Day 3 JSON test files untouched.

### W21

All 11 Chromium tests passed after allowing time for first-run embedded database initialisation. One test closes a tab during delayed writes and opens a new tab in that browser. Three choices reached PostgreSQL, survived refresh and left no pending entries. Send was not replayed. Another test checks the count on denial. Browser storage contains only scope and membership UUIDs, edit versions and choices. If storage is blocked the UI warns to keep the page open.

### W2, W4 and W5 before the viewing flow

All 13 tests and typecheck passed. Migration 0004 copies the four property fields, guards immutable rows and scopes duplicate keys. The SQL test repeats one key across two agencies, rejects a repeat within each, edits and withdraws the originals, checks historical values and permits operational status and email timestamp updates. Zod and PostgreSQL both reject incomplete, reversed, contradictory or impossible dates and invalid slots. Migrations 0001 and 0002 are unchanged.

### Day 4 viewing requests and final verification

- F12–F14 use the existing private or demo preferences route. The server validates saved membership, availability and revision in the locked collection. It writes a request and its snapshots in one transaction. A failed snapshot insert left zero requests for that collection. Parallel retries and retries spanning later edits returned the original receipt. A second collection using the same key got a different receipt. Expired, revoked, unknown, cross-collection, unsaved and stale inputs were denied. The private receipt contained no agent preview.
- Chromium exercised in-person dates, video with dates undecided, a selected subset, rejection reasons, a buyer note and the exact fictional reference in PRODUCT.md section 3. Dropping the first response after commit produced Retry and the same request ID. A two-tab conflict preserved availability and required review. The confirmation describes a request only. Pilot terms are plain text pending Day 7. No messages are sent.
- The form and receipt fit 320, 375, 430, 1280 and 1920 px without horizontal overflow. See [form](docs/demo/viewing-375.png) and [receipt](docs/demo/requested-375.png). Destination calendar days use Africa/Casablanca through Intl. The timezone regression uses historical dates across the 2026 seasonal change, avoiding predictions about future offsets.
- Typecheck, lint, build, 14 unit/database tests, production HTTP and 14 Chromium tests passed. A separate process restart preserved the same demo scope, revision, memberships and draft. Local cost £0. No hosted resources, email, admin, real summary or later-day feature. Independent retest pending.

## Day 4 — Independent review (25 December 2026)

Reviewed `3650c15` against PRODUCT.md v1.3: read the server, database, migration and form code, reran every project check, then tested the production build in Chromium and directly through the API. No physical phone, Safari or hosted database was tested.

**Decision: the database work is accepted. Day 4 is not accepted yet because of one blocker, B3. Do not merge `day-4` or start Day 5.**

### Blocker

**B3. Browser Back leaves the shortlist when the viewing form or confirmation is open.**
- Evidence: opened `/demo`, saved a home, opened Request a viewing, filled in a note and pressed browser Back. The browser went to `/` and the form was lost. Back on the confirmation screen did the same.
- Cause: property details add a browser history entry when opened. `ViewingDialog` does not.
- Impact: on a phone, Back is the usual way to close a full-screen panel. The buyer loses the form and leaves the shortlist. This is the same class of failure as B1.
- Close when: Back closes only the form or confirmation and returns to the same feed position. The X, Escape, Back to homes, double-tapped Back, and refresh with the form open must each behave safely. Back during a save must not lose the outcome. Reopening after an accidental close in the same visit should keep what was typed.

### Warnings

**W22. Closing and reopening the form after a lost reply can store the request twice. Fix now with B3.**
- Evidence: the server saved the request but the reply was dropped. The form offered Retry. After closing, reopening and sending the same details, two separate requests were stored. The retry key lives only inside the open form. Retry without closing worked correctly.
- Close when: an unconfirmed request keeps its key after the form is closed, so sending the same details returns the original receipt.

**W23. The page keeps no sign that a viewing was requested. Fix now with B3.**
- Evidence: after a successful request the footer still said "Draft saved" and offered "Send my preferences". After refresh nothing on the page mentioned the request.
- Impact: buyers may send again or doubt that it worked, and the agent may receive repeats.
- Close when: the page shows, from the database and after refresh, that a viewing has been requested. It must say requested, never confirmed. A further request may stay possible, but should be deliberate.

**W24. The demo preview can contradict itself. Fix now with B3.**
- Evidence: choosing 1–2 May 2027 produced a preview headed "12–15 March 2027" with May availability below it.
- Impact: this is the screen meant to sell the product to agencies.
- Close when: `/demo` starts with 12–15 March 2027 filled in, matching PRODUCT.md sections 3 and 6, and the heading does not contradict dates the visitor changes or leaves undecided. Private links must not be prefilled.

**W25. Trip length has no sensible limit. Low priority, by Day 5.**
- Evidence: a stay ending 31 December 9999 was accepted. Close when a reasonable maximum is enforced in both validation and the database.

### Closed after review

- **W2 — closed.** Submitted title, location, price and currency are copied and protected by the database.
- **W4 — closed.** One key used in two collections gave two separate receipts. Six simultaneous sends with one key stored one request.
- **W5 — closed.** Reversed, past, impossible, contradictory and out-of-range dates, unsaved or unknown homes, invalid slots and overlong notes were all refused.
- **W7 — closed.** Storage faults return a generic 500, separate from missing links.
- **W18 — closed for local use.** Choices, submissions and requests are stored in PostgreSQL with transactions and survived a server restart. The hosted driver still needs the same tests before deployment.
- **W21 — closed.** Leaving with three choices still saving kept all three on return, sent nothing automatically and left nothing in browser storage.

### Still open

- **W20** before hosting. It matters more now because each new demo visitor creates a full copy of the agency and six properties.
- **W3** on Day 5 must allow deliberate deletion, because submitted requests now refuse every delete.
- **W9, W10, W13 and W14** are unchanged.

### Verified

- Typecheck, lint, 14 of 14 tests, route test, 14 of 14 browser tests and build passed. npm reported no known vulnerabilities.
- One private link could not request against another collection or its homes. A revoked link was refused, including a retry of an earlier request. Private receipts carried no agent preview, and the link token did not appear in the server log.
- Startup: the first `/demo` page took 0.03 s after a fresh start. The first private page took 1.3 s while the new database was created, and 0.4 s after a restart with an existing one. The earlier test timeout does not indicate a slow demo page.
- Wording says requested, never confirmed. No email, admin or later-day feature. PRODUCT.md, earlier migrations and independent findings are unchanged.

## Codex Day 4 corrections for independent retest

Based on independent review 973000b. Day 4 remains unmerged.

- **B3.** The viewing form and receipt share a history flow. X, Escape and Back to homes consume the panel entries once. The first Chromium run reproduced an exit on two native Back calls. A temporary history entry now absorbs the second traversal within 250 ms. Tests exercise both rapid native Back calls and double clicks on close controls, then verify the feed position and a subsequent normal Back to the landing page. Reopening preserves the viewing type, dates, selected time and note in memory. Reload returns to the feed without resubmitting or leaving an extra Back step. A delayed save still updates the feed when its response arrives after Back.
- **W22.** After the database committed, Chromium dropped the response, closed the form, reopened it and retried. Both POSTs used the same key and returned the same receipt ID. Unfinished form state lasts for this page visit only. Notes and keys are absent from history and browser storage.
- **W23.** The scoped PostgreSQL read distinguishes a viewing request from a shortlist submission and detects later draft edits. The footer shows “Viewing requested” after refresh. “Request another viewing” opens a fresh form and makes no submission until explicitly sent. Tests check another collection remains unaffected.
- **W24.** Chromium checked the demo’s 12–15 March 2027 defaults, a changed 1–2 May 2027 heading and an undecided preview with no date in its heading. The production route suite now also opens an isolated private collection in Chromium, checks both sets of date inputs are empty and verifies the private receipt has no fictional preview.
- **Scope.** W25 remains scheduled for Day 5. No migration or PRODUCT.md changes. Local Chromium and embedded PostgreSQL only. Safari, physical phones and hosted databases were not tested.
- **Final checks.** Typecheck, ESLint, production build, 14 unit/database tests, 2 production route checks including the private browser test, 18 Chromium navigation and buyer-flow tests and git diff --check passed. npm audit reported zero known vulnerabilities.

## Day 4 — Independent retest (26 December 2026)

Retested `f5a979f` after reading the full change, rerunning every check and repeating the original failure tests with new ones in Chromium. No physical phone, Safari or hosted database was tested.

**Decision: Day 4 accepted. No blockers. `day-4` is approved to merge into `main`, including this review.**

### Closed after retest

- **B3 — closed.** Back closed the form and the confirmation, returned to the same scroll position and kept the typed note. Two Backs together or 150 ms apart stayed in the shortlist. X, Escape and double Escape left no extra Back step. Refresh with the form or confirmation open returned to the feed, and one Back then left normally. Browser Forward did not trap the buyer. Back during a slow save showed "Viewing requested" once it finished.
- **W22 — closed.** After a lost reply, closing, reopening and sending again stored one request. If the buyer refreshed instead, the page read the saved request from the database and showed "Viewing requested".
- **W23 — closed.** "Viewing requested" remained after refresh and after later edits. A further request started from an empty form as "Request another viewing".
- **W24 — closed.** The demo opened with 12–15 March 2027. Changed dates produced a matching heading, and undecided dates produced none. Private forms started blank with no fictional preview.

### Still open

- **Day 5:** W3, W14 and W25. **Before hosting:** W20 and rerunning the database tests on the hosted driver. **W9, W10 and W13** are unchanged.
- **Before the first pilot:** check Back, the viewing form and date entry on a real iPhone and a real Android phone. Browser history handling differs on devices and has only been tested in desktop Chromium.

### Verified

- Typecheck, lint, 14 of 14 tests, 2 of 2 route tests, 18 of 18 browser tests and build passed. The route tests first failed here only because they now need the Chromium path set, as README.md explains.
- No page errors, and no horizontal overflow at 320 px. No migration, dependency or PRODUCT.md change, and no Day 5 feature. Earlier independent findings are unchanged.

## Codex Day 5 implementation evidence

### F01 first

Local founder login is disabled until a random key is provisioned. Only its SHA-256 digest is stored under ignored .local. The server holds hashed, expiring session records. Production route tests checked the page, session read and logout against missing, invented, server-expired, signed-out and rotated credentials. Cross-site and missing-header writes failed. Typecheck, lint, production build and all three production route checks passed. No hosted service or spending.

### W3, W25, collection management and F15

- The production browser workflow signs in, creates a fictional agency, collection and home, uploads a logo, portrait and gallery, generates a private link, and checks the rendered buyer data. The database holds its digest. Replacing the published demo switches the public feed. Visitor memberships and choices are isolated. Buyer HTML excludes the internal source text, notification address and token hash.
- The integration test checks a private summary with submitted favourites, rejection reasons, selected homes, dates, slots and a note. It rejects cross-scope withdrawal. Duplication starts with fresh memberships and no feedback, submissions or credentials. Withdrawal removes a home from new buyer reads and writes while preserving the old summary and independent copies.
- Erasure checks founder access and a collection-specific typed confirmation. Chromium cancelled the final prompt and verified the summary remained intact, then accepted it. Direct database checks found no collection, demo visitor copy, feedback, membership, request or snapshot for the erased collection. The duplicate remained usable. Anonymous SQL execution is denied.
- Arrival and departure both offer availability, so the limit counts both. Zod and migration 0006 accept 90 days and reject 91 and a departure in 9999. Existing immutable submissions are not rewritten.
- Upload tests cover JPEG, PNG, WebP, mismatched MIME, truncated content, disguised SVG, excess size and stripping EXIF including GPS. Private media denied an anonymous read before publication. The gallery test opens the dialog before checking visible image dimensions to allow lazy loading.

### W14 and final Day 5 checks

The two-agency test compared Solara’s default theme with a second fictional agency using an uploaded logo, portrait, light accent, dark background and Lora. Both public and private HTML matched the selected agency, and Chromium checked the computed private heading font and page background. Invalid font keys and colours failed at the API and database. Replaced and revoked private links could no longer fetch private media.

The protected summary fit 320, 430, 1280 and 1920 px. A separate Chromium inspection checked the founder overview, agency form, property form and demo at 320 px. Mobile navigation collapses to leave the selected collection in view. See the [workspace](docs/demo/founder-workspace.png), [settings](docs/demo/agency-settings.png) and [mobile view](docs/demo/founder-mobile.png).

Local production checks used temporary credentials and fictional records. The route suite deliberately generated generic storage failures for W7. Only desktop Chromium and local PostgreSQL were exercised. Real devices, hosted storage, shared sessions and W20 remain outstanding before their scheduled milestones.

Typecheck, ESLint, production build, 15 unit and database tests, 4 production integration checks, 18 Chromium buyer tests and git diff --check passed. npm audit reported zero known vulnerabilities. Cost £0. Independent review pending.
