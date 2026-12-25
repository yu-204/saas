import "server-only";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { accessSchema, privateAccess } from "./index";
import { fixture } from "./fixture";
import { canRead, generateToken, hashToken } from "../security/access";
import { reasons, type Preferences } from "../preferences";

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
]);
const choices = z.record(id, choice);
const record = z.object({
  access: accessSchema,
  scope: id,
  revision: base.revision,
  ids: z.record(z.string(), id),
  draft: choices,
  restoreSaved: z.record(id, z.boolean()).default({}),
  submitted: z
    .object({ revision: base.revision, choices, at: z.iso.datetime() })
    .nullable(),
});
type RecordData = z.infer<typeof record>;
const directory = ".local/preferences";
function load(path: string) {
  try {
    return record.parse(JSON.parse(readFileSync(path, "utf8")));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}
function persist(path: string, state: RecordData) {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const temp = path + "." + randomUUID();
  writeFileSync(temp, JSON.stringify(state), { mode: 0o600, flag: "wx" });
  renameSync(temp, path);
}
function fresh(access: RecordData["access"]): RecordData {
  return {
    access,
    scope: randomUUID(),
    revision: 0,
    ids: Object.fromEntries(
      fixture.properties.map((p) => [p.slug, randomUUID()]),
    ),
    draft: {},
    restoreSaved: {},
    submitted: null,
  };
}
function view(state: RecordData): Preferences {
  return {
    scope: state.scope,
    revision: state.revision,
    sent: state.submitted?.revision === state.revision,
    homes: fixture.properties.map(({ slug }) => {
      const id = state.ids[slug];
      if (!id) throw new Error("Missing fixture membership");
      return {
        id,
        choice: state.draft[id] ?? { status: "neutral" },
        restoreSaved: state.restoreSaved[id] ?? false,
      };
    }),
  };
}

type Result = { status: number; data?: Preferences; cookie?: string };
// Keep access check, revision check and atomic replacement synchronous in the
// single local fixture process. A hosted adapter will need a transaction.
export function preferences(
  isDemo: boolean,
  token: string,
  body?: unknown,
): Result {
  const writing = body !== undefined;
  let cookie: string | undefined;
  let path: string;
  let state: RecordData;
  if (isDemo) {
    path = directory + "/demo-" + hashToken(token) + ".json";
    const existing = token ? load(path) : null;
    if (existing && canRead(token, existing.access)) state = existing;
    else {
      if (writing) return { status: 403 };
      cookie = generateToken();
      const hash = hashToken(cookie);
      path = directory + "/demo-" + hash + ".json";
      state = fresh({
        access_token_hash: hash,
        expires_at: new Date(Date.now() + 14 * 86400000).toISOString(),
        revoked_at: null,
      });
      persist(path, state);
    }
  } else {
    const access = privateAccess(token);
    if (!access) return { status: 404 };
    if (access === "forbidden") return { status: 403 };
    path = directory + "/private-" + access.access_token_hash + ".json";
    const existing = load(path);
    if (!existing && writing) return { status: 404 };
    state = existing ?? fresh(access);
    if (!existing) persist(path, state);
  }
  if (writing) {
    const parsed = change.safeParse(body);
    if (!parsed.success) return { status: 400 };
    const input = parsed.data;
    if (input.scope !== state.scope) return { status: 404 };
    if (
      input.action === "draft" &&
      !view(state).homes.some((h) => h.id === input.id)
    )
      return { status: 404 };
    if (input.revision !== state.revision) return { status: 409 };
    if (input.action === "draft") {
      const before = state.draft[input.id];
      if (input.choice.status !== "rejected")
        delete state.restoreSaved[input.id];
      else if (before?.status !== "rejected")
        state.restoreSaved[input.id] = before?.status === "saved";
      state.draft[input.id] = input.choice;
      state.revision++;
    } else if (state.submitted?.revision !== state.revision) {
      if (!state.revision) return { status: 400 };
      state.submitted = {
        revision: state.revision,
        choices: { ...state.draft },
        at: new Date().toISOString(),
      };
    }
    persist(path, state);
  }
  return { status: 200, data: view(state), cookie };
}
