import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { viewing } from "../lib/viewing";
const day = "2027-03-12";
const valid = {
  kind: "video",
  key: randomUUID(),
  arrival: day,
  departure: day,
  slots: [{ day, period: "morning" }],
  undecided: false,
  note: "",
  selected: [randomUUID()],
};
const invalid = [
  { departure: "2027-06-10" },
  { departure: "9999-12-31" },
  { kind: "shortlist_only" },
  { arrival: null },
  { departure: null },
  { arrival: null, departure: null, slots: [] },
  { undecided: true },
  { undecided: true, arrival: null, departure: null },
  { arrival: "2027-02-30" },
  { departure: "2027-03-11" },
  { slots: [] },
  { slots: [...valid.slots, ...valid.slots] },
  { slots: [{ day, period: "evening" }] },
  { slots: [{ day: "2027-03-13", period: "morning" }] },
  { note: "x".repeat(501) },
];
test("viewing validation enforces selections, request types, dates and slots", () => {
  for (const fields of [
    ...invalid,
    { selected: [] },
    { selected: [...valid.selected, ...valid.selected] },
    { agency: "x" },
  ])
    assert.equal(
      viewing.safeParse({ ...valid, ...fields }).success,
      false,
      JSON.stringify(fields),
    );
  assert.ok(viewing.safeParse(valid).success);
  assert.ok(viewing.safeParse({ ...valid, departure: "2027-06-09" }).success);
  assert.ok(
    viewing.safeParse({
      ...valid,
      kind: "in_person",
      undecided: true,
      arrival: null,
      departure: null,
      slots: [],
    }).success,
  );
});
test("PostgreSQL rejects invalid requests and protects historical submissions per collection", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec("create role anon; create role authenticated;");
  for (const name of readdirSync("supabase/migrations").sort())
    await db.exec(readFileSync("supabase/migrations/" + name, "utf8"));
  await db.exec(`
 insert into agencies(name,agent_name,notification_email,timezone) values ('a','A','a@example.invalid','Africa/Casablanca'),('b','B','b@example.invalid','Africa/Casablanca');
 insert into collections(agency_id,buyer_reference,destination_label,access_token_hash,expires_at) select id,name,'Marrakech',repeat(name,64),now()+interval '1 day' from agencies;
 insert into properties(agency_id,title,approx_location,price,currency,bedrooms,bathrooms) select id,name,'Park',100,'EUR',2,1 from agencies;
 insert into collection_properties(agency_id,collection_id,property_id,sort_order) select c.agency_id,c.id,p.id,1 from collections c join properties p using(agency_id);
 insert into feedback(collection_property_id,status) select id,'saved' from collection_properties;
 `);
  for (const fields of invalid) {
    const v = { ...valid, ...fields };
    await assert.rejects(
      db.query(
        `insert into viewing_requests(collection_id,idempotency_key,request_type,arrival_date,departure_date,availability_slots,dates_undecided,buyer_note)
 select id,'bad',$1,$2,$3,$4,$5,$6 from collections`,
        [
          v.kind,
          v.arrival,
          v.departure,
          JSON.stringify(v.slots),
          v.undecided,
          v.note,
        ],
      ),
      (e: Error) =>
        /valid_request|out of range|check constraint/.test(e.message),
    );
  }
  await db.exec("begin");
  await db.query(
    `insert into viewing_requests(collection_id,idempotency_key,request_type,arrival_date,departure_date,availability_slots)
    select id,'boundary','in_person','2027-03-12','2027-06-09',$1 from collections`,
    [JSON.stringify(valid.slots)],
  );
  await db.exec("rollback");
  const submit =
    "insert into viewing_requests(collection_id,idempotency_key,request_type,dates_undecided) select id,'same','video',true from collections";
  await db.exec("begin");
  await db.exec(submit);

  await db.exec(`insert into request_properties(collection_id,viewing_request_id,property_id,feedback_status)
 select r.collection_id,r.id,cp.property_id,'saved' from viewing_requests r join collection_properties cp using(collection_id);
 commit;
 update properties set title='renamed',approx_location='Moved',price=200,currency='MAD',availability_status='unavailable';
 update viewing_requests set status='reviewed',email_sent_at=now();`);
  await assert.rejects(db.exec(submit), { code: "23505" });
  assert.deepEqual(
    (
      await db.query(
        "select title,approx_location,price::int,currency from request_properties order by title",
      )
    ).rows,
    ["a", "b"].map((title) => ({
      title,
      approx_location: "Park",
      price: 100,
      currency: "EUR",
    })),
  );
  assert.equal(
    (await db.query("select from feedback where status='saved'")).rows.length,
    2,
  );
  for (const sql of [
    "update viewing_requests set request_type='in_person'",
    "update viewing_requests set buyer_note='edited'",
    "update request_properties set price=11",
    "update request_properties set feedback_status='neutral'",
    "delete from request_properties",
  ])
    await assert.rejects(db.exec(sql), { code: "23514" });
  await db.exec("update collection_properties set withdrawn_at=now()");
  assert.equal(
    (await db.query("select from request_properties")).rows.length,
    2,
  );
  assert.equal((await db.query("select from feedback")).rows.length, 2);
  await assert.rejects(
    db.exec("update agencies set heading_font='outside-list'"),
    { code: "23514" },
  );
  await assert.rejects(db.exec("update agencies set background_colour='red'"), {
    code: "23514",
  });
  for (const role of ["authenticated", "anon"]) {
    await db.exec("set role " + role);
    await assert.rejects(db.exec("select * from agency_images"), {
      code: "42501",
    });
    await db.exec("reset role");
  }
  await db.exec("set role anon");
  await assert.rejects(db.exec("select erase_collection(gen_random_uuid())"), {
    code: "42501",
  });
  await db.exec(
    "reset role;select erase_collection(id) from collections where buyer_reference='a'",
  );
  for (const table of [
    "collections",
    "collection_properties",
    "feedback",
    "viewing_requests",
    "request_properties",
  ])
    assert.equal(
      (await db.query("select from " + table)).rows.length,
      1,
      table,
    );
  await assert.rejects(db.exec("delete from viewing_requests"), {
    code: "23514",
  });
});

test("Casablanca changes calendar offset during Ramadan", async () => {
  const { destinationDay } = await import("../lib/viewing");
  assert.equal(
    destinationDay("Africa/Casablanca", new Date("2026-03-15T23:30:00Z")),
    "2026-03-15",
  );
  assert.equal(
    destinationDay("Africa/Casablanca", new Date("2026-06-15T23:30:00Z")),
    "2026-06-16",
  );
});
