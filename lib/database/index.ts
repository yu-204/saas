import "server-only";
import { readFileSync } from "node:fs";
import { z } from "zod";
import { canRead, matchesToken } from "../security/access";
import { toBuyer } from "../security/buyer";
import { fixture } from "./fixture";

export const accessSchema = z.object({
  access_token_hash: z.string().regex(/^[a-f0-9]{64}$/),
  expires_at: z.iso.datetime(),
  revoked_at: z.string().nullable(),
});
const links = z.union([
  accessSchema.array(),
  accessSchema.transform((value) => [value]),
]);
export const demo = () => toBuyer(fixture);

// Each local private link represents an independent copy of the seed collection.
export function privateAccess(token: string) {
  let source: string;
  try {
    source = readFileSync(".local/demo.json", "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
  const access = links
    .parse(JSON.parse(source))
    .find((row) => matchesToken(token, row));
  if (!access) return null;
  return canRead(token, access) ? access : "forbidden";
}
export async function privateCollection(token: string) {
  const access = privateAccess(token);
  return access && access !== "forbidden" ? demo() : access;
}
