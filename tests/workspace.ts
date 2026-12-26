import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { chromium } from "playwright-core";
import type { PGlite } from "@electric-sql/pglite";
import { generateToken, hashToken } from "../lib/security/access";
import type { Preferences } from "../lib/preferences";

export async function workspaceChecks(origin: string, db: PGlite) {
  const key = generateToken();
  await writeFile(".local/founder.sha256", hashToken(key));
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",
  });
  try {
    const admin = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    admin.setDefaultTimeout(6000);
    const errors: string[] = [];
    admin.on("pageerror", (e) => errors.push(e.name));
    await admin.goto(origin + "/login");
    await admin.getByLabel("Founder key").fill(key);
    await admin.getByText("Sign in", { exact: true }).click();
    await admin.getByText("Founder workspace", { exact: true }).waitFor();
    await admin.getByRole("link", { name: "+ New agency" }).click();
    await admin.getByLabel("Agency name").fill("Ochre Test Homes");
    await admin.getByLabel("Agent name").fill("Mina");
    await admin.getByLabel("Notification email").fill("mina@example.invalid");
    const bytes = await sharp({
      create: { width: 600, height: 400, channels: 3, background: "#b76a4e" },
    })
      .png()
      .toBuffer();
    await admin.getByLabel("Agency logo").setInputFiles({
      name: "mark.png",
      mimeType: "image/png",
      buffer: bytes,
    });
    await admin.getByLabel("Agent photo").setInputFiles({
      name: "portrait.png",
      mimeType: "image/png",
      buffer: bytes,
    });
    await admin.getByRole("button", { name: "Create agency" }).click();
    await admin.getByLabel("Buyer reference or first name").fill("River");
    await admin.getByLabel("Destination", { exact: true }).fill("Marrakech");
    const intro = "Holiday home · €180,000 · May 2027";
    await admin.getByLabel("Intro note").fill(intro);
    await admin.getByRole("button", { name: "Create collection" }).click();
    await admin.getByText("Add property", { exact: true }).click();
    const secret = "Private test source " + randomUUID();
    await admin.getByLabel("Property title").fill("Lemon courtyard");
    await admin.getByLabel("Approximate location").fill("Targa");
    await admin.getByLabel("Price").fill("150000");
    await admin.getByLabel("Bedrooms").fill("2");
    await admin.getByLabel("Bathrooms").fill("1");
    await admin.getByLabel("Floor area").fill("82");
    for (const [i, label] of ["Garden", "Terrace", "Pool"].entries())
      await admin.getByLabel("Key feature " + (i + 1)).fill(label);
    await admin.getByLabel("Description").fill("A fictional home.");
    await admin.getByLabel("Agent note").fill("West facing");
    await admin.getByLabel("Internal source note").fill(secret);
    await admin.getByLabel("Property photos").setInputFiles({
      name: "courtyard.png",
      mimeType: "image/png",
      buffer: bytes,
    });
    await admin.getByRole("button", { name: "Add home" }).click();
    await admin.getByText("Lemon courtyard", { exact: true }).waitFor();
    const query = new URL(admin.url()).searchParams;
    const agency = query.get("agency")!,
      collection = query.get("collection")!;
    const scope = { agency, collection };
    const cookie = (await admin.context().cookies()).find(
      (c) => c.name === "vf-founder",
    )!;
    const session = "vf-founder=" + cookie.value;
    const headers = { cookie: session, "x-viewfolio": "founder" };
    async function post(
      action: string,
      fields: Record<string, string | Blob>,
      status = 200,
      cookie = session,
    ) {
      const body = new FormData();
      body.set("action", action);
      for (const [k, v] of Object.entries(fields)) body.set(k, v);
      const response = await fetch(origin + "/api/admin", {
        method: "POST",
        headers: { ...headers, cookie },
        body,
      });
      assert.equal(response.status, status, action);
      return (await response.json()) as {
        link: string;
        collection: string;
        agency: string;
      };
    }
    await post("link", { ...scope, agency: randomUUID() }, 400);
    await post("publish", scope, 400);
    await post(
      "agency",
      {
        agency,
        name: "Bad",
        agent: "Mina",
        email: "test@example.invalid",
        language: "en",
        timezone: "Africa/Casablanca",
        accent: "#163D34",
        logo: new Blob(["<svg/>"], { type: "image/png" }),
      },
      400,
    );
    await admin.getByRole("button", { name: "Generate private link" }).click();
    const input = admin.getByLabel(/Private link · shown once/);
    const privateUrl = await input.inputValue();
    const bearer = privateUrl.split("/").pop()!;
    const auth = { authorization: "Bearer " + bearer };
    const {
      rows: [row],
    } = await db.query<{ access_token_hash: string }>(
      "select access_token_hash from collections where id=$1",
      [collection],
    );
    assert.equal(row.access_token_hash, hashToken(bearer));
    async function safePage(url: string) {
      const response = await fetch(url);
      assert.equal(response.status, 200);
      const html = await response.text();
      for (const value of [
        "Ochre Test Homes",
        "River",
        "Lemon courtyard",
        "Mina",
        "West facing",
        intro,
      ])
        assert.ok(html.includes(value), value);
      for (const value of [
        secret,
        "internal_source_note",
        "mina@example.invalid",
        "access_token_hash",
        "Solara Homes",
      ])
        assert.ok(!html.includes(value));
    }
    await safePage(privateUrl);
    const buyer = await browser.newPage({
      viewport: { width: 375, height: 760 },
    });
    buyer.setDefaultTimeout(6000);
    buyer.on("pageerror", (e) => errors.push(e.name));
    await buyer.goto(privateUrl);
    await buyer.getByText("Changes save automatically").waitFor();
    await buyer.getByRole("button", { name: "View Lemon courtyard" }).click();
    await buyer.getByRole("dialog").waitFor();
    await buyer.waitForFunction(
      () =>
        Array.from(document.images).length >= 3 &&
        Array.from(document.images)
          .filter((i) => i.getClientRects().length)
          .every((i) => i.naturalWidth > 0),
    );
    const {
      rows: [home],
    } = await db.query<{ id: string; image: string }>(
      "select cp.id,p.images[1] image from collection_properties cp join properties p on cp.property_id=p.id where cp.collection_id=$1",
      [collection],
    );
    assert.equal((await fetch(origin + home.image)).status, 404);
    assert.equal(
      (await fetch(origin + home.image, { headers: auth })).status,
      200,
    );
    const fields = {
      agency,
      collection,
      buyer: "Pine",
      destination: "Marrakech",
      language: "en",
      introduction: "",
    };
    const property = await post("duplicate", fields);
    const second = { agency, collection: property.collection };
    const other = await post("link", second);
    const otherAuth = {
      authorization: "Bearer " + other.link.split("/").pop(),
    };
    const api = origin + "/api/preferences/private";
    const prefs = async (headers = auth) =>
      (await (await fetch(api, { headers })).json()) as Preferences;
    const draft = await prefs();
    const write = async (body: object, status = 200) => {
      const res = await fetch(api, {
        headers: { ...auth, "content-type": "application/json" },
        method: "POST",
        body: JSON.stringify(body),
      });
      assert.equal(res.status, status);
      assert.ok(!(await res.text()).includes(secret));
    };
    const edit = {
      action: "draft",
      scope: collection,
      id: draft.homes[0].id,
      revision: 0,
      choice: { status: "saved" },
    };
    await write(edit);
    await write({ action: "send", scope: collection, revision: 1 });
    const request = {
      action: "request",
      scope: collection,
      revision: 1,
      viewing: {
        key: randomUUID(),
        kind: "in_person",
        selected: [edit.id],
        arrival: "2027-03-12",
        departure: "2027-03-15",
        undecided: false,
        slots: [{ day: "2027-03-12", period: "morning" }],
        note: "Quiet visit",
      },
    };
    await write(request);
    await write({
      ...edit,
      revision: 1,
      choice: { status: "rejected", reason: "Too small" },
    });
    await write({ action: "send", scope: collection, revision: 2 });
    const summary =
      origin +
      "/admin?agency=" +
      agency +
      "&collection=" +
      collection +
      "&view=summary";
    assert.equal((await fetch(summary)).status, 401);
    const checkHistory = async () => {
      const res = await fetch(summary, { headers });
      assert.equal(res.status, 200);
      const html = await res.text();
      for (const label of [
        "Lemon courtyard",
        "Quiet visit",
        "2027-03-12",
        "morning",
        "Too small",
        "In-person viewing requested",
      ])
        assert.ok(html.includes(label), label);
    };
    await checkHistory();
    const after = await post("duplicate", { ...fields, buyer: "Maple" });
    const copied = await post("link", { agency, collection: after.collection });
    const fresh = await prefs({
      authorization: "Bearer " + copied.link.split("/").pop(),
    });
    assert.equal(fresh.revision, 0);
    assert.equal(fresh.sent, false);
    assert.equal(fresh.viewingStatus, null);
    assert.equal(fresh.homes.length, 1);
    assert.notEqual(fresh.homes[0].id, edit.id);
    assert.equal(fresh.homes[0].choice.status, "neutral");
    await post("withdraw", { ...second, membership: home.id }, 400);
    await post("publish", { ...scope, fictional: "yes" });
    await safePage(origin + "/demo");
    const visitor = await fetch(origin + "/api/preferences/demo");
    const visitorId = (await visitor.json()).scope;
    assert.notEqual(visitorId, collection);
    assert.equal((await fetch(origin + home.image)).status, 200);
    await post("withdraw", { ...scope, membership: home.id });
    assert.equal((await prefs()).homes.length, 0);
    assert.equal((await prefs(otherAuth)).homes.length, 1);
    assert.ok(
      !(await (await fetch(privateUrl)).text()).includes("Lemon courtyard"),
    );
    assert.ok(
      !(await (await fetch(origin + "/demo")).text()).includes(
        "Lemon courtyard",
      ),
    );
    await write({ ...edit, revision: (await prefs()).revision }, 404);
    await checkHistory();
    await post("revoke", scope);
    assert.equal((await fetch(privateUrl)).status, 403);
    await write(request, 403);
    await post("erase", { ...scope, confirmation: "ERASE River" }, 401, "");
    await post("erase", { ...scope, confirmation: "ERASE Pine" }, 400);
    await checkHistory();
    await admin.goto(
      origin + "/admin?agency=" + agency + "&collection=" + collection,
    );
    await admin.getByText("Erase collection", { exact: true }).click();
    await admin.locator('[name="confirmation"]').fill("ERASE River");
    admin.once("dialog", (dlg) => dlg.dismiss());
    await admin.getByText("Permanently erase").click();
    await checkHistory();
    admin.once("dialog", (dlg) => dlg.accept());
    await admin.getByText("Permanently erase").click();
    await admin.waitForURL(origin + "/admin?agency=" + agency);
    for (const table of [
      "collections",
      "collection_properties",
      "viewing_requests",
      "request_properties",
    ]) {
      const result = await db.query(
        "select from " +
          table +
          " where " +
          (table === "collections" ? "id" : "collection_id") +
          "=any($1::uuid[])",
        [[collection, visitorId]],
      );
      assert.equal(result.rows.length, 0, table);
    }
    assert.equal(
      (
        await db.query("select from feedback where collection_property_id=$1", [
          edit.id,
        ])
      ).rows.length,
      0,
    );
    assert.equal((await fetch(privateUrl)).status, 404);
    assert.equal((await prefs(otherAuth)).homes.length, 1);
    await admin.getByRole("button", { name: "Sign out" }).click();
    await admin.waitForURL(origin + "/login");
    assert.equal((await fetch(summary, { headers })).status, 401);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
