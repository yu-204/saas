import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
test("Postgres migration, RLS, tenant constraints, dates and idempotency", async () => {
  const db = new PGlite();
  try {
    await db.exec("create role anon; create role authenticated;");
    await db.exec(
      readFileSync("supabase/migrations/0001_initial_schema.sql", "utf8"),
    );
    await db.exec(
      readFileSync("supabase/migrations/0002_feedback_reasons.sql", "utf8"),
    );
    const tables = await db.query(
      "select relname from pg_class where relnamespace='public'::regnamespace and relkind='r' and relrowsecurity and not has_table_privilege('anon',oid,'SELECT, INSERT, UPDATE, DELETE')",
    );
    assert.equal(tables.rows.length, 7);
    await db.exec(`
 insert into agencies(name,agent_name,notification_email,timezone) values ('a','Alex','a@example.invalid','UTC'),('b','Bo','b@example.invalid','UTC');
 insert into properties(agency_id,title,approx_location,price,currency,bedrooms,bathrooms) select id,name,'Spain',1,'EUR',2,1 from agencies;
 insert into collections(agency_id,buyer_reference,destination_label,access_token_hash,expires_at) select id,'James','Spain',repeat('a',64),now()+interval '14 days' from agencies where name='a';
 `);
    const join = (name: string) =>
      "insert into collection_properties(agency_id,collection_id,property_id,sort_order) select c.agency_id,c.id,p.id,1 from collections c cross join properties p where p.title='" +
      name +
      "'";
    await assert.rejects(db.exec(join("b")), { code: "23503" });
    await db.exec(join("a"));
    await db.exec(
      "insert into feedback(collection_property_id,status) select id,'rejected' from collection_properties",
    );
    await db.exec("update feedback set rejection_reason='Other'");
    for (const change of [
      "status='saved'",
      "status='neutral'",
      "rejection_reason='zzz'",
      "rejection_reason='Skip'",
    ]) {
      await assert.rejects(db.exec("update feedback set " + change), {
        code: "23514",
      });
    }
    await db.exec("update feedback set status='saved', rejection_reason=null");
    const submit =
      "insert into viewing_requests(collection_id,idempotency_key,request_type) select id,'once','video' from collections";
    await db.exec(submit);
    await assert.rejects(db.exec(submit), { code: "23505" });
    await assert.rejects(
      db.exec(
        "update viewing_requests set arrival_date='2027-03-15',departure_date='2027-03-12'",
      ),
      { code: "23514" },
    );
    await assert.rejects(
      db.exec(
        "insert into request_properties(collection_id,viewing_request_id,property_id,feedback_status) select r.collection_id,r.id,p.id,'saved' from viewing_requests r cross join properties p where p.title='b'",
      ),
      { code: "23503" },
    );
    await db.exec("set role anon");
    await assert.rejects(db.exec("select * from properties"), {
      code: "42501",
    });
  } finally {
    await db.close();
  }
});
