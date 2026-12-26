import { mkdirSync, writeFileSync } from "node:fs";
import { generateToken, hashToken } from "../lib/security/access";
const key = generateToken();
mkdirSync(".local", { recursive: true, mode: 0o700 });
writeFileSync(".local/founder.sha256", hashToken(key), { mode: 0o600 });
process.stdout.write(key + "\n");
