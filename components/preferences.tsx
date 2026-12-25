"use client";
import { useEffect, useState, useRef } from "react";
import { Heart, X, Undo2, Check, Send } from "lucide-react";
import {
  reasons,
  type Preferences,
  type Choice,
  type Change,
} from "@/lib/preferences";

async function request(
  privateLink: boolean,
  change?: Change,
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
  return (await response.json()) as Preferences;
}

export function usePreferences(privateLink: boolean) {
  const [data, setData] = useState<Preferences>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true;
    request(privateLink)
      .then((result) => {
        if (current) setData(result);
      })
      .catch(() => {
        if (current) setError("Couldn’t load choices. Refresh to retry.");
      });
    return () => {
      current = false;
    };
  }, [privateLink]);
  async function update(change: Change) {
    if (!data || busy) return false;
    setBusy(true);
    try {
      const next = await request(privateLink, change, data);
      setData(next);
      return true;
    } catch (e) {
      const status = e instanceof Error ? e.message : "";
      setError(
        status === "409"
          ? "Choices changed elsewhere. Refresh to continue."
          : status === "403" || status === "404"
            ? "Link inactive. Refresh or ask for a new link."
            : "Couldn’t save. Refresh to check your choices.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }
  const message =
    error ||
    (busy
      ? "Saving…"
      : !data
        ? "Loading choices…"
        : data.sent
          ? "Preferences sent"
          : data.revision
            ? "Draft saved"
            : "Changes save automatically");
  return {
    data,
    update,
    disabled: !data || busy || !!error,
    message,
    error,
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
  const reasonsPanel = useRef<HTMLFieldSetElement>(null);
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
  async function choose(next: Choice) {
    if (
      home &&
      (await c.update({ action: "draft", id: home.id, choice: next }))
    )
      setAsking(false);
  }
  return (
    <div className="choices relative text-sm">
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
            <button onClick={() => setAsking(false)}>Cancel</button>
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

export function SendBar({ controller: c }: { controller: Controller }) {
  const homes = c.data?.homes ?? [];
  const saved = homes.filter((h) => h.choice.status === "saved").length;
  const rejected = homes.filter((h) => h.choice.status === "rejected").length;
  return (
    <footer
      className={`bottom-0 z-10 border-t border-line bg-white text-charcoal ${c.data?.revision || c.error ? "sticky" : ""}`}
    >
      <div className="wrap flex flex-wrap items-center justify-between gap-2 py-3">
        <div className="flex w-full flex-wrap items-center justify-between gap-1 text-xs sm:w-auto sm:gap-4 sm:text-sm">
          <strong>
            {saved} saved · {rejected} rejected
          </strong>
          <span role="status">{c.message}</span>
        </div>
        <button
          disabled={c.disabled || !c.data?.revision || c.data.sent}
          className="action flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-5 text-sm font-medium sm:w-auto"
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
      </div>
    </footer>
  );
}
