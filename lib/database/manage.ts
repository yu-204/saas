import "server-only";
import type { Transaction } from "@electric-sql/pglite";
import { database } from "./postgres";
import { copyHomes } from "./feed";
import { hashToken, generateToken } from "../security/access";
import { founder } from "../security/founder";
import { InputError, type AdminInput } from "../security/admin-input";
import { sanitizeImage } from "../security/images";

type Result = { agency?: string; collection?: string; link?: string };
type ImageData = Awaited<ReturnType<typeof sanitizeImage>>;
type Scoped = Extract<AdminInput, { collection: string }>;
async function storeImage(tx: Transaction, agency: string, image?: ImageData) {
  if (!image) return null;
  const {
    rows: [row],
  } = await tx.query<{ id: string }>(
    "insert into agency_images(agency_id,pixels,small) values($1,$2,$3) returning id",
    [agency, image.pixels, image.small],
  );
  return "/media/" + row.id;
}
async function cleanup(tx: Transaction, agency: string) {
  await tx.query(
    `delete from agency_images i where i.agency_id=$1
 and not exists(select 1 from agencies a where a.id=$1 and '/media/'||i.id in (a.logo_url,a.agent_photo_url))
 and not exists(select 1 from properties p where p.agency_id=$1 and '/media/'||i.id=any(p.images))`,
    [agency],
  );
}
async function lockCollection(tx: Transaction, input: Scoped) {
  const {
    rows: [row],
  } = await tx.query<{
    buyer_reference: string;
    published: boolean;
    expired: boolean;
  }>(
    `
 select buyer_reference,published,expires_at<=now() expired from collections
 where id=$1 and agency_id=$2 and managed for update`,
    [input.collection, input.agency],
  );
  if (!row) throw new InputError("Collection unavailable.");
  return row;
}
async function addHome(
  tx: Transaction,
  input: Extract<AdminInput, { action: "property" }>,
  images: ImageData[],
) {
  const { agency, collection } = input;
  const {
    rows: [slot],
  } = await tx.query<{ position: number }>(
    `select n as position from generate_series(1,15) n where not exists(
 select 1 from collection_properties where collection_id=$1 and sort_order=n and withdrawn_at is null) order by n limit 1`,
    [collection],
  );
  if (!slot)
    throw new InputError("Withdraw a home before adding more than 15.");
  const paths = [];
  for (const image of images) paths.push(await storeImage(tx, agency, image));
  await tx.query(
    `with home as (
 insert into properties(agency_id,title,approx_location,price,currency,bedrooms,bathrooms,floor_area_sqm,features,description,internal_source_note,images)
 values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning id)
 insert into collection_properties(agency_id,collection_id,property_id,sort_order,agent_note)
 select c.agency_id,c.id,home.id,$14,$15 from collections c cross join home
 where c.agency_id=$1 and (c.id=$13 or c.demo_source_id=$13)`,
    [
      agency,
      input.title,
      input.location,
      input.price,
      input.currency,
      input.bedrooms,
      input.bathrooms,
      input.area,
      input.features,
      input.description,
      input.internal || null,
      paths,
      collection,
      slot.position,
      input.note || null,
    ],
  );
}
async function erase(tx: Transaction, agency: string, collection: string) {
  const children = await tx.query<{ id: string }>(
    "select id from collections where demo_source_id=$1 and agency_id=$2 for update",
    [collection, agency],
  );
  const homes = await tx.query<{ property_id: string }>(
    "select property_id from collection_properties where collection_id=$1 and agency_id=$2",
    [collection, agency],
  );
  for (const child of children.rows)
    await tx.query("select erase_collection($1)", [child.id]);
  await tx.query("select erase_collection($1)", [collection]);
  await tx.query(
    `delete from properties p where p.agency_id=$1 and p.id=any($2::uuid[])
 and not exists(select from collection_properties cp where cp.property_id=p.id)`,
    [agency, homes.rows.map((r) => r.property_id)],
  );
  await cleanup(tx, agency);
}
export async function manage(
  input: AdminInput,
  session: string,
): Promise<Result> {
  // Decode outside the database lock. Recheck the session once inside it.
  const logo =
    input.action === "agency" && input.logo
      ? await sanitizeImage(input.logo)
      : undefined;
  const portrait =
    input.action === "agency" && input.portrait
      ? await sanitizeImage(input.portrait)
      : undefined;
  const images: ImageData[] = [];
  if (input.action === "property")
    for (const file of input.photos) images.push(await sanitizeImage(file));
  const db = await database();
  return db.transaction(async (tx) => {
    if ((await founder()) !== session) throw new InputError("Sign in again.");
    if (input.action === "agency") {
      const values = [
        input.name,
        input.agent,
        input.email,
        input.language,
        input.timezone,
        input.accent,
        input.background,
        input.font,
      ];
      const {
        rows: [row],
      } = input.agency
        ? await tx.query<{ id: string }>(
            `update agencies set name=$1,agent_name=$2,notification_email=$3,default_language=$4,timezone=$5,brand_colour=$6,background_colour=$7,heading_font=$8
 where id=$9 and managed returning id`,
            [...values, input.agency],
          )
        : await tx.query<{ id: string }>(
            `insert into agencies(name,agent_name,notification_email,default_language,timezone,brand_colour,background_colour,heading_font,managed)
 values($1,$2,$3,$4,$5,$6,$7,$8,true) returning id`,
            values,
          );
      if (!row) throw new InputError("Agency unavailable.");
      if (logo || portrait) {
        await tx.query(
          "update agencies set logo_url=coalesce($2,logo_url),agent_photo_url=coalesce($3,agent_photo_url) where id=$1",
          [
            row.id,
            await storeImage(tx, row.id, logo),
            await storeImage(tx, row.id, portrait),
          ],
        );
        await cleanup(tx, row.id);
      }
      return { agency: row.id };
    }
    const agency = input.agency;
    const existing =
      "collection" in input ? await lockCollection(tx, input) : null;
    if (input.action === "collection" || input.action === "duplicate") {
      const {
        rows: [c],
      } = await tx.query<{ id: string }>(
        `insert into collections(agency_id,buyer_reference,destination_label,language,introduction,access_token_hash,managed,expires_at,revoked_at)
 select id,$2,$3,$4,$5,$6,true,now()+interval '90 days',now() from agencies where id=$1 and managed returning id`,
        [
          agency,
          input.buyer,
          input.destination,
          input.language,
          input.introduction,
          hashToken(generateToken()),
        ],
      );
      if (!c) throw new InputError("Agency unavailable.");
      if (input.action === "duplicate")
        await copyHomes(tx, input.collection, c.id);
      return { agency, collection: c.id };
    }
    const collection = input.collection;
    const ids = [collection, agency];
    switch (input.action) {
      case "edit":
        await tx.query(
          "update collections set buyer_reference=$3,destination_label=$4,language=$5,introduction=$6 where agency_id=$2 and (id=$1 or demo_source_id=$1)",
          [
            ...ids,
            input.buyer,
            input.destination,
            input.language,
            input.introduction,
          ],
        );
        break;
      case "erase":
        if (input.confirmation !== "ERASE " + existing!.buyer_reference)
          throw new InputError(
            "Type the exact confirmation to erase this collection.",
          );
        await erase(tx, agency, collection);
        return { agency };
      case "property":
        await addHome(tx, input, images);
        break;
      case "withdraw": {
        const result = await tx.query(
          `update collection_properties cp set withdrawn_at=now()
 from collections c where c.id=cp.collection_id and c.agency_id=$2 and (c.id=$1 or c.demo_source_id=$1)
 and cp.withdrawn_at is null and cp.property_id=(select property_id from collection_properties
 where id=$3 and collection_id=$1 and agency_id=$2 and withdrawn_at is null) returning cp.id`,
          [...ids, input.membership],
        );
        if (!result.rows.length) throw new InputError("Home unavailable.");
        break;
      }
      case "publish":
        await tx.query(
          "update collections set published=false where published",
        );
        await tx.query(
          "update collections set published=true where id=$1 and agency_id=$2",
          ids,
        );
        break;
      case "link": {
        if (existing!.expired)
          throw new InputError("This collection has expired.");
        const token = generateToken();
        await tx.query(
          "update collections set access_token_hash=$3,revoked_at=null where id=$1 and agency_id=$2",
          [...ids, hashToken(token)],
        );
        return { agency, collection, link: "/c/" + token };
      }
      case "revoke":
        await tx.query(
          "update collections set revoked_at=now() where id=$1 and agency_id=$2",
          ids,
        );
        break;
    }
    if (input.action === "withdraw" || input.action === "property") {
      await tx.query(
        "update collections set revision=revision+1 where revision>0 and agency_id=$2 and (id=$1 or demo_source_id=$1)",
        ids,
      );
    }
    return { agency, collection };
  });
}
