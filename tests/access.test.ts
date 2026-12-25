import { test } from "node:test";
import assert from "node:assert/strict";
import { hashToken, generateToken, canRead } from "../lib/security/access";
import { toBuyer } from "../lib/security/buyer";
import { fixture } from "../lib/database/fixture";
const token = generateToken();
const access = {
  access_token_hash: hashToken(token),
  expires_at: "2027-01-01T00:00:00Z",
  revoked_at: null,
};
test("random 256-bit token and SHA-256 known digest", () => {
  assert.equal(Buffer.from(token, "base64url").length, 32);
  assert.notEqual(token, generateToken());
  assert.equal(
    hashToken("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
});
test("only matching active token accepted", () => {
  assert.ok(canRead(token, access, 0));
  for (const wrong of ["", generateToken(), access.access_token_hash])
    assert.ok(!canRead(wrong, access, 0));
});
test("revocation, expiry boundary and malformed dates deny access", () => {
  const end = Date.parse(access.expires_at);
  assert.ok(canRead(token, access, end - 1));
  assert.ok(!canRead(token, access, end));
  assert.ok(!canRead(token, access, end + 1));
  assert.ok(!canRead(token, { ...access, revoked_at: access.expires_at }, 0));
  assert.ok(!canRead(token, { ...access, expires_at: "bad" }, 0));
});
test("six buyer properties without server fields or values", () => {
  const data = { ...fixture, ...access };
  const dto = toBuyer(data);
  assert.equal(dto.properties.length, 6);
  assert.equal(new Set(dto.properties.map((p) => p.images[0].src)).size, 6);
  assert.ok(dto.properties.every((p) => p.price <= dto.budget));
  for (const value of [
    "internal_source_note",
    "access_token_hash",
    "notification_email",
    access.access_token_hash,
    fixture.agency.notification_email,
    fixture.properties[0].internal_source_note,
  ])
    assert.ok(!JSON.stringify(dto).includes(value));
});
test("deny mixed agency and collection fixtures", () => {
  for (const field of ["agency_id", "collection_id"] as const) {
    const data = structuredClone(fixture);
    data.properties[1][field] = "other";
    assert.throws(() => toBuyer(data));
  }
});
