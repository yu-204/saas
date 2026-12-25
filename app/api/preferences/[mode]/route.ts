import { NextRequest, NextResponse } from "next/server";
import { preferences } from "@/lib/database/preferences";
import { hashToken } from "@/lib/security/access";

const headers = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
};
const cookie = "vf-demo";
const counters = new Map<string, { until: number; count: number }>();
function limited(key: string, max: number) {
  const now = Date.now();
  for (const [id, bucket] of counters)
    if (bucket.until <= now) counters.delete(id);
  const bucket = counters.get(key) ?? { until: now + 60000, count: 0 };
  counters.set(key, bucket);
  return ++bucket.count > max;
}
const fail = (status: number) =>
  NextResponse.json({ error: "Preferences unavailable" }, { status, headers });
async function handle(
  request: NextRequest,
  { params }: { params: Promise<{ mode: string }> },
) {
  const { mode } = await params;
  if (mode !== "demo" && mode !== "private") return fail(404);
  const demo = mode === "demo";
  const token = demo
    ? request.cookies.get(cookie)?.value
    : request.headers.get("authorization")?.match(/^Bearer ([\w-]{43})$/)?.[1];
  if (!demo && !token) return fail(404);
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (limited("ip:" + ip, 300)) return fail(429);
  let body: unknown;
  if (request.method === "POST") {
    if (!token) return fail(403);
    if (limited(hashToken(token), 90)) return fail(429);
    if (request.headers.get("sec-fetch-site") === "cross-site")
      return fail(403);
    if (
      request.headers.get("content-type")?.split(";")[0] !== "application/json"
    )
      return fail(415);
    const text = await request.text();
    if (text.length > 8192) return fail(413);
    try {
      body = JSON.parse(text);
    } catch {
      return fail(400);
    }
  }
  try {
    const result = await preferences(demo, token ?? "", body);
    if (!result.data) return fail(result.status);
    const response = NextResponse.json(result.data, { headers });
    if (result.cookie)
      response.cookies.set(cookie, result.cookie, {
        httpOnly: true,
        sameSite: "lax",
        secure: request.nextUrl.protocol === "https:",
        path: "/api/preferences/demo",
        maxAge: 14 * 86400,
      });
    return response;
  } catch {
    console.error("Local preference storage failed");
    return fail(500);
  }
}
export { handle as GET, handle as POST };
