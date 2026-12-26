import "server-only";
import { z } from "zod";
import { privateAccess } from "./links";
import { generateToken, hashToken } from "../security/access";
import { reasons, type Preferences, type Reason } from "../preferences";

import { viewing, type Receipt } from "../viewing";
import { snapshot, submitViewing } from "./requests";
const choice = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("neutral") }),
  z.strictObject({ status: z.literal("saved") }),
  z.strictObject({
    status: z.literal("rejected"),
    reason: z.enum(reasons).nullable().default(null),
  }),
]);
const id = z.string().uuid();
const base = { scope: id, revision: z.number().int().nonnegative() };
const change = z.discriminatedUnion("action", [
  z.strictObject({ ...base, action: z.literal("draft"), id, choice }),
  z.strictObject({ ...base, action: z.literal("send") }),
  z.strictObject({ ...base, action: z.literal("request"), viewing }),
]);
import { database, seed } from "./postgres";
import type { Transaction } from "@electric-sql/pglite";
type State = { scope: string; revision: number; active: boolean };
type Result = {
  status: number;
  data?: Preferences & { receipt?: Receipt };
  cookie?: string;
};
const shortlistKey = (s: State) => "shortlist:" + s.scope + ":" + s.revision;
async function view(tx: Transaction, s: State): Promise<Preferences> {
  const { rows } = await tx.query<{
    id: string;
    status: "saved" | "neutral" | "rejected";
    reason: Reason | null;
    restoreSaved: boolean;
  }>(
    `
 select cp.id,coalesce(f.status,'neutral') status,f.rejection_reason reason,coalesce(f.restore_saved,false) "restoreSaved"
 from collection_properties cp left join feedback f on f.collection_property_id=cp.id
 where cp.collection_id=$1 order by cp.sort_order`,
    [s.scope],
  );
  const latest = await tx.query<{ edited: boolean }>(
    `select exists(
       select 1 from collection_properties cp
       join feedback f on f.collection_property_id=cp.id
       where cp.collection_id=r.collection_id and f.updated_at>r.created_at
     ) as edited
     from viewing_requests r where r.collection_id=$1
     and r.request_type in ('video','in_person')
     order by r.created_at desc limit 1`,
    [s.scope],
  );
  const sent = await tx.query(
    "select id from viewing_requests where collection_id=$1 and idempotency_key=$2",
    [s.scope, shortlistKey(s)],
  );
  return {
    scope: s.scope,
    revision: s.revision,
    sent: !!sent.rows.length,
    viewingStatus: latest.rows.length
      ? latest.rows[0].edited
        ? "edited"
        : "current"
      : null,
    homes: rows.map(({ id, status, reason, restoreSaved }) => ({
      id,
      restoreSaved,
      choice: status === "rejected" ? { status, reason } : { status },
    })),
  };
}

export async function preferences(
  isDemo: boolean,
  token: string,
  body?: unknown,
): Promise<Result> {
  const db = await database();
  return db.transaction(async (tx) => {
    const writing = body !== undefined;
    const access = isDemo ? null : privateAccess(token);
    if (!isDemo && !access) return { status: 404 };
    if (access === "forbidden") return { status: 403 };
    let cookie: string | undefined;
    const hash = hashToken(token);
    const lookup = await tx.query<State>(
      `select id as scope,revision,revoked_at is null and expires_at>clock_timestamp() as active
 from collections where access_token_hash=$1 and is_demo=$2 for update`,
      [hash, isDemo],
    );
    let s = lookup.rows[0];
    if (!s || !s.active) {
      if (writing || (!isDemo && s)) return { status: isDemo || s ? 403 : 404 };
      if (access) s = await seed(tx, hash, access.expires_at, false);
      else {
        cookie = generateToken();
        s = await seed(
          tx,
          hashToken(cookie),
          new Date(Date.now() + 14 * 86400000).toISOString(),
          true,
        );
      }
    }
    if (writing) {
      const parsed = change.safeParse(body);
      if (!parsed.success) return { status: 400 };
      const input = parsed.data;
      if (input.scope !== s.scope) return { status: 404 };
      if (input.action === "request") {
        const { status, receipt } = await submitViewing(
          tx,
          s.scope,
          s.revision,
          input.revision,
          input.viewing,
          isDemo,
        );
        if (!receipt) return { status };
        return { status, data: { ...(await view(tx, s)), receipt } };
      }
      if (input.revision !== s.revision) return { status: 409 };
      if (input.action === "draft") {
        const c = input.choice;
        const result = await tx.query(
          `insert into feedback(collection_property_id,status,rejection_reason)
       select id,$3,$4 from collection_properties where collection_id=$1 and id=$2
       on conflict(collection_property_id) do update set
       restore_saved=excluded.status='rejected' and (feedback.status='saved' or feedback.restore_saved),
       status=excluded.status,rejection_reason=excluded.rejection_reason,updated_at=now() returning id`,
          [
            s.scope,
            input.id,
            c.status,
            c.status === "rejected" ? c.reason : null,
          ],
        );
        if (!result.rows.length) return { status: 404 };
        await tx.query(
          "update collections set revision=revision+1 where id=$1",
          [s.scope],
        );
        s.revision++;
      } else {
        if (!s.revision) return { status: 400 };
        const { rows } = await tx.query<{ id: string }>(
          `insert into viewing_requests(collection_id,idempotency_key,request_type)
       values ($1,$2,'shortlist_only') on conflict(collection_id,idempotency_key) do nothing returning id`,
          [s.scope, shortlistKey(s)],
        );
        if (rows.length) await snapshot(tx, s.scope, rows[0].id);
      }
    }
    return { status: 200, data: await view(tx, s), cookie };
  });
}
