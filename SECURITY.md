# SECURITY.md — Viewfolio Security, Privacy & Access Controls

Principle: Buyers never create accounts, so the private collection URL (/c/[token]) is treated as a sensitive bearer credential. Security controls are mandatory before any real buyer data is processed.

1. Private Buyer Link Controls
Entropy: Generate collection tokens using cryptographically secure randomness (crypto.randomBytes(32).toString('base64url')).

Hashed Storage: Store ONLY the SHA-256 hash (access_token_hash) in the database. Never store plaintext tokens in the database or application logs.

Server-Side Verification: Every buyer read and write route must verify:

Token hash matches an existing collection.

revoked_at IS NULL.

expires_at > NOW().

Link Lifecycle:

Outreach demo default expiry: 14 days.

Operational buyer collection default expiry: 90 days.

Manual revocation: Immediate (revoked_at = NOW()).

Search Engine & Preview Hygiene:

All /c/** routes MUST emit X-Robots-Tag: noindex, nofollow and <meta name="robots" content="noindex, nofollow" />.

OpenGraph / WhatsApp link previews on /c/[token] MUST be generic (e.g., "Your personalised property shortlist" + agency name only — NEVER buyer name, travel dates, or property addresses).

Set Cache-Control: private, no-store on buyer API responses.

2. Authentication & Tenant Isolation
Admin Routes (/admin/** and /api/admin/**): Protected by authenticated session (Supabase Auth or server-verified admin session). Unauthenticated requests return 401/302.

No Cross-Agency Leakage: Queries must scope properties and collections strictly by agency_id / collection_id. A buyer token for Collection A must NEVER be able to read or mutate Collection B or another agency's properties.

No Privileged Keys in Client: SUPABASE_SERVICE_ROLE_KEY, email API keys, and admin secrets MUST remain strictly server-side (never prefixed with NEXT_PUBLIC_).

Database RLS: Enable PostgreSQL Row Level Security on all tables in Supabase; deny anonymous direct table access (anon role has no direct read/write permissions — all access flows through validated Next.js server handlers).

3. Input Validation & Abuse Protection
Strict Validation (Zod): Validate all payloads server-side (rejection reasons enum, date order departure_date >= arrival_date, string lengths, max 15 properties per collection).

Rate Limiting: Apply IP/token rate limiting on feedback updates, viewing request submissions, and pilot request forms.

Data Minimisation (UK GDPR):

Store ONLY buyer first name/reference, property preferences, rejection reasons, and viewing availability.

Free-text note fields MUST include helper text discouraging personal contact or financial details (e.g., "No need to include phone numbers, passport, or financial details").

Environment Separation: Local and Preview environments MUST use fictional seed data only. Never connect Preview deployments to the Production database.

4. Mandatory Security Acceptance Tests
Before live outreach or real-buyer pilots, automated tests must verify:

Invalid token -> 404 / access denied.

Expired token -> 410 / 403 access denied.

Revoked token -> 403 access denied.

Cross-collection feedback mutation attempt -> 403 / 404.

Unauthenticated /admin and /api/admin/** -> denied.

Buyer API response contains zero internal_source_note, access_token_hash, or notification_email.

Duplicate viewing request with same idempotency key -> single DB record.

Invalid date range (departure < arrival) -> 400 rejected.
