import "server-only";
import { readFileSync } from "node:fs";
import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { unauthorized } from "next/navigation";
import { NextResponse } from "next/server";
import { generateToken, hashToken } from "./access";

type Session = { expires: number; owner: string };
const host = process as NodeJS.Process & {
  vfFounder?: { sessions: Map<string, Session>; failures: number[] };
};
const state = (host.vfFounder ??= {
  sessions: new Map<string, Session>(),
  failures: [],
});
const name = "vf-founder";
const lifetime = 8 * 3600;
function owner() {
  try {
    const value = readFileSync(".local/founder.sha256", "utf8").trim();
    if (/^[a-f0-9]{64}$/.test(value)) return value;
  } catch {
    /* Missing or inaccessible configuration denies access. */
  }
  return null;
}
export const privateHeaders = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
};
export const denied = (status = 401) =>
  NextResponse.json(
    { error: "Access denied" },
    { status, headers: privateHeaders },
  );
// All writes require a same-origin fetch. Cross-site forms cannot supply the header.
export function localWrite(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  return (
    req.headers.get("x-viewfolio") === "founder" &&
    (!site || site === "same-origin")
  );
}
export async function founder() {
  const token = (await cookies()).get(name)?.value;
  if (!token || !/^[\w-]{43}$/.test(token)) return null;
  const id = hashToken(token);
  const record = state.sessions.get(id);
  if (!record || record.expires <= Date.now() || record.owner !== owner()) {
    state.sessions.delete(id);
    return null;
  }
  return id;
}
export async function requireFounder() {
  const id = await founder();
  if (!id) unauthorized();
  return id;
}
export function login(key: unknown, secure: boolean) {
  const now = Date.now();
  state.failures = state.failures.filter((time) => time > now - 60000);
  if (state.failures.length >= 10) return denied(429);
  const digest = owner();
  if (
    !digest ||
    typeof key !== "string" ||
    !/^[\w-]{43}$/.test(key) ||
    !timingSafeEqual(Buffer.from(hashToken(key)), Buffer.from(digest))
  ) {
    state.failures.push(now);
    return denied();
  }
  for (const [id, s] of state.sessions)
    if (s.expires <= now || s.owner !== digest) state.sessions.delete(id);
  const token = generateToken();
  state.sessions.set(hashToken(token), {
    owner: digest,
    expires: now + lifetime * 1000,
  });
  const result = NextResponse.json({ ok: true }, { headers: privateHeaders });
  result.cookies.set(name, token, {
    httpOnly: true,
    secure,
    sameSite: "strict",
    maxAge: lifetime,
    path: "/",
  });
  return result;
}
export function logout(id: string) {
  state.sessions.delete(id);
  const result = NextResponse.json({ ok: true }, { headers: privateHeaders });
  result.cookies.delete(name);
  return result;
}
