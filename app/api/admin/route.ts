import { NextResponse } from "next/server";
import {
  founder,
  localWrite,
  privateHeaders,
  denied,
} from "@/lib/security/founder";
import { parseAdmin, InputError } from "@/lib/security/admin-input";
import { InvalidImage } from "@/lib/security/images";
import { manage } from "@/lib/database/manage";

const fail = (error: string, status = 400) =>
  NextResponse.json({ error }, { status, headers: privateHeaders });
export async function POST(req: Request) {
  const session = await founder();
  if (!session) return denied();
  if (!localWrite(req)) return denied(403);
  const size = Number(req.headers.get("content-length"));
  if (!Number.isSafeInteger(size) || size < 1 || size > 16 * 1024 * 1024)
    return fail("Use a form of up to 16 MB.", 413);
  if (!req.headers.get("content-type")?.startsWith("multipart/form-data;"))
    return fail("Invalid form.", 415);
  const data = await req.formData().catch(() => null);
  if (!data) return fail("Invalid form.");
  try {
    const result = await manage(parseAdmin(data), session);
    return NextResponse.json(result, { headers: privateHeaders });
  } catch (e) {
    if (e instanceof InputError) return fail(e.message);
    if (e instanceof InvalidImage)
      return fail(
        "Upload a valid still JPEG, PNG or WebP up to 5 MB and 20 megapixels.",
      );
    console.error("Founder operation failed");
    return fail("Could not save changes.", 500);
  }
}
