import "server-only";
import { PGlite, type Transaction } from "@electric-sql/pglite";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { generateToken, hashToken } from "../security/access";
import { fixture } from "./fixture";

async function open() {
  mkdirSync(".local", { recursive: true, mode: 0o700 });
  const db = new PGlite(resolve(".local/postgres"));
  try {
    await db.exec(`do $$ begin
      if not exists(select from pg_roles where rolname='anon') then create role anon; end if;
      if not exists(select from pg_roles where rolname='authenticated') then create role authenticated; end if;
    end $$;
    create schema if not exists local_setup;
    create table if not exists local_setup.applied(name text primary key);`);
    const dir = resolve("supabase/migrations");
    for (const file of readdirSync(dir)
      .filter((f) => f.endsWith(".sql"))
      .sort()) {
      await db.transaction(async (tx) => {
        if (
          (
            await tx.query("select from local_setup.applied where name=$1", [
              file,
            ])
          ).rows.length
        )
          return;
        // Run the original self-wrapped migration and ledger insert atomically.
        const sql = readFileSync(resolve(dir, file), "utf8")
          .replace(/^\s*begin;/i, "")
          .replace(/commit;\s*$/i, "");
        await tx.exec(sql);
        await tx.query("insert into local_setup.applied values($1)", [file]);
      });
    }
    // Bootstrap exactly once. Erasure must never recreate a deleted collection.
    await db.transaction(async (tx) => {
      const marker = await tx.query(
        "insert into local_setup.applied values('starter-collection') on conflict do nothing returning name",
      );
      if (marker.rows.length) {
        const c = await seed(
          tx,
          hashToken(generateToken()),
          new Date(Date.now() + 90 * 86400000).toISOString(),
          false,
        );
        await tx.query(
          "update agencies set managed=true where id=(select agency_id from collections where id=$1)",
          [c.scope],
        );
        await tx.query(
          "update collections set managed=true,published=true,revoked_at=now(),buyer_reference='James Wilson' where id=$1",
          [c.scope],
        );
      }
    });
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}

// One embedded Postgres instance per local server, including across Next bundles.
const host = process as NodeJS.Process & { viewfolioDB?: Promise<PGlite> };
export function database() {
  return (host.viewfolioDB ??= open().catch((error) => {
    delete host.viewfolioDB;
    throw error;
  }));
}

async function seed(
  tx: Transaction,
  hash: string,
  expires: string,
  demo: boolean,
) {
  const a = fixture.agency;
  const {
    rows: [c],
  } = await tx.query<{ id: string; agency_id: string }>(
    `
    with agency as (
      insert into agencies(name,agent_name,notification_email,timezone,logo_url,brand_colour)
      values ($1,$2,$3,$4,$5,$6) returning id
    )
    insert into collections(agency_id,buyer_reference,destination_label,access_token_hash,expires_at,is_demo,introduction)
    select id,$7,$8,$9,$10,$11,$12 from agency returning id,agency_id`,
    [
      a.name,
      a.agent_name,
      a.notification_email,
      a.timezone,
      a.logo_url,
      a.brand_colour,
      fixture.buyer,
      fixture.destination,
      hash,
      expires,
      demo,
      "Holiday apartment · Up to €250,000 · Planned visit · 12–15 March 2027",
    ],
  );
  for (const [index, p] of fixture.properties.entries()) {
    await tx.query(
      `with home as (
      insert into properties(agency_id,title,approx_location,price,currency,bedrooms,bathrooms,floor_area_sqm,features,description,images,internal_source_note)
      values ($1,$2,$3,$4,'EUR',$5,$6,$7,$8,$9,$10,$11) returning id
    )
    insert into collection_properties(agency_id,collection_id,property_id,sort_order,agent_note)
    select $1,$12,id,$13,$14 from home`,
      [
        c.agency_id,
        p.title,
        p.location,
        p.price,
        p.bedrooms,
        p.bathrooms,
        p.area,
        p.features,
        p.description,
        p.images.map((i) => i.src),
        p.internal_source_note,
        c.id,
        index + 1,
        p.agentNote ?? null,
      ],
    );
  }
  return { scope: c.id, revision: 0, active: true };
}
