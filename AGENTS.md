<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Viewfolio continuity

Read STATUS.md, REVIEW.md and the project Markdown before work. Follow the locked daily scope. Keep local and preview data fictional. Preserve the 25-hour and £200 sprint caps. No scraping, customer-facing AI, n8n or Stripe. See docs/briefs/DAY1_REQUEST.md for the supplied constraints. Codex implements and self-reviews. Keep independent reviewer findings separate. Update STATUS.md after each milestone.

This continuity note summarises available instructions. The original Viewfolio AGENTS.md was absent from the supplied excerpt. Reconcile when available.

Find sprint briefs in docs/briefs/, market research in docs/research/ and architecture in docs/engineering/. Keep STATUS.md and REVIEW.md at the root.

## Daily branches and independent review

1. Fetch the latest main from yu-204/saas. Create each day's branch from reviewed main using `day-N` (for example, `day-2`). Resume an existing day's branch if present. Never commit or push daily work directly to main.
2. Check blockers before implementation. For B1, wait for the owner's locked PRODUCT.md in Git, reconcile the six demo listings against it and submit the evidence for independent retest before starting Day 2.
3. Verify changes, update STATUS.md and append evidence in a separate Codex section in REVIEW.md. Preserve independent findings verbatim. Only the independent reviewer can close them after retest.
4. Commit and push only the day's branch, confirm the remote commit and stop for independent review. Address review feedback on the same branch. Merge into main only after independent approval of the latest changes and resolution of blocking findings. A Codex self-review cannot authorise a merge.
5. Preserve others’ work. Avoid force pushes. Exclude credentials, private links, local data and build caches.
