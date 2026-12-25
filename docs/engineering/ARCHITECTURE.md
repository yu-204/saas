# Viewfolio architecture (supplied excerpt, sections 3–4)

3. Core Database Schema (7 Core Tables + Operational Support)
agencies

id (uuid, PK), name, logo_url, brand_colour, agent_name, agent_photo_url, notification_email, default_language (en|es|fr), timezone, created_at

properties

id (uuid, PK), agency_id (FK -> agencies), title, approx_location, price (numeric), currency (text), bedrooms (int), bathrooms (int), floor_area_sqm (int, nullable), features (text[]), description, images (text[]), availability_status (available|unavailable), internal_source_note (text, NEVER exposed to buyer), last_verified_at, created_at

collections

id (uuid, PK), agency_id (FK -> agencies), buyer_reference (text), destination_label (text), language (en|es|fr), introduction (text), access_token_hash (text, unique, indexed), is_demo (boolean), expires_at (timestamptz), revoked_at (timestamptz, nullable), created_at

collection_properties

id (uuid, PK), collection_id (FK -> collections), property_id (FK -> properties), sort_order (int), agent_note (text, nullable), is_new (boolean), created_at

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

The single local Next server runs PGlite on persistent disk with the ordered Supabase migrations. A local hash-only link manifest provisions fictional private collections and can deny access immediately. Both that manifest and the database must allow a private link. Public demo cookies identify separate collections. No browser gets database credentials.

The preferences API locks the authorised collection row inside a transaction, checks scope and revision, and writes feedback through that collection’s membership. “Send my preferences” inserts a shortlist_only viewing request and all current property choices together. The key includes the collection and draft revision. Repeating Send for that revision reuses the submission. Sending after another edit appends a submission and retains earlier ones. Responses follow commit. Hosted storage needs a managed PostgreSQL connection before deployment.

Migration 0004 scopes retry keys by collection. Property values are copied by a trigger within the submission transaction. A transaction ID prevents later additions. Only request status and email_sent_at may change. Whole-collection erasure needs a deliberate privileged path under W3. Availability is either undecided with no dates or slots, or a pair of inclusive calendar dates and distinct day/period choices in the destination zone. Shortlist submissions have no availability or buyer note.
