import { type NextRequest } from "next/server";
import { localWrite, login, denied } from "@/lib/security/founder";
export async function POST(req: NextRequest) {
  if (!localWrite(req)) return denied(403);
  if (
    req.headers.get("content-type") !== "application/json" ||
    Number(req.headers.get("content-length")) > 512
  )
    return denied(400);
  const data = await req.json().catch(() => null);
  return login(data?.key, req.nextUrl.protocol === "https:");
}
