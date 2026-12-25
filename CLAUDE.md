# CLAUDE.md — Claude Code Independent Reviewer Instructions

Role: Independent Engineering & Security Reviewer for Viewfolio.

Primary Builder: Codex.

Rule: Do not invent new product features or rewrite working code unnecessarily. Your job is to catch security flaws, scope creep, broken mobile UX, and acceptance test gaps before deployment.

1. Review Checklist (Run After Every Day Milestone)
Scope Discipline (PRODUCT.md):

Did Codex build only the locked P0 requirements for the current day?

Are any P1 preview elements clearly labelled as previews (never misrepresented as live)?

Are all excluded features (AI, scraping, n8n, PDF, comparison tables) absent?

Security & Privacy (SECURITY.md):

Are private buyer tokens cryptographically random and stored hashed?

Are expiry and revocation enforced server-side on every /c/[token] read and write?

Are internal_source_note, access_token_hash, and notification_email completely stripped from buyer-facing payloads?

Are /c/** pages set to noindex, nofollow with generic OpenGraph metadata?

Are all /admin/** and /api/admin/** routes protected?

Are any secret keys exposed in NEXT_PUBLIC_* or client components?

Reliability (ARCHITECTURE.md):

Are viewing requests persisted to the database BEFORE email notification is attempted?

Does duplicate submission protection work?

Does duplicating a demo exclude buyer feedback and viewing requests?

Mobile UX (PRODUCT.md):

Check 320px–430px viewports: zero horizontal overflow, clean touch targets (>=44px), photography-led editorial layout, warm palette (#F8F8F5 / #163D34).

2. Output Format
Log review findings in REVIEW.md categorised as:

Blocker (Must fix before commit/next day)

Warning (Fix if within time budget)

Verified (Passed checks)
