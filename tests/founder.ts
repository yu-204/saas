import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { generateToken, hashToken } from "../lib/security/access";

export async function founderChecks(origin: string) {
  const headers = {
    "Content-Type": "application/json",
    "X-Viewfolio": "founder",
  };
  const login = (key: string) =>
    fetch(origin + "/api/session", {
      method: "POST",
      headers,
      body: JSON.stringify({ key }),
    });
  async function denied(cookie: string) {
    for (const [path, method] of [
      ["/admin", "GET"],
      ["/admin?view=summary", "GET"],
      ["/api/admin", "POST"],
      ["/api/admin/session", "GET"],
      ["/api/admin/session", "POST"],
    ]) {
      const r = await fetch(origin + path, {
        method,
        headers: { ...headers, cookie },
      });
      assert.equal(r.status, 401, path);
      assert.doesNotMatch(await r.text(), /Founder workspace/);
    }
  }
  const key = generateToken();
  assert.equal((await login(key)).status, 401);
  await writeFile(".local/founder.sha256", hashToken(key), { mode: 0o600 });
  await denied("");
  await denied("vf-founder=" + generateToken());
  assert.equal((await login(generateToken())).status, 401);
  async function signIn() {
    const r = await login(key);
    assert.equal(r.status, 200);
    const cookie = r.headers.get("set-cookie")!;
    assert.ok(cookie.includes("HttpOnly") && /SameSite=strict/i.test(cookie));
    return cookie.split(";")[0];
  }
  const cookie = await signIn();
  const page = await fetch(origin + "/admin", { headers: { cookie } });
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Founder workspace/);
  const url = origin + "/api/admin/session";
  assert.equal((await fetch(url, { headers: { cookie } })).status, 200);
  assert.equal(
    (await fetch(url, { method: "POST", headers: { cookie } })).status,
    403,
  );
  assert.equal(
    (
      await fetch(url, {
        method: "POST",
        headers: { cookie, ...headers, "sec-fetch-site": "cross-site" },
      })
    ).status,
    403,
  );
  assert.equal(
    (await fetch(url, { method: "POST", headers: { cookie, ...headers } }))
      .status,
    200,
  );
  await denied(cookie);
  const expired = await signIn();
  const state = (
    process as NodeJS.Process & {
      vfFounder: { sessions: Map<string, { expires: number }> };
    }
  ).vfFounder;
  state.sessions.get(hashToken(expired.split("=")[1]))!.expires =
    Date.now() - 1;
  await denied(expired);
  const rotated = await signIn();
  await writeFile(".local/founder.sha256", hashToken(generateToken()));
  await denied(rotated);
}
