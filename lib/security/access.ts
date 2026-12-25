import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
export const generateToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");
export type Access = {
  access_token_hash: string;
  expires_at: string;
  revoked_at: string | null;
};
export function matchesToken(token: string, access: Access) {
  return (
    /^[\w-]{43}$/.test(token) &&
    /^[a-f0-9]{64}$/.test(access.access_token_hash) &&
    timingSafeEqual(
      Buffer.from(hashToken(token)),
      Buffer.from(access.access_token_hash),
    )
  );
}
export function canRead(token: string, access: Access, now = Date.now()) {
  return (
    matchesToken(token, access) &&
    access.revoked_at === null &&
    Date.parse(access.expires_at) > now
  );
}
