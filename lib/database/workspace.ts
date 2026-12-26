import "server-only";
import { z } from "zod";
import { notFound } from "next/navigation";
import { requireFounder } from "../security/founder";
import { database } from "./postgres";
import type { Viewing } from "../viewing";

export type Agency = {
  id: string;
  name: string;
  agent_name: string;
  logo_url: string | null;
  agent_photo_url: string | null;
  brand_colour: string;
  background_colour: string;
  heading_font: string;
  notification_email: string;
  default_language: string;
  timezone: string;
};
export type Group = {
  id: string;
  buyer_reference: string;
  destination_label: string;
  introduction: string | null;
  language: string;
  published: boolean;
  state: "Expired" | "Inactive" | "Active";
  expiry: string;
};
type Listing = {
  membership: string;
  title: string;
  approx_location: string;
  price: number;
  currency: string;
  image: string;
  withdrawn: boolean;
  internal_source_note: string | null;
};
type Submission = {
  id: string;
  request_type: "shortlist_only" | "video" | "in_person";
  arrival: string | null;
  departure: string | null;
  availability_slots: Viewing["slots"];
  buyer_note: string | null;
  created: string;
  homes: {
    title: string;
    area: string;
    price: number;
    currency: string;
    status: string;
    reason: string | null;
    selected: boolean;
  }[];
};

export async function workspace(agencyId?: string, collectionId?: string) {
  await requireFounder();
  if (
    !z.uuid().optional().safeParse(agencyId).success ||
    !z.uuid().optional().safeParse(collectionId).success
  )
    notFound();
  const db = await database();
  const data = await db.transaction(async (tx) => {
    const { rows: agencies } = await tx.query<Agency>(
      `select id,name,agent_name,logo_url,agent_photo_url,brand_colour,background_colour,heading_font,notification_email,default_language,timezone from agencies where managed order by created_at`,
    );
    const agency = agencyId
      ? agencies.find((a) => a.id === agencyId)
      : agencies[0];
    if (!agency) return null;
    const { rows: groups } = await tx.query<Group>(
      `select id,buyer_reference,destination_label,language,introduction,published,
 case when expires_at<=now() then 'Expired' when revoked_at is not null then 'Inactive' else 'Active' end state,
 to_char(expires_at at time zone 'UTC','DD Mon YYYY') expiry
 from collections where agency_id=$1 and managed order by created_at desc`,
      [agency.id],
    );
    const group = collectionId
      ? groups.find((c) => c.id === collectionId)
      : groups[0];
    if (collectionId && !group) return null;
    const homes: Listing[] = [];
    const history: Submission[] = [];
    if (group) {
      const scope = [agency.id, group.id];
      const listings = await tx.query<Listing>(
        `
 select cp.id membership,p.title,p.approx_location,p.price::float8 price,p.currency,p.images[1] image,
 cp.withdrawn_at is not null withdrawn,p.internal_source_note
 from collection_properties cp join properties p on p.id=cp.property_id and p.agency_id=cp.agency_id
 where cp.agency_id=$1 and cp.collection_id=$2 order by withdrawn,cp.sort_order`,
        scope,
      );
      homes.push(...listings.rows);
      const submissions = await tx.query<Submission>(
        `
 select r.id,r.request_type,r.arrival_date::text arrival,r.departure_date::text departure,
 r.availability_slots,r.buyer_note,to_char(r.created_at at time zone 'UTC','DD Mon YYYY · HH24:MI UTC') created,
 coalesce((select jsonb_agg(jsonb_build_object('title',s.title,'area',s.approx_location,'price',s.price,
 'currency',s.currency,'status',s.feedback_status,'reason',s.rejection_reason,'selected',s.selected) order by s.title)
 from request_properties s where s.collection_id=r.collection_id and s.viewing_request_id=r.id and s.feedback_status<>'neutral'),'[]') homes
 from viewing_requests r join collections c on c.id=r.collection_id
 where c.agency_id=$1 and r.collection_id=$2 and c.managed order by r.created_at desc`,
        scope,
      );
      history.push(...submissions.rows);
    }
    return { agencies, agency, group, groups, homes, history };
  });
  if (!data) notFound();
  return data;
}
export type Workspace = Awaited<ReturnType<typeof workspace>>;
