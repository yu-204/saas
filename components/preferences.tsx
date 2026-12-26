"use client";
import { remember, forget, restore } from "@/lib/pending";
import { useEffect, useState, useRef } from "react";
import { Heart, X, Undo2, Check, Send } from "lucide-react";
import {
  reasons,
  type Preferences,
  type Choice,
  type Change,
} from "@/lib/preferences";

import { useViewingHistory } from "./use-viewing-history";
import { ViewingDialog } from "./viewing-dialog";
import type { BuyerCollection } from "@/lib/security/buyer";
import type { Viewing, Receipt } from "@/lib/viewing";

async function request(
  privateLink: boolean,
  change?: Change | { action: "request"; viewing: Viewing },
  previous?: Preferences,
) {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (privateLink) {
    const token = location.pathname.split("/")[2];
    headers.set("Authorization", "Bearer " + token);
  }
  const response = await fetch(
    "/api/preferences/" + (privateLink ? "private" : "demo"),
    {
      headers,
      cache: "no-store",
      method: change ? "POST" : "GET",
      keepalive: !!change,
      signal: AbortSignal.timeout(15000),
      body:
        change &&
        JSON.stringify({
          ...change,
          revision: previous?.revision,
          scope: previous?.scope,
        }),
    },
  );
  if (!response.ok) throw new Error(String(response.status));
  return (await response.json()) as Preferences & { receipt?: Receipt };
}

type State = {
  saved?: Preferences;
  queue: Change[];
  failure?: "load" | "draft" | "send" | "inactive";
  review?: boolean;
};

// Reapply pending taps over the last acknowledged version. Older responses
// must never erase edits made while the request was in flight.
function preview(saved: Preferences, queue: Change[]): Preferences {
  if (!queue.length) return saved;
  const homes = saved.homes.slice();
  for (const change of queue) {
    if (change.action !== "draft") continue;
    const index = homes.findIndex((home) => home.id === change.id);
    const old = homes[index];
    if (!old) continue;
    homes[index] = {
      id: old.id,
      property: old.property,
      choice: change.choice,
      restoreSaved:
        change.choice.status === "rejected" &&
        (old.choice.status === "saved" || old.restoreSaved),
    };
  }
  return { ...saved, sent: false, homes };
}

async function sync(
  privateLink: boolean,
  saved?: Preferences,
  change?: Change,
) {
  let base = saved;
  for (let attempt = 0; ; attempt++) {
    try {
      return { saved: await request(privateLink, change, base), review: false };
    } catch (error) {
      if (
        !(error instanceof Error) ||
        error.message !== "409" ||
        !change ||
        attempt >= 3
      )
        throw error;
      base = await request(privateLink);
      if (base.scope !== saved?.scope) throw new Error("403");
      // Never submit a version the buyer has not seen.
      if (change.action === "send") return { saved: base, review: true };
      if (!base.homes.some((home) => home.id === change.id))
        throw new Error("404");
    }
  }
}

export function usePreferences(
  privateLink: boolean,
  collection: BuyerCollection,
) {
  const [state, setState] = useState<State>({ queue: [] });
  const { saved, queue, failure, review } = state;
  const head = queue[0];
  const [volatile, setVolatile] = useState(false);
  // Only the head can write. Appending more choices leaves this effect
  // running, so each request uses its predecessor's confirmed revision.
  useEffect(() => {
    if (failure || (saved && !head)) return;
    let active = true;
    sync(privateLink, saved, head)
      .then((result) => {
        if (!active) return;
        if (head?.action === "draft") forget(result.saved.scope, head);
        const recovered = head ? [] : restore(result.saved);
        setState((current) => ({
          ...result,
          queue: head ? current.queue.slice(1) : recovered,
        }));
      })
      .catch((error) => {
        if (!active) return;
        const inactive =
          error instanceof Error && ["403", "404"].includes(error.message);
        if (inactive && saved)
          for (const draft of restore(saved)) forget(saved.scope, draft);
        setState((current) => {
          // A failed save cancels the submission, never the edits. If a new
          // edit followed Send, retry the draft and require a fresh Send.
          const drafts = current.queue.filter(
            (change) => change.action === "draft",
          );
          return {
            saved: current.saved,
            queue: inactive ? [] : drafts,
            failure: inactive
              ? "inactive"
              : !head
                ? "load"
                : drafts.length
                  ? "draft"
                  : "send",
          };
        });
      });
    return () => {
      active = false;
    };
  }, [privateLink, saved, head, failure]);

  function update(change: Change) {
    if (
      saved &&
      failure !== "inactive" &&
      change.action === "draft" &&
      !remember(saved.scope, change)
    )
      setVolatile(true);
    setState((current) => {
      if (!current.saved || current.failure === "inactive") return current;
      if (
        change.action === "send" &&
        (current.failure ||
          current.queue.some((item) => item.action === "send"))
      )
        return current;
      return {
        ...current,
        review: false,
        failure: current.failure === "send" ? undefined : current.failure,
        queue: [...current.queue, change],
      };
    });
  }
  function retry() {
    setState((current) => {
      if (!current.failure || current.failure === "inactive") return current;
      if (current.failure === "send")
        return { ...current, failure: undefined, queue: [{ action: "send" }] };
      return { ...current, failure: undefined };
    });
  }
  const stale =
    saved &&
    (saved.homes.length !== collection.properties.length ||
      saved.homes.some(
        (h, i) => h.property !== collection.properties[i]?.propertyId,
      ));
  const data = !stale && saved ? preview(saved, queue) : undefined;
  const sending = queue.some((item) => item.action === "send");
  const errors = {
    inactive: "Link inactive. Ask for a new link.",
    load: "Couldn’t load your choices.",
    draft: "Changes not saved. Keep this page open.",
    send: "Couldn’t confirm submission.",
  };
  const error = stale
    ? "Homes changed. Refresh this page."
    : failure && errors[failure];
  const [requestState, setRequestState] = useState<"idle" | "saving" | "retry">(
    "idle",
  );
  const savingRequest = requestState === "saving";
  function statusMessage() {
    if (error) return error;
    if (savingRequest) return "Saving viewing request…";
    if (!saved) return "Loading choices…";
    if (head?.action === "send") return "Sending…";
    if (head) return volatile ? "Saving… Keep this page open." : "Saving…";
    if (review) return "Changes from another tab. Review before sending.";
    if (requestState === "retry")
      return "Check your viewing request. Reopen to retry.";
    if (saved.viewingStatus === "current") return "Viewing requested";
    if (saved.sent) return "Preferences sent";
    return saved.revision ? "Draft saved" : "Changes save automatically";
  }
  async function submitViewing(viewing: Viewing) {
    if (!saved || failure || head) throw new Error("409");
    setRequestState("saving");
    try {
      const result = await request(
        privateLink,
        { action: "request", viewing },
        saved,
      );
      if (!result.receipt) throw new Error("500");
      setRequestState("idle");
      setState({ saved: result, queue: [] });
      return result.receipt;
    } catch (error) {
      setRequestState(
        error instanceof Error &&
          ["400", "403", "404", "409"].includes(error.message)
          ? "idle"
          : "retry",
      );
      if (error instanceof Error) {
        if (["403", "404"].includes(error.message))
          setState({ saved, queue: [], failure: "inactive" });
        if (error.message === "409") {
          try {
            const latest = await request(privateLink);
            if (latest.scope !== saved.scope) throw new Error("403");
            setState({ saved: latest, queue: [], review: true });
          } catch (refreshError) {
            if (
              refreshError instanceof Error &&
              ["403", "404"].includes(refreshError.message)
            )
              setState({ saved, queue: [], failure: "inactive" });
            throw refreshError;
          }
        }
      }
      throw error;
    }
  }
  return {
    submitViewing,
    privateLink,
    retryRequest: requestState === "retry",
    data,
    update,
    disabled: savingRequest || !data || failure === "inactive",
    message: statusMessage(),
    error,
    retry: failure && failure !== "inactive" ? retry : undefined,
    pending: !!head,
    canSend:
      !!data &&
      !failure &&
      !savingRequest &&
      !sending &&
      !data.sent &&
      (!!data.revision || !!head),
  };
}
type Controller = ReturnType<typeof usePreferences>;

export function Choices({
  controller: c,
  index,
}: {
  controller: Controller;
  index: number;
}) {
  const [asking, setAsking] = useState(false);
  const controls = useRef<HTMLDivElement>(null);
  const focusNext = useRef<"first" | "last" | null>(null);
  const reasonsPanel = useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    if (focusNext.current && !asking) {
      const buttons = controls.current?.querySelectorAll("button");
      buttons?.[focusNext.current === "first" ? 0 : buttons.length - 1]?.focus({
        preventScroll: true,
      });
      focusNext.current = null;
    }
  });
  useEffect(() => {
    if (asking) {
      reasonsPanel.current?.scrollIntoView({ block: "nearest" });
      reasonsPanel.current
        ?.querySelector("button")
        ?.focus({ preventScroll: true });
    }
  }, [asking]);
  const home = c.data?.homes[index];
  const choice = home?.choice;
  const saved = choice?.status === "saved";
  function choose(next: Choice) {
    if (!home || c.disabled) return;
    if (asking || choice?.status === "rejected") focusNext.current = "first";
    c.update({ action: "draft", id: home.id, choice: next });
    setAsking(false);
  }
  return (
    <div ref={controls} className="choices relative text-sm">
      {choice?.status === "rejected" && home ? (
        <div className="flex items-center justify-between gap-2">
          <span>{choice.reason ?? "Not for me"}</span>
          <button
            disabled={c.disabled}
            onClick={() =>
              choose({ status: home.restoreSaved ? "saved" : "neutral" })
            }
          >
            <Undo2 />
            Undo
          </button>
        </div>
      ) : asking ? (
        <fieldset
          ref={reasonsPanel}
          className="scroll-mb-32"
          disabled={c.disabled}
        >
          <legend className="mb-2 font-medium">
            What doesn’t work for you? (Optional)
          </legend>
          <div className="flex flex-wrap gap-1.5">
            {reasons.map((reason) => (
              <button
                key={reason}
                onClick={() => choose({ status: "rejected", reason })}
              >
                {reason}
              </button>
            ))}
            <button
              onClick={() => choose({ status: "rejected", reason: null })}
            >
              Skip
            </button>
            <button
              onClick={() => {
                focusNext.current = "last";
                setAsking(false);
              }}
            >
              Cancel
            </button>
          </div>
        </fieldset>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button
            disabled={c.disabled}
            aria-pressed={saved}
            className={saved ? "action" : ""}
            onClick={() => choose({ status: saved ? "neutral" : "saved" })}
          >
            <Heart fill={saved ? "currentColor" : "none"} />
            {saved ? "Saved" : "Save"}
          </button>
          <button disabled={c.disabled} onClick={() => setAsking(true)}>
            <X />
            Not for me
          </button>
        </div>
      )}
    </div>
  );
}

export function SaveStatus({ controller: c }: { controller: Controller }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span role="status">{c.message}</span>
      {c.retry && (
        <button
          className="min-h-11 px-2 font-semibold underline"
          onClick={c.retry}
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function SendBar({
  controller: c,
  collection,
}: {
  controller: Controller;
  collection: BuyerCollection;
}) {
  const panel = useViewingHistory();
  const homes = c.data?.homes ?? [];
  const saved = homes.filter((h) => h.choice.status === "saved").length;
  const rejected = homes.filter((h) => h.choice.status === "rejected").length;
  return (
    <footer
      className={`bottom-0 z-10 border-t border-line bg-white text-charcoal ${c.data?.revision || c.pending || c.error ? "sticky" : ""}`}
    >
      <div className="wrap flex flex-wrap items-center justify-between gap-2 py-3">
        <div className="flex w-full flex-wrap items-center justify-between gap-1 text-xs sm:w-auto sm:gap-4 sm:text-sm">
          <strong>
            {saved} saved · {rejected} rejected
          </strong>
          {c.data?.viewingStatus === "edited" && <span>Viewing requested</span>}
          <SaveStatus controller={c} />
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          {c.data?.viewingStatus !== "current" && (
            <button
              disabled={!c.canSend}
              className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg px-2 text-sm font-medium sm:flex-auto sm:px-4 ${saved ? "border border-line" : "action"}`}
              onClick={() => c.update({ action: "send" })}
            >
              {c.data?.sent ? (
                <>
                  <Check size={17} />
                  Sent
                </>
              ) : (
                <>
                  <Send size={16} />
                  Send my preferences
                </>
              )}
            </button>
          )}
          {saved > 0 && (
            <button
              className="action min-h-11 flex-1 rounded-lg px-2 text-sm font-medium sm:flex-auto sm:px-5"
              disabled={c.disabled || c.pending || !!c.error}
              onClick={panel.open}
            >
              {c.retryRequest
                ? "Reopen request"
                : c.data?.viewingStatus
                  ? "Request another viewing"
                  : "Request a viewing"}
            </button>
          )}
        </div>
      </div>
      {panel.mounted && c.data && (
        <ViewingDialog
          collection={collection}
          data={c.data}
          submit={c.submitViewing}
          demo={!c.privateLink}
          visible={panel.visible}
          completed={panel.completed}
          close={panel.close}
        />
      )}
    </footer>
  );
}
