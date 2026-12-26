# Viewfolio

Day 4 presents six fictional Marrakech apartments selected by Solara Homes for James. Open a card to browse the gallery, read the specifications and see any agent note. Swipe or use the photo controls. Browser Back, the on-screen Back button and Escape return to the same place in the feed. No credentials, paid services or remote database are required.

## Local development

Use Node.js 24 and npm. Run from the repository root.

```sh
npm ci
npm run dev -- --hostname 127.0.0.1
```

Open [the landing page](http://127.0.0.1:3000/) or [James’s Marrakech collection](http://127.0.0.1:3000/demo). If the home directory is read-only, set npm_config_cache to a writable directory first.

Run `npm run --silent link` in a second terminal for a one-time display of a private demo path. Append it to the local origin. This replaces the previous link. The ignored file `.local/demo.json` contains a SHA-256 digest, a 14-day expiry and a nullable revocation timestamp. Set revoked_at to an ISO timestamp to revoke. Never share or log the URL. Only use fictional data. This local adapter is unsuitable for shared deployments.

## Buyer preferences

Select **Save** or **Not for me** in the feed or detail view. Pick a reason or skip to reject without one. Undo restores the prior selection. Changes become drafts automatically. **Send my preferences** records the latest submitted choices separately on the local server. Later edits remain drafts until sent again. No messages or email are sent.

The public demo uses a 14-day HTTP-only cookie to isolate browsers. Each local private link represents its own fictional collection. Generating a new link replaces access to the previous one. The private API checks the bearer token on each request and accepts only that collection’s membership IDs and revision. Choices appear immediately. Draft writes run in tap order and replay over newer revisions if another tab edits the collection. Send waits for earlier saves. If a save fails, keep the page open, use **Retry** and press **Send my preferences** again after saving. Pending choices are also kept by collection and home in local browser storage until saved. Reopening the same collection recovers the edits. Explicit submissions are never queued across visits. If a submission conflicts, review the updated draft before sending again. Expired or revoked links stop editing.

## Viewing requests

Save at least one home. Choose **Request a viewing**, select video or in-person and tick the saved homes to include. Choose dates and morning or afternoon availability in Marrakech local time, or choose **Dates undecided**. The optional note is limited to 500 characters. Use **Send viewing request** to save the request. The public demo shows a fictional agent preview. Private links receive only a buyer receipt. The agent still needs to arrange the time.

The demo starts with 12–15 March 2027. Private forms start with blank dates. Closing and reopening an unfinished form keeps edits and the retry key in memory during that page visit. Refresh returns to the feed and discards unsent form details. A saved viewing request remains visible after refresh. Choose **Request another viewing** to start a separate request.

[Viewing form](docs/demo/viewing-375.png) · [Fictional preview](docs/demo/requested-375.png)

## Local PostgreSQL

PGlite applies the ordered migrations on first access and stores data in ignored `.local/postgres/`. First startup can take several seconds. Day 3 JSON test preferences are left untouched and are not imported. Only use a single local server with persistent disk. Expired records have no automatic cleanup. In-memory IP and link rate limits reset on restart. Hosting will require managed PostgreSQL, trusted proxy configuration and shared rate limits.

## Checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run test:routes
```

For browser tests, run `npm start -- -H 127.0.0.1 -p 3001` after the build, then `npm run test:browser` in another terminal. Set CHROMIUM_PATH if Chromium is outside /usr/bin/chromium. TEST_ORIGIN overrides the local test URL.

Run the route test after building. Its private-link browser check also requires Chromium. It starts the production app on a temporary loopback port with an isolated link store. Tests use Node and embedded PostgreSQL (PGlite), including temporary Supabase role names. The SQL migration assumes those roles exist. No hosted migrations have run. Composite foreign keys ensure agency membership and request snapshots reference the same collection. Positions 1–15 limit each collection. All seven tables use default-deny RLS. The local adapter checks access on each operation and sets an explicit expiry at creation. The route tests deliberately trigger storage errors to verify safe failures.

## Handover

See [status](STATUS.md) and [review](REVIEW.md). The data layer maps only buyer fields. Each gallery contains three generated, illustrative photographs served as responsive local WebP files. The buyer theme uses a local logo, validated colours and an approved self-hosted heading font. Theme settings are fixture-only. Notifications, operational summaries and admin surfaces remain out of scope.

[Mobile](docs/demo/demo-375.jpg) · [Tablet](docs/demo/demo-768.jpg) · [Desktop](docs/demo/demo-1440.jpg)

[Mobile gallery](docs/demo/details-375.jpg) · [Tablet gallery](docs/demo/details-768.jpg) · [Desktop gallery](docs/demo/details-1440.jpg)

[Draft preferences](docs/demo/draft-375.jpg) · [Optional reasons](docs/demo/reasons-375.jpg)

## Repository guide

| Area | Contents |
| --- | --- |
| [Demo](docs/demo/) | Feed and gallery screenshots at mobile, tablet and desktop widths. |
| [Briefs](docs/briefs/) | Day 1 requirements and original execution instructions |
| [Research](docs/research/) | Market hypotheses and proposed experiments |
| [Engineering](docs/engineering/) | Database design and reliability rules. See also [security requirements](SECURITY.md). |
| [App](app/) and [components](components/) | Next.js routes, styles and UI |
| [Library](lib/) | Demo data, access checks and buyer-safe fields |
| [Migrations](supabase/migrations/) | PostgreSQL schema and permissions |
| [Tests](tests/) and [scripts](scripts/) | Automated checks and local demo link creation |

![Desktop buyer demo](docs/demo/demo-1440.jpg)

## Local founder access

On a trusted local machine run `npm run --silent founder` once and save the displayed random key in a password manager. This command rotates the key, invalidating prior sessions. Never paste the output into Git, chat or shared logs. Only a digest is written to ignored .local/founder.sha256. Visit /login on the loopback server. The founder session expires after eight hours, on sign-out, key rotation or server restart. No hosted account or default credential exists. Keep this single-process environment local and fictional.
