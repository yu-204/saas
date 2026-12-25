# Viewfolio

Day 1 is a read-only, fictional Solara Homes buyer collection. No credentials, paid services or remote database are required.

## Local development

Use Node.js 24 and npm. Run from the repository root.

```sh
npm ci
npm run dev -- --hostname 127.0.0.1
```

Open [the landing page](http://127.0.0.1:3000/) or [James’s Alicante collection](http://127.0.0.1:3000/demo). If the home directory is read-only, set npm_config_cache to a writable directory first.

Run `npm run --silent link` in a second terminal for a one-time display of a private demo path. Append it to the local origin. This replaces the previous link. The ignored file `.local/demo.json` contains a SHA-256 digest, a 14-day expiry and a nullable revocation timestamp. Set revoked_at to an ISO timestamp to revoke. Never share or log the URL. Only use fictional data. This local adapter is unsuitable for shared deployments.

## Checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

Tests use Node and embedded PostgreSQL (PGlite), including temporary Supabase role names. The SQL migration assumes those roles exist. No hosted migrations have run. Composite foreign keys ensure agency membership and request snapshots reference the same collection. Positions 1–15 limit each collection. All seven tables use default-deny RLS. A future server adapter must enforce access on every operation and set explicit expiry at creation.

## Handover

See [status](STATUS.md) and [review](REVIEW.md). The data layer maps only buyer fields. Generated fictional images are local placeholders in a single six-image sheet. The collection is deliberately read-only. No feedback, viewing requests, notifications or admin surfaces are active.

[Mobile](docs/demo/demo-375.jpg) · [Tablet](docs/demo/demo-768.jpg) · [Desktop](docs/demo/demo-1440.jpg)

## Repository guide

| Area | Contents |
| --- | --- |
| [Demo](docs/demo/) | Screenshots and the [offline dossier](docs/demo/Viewfolio.html). Download the HTML file and open it in a browser. |
| [Briefs](docs/briefs/) | Day 1 requirements and original execution instructions |
| [Research](docs/research/) | Market hypotheses and proposed experiments |
| [Engineering](docs/engineering/) | Database design and reliability rules. See also [security requirements](SECURITY.md). |
| [App](app/) and [components](components/) | Next.js routes, styles and UI |
| [Library](lib/) | Demo data, access checks and buyer-safe fields |
| [Migrations](supabase/migrations/) | PostgreSQL schema and permissions |
| [Tests](tests/) and [scripts](scripts/) | Automated checks and local demo link creation |

![Desktop buyer demo](docs/demo/demo-1440.jpg)
