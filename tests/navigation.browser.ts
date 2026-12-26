import assert from "node:assert/strict";
import { test } from "node:test";
import { chromium } from "playwright-core";

const origin = process.env.TEST_ORIGIN ?? "http://127.0.0.1:3001";
test("Back restores the feed position and all close actions consume just one history entry", async (t) => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",
  });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 375, height: 760 } });
  page.setDefaultTimeout(4000);
  for (const method of ["browser", "button", "escape"]) {
    await page.goto(origin + "/");
    await page.getByRole("link", { name: /buyer demo/i }).click();
    await page.waitForLoadState("networkidle", { timeout: 15000 });
    const card = page.getByRole("button", { name: "View Parkside flat" });
    await card.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const y = await page.evaluate(() => scrollY);
    assert.ok(y > 0);
    await card.click();
    await page.waitForSelector("dialog[open]");
    if (method === "browser") await page.goBack();
    if (method === "button") await page.locator("dialog header button").click();
    if (method === "escape") await page.keyboard.press("Escape");
    await page.waitForSelector("dialog[open]", { state: "hidden" });
    assert.equal(page.url(), origin + "/demo");
    await page.waitForFunction((pos) => Math.abs(scrollY - pos) < 2, y);
    assert.ok(await card.evaluate((el) => document.activeElement === el));
    await page.goBack();
    await page.waitForURL(origin + "/");
  }
});

test("a buyer can edit, undo and explicitly submit a persistent draft", async (t) => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",
  });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 375, height: 760 } });
  page.setDefaultTimeout(5000);
  await page.goto(origin + "/demo");
  const first = page.locator("main article").first();
  const status = page.locator("footer [role=status]");
  const send = page.getByRole("button", { name: "Send my preferences" });
  async function click(name: string) {
    const saved = page.waitForResponse(
      (r) =>
        r.request().method() === "POST" &&
        r.url().includes("/api/preferences/"),
    );
    await first.getByRole("button", { name, exact: true }).click();
    assert.equal((await saved).status(), 200);
    await status.getByText("Draft saved").waitFor();
  }
  await click("Save");
  await page.reload();
  await first.getByText("Saved", { exact: true }).waitFor();
  await click("Saved");
  await click("Save");
  await first.getByText("Not for me").click();
  await click("Too small");
  await page.reload();
  await first.getByText("Too small").waitFor();
  await click("Undo");
  await first.getByText("Saved", { exact: true }).waitFor();
  await first.getByText("Not for me").click();
  await click("Skip");
  await page.reload();
  await first.getByText("Undo").waitFor();
  await click("Undo");
  await first.getByText("Not for me").click();
  await click("Wrong location");
  await page.reload();
  await first.getByText("Wrong location").waitFor();
  assert.equal(await status.innerText(), "Draft saved");
  await send.click();
  await status.getByText("Preferences sent").waitFor();
  await page.reload();
  await status.getByText("Preferences sent").waitFor();
  const other = await browser.newPage();
  await other.goto(origin + "/demo");
  await other.getByText("Changes save automatically").waitFor();
  assert.equal(await other.getByText("Wrong location").count(), 0);
});

async function demo(t: import("node:test").TestContext) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",
  });
  t.after(() => browser.close());
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(3500);
  await page.goto(origin + "/");
  await page.getByRole("link", { name: /buyer demo/i }).click();
  await page.getByText("Changes save automatically").waitFor();
  const button = (i: number) =>
    page.locator("article").nth(i).locator("button[aria-pressed]").first();
  const send = page.getByRole("button", { name: "Send my preferences" });
  return { page, button, send };
}
const api = "**/api/preferences/demo";

test("slow saves show instantly, preserve tap order and drain before Send", async (t) => {
  const { page, button, send } = await demo(t);
  const writes: string[] = [];
  const ids = (await page.request.get(origin + "/api/preferences/demo")).json();
  let release!: () => void;
  const first = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(api, async (route) => {
    const body = route.request().postDataJSON();
    writes.push(body.id ?? body.action);
    if (writes.length === 1) await first;
    await route.continue();
  });
  try {
    for (const i of [2, 0, 1]) {
      await button(i).click();
      assert.equal(await button(i).getAttribute("aria-pressed"), "true");
    }
    await send.click();
    assert.equal(writes.length, 1);
  } finally {
    release();
  }
  await page.getByText("Preferences sent").waitFor();
  const { homes } = await ids;
  assert.deepEqual(writes, [homes[2].id, homes[0].id, homes[1].id, "send"]);
  await page.unroute(api);
  await page.reload();
  await page.getByText("3 saved · 0 rejected").waitFor();
});

test("dropped save stays editable, cancels queued Send and retries without refresh", async (t) => {
  const { page, button, send } = await demo(t);
  let sends = 0;
  let drop!: () => void;
  const gate = new Promise<void>((resolve) => {
    drop = resolve;
  });
  let first = true;
  await page.route(api, async (route) => {
    if (route.request().method() === "POST") {
      if (route.request().postDataJSON().action === "send") sends++;
      if (first) {
        first = false;
        await gate;
        return route.abort("failed");
      }
    }
    await route.continue();
  });
  try {
    await button(0).click();
    await send.evaluate((el: HTMLButtonElement) => el.click());
  } finally {
    drop();
  }
  const retry = page.getByRole("button", { name: "Retry" });
  await retry.waitFor();
  assert.equal(await button(0).getAttribute("aria-pressed"), "true");
  await button(1).click();
  assert.equal(await button(1).getAttribute("aria-pressed"), "true");
  assert.ok(await send.isDisabled());
  assert.equal(sends, 0);
  await retry.click();
  await page.getByText("Draft saved").waitFor();
  assert.equal(sends, 0);
  await send.click();
  await page.getByText("Preferences sent").waitFor();
  assert.equal(sends, 1);
  await page.reload();
  await page.getByText("2 saved · 0 rejected").waitFor();
});

test("a real two-tab revision conflict preserves the other tab and replays this tap", async (t) => {
  const { page, button } = await demo(t);
  const other = await page.context().newPage();
  await other.goto(origin + "/demo");
  await other.getByText("Changes save automatically").waitFor();
  await other
    .getByRole("button", { name: "Save", exact: true })
    .first()
    .click();
  await other.getByText("Draft saved").waitFor();
  const conflict = page.waitForResponse((r) => r.status() === 409);
  await button(1).click();
  await conflict;
  await page.getByText("Draft saved").waitFor();
  await page.reload();
  await page.getByText("2 saved · 0 rejected").waitFor();
});

test("two synchronous Back taps only consume the property entry", async (t) => {
  const { page } = await demo(t);
  await page.getByRole("button", { name: "View Garden apartment" }).click();
  await page
    .locator("dialog header button")
    .evaluate((el: HTMLButtonElement) => {
      el.click();
      el.click();
    });
  await page.waitForSelector("dialog[open]", { state: "hidden" });
  await page.waitForLoadState("networkidle");
  assert.equal(page.url(), origin + "/demo");
  await page.goBack();
  await page.waitForURL(origin + "/");
});

test("keyboard focus follows the choice, its replacement and Undo", async (t) => {
  const { page, button } = await demo(t);
  const article = page.locator("article").first();
  await button(0).focus();
  await page.keyboard.press("Enter");
  await page.getByText("Draft saved").waitFor();
  assert.ok(await button(0).evaluate((el) => document.activeElement === el));
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await article.getByText("Too expensive").waitFor();
  await page.keyboard.press("Enter");
  await article.getByText("Undo").waitFor();
  assert.equal((await page.locator(":focus").innerText()).trim(), "Undo");
  await page.keyboard.press("Enter");
  await article.getByText("Saved", { exact: true }).waitFor();
  assert.ok(await button(0).evaluate((el) => document.activeElement === el));
});

test("a stale send asks for review instead of submitting unseen changes", async (t) => {
  const { page, button, send } = await demo(t);
  await button(0).click();
  await page.getByText("Draft saved").waitFor();
  const other = await page.context().newPage();
  await other.goto(origin + "/demo");
  await other.getByText("Draft saved").waitFor();
  await other
    .getByRole("button", { name: "Save", exact: true })
    .first()
    .click();
  await other.getByText("2 saved · 0 rejected").waitFor();
  await other.getByText("Draft saved").waitFor();
  await send.click();
  await page.getByText(/Review before sending/).waitFor();
  await page.getByText("2 saved · 0 rejected").waitFor();
  await send.click();
  await page.getByText("Preferences sent").waitFor();
});

test("Retry keeps later edits when submission itself drops", async (t) => {
  const { page, button, send } = await demo(t);
  await button(0).click();
  await page.getByText("Draft saved").waitFor();
  let drop!: () => void;
  const gate = new Promise<void>((resolve) => {
    drop = resolve;
  });
  await page.route(
    api,
    async (route) => {
      await gate;
      await route.abort("failed");
    },
    { times: 1 },
  );
  try {
    await send.click();
    await button(1).click();
  } finally {
    drop();
  }
  await page.getByRole("button", { name: "Retry" }).click();
  await page.getByText("Draft saved").waitFor();
  await page.reload();
  await page.getByText("2 saved · 0 rejected").waitFor();
  assert.ok(await send.isEnabled());
});

test("access denial stops editing even with unsaved changes", async (t) => {
  const { page, button, send } = await demo(t);
  await page.route(api, (route) => route.fulfill({ status: 403 }), {
    times: 1,
  });
  await button(0).click();
  await page.getByText(/Link inactive/).waitFor();
  await page.getByText("0 saved · 0 rejected").waitFor();
  assert.ok(await button(1).isDisabled());
  assert.ok(await send.isDisabled());
  assert.equal(await page.getByRole("button", { name: "Retry" }).count(), 0);
});

test("closing with three pending edits restores only draft choices and clears browser storage", async (t) => {
  const { page, button, send } = await demo(t);
  await page.route(api, async (route) => {
    await new Promise((r) => setTimeout(r, 600));
    await route.abort().catch(() => {});
  });
  for (const i of [0, 1, 2]) await button(i).click();
  await send.click();
  const pending = await page.evaluate(() =>
    Object.entries(localStorage).filter(([k]) => k.startsWith("vf:pending:")),
  );
  assert.equal(pending.length, 3);
  for (const [k, v] of pending) {
    assert.match(k, /^vf:pending:[a-f0-9-]{36}:[a-f0-9-]{36}$/);
    assert.deepEqual(JSON.parse(v).choice, { status: "saved" });
  }
  const context = page.context();
  await page.close();
  const next = await context.newPage();
  next.setDefaultTimeout(5000);
  await next.goto(origin + "/demo");
  await next.getByText("3 saved · 0 rejected").waitFor();
  await next.getByText("Draft saved").waitFor();
  assert.equal(
    await next.evaluate(
      () =>
        Object.keys(localStorage).filter((k) => k.startsWith("vf:pending:"))
          .length,
    ),
    0,
  );
  await next.reload();
  await next.getByText("3 saved · 0 rejected").waitFor();
  await next.getByText("Draft saved").waitFor();
});

test("in-person request shows only selected homes, local slots and fictional reasons after durable retry", async (t) => {
  const { page, button } = await demo(t);
  await button(0).click();
  await button(1).click();
  const rejected = page.locator("article").nth(2);
  await rejected.getByText("Not for me").click();
  await rejected.getByText("Too small").click();
  await page.getByText("Draft saved").waitFor();
  await page.setViewportSize({ width: 320, height: 640 });
  await page.getByRole("button", { name: "Request a viewing" }).click();
  const modal = page.getByRole("dialog");
  await modal.getByText("In-person", { exact: true }).click();
  await modal.getByText(/Palm court apartment/).click();
  await modal.getByLabel("Arrival").fill("2027-03-12");
  await modal.getByLabel("Departure").fill("2027-03-15");
  await modal.getByLabel("morning").first().check();
  await modal.getByLabel("afternoon").last().check();
  await modal.locator("textarea").fill("A quiet room please");
  const fit = async () => {
    for (const width of [320, 375, 430, 1280, 1920]) {
      await page.setViewportSize({ width, height: 760 });
      assert.ok(
        await modal.evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth &&
            document.documentElement.scrollWidth <= innerWidth,
        ),
        "overflow " + width,
      );
    }
  };
  await fit();
  await page.setViewportSize({ width: 320, height: 640 });
  const receipts: string[] = [];
  await page.route(api, async (route) => {
    const response = await route.fetch();
    receipts.push((await response.json()).receipt.id);
    if (receipts.length === 1) await route.abort();
    else await route.fulfill({ response });
  });
  await modal.getByText("Send viewing request").click();
  await modal.getByText("Retry request").waitFor();
  assert.equal(await modal.getByText("Fictional agent preview").count(), 0);
  await modal.getByText("Retry request").click();
  await modal.getByText("In-person viewing requested").waitFor();
  assert.equal(receipts.length, 2);
  assert.equal(receipts[0], receipts[1]);
  const content = await modal.innerText();
  for (const expected of [
    "James Wilson · Marrakech viewing trip · 12–15 March 2027",
    "Terrace apartment",
    "Garden apartment · Too small",
    "12 Mar 2027 · morning",
    "15 Mar 2027 · afternoon",
    "A quiet room please",
  ])
    assert.ok(content.includes(expected), content);
  assert.doesNotMatch(content, /confirmed|Palm court apartment/i);
  assert.equal(await modal.locator("a").count(), 0);
  await fit();
  await modal.getByText("Back to homes").click();
  await modal.waitFor({ state: "hidden" });
});

test("video viewing with dates undecided requests a time without booking it", async (t) => {
  const { page, button } = await demo(t);
  await button(0).click();
  await page.getByText("Draft saved").waitFor();
  await page.getByRole("button", { name: "Request a viewing" }).click();
  const modal = page.getByRole("dialog");
  await modal.getByLabel("Dates undecided").check();
  await modal.getByText("Send viewing request").click();
  await modal.getByText("Video viewing requested").waitFor();
  await modal.getByText("Dates undecided").waitFor();
  await modal.getByText("Fictional agent preview").waitFor();
  assert.doesNotMatch(await modal.locator("h3").innerText(), /March|2027/);
  assert.doesNotMatch(await modal.innerText(), /confirmed/i);
});

test("a stale viewing form waits for review and preserves availability", async (t) => {
  const { page, button } = await demo(t);
  await button(0).click();
  await page.getByText("Draft saved").waitFor();
  await page.getByRole("button", { name: "Request a viewing" }).click();
  const modal = page.getByRole("dialog");
  await modal.getByLabel("Dates undecided").check();
  const other = await page.context().newPage();
  await other.goto(origin + "/demo");
  await other.getByText("Draft saved").waitFor();
  await other
    .getByRole("button", { name: "Save", exact: true })
    .first()
    .click();
  await other.getByText("2 saved · 0 rejected").waitFor();
  await other.getByText("Draft saved").waitFor();
  await modal.getByText("Send viewing request").click();
  await modal.getByText(/Your saved homes changed/).waitFor();
  assert.ok(await modal.getByLabel("Dates undecided").isChecked());
  await modal.getByText(/Palm court apartment/).click();
  await modal.getByText("Send viewing request").click();
  await modal.getByText("Video viewing requested").waitFor();
  await modal.getByText(/Palm court apartment/).waitFor();
});

async function viewingForm(t: import("node:test").TestContext) {
  const { page, button } = await demo(t);
  await button(0).click();
  await page.getByText("Draft saved").waitFor();
  await page.setViewportSize({ width: 375, height: 740 });
  await page.evaluate(() => scrollTo(0, 720));
  const y = await page.evaluate(() => scrollY);
  assert.ok(y > 0);
  const open = page.getByRole("button", { name: "Request a viewing" });
  await open.click();
  const modal = page.getByRole("dialog");
  await modal.waitFor();
  async function inFeed() {
    await modal.waitFor({ state: "hidden" });
    assert.equal(page.url(), origin + "/demo");
    await page.waitForFunction((pos) => Math.abs(scrollY - pos) < 2, y);
  }
  return { page, modal, open, inFeed };
}

test("viewing form Back, X, Escape and repeated close preserve the feed and edits", async (t) => {
  const { page, modal, open, inFeed } = await viewingForm(t);
  await modal.getByText("In-person", { exact: true }).click();
  await modal.getByLabel("Arrival").fill("2027-05-01");
  await modal.getByLabel("Departure").fill("2027-05-02");
  await modal.getByLabel("morning").first().check();
  await modal.locator("textarea").fill("Quiet street");
  const x = modal.getByRole("button", { name: "Close viewing" });
  for (const method of ["back", "x", "escape", "double", "browserDouble"]) {
    if (method === "back") await page.goBack();
    if (method === "x") await x.click();
    if (method === "escape") await page.keyboard.press("Escape");
    if (method === "double")
      await x.evaluate((el: HTMLButtonElement) => {
        el.click();
        el.click();
      });
    if (method === "browserDouble")
      await page.evaluate(() => {
        history.back();
        history.back();
      });
    await inFeed();
    await open.click();
    assert.equal(await modal.getByLabel("Arrival").inputValue(), "2027-05-01");
    assert.ok(await modal.getByLabel("morning").first().isChecked());
    assert.equal(await modal.locator("textarea").inputValue(), "Quiet street");
  }
  await modal.getByText("Send viewing request").click();
  await modal.getByText("In-person viewing requested").waitFor();
  assert.match(await modal.locator("h3").innerText(), /1–2 May 2027/);
  await page.goBack();
  await inFeed();
  await page.getByText("Viewing requested", { exact: true }).waitFor();
  await page.goBack();
  await page.waitForURL(origin + "/");
});

test("refresh with a viewing form open returns to the feed without an orphan history entry", async (t) => {
  const { page, modal, open, inFeed } = await viewingForm(t);
  await modal.locator("textarea").fill("Unsent");
  await page.reload();
  await page.waitForFunction(() => !history.state?.viewingOpen);
  await page.getByText("Draft saved").waitFor();
  await inFeed();
  await open.click();
  await modal.waitFor();
  await page.keyboard.press("Escape");
  await inFeed();
  await page.goBack();
  await page.waitForURL(origin + "/");
});

test("Back during a save leaves one durable request and another requires explicit action", async (t) => {
  const { page, modal, inFeed } = await viewingForm(t);
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  let writes = 0;
  await page.route(api, async (route) => {
    if (route.request().method() === "POST") {
      writes++;
      await hold;
    }
    await route.continue();
  });
  await modal.getByLabel("Dates undecided").check();
  await modal.getByText("Send viewing request").click();
  try {
    await modal.getByText("Saving request…").waitFor();
    await page.goBack();
    await inFeed();
    await page.getByText("Saving viewing request…").waitFor();
  } finally {
    release();
  }
  const status = page.locator("footer [role=status]");
  await status.getByText("Viewing requested").waitFor();
  assert.equal(await modal.count(), 0);
  await page.reload();
  await status.getByText("Viewing requested").waitFor();
  assert.equal(await page.getByText("Send my preferences").count(), 0);
  await page.getByRole("button", { name: "Request another viewing" }).click();
  assert.equal(writes, 1);
  assert.equal(await modal.getByLabel("Dates undecided").isChecked(), false);
  await modal.getByLabel("morning").first().check();
  await modal.getByText("Send viewing request").click();
  await modal.getByText("Video viewing requested").waitFor();
  assert.equal(writes, 2);
  await modal.getByText("Back to homes").evaluate((el: HTMLButtonElement) => {
    el.click();
    el.click();
  });
  await inFeed();
  await page.goBack();
  await page.waitForURL(origin + "/");
});

test("lost reply keeps the request key and receipt across close and reopen", async (t) => {
  const { page, modal, inFeed } = await viewingForm(t);
  assert.equal(
    await modal.getByLabel("First available date").inputValue(),
    "2027-03-12",
  );
  assert.equal(
    await modal.getByLabel("Last available date").inputValue(),
    "2027-03-15",
  );
  const attempts: { id: string; key: string }[] = [];
  await page.route(api, async (route) => {
    const response = await route.fetch();
    attempts.push({
      id: (await response.json()).receipt.id,
      key: route.request().postDataJSON().viewing.key,
    });
    if (attempts.length === 1) await route.abort();
    else await route.fulfill({ response });
  });
  await modal.getByLabel("afternoon").first().check();
  await modal.locator("textarea").fill("Garden tour");
  await modal.getByText("Send viewing request").click();
  await modal.getByText("Retry request").waitFor();
  await page.goBack();
  await inFeed();
  await page.getByRole("button", { name: "Reopen request" }).click();
  assert.equal(await modal.locator("textarea").inputValue(), "Garden tour");
  await modal.getByText("Retry request").click();
  await modal.getByText("Video viewing requested").waitFor();
  assert.equal(attempts.length, 2);
  assert.deepEqual(attempts[0], attempts[1]);
  await modal.getByText("Back to homes").click();
  await inFeed();
});
