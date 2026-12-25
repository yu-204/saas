import "server-only";
import { readFile } from "node:fs/promises";
import { z } from "zod";
import { canRead, matchesToken } from "../security/access";
import { toBuyer } from "../security/buyer";
import { fixture } from "./fixture";
const schema = z.object({
  access_token_hash: z.string(),
  expires_at: z.iso.datetime(),
  revoked_at: z.string().nullable(),
});
export const demo = () => toBuyer(fixture);
export async function privateCollection(token: string) {
  try {
    const access = schema.parse(
      JSON.parse(await readFile(".local/demo.json", "utf8")),
    );
    if (!matchesToken(token, access)) return null;
    return canRead(token, access) ? demo() : "forbidden";
  } catch {
    return null;
  }
}
