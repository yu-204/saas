import { workspaceChecks } from "./workspace";
import { founderChecks } from "./founder";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, mkdir, writeFile, symlink, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:http";
import { once } from "node:events";
import next from "next";
import { chromium } from "playwright-core";
import { fixture } from "../lib/database/fixture";
import { generateToken, hashToken } from "../lib/security/access";

test("production private-link route enforces access, privacy headers and generic metadata", async (t) => {
  const root = process.cwd();
  const dir = await mkdtemp(join(tmpdir(), "vf-route-"));
  // The fixture adapter resolves .local relative to cwd. Never rotate a developer's link.
  process.chdir(dir);
  t.after(async () => {
    await (
      process as NodeJS.Process & {
        viewfolioDB?: Promise<import("@electric-sql/pglite").PGlite>;
      }
    ).viewfolioDB?.then((db) => db.close());
    process.chdir(root);
    await rm(dir, { recursive: true, force: true });
  });
  await mkdir(".local");
  await symlink(join(root, "supabase"), "supabase");
  const app = next({ dir: root, dev: false, hostname: "127.0.0.1" });
  await app.prepare();
  const server = createServer(app.getRequestHandler());
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    server.close();
    await app.close();
  });
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const port = address.port;
  await t.test(
    "founder-only pages, reads and writes reject missing, forged, expired and revoked sessions",
    () => founderChecks("http://127.0.0.1:" + port),
  );
  const active = generateToken();
  const store = {
    access_token_hash: hashToken(active),
    expires_at: new Date(Date.now() + 86400000).toISOString(),
    revoked_at: null,
  };
  const save = (fields: object) =>
    writeFile(".local/demo.json", JSON.stringify({ ...store, ...fields }));
  async function check(token: string, status: number) {
    const response = await fetch("http://127.0.0.1:" + port + "/c/" + token, {
      redirect: "manual",
    });
    assert.equal(response.status, status);
    assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
    assert.equal(response.headers.get("referrer-policy"), "no-referrer");
    for (const directive of ["private", "no-store"])
      assert.ok(response.headers.get("cache-control")?.includes(directive));
    const html = await response.text();
    assert.ok(html.includes('name="robots" content="noindex, nofollow"'));
    for (const forbidden of [
      "internal_source_note",
      "notification_email",
      "access_token_hash",
      hashToken(token),
      fixture.agency.notification_email,
      fixture.properties[0].internal_source_note,
    ])
      assert.ok(!html.includes(forbidden));
    for (const text of [
      fixture.buyer,
      ...fixture.properties.map((p) => p.title),
    ])
      assert.equal(html.includes(text), status === 200);
    if (status === 200) {
      assert.ok(
        html.includes(
          'property="og:title" content="Your personalised property shortlist | ' +
            fixture.agency.name +
            '"',
        ),
      );
      assert.equal(html.match(/<article/g)?.length, 6);
    }
  }
  await save({});
  await check(active, 200);
  await check(generateToken(), 404);
  await check("invalid", 404);
  await save({ expires_at: new Date(0).toISOString() });
  await check(active, 403);
  await save({ revoked_at: new Date().toISOString() });
  await check(active, 403);
  const replacement = generateToken();
  await save({ access_token_hash: hashToken(replacement) });
  await check(active, 404);
  await check(replacement, 200);

  // Two independently authorised collections share the fictional inventory.
  const second = { ...store, access_token_hash: hashToken(replacement) };
  const links = async (fields: object = {}) =>
    writeFile(
      ".local/demo.json",
      JSON.stringify([{ ...store, ...fields }, second]),
    );
  await links();
  async function preferences(token: string, status: number, body?: unknown) {
    const response = await fetch(
      "http://127.0.0.1:" + port + "/api/preferences/private",
      {
        method: body ? "POST" : "GET",
        headers: {
          authorization: "Bearer " + token,
          "content-type": "application/json",
        },
        body: JSON.stringify(body),
      },
    );
    assert.equal(response.status, status);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    const text = await response.text();
    for (const hidden of [
      token,
      hashToken(token),
      "internal_source_note",
      "notification_email",
      "access_token_hash",
    ])
      assert.ok(!text.includes(hidden));
    return JSON.parse(text) as import("../lib/preferences").Preferences & {
      receipt?: import("../lib/viewing").Receipt;
    };
  }
  const a = await preferences(active, 200);
  const b = await preferences(replacement, 200);
  assert.notEqual(a.scope, b.scope);
  const draft = {
    action: "draft",
    revision: 0,
    scope: a.scope,
    id: a.homes[0].id,
    choice: { status: "saved" },
  };
  await preferences(active, 404, { ...draft, id: b.homes[0].id });
  await preferences(active, 404, { ...draft, scope: b.scope });
  await preferences(active, 404, {
    action: "send",
    scope: b.scope,
    revision: 0,
  });
  await preferences(generateToken(), 404, draft);
  for (const choice of [
    { status: "saved", reason: "Other" },
    { status: "neutral", reason: "Other" },
    { status: "rejected", reason: "zzz" },
    { status: "rejected", reason: "Skip" },
    { status: "unknown" },
  ]) {
    await preferences(active, 400, { ...draft, choice });
  }
  const saved = await preferences(active, 200, draft);
  assert.equal(saved.sent, false);
  assert.equal(saved.homes[0].choice.status, "saved");
  await preferences(active, 409, draft);
  const send = { action: "send", revision: 1, scope: a.scope };
  const viewing = {
    kind: "video",
    selected: [draft.id],
    key: randomUUID(),
    undecided: true,
    arrival: null,
    departure: null,
    slots: [],
    note: "",
  };
  const request = { ...send, action: "request", viewing };
  for (const fields of [
    { expires_at: new Date(0).toISOString() },
    { revoked_at: new Date().toISOString() },
  ]) {
    await links(fields);
    await preferences(active, 403, {
      ...draft,
      revision: 1,
      choice: { status: "neutral" },
    });
    await preferences(active, 403, send);
    await preferences(active, 403, request);
    await preferences(active, 403);
    assert.deepEqual(await preferences(replacement, 200), b);
  }
  await links();
  assert.deepEqual(await preferences(active, 200), saved);
  await preferences(active, 404, { ...request, scope: b.scope });
  await preferences(active, 400, {
    ...request,
    viewing: { ...viewing, selected: [b.homes[0].id] },
  });
  await preferences(active, 400, {
    ...request,
    viewing: { ...viewing, selected: [a.homes[1].id] },
  });
  await preferences(active, 400, {
    ...request,
    viewing: { ...viewing, undecided: false },
  });
  await preferences(active, 400, {
    ...request,
    viewing: {
      ...viewing,
      undecided: false,
      arrival: "2027-03-15",
      departure: "2027-03-12",
      slots: [{ day: "2027-03-15", period: "morning" }],
    },
  });
  await preferences(active, 409, { ...request, revision: 0 });
  const [one, two] = await Promise.all([
    preferences(active, 200, request),
    preferences(active, 200, request),
  ]);
  assert.ok(one.receipt?.id);
  assert.equal(one.viewingStatus, "current");
  assert.equal((await preferences(replacement, 200)).viewingStatus, null);
  assert.equal(one.receipt.preview, undefined);
  assert.deepEqual(one.receipt, two.receipt);
  const sent = await preferences(active, 200, send);
  assert.ok(sent.sent);
  assert.deepEqual(await preferences(active, 200, send), sent);
  const skipped = await preferences(active, 200, {
    ...draft,
    revision: 1,
    choice: { status: "rejected" },
  });
  assert.deepEqual(skipped.homes[0].choice, {
    status: "rejected",
    reason: null,
  });
  assert.equal(skipped.sent, false);
  assert.equal(skipped.viewingStatus, "edited");
  await preferences(active, 200, { ...send, revision: 2 });
  const db = await (
    process as NodeJS.Process & {
      viewfolioDB: Promise<import("@electric-sql/pglite").PGlite>;
    }
  ).viewfolioDB;
  const history = await db.query(
    `select rp.feedback_status from request_properties rp join viewing_requests r on r.id=rp.viewing_request_id join collection_properties cp on cp.property_id=rp.property_id and cp.collection_id=rp.collection_id
    where rp.collection_id=$1 and cp.id=$2 and r.request_type='shortlist_only' order by r.created_at`,
    [a.scope, draft.id],
  );
  assert.deepEqual(history.rows, [
    { feedback_status: "saved" },
    { feedback_status: "rejected" },
  ]);
  await db.query("update collections set revoked_at=now() where id=$1", [
    a.scope,
  ]);
  await check(active, 403);
  await preferences(active, 403, send);
  await db.query("update collections set revoked_at=null where id=$1", [
    a.scope,
  ]);
  await db.exec("alter table feedback rename to offline_feedback");
  await preferences(active, 500);
  await db.exec("alter table offline_feedback rename to feedback");
  await writeFile(".local/demo.json", "broken");
  await preferences(active, 500);
  const broken = await fetch("http://127.0.0.1:" + port + "/c/" + active);
  assert.equal(broken.status, 500);
  assert.ok(!(await broken.text()).includes(dir));
  await links();
  assert.deepEqual(await preferences(replacement, 200), b);
  const otherId = b.homes[0].id;
  await preferences(replacement, 200, {
    ...draft,
    scope: b.scope,
    id: otherId,
  });
  const other = {
    ...request,
    scope: b.scope,
    viewing: { ...viewing, selected: [otherId] },
  };
  await db.exec("alter table request_properties rename to offline_snapshot");
  await preferences(replacement, 500, other);
  assert.equal(
    (
      await db.query("select id from viewing_requests where collection_id=$1", [
        b.scope,
      ])
    ).rows.length,
    0,
  );
  await db.exec("alter table offline_snapshot rename to request_properties");
  const three = await preferences(replacement, 200, other);
  assert.ok(three.receipt?.id);
  assert.notEqual(one.receipt.id, three.receipt.id);
  assert.deepEqual(
    (await preferences(replacement, 200, other)).receipt,
    three.receipt,
  );
  assert.deepEqual(
    (await preferences(active, 200, request)).receipt,
    one.receipt,
  );
  assert.equal(
    (
      await db.query(
        "select id from viewing_requests where collection_id=$1 and request_type='video'",
        [a.scope],
      )
    ).rows.length,
    1,
  );
  await save({ access_token_hash: hashToken(replacement) });
  await preferences(active, 404, { ...draft, revision: 2 });

  await t.test(
    "private links read the existing request and never prefill demo dates",
    async () => {
      const browser = await chromium.launch({
        executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",
      });
      try {
        const page = await browser.newPage({
          viewport: { width: 375, height: 740 },
        });
        page.setDefaultTimeout(6000);
        await page.goto("http://127.0.0.1:" + port + "/c/" + replacement);
        await page.getByText("Viewing requested", { exact: true }).waitFor();
        await page.reload();
        await page
          .getByRole("button", { name: "Request another viewing" })
          .click();
        const form = page.getByRole("dialog");
        for (const mode of ["Video", "In-person"]) {
          await form.getByText(mode, { exact: true }).click();
          assert.deepEqual(
            await form
              .locator('input[type="date"]')
              .evaluateAll((inputs) =>
                inputs.map((el) => (el as HTMLInputElement).value),
              ),
            ["", ""],
          );
        }
        await form.getByLabel("Dates undecided").check();
        await form.getByText("Send viewing request").click();
        await form.getByText("In-person viewing requested").waitFor();
        assert.doesNotMatch(
          await form.innerText(),
          /Fictional agent preview|James Wilson|confirmed/i,
        );
        await page.goBack();
        await page.getByText("Viewing requested", { exact: true }).waitFor();
      } finally {
        await browser.close();
      }
    },
  );
  await t.test(
    "founder workflow, protected media, isolated duplication, withdrawal and confirmed erasure",
    () => workspaceChecks("http://127.0.0.1:" + port, db),
  );
});
