import "server-only";
import type { Transaction } from "@electric-sql/pglite";
import type { Viewing, Receipt } from "../viewing";
import { destinationDay } from "../viewing";

export async function snapshot(
  tx: Transaction,
  scope: string,
  requestId: string,
  selected: string[] = [],
) {
  await tx.query(
    `insert into request_properties(collection_id,viewing_request_id,property_id,feedback_status,rejection_reason,selected)
 select cp.collection_id,$2,cp.property_id,coalesce(f.status,'neutral'),f.rejection_reason,cp.id=any($3::uuid[])
 from collection_properties cp left join feedback f on f.collection_property_id=cp.id
 where cp.collection_id=$1 and cp.withdrawn_at is null`,
    [scope, requestId, selected],
  );
}

export async function submitViewing(
  tx: Transaction,
  scope: string,
  currentRevision: number,
  revision: number,
  v: Viewing,
  demo: boolean,
): Promise<{ status: number; receipt?: Receipt }> {
  const key = "viewing:" + v.key;
  const find = async () =>
    (
      await tx.query<{
        id: string;
        kind: Viewing["kind"];
        arrival: string | null;
        departure: string | null;
        slots: Viewing["slots"];
        note: string | null;
      }>(
        `select id,request_type kind,arrival_date::text arrival,departure_date::text departure,availability_slots slots,buyer_note note
 from viewing_requests where collection_id=$1 and idempotency_key=$2`,
        [scope, key],
      )
    ).rows[0];
  // The caller holds the collection lock. A lost response can be retried even
  // after another tab has edited the draft. Only return the committed snapshot.
  let row = await find();
  if (!row) {
    if (currentRevision !== revision) return { status: 409 };
    const homes = await tx.query<{ timezone: string }>(
      `select a.timezone
 from collection_properties cp join properties p on p.id=cp.property_id
 join agencies a on a.id=cp.agency_id join feedback f on f.collection_property_id=cp.id
 where cp.collection_id=$1 and cp.withdrawn_at is null and cp.id=any($2::uuid[]) and f.status='saved'
 and p.availability_status='available' for share of p`,
      [scope, v.selected],
    );
    if (homes.rows.length !== v.selected.length) return { status: 400 };
    if (v.arrival && v.arrival < destinationDay(homes.rows[0].timezone))
      return { status: 400 };
    const inserted = await tx.query<{ id: string }>(
      `insert into viewing_requests(collection_id,idempotency_key,request_type,arrival_date,departure_date,dates_undecided,availability_slots,buyer_note)
 values($1,$2,$3,$4,$5,$6,$7,$8) returning id`,
      [
        scope,
        key,
        v.kind,
        v.arrival,
        v.departure,
        v.undecided,
        JSON.stringify(v.slots),
        v.note || null,
      ],
    );
    await snapshot(tx, scope, inserted.rows[0].id, v.selected);
    row = await find();
  }
  const { id, kind, ...details } = row;
  const receipt: Receipt = { id, kind };
  if (demo) {
    const { rows: homes } = await tx.query<
      NonNullable<Receipt["preview"]>["homes"][number]
    >(
      `
 select title,approx_location as location,price::float8 as price,currency,selected,rejection_reason as reason
 from request_properties where collection_id=$1 and viewing_request_id=$2
 and (selected or feedback_status='rejected') order by selected desc,title`,
      [scope, id],
    );
    receipt.preview = { ...details, homes };
  }
  return { status: 200, receipt };
}
