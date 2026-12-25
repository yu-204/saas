import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:http";
import { once } from "node:events";
import next from "next";
import { fixture } from "../lib/database/fixture";
import { generateToken, hashToken } from "../lib/security/access";

test("production private-link route enforces access, privacy headers and generic metadata", async (t) => {
  const root = process.cwd();
  const dir = await mkdtemp(join(tmpdir(), "vf-route-"));
  // The fixture adapter resolves .local relative to cwd. Never rotate a developer's link.
  process.chdir(dir);
  t.after(async () => {
    process.chdir(root);
    await rm(dir, { recursive: true, force: true });
  });
  await mkdir(".local");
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
  const active = generateToken();
  const store = {
    access_token_hash: hashToken(active),
    expires_at: new Date(Date.now() + 86400000).toISOString(),
    revoked_at: null,
  };
  const save = (fields: object) =>
    writeFile(".local/demo.json", JSON.stringify({ ...store, ...fields }));
  async function check(token: string, status: number) {
    const response = await fetch(
      "http://127.0.0.1:" + port + "/c/" + token,
      { redirect: "manual" },
    );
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
});
