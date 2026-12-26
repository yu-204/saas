# Viewfolio architecture (supplied excerpt, sections 3–4)

3. Core Database Schema (7 Core Tables + Operational Support)
agencies

id (uuid, PK), name, logo_url, brand_colour, background_colour, heading_font, agent_name, agent_photo_url, notification_email, default_language (en|es|fr), timezone, created_at

properties

id (uuid, PK), agency_id (FK -> agencies), title, approx_location, price (numeric), currency (text), bedrooms (int), bathrooms (int), floor_area_sqm (int, nullable), features (text[]), description, images (text[]), availability_status (available|unavailable), internal_source_note (text, NEVER exposed to buyer), last_verified_at, created_at

collections

id (uuid, PK), agency_id (FK -> agencies), buyer_reference (text), destination_label (text), language (en|es|fr), introduction (text), access_token_hash (text, unique, indexed), is_demo (boolean), expires_at (timestamptz), revoked_at (timestamptz, nullable), created_at

collection_properties

id (uuid, PK), collection_id (FK -> collections), property_id (FK -> properties), sort_order (int), agent_note (text, nullable), is_new (boolean), withdrawn_at (timestamptz, nullable), created_at

feedback (Draft & Current Buyer Preferences)

id (uuid, PK), collection_property_id (FK -> collection_properties, unique), status (saved|rejected|neutral), rejection_reason (text, nullable), updated_at

viewing_requests (Immutable Explicit Submissions)

id (uuid, PK), collection_id (FK -> collections), idempotency_key (text, unique within collection_id), request_type (shortlist_only|video|in_person), arrival_date (date, nullable), departure_date (date, nullable), dates_undecided (boolean), availability_slots (jsonb), buyer_note (text, nullable), status (requested|reviewed), email_sent_at (timestamptz, nullable), created_at

request_properties (Snapshot of Properties at Submission Time)

id (uuid, PK), viewing_request_id (FK -> viewing_requests), property_id (FK -> properties), title, approx_location, price, currency, selected (requested for viewing), feedback_status (text), rejection_reason (text, nullable)

4. Reliability Rules
Persist Before Notify: POST /api/preferences/[mode] with action request MUST commit viewing_requests and request_properties to the database before calling the email provider. If email fails, return success to the buyer and log email_sent_at = NULL for retry.

Idempotency: Enforce idempotency_key (or short-window deduplication) on viewing requests so double-taps never create duplicate rows or duplicate emails.

DTO Separation: Buyer-facing API responses MUST use explicit select/DTO mapping that strips internal_source_note, access_token_hash, and notification_email.

### Day 4 local PostgreSQL adapter

The single local Next server runs PGlite on persistent disk with the ordered Supabase migrations. A local hash-only link manifest provisions fictional private collections and can deny access immediately. For CLI test links both the manifest and database must allow access. Founder-created links are checked in PostgreSQL. Public demo cookies identify separate collections. No browser gets database credentials.

The preferences API locks the authorised collection row inside a transaction, checks scope and revision, and writes feedback through that collection’s membership. “Send my preferences” inserts a shortlist_only viewing request and all current property choices together. The key includes the collection and draft revision. Repeating Send for that revision reuses the submission. Sending after another edit appends a submission and retains earlier ones. Responses follow commit. Hosted storage needs a managed PostgreSQL connection before deployment.

Migration 0004 scopes retry keys by collection. Property values are copied by a trigger within the submission transaction. A transaction ID prevents later additions. Only request status and email_sent_at may change. Migration 0005 adds the founder erasure path described below. Availability is either undecided with no dates or slots, or a pair of inclusive calendar dates and distinct day/period choices in the destination zone. Shortlist submissions have no availability or buyer note.

### Day 5 local founder workspace

- **Authentication.** The local provisioning script generates a random 256-bit founder key. Only its digest is retained. Login uses a constant-time digest comparison and a process-local failure limit. A successful login returns a random opaque HttpOnly SameSite=Strict cookie, Secure on HTTPS. The single server tracks a session digest, expiry and current key digest. Restart, sign-out, expiry and key rotation invalidate sessions. There is no public registration. The local model needs a shared session store before multi-instance hosting.
- **Access boundary.** The workspace query checks founder access before fetching any data. The server authorises the private summary exactly like the collection. Admin mutations require a verified session and same-origin custom header before form processing. The transaction rechecks the session after image decoding. The founder has global agency access. Server queries verify managed status, collection ownership and membership before each change. Browser-supplied agency IDs are selectors, never proof of authority.
- **Public and private data.** Migration 0007 separates managed collections, published source and isolated visitor copies. The starter catalogue is seeded once. Only one managed collection may be published. The public visitor gets fresh memberships under its own hash. Changes to active homes propagate to linked visitors. Private and public rendering explicitly select buyer fields. The intro note holds budget, purpose and dates. A stale membership order stops edits until refresh. Agent history reads explicit submissions and their immutable snapshots within the selected scope.
- **Withdrawal and erasure.** Migration 0005 keeps withdrawn memberships and associated feedback, excludes them from current reads, writes, duplication and new snapshots, and frees their active positions. Founder erasure requires a matching typed reference on the server. The UI also asks for final confirmation. A single transaction removes linked demo visitors, then the target, with a transaction-local scope for deleting immutable history. The SQL function runs with caller privileges. Anonymous and authenticated Data API roles cannot call it. Orphaned property records and media are cleaned up. Shared properties, separate duplicates and the agency survive.
- **Availability.** Migration 0006 and Zod limit dated trips to 90 inclusive calendar days. The constraint applies to new writes without altering historical submissions. Dates undecided remains available.
- **Images and branding.** The server checks file signatures, declared MIME type and decoder output, rejects animation and limits input bytes and pixels. Sharp auto-orients and re-encodes two WebP sizes without EXIF or other input metadata. Only processed bytes enter agency_images. The media route serves private, non-cacheable responses to the founder or an active authorised link, or for assets actually used in the public demo. Private media fetches send the bearer in the header. Migration 0008 constrains background hex colours and the five bundled font keys. The buyer theme maps those keys to trusted font families and computes readable foreground colours.
