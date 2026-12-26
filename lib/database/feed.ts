import "server-only";
import type { Transaction } from "@electric-sql/pglite";
import type { BuyerCollection } from "../security/buyer";
import { buyerTheme } from "../security/theme";

export async function published(tx: Transaction) {
  return (
    await tx.query<{ id: string }>(
      "select id from collections where published and managed for share",
    )
  ).rows[0]?.id;
}

// Copy only active memberships. Each visitor owns separate feedback, requests and credentials.
export async function visitor(
  tx: Transaction,
  source: string,
  hash: string,
  cliExpiry?: string,
) {
  const {
    rows: [state],
  } = await tx.query<{ scope: string; revision: number; active: boolean }>(
    `
 insert into collections(agency_id,buyer_reference,destination_label,language,introduction,access_token_hash,expires_at,is_demo,demo_source_id)
 select agency_id,buyer_reference,destination_label,language,introduction,$2,coalesce($3::timestamptz,now()+interval '14 days'),$3 is null,case when $3 is null then id end
 from collections where id=$1 and published returning id scope,revision,true as active`,
    [source, hash, cliExpiry ?? null],
  );
  await copyHomes(tx, source, state.scope);
  return state;
}
export async function copyHomes(
  tx: Transaction,
  source: string,
  target: string,
) {
  await tx.query(
    `insert into collection_properties(agency_id,collection_id,property_id,sort_order,agent_note)
 select agency_id,$2,property_id,sort_order,agent_note from collection_properties
 where collection_id=$1 and withdrawn_at is null`,
    [source, target],
  );
}

type Header = {
  name: string;
  logo_url: string | null;
  agent_photo_url: string | null;
  brand_colour: string | null;
  background_colour: string;
  heading_font: string;
  agent_name: string;
  timezone: string;
  buyer_reference: string;
  destination_label: string;
  language: string;
  introduction: string | null;
};
type Home = {
  id: string;
  title: string;
  approx_location: string;
  price: number;
  currency: string;
  bedrooms: number;
  bathrooms: number;
  floor_area_sqm: number;
  features: string[];
  description: string;
  agent_note: string | null;
  images: string[];
};
// No private columns in these queries or in the React server payload.
export async function feed(
  tx: Transaction,
  scope: string,
): Promise<BuyerCollection> {
  const {
    rows: [a],
  } = await tx.query<Header>(
    `select a.name,a.logo_url,a.agent_photo_url,a.brand_colour,a.background_colour,a.heading_font,a.agent_name,a.timezone,
 c.buyer_reference,c.destination_label,c.language,c.introduction
 from collections c join agencies a on a.id=c.agency_id where c.id=$1`,
    [scope],
  );
  const { rows } = await tx.query<Home>(
    `select p.id,p.title,p.approx_location,p.price::float8 price,p.currency,p.bedrooms,p.bathrooms,p.floor_area_sqm,p.features,p.description,cp.agent_note,p.images
 from collection_properties cp join properties p on p.id=cp.property_id and p.agency_id=cp.agency_id
 where cp.collection_id=$1 and cp.withdrawn_at is null order by cp.sort_order`,
    [scope],
  );
  return {
    agency: a.name,
    theme: buyerTheme(a),
    agent: a.agent_name,
    agentPhoto: a.agent_photo_url,
    timezone: a.timezone,
    buyer: a.buyer_reference,
    destination: a.destination_label,
    language: a.language,
    introduction: a.introduction ?? "",
    properties: rows.map((p) => ({
      propertyId: p.id,
      title: p.title,
      location: p.approx_location,
      price: p.price,
      currency: p.currency,
      bedrooms: p.bedrooms,
      bathrooms: p.bathrooms,
      area: p.floor_area_sqm,
      features: p.features,
      description: p.description,
      agentNote: p.agent_note ?? undefined,
      images: p.images.map((src, i) => ({
        src,
        alt: p.title + " · Photo " + (i + 1),
      })),
    })),
  };
}
