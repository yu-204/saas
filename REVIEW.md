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
