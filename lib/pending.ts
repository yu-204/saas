import {
  reasons,
  type Change,
  type Preferences,
  type Choice,
} from "./preferences";
type Draft = Extract<Change, { action: "draft" }>;
const versions = new WeakMap<Draft, string>();
const key = (scope: string, id: string) => "vf:pending:" + scope + ":" + id;

// A single final intent per home. Never serialise a URL, credential or submission.
export function remember(scope: string, draft: Draft) {
  try {
    const raw = JSON.stringify({
      choice: draft.choice,
      version: crypto.randomUUID(),
    });
    versions.set(draft, raw);
    localStorage.setItem(key(scope, draft.id), raw);
    return true;
  } catch {
    return false;
  }
}
export function forget(scope: string, draft: Draft) {
  try {
    const k = key(scope, draft.id);
    if (localStorage.getItem(k) === versions.get(draft))
      localStorage.removeItem(k);
  } catch {
    /* Storage may have been disabled while the request was in flight. */
  }
}
export function restore(saved: Preferences): Draft[] {
  const queue: Draft[] = [];
  for (const home of saved.homes) {
    try {
      const raw = localStorage.getItem(key(saved.scope, home.id));
      if (!raw) continue;
      const { status, reason } = JSON.parse(raw).choice;
      let choice: Choice;
      if (status === "saved" || status === "neutral") choice = { status };
      else if (
        status === "rejected" &&
        (reason === null || reasons.includes(reason))
      )
        choice = { status, reason };
      else continue;
      const draft: Draft = { action: "draft", id: home.id, choice };
      versions.set(draft, raw);
      queue.push(draft);
    } catch {
      continue;
    }
  }
  return queue;
}
