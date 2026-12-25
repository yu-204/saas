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
    await page.waitForLoadState("networkidle");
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
