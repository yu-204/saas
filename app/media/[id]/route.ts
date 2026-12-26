import { database } from "@/lib/database/postgres";
import { founder, privateHeaders } from "@/lib/security/founder";
import { hashToken } from "@/lib/security/access";
import { z } from "zod";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const fail = (status: number) =>
    new Response(null, { status, headers: privateHeaders });
  if (!z.uuid().safeParse(id).success) return fail(404);
  const token = req.headers
    .get("authorization")
    ?.match(/^Bearer ([\w-]{43})$/)?.[1];
  const admin = await founder();
  const small = new URL(req.url).searchParams.has("small");
  try {
    const db = await database();
    const {
      rows: [image],
    } = await db.query<{ data: Uint8Array }>(
      `
 select case when $2 then i.small else i.pixels end as data from agency_images i
 where i.id=$1 and ($3 or exists (
 select 1 from collections c join agencies a on c.agency_id=a.id
 where c.agency_id=i.agency_id and c.managed and
 (c.published or (c.access_token_hash=$4 and c.revoked_at is null and c.expires_at>clock_timestamp()))
 and ($5 in (a.logo_url,a.agent_photo_url) or exists (
 select 1 from collection_properties cp join properties p on p.id=cp.property_id
 where cp.collection_id=c.id and cp.withdrawn_at is null and $5=any(p.images)
 ))))`,
      [id, small, !!admin, token ? hashToken(token) : null, "/media/" + id],
    );
    if (!image) return fail(404);
    return new Response(new Uint8Array(image.data), {
      headers: {
        ...privateHeaders,
        "Content-Type": "image/webp",
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "same-origin",
      },
    });
  } catch {
    console.error("Image storage unavailable");
    return fail(500);
  }
}
