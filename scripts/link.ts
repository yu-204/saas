import { mkdirSync, writeFileSync } from "node:fs";
import { generateToken, hashToken } from "../lib/security/access";
const token = generateToken();
mkdirSync(".local", { recursive: true });
writeFileSync(
  ".local/demo.json",
  JSON.stringify({
    access_token_hash: hashToken(token),
    expires_at: new Date(Date.now() + 14 * 86400000).toISOString(),
    revoked_at: null,
  }),
  { mode: 0o600 },
);
process.stdout.write("/c/" + token + "\n");
