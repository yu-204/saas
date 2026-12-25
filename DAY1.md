# DAY1.md — Day 1 Foundation Sprint Brief

Time Budget: 3 hours max

Objective: Establish the local Next.js + TypeScript + Tailwind + shadcn/ui repository, database schema, design tokens, and a working local branded collection displaying the fictional Alicante demo.

Day 1 Deliverables
Project Initialisation:

Initialise Next.js (App Router, TypeScript, Tailwind CSS, ESLint).

Install lucide-react, zod, and base shadcn/ui primitives (Button, Card, Badge, Input, Dialog/Sheet).

Configure fonts (DM Sans for buyer headings, Inter for UI/prices) and Viewfolio design tokens (#163D34, #F8F8F5, #202522, #68716D, #E8F0EB, #E5E7E4, #B85C47).

Database & Seed Foundation:

Create initial SQL migration in supabase/migrations/0001_initial_schema.sql covering all 7 core tables (agencies, properties, collections, collection_properties, feedback, viewing_requests, request_properties) + RLS baseline.

Create a local repository data layer (lib/database/) with fictional seed data for Solara Homes (Alicante) — Buyer: James (€250,000, 6 realistic properties, 12–15 March 2027) so the app runs locally out-of-the-box without requiring live cloud credentials yet.

Security Primitives (lib/security/):

Token generation + SHA-256 hashing helper.

Collection access guard (validates token hash, revoked_at, expires_at).

Safe buyer DTO mapper (strips internal_source_note, access_token_hash, notification_email).

Basic Application Shell:

Minimal / landing page linking to /demo.

Working /c/[token] (and /demo mapped to the seeded Alicante collection) displaying the Solara Homes header, James's welcome intro, and the 6 seeded property cards cleanly on mobile (375px) and desktop (1280px).

noindex, nofollow metadata on /c/[token] and generic OpenGraph preview.

Verification & Tests:

Unit/integration tests for token hashing, expiry/revocation guard, and DTO stripping of internal notes.

Typecheck (tsc --noEmit), lint, and test suite passing cleanly.

Definition of Done (Day 1)
Running npm run dev locally renders / and the branded Solara Homes Alicante collection with 6 fictional properties, zero console errors, zero horizontal overflow on 375px mobile, and all Day 1 automated tests passing.

Update STATUS.md with hours spent, files created, test results, and handover notes for Claude Code review.
