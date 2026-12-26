"use client";

import { useEffect, useRef, useState } from "react";

// The form and receipt share the same history entries. Keep unfinished
// edits and retry keys in memory, never in the URL or history state.
type Panel = "idle" | "form" | "hidden" | "receipt";
type Entry = { y: number; closing: boolean; timer?: number };

export function useViewingHistory() {
  const [panel, setPanel] = useState<Panel>("idle");
  const entry = useRef<Entry | null>(null);
  const recovering = useRef(false);

  useEffect(() => {
    function returnToFeed() {
      const current = entry.current;
      if (!current) return;
      window.clearTimeout(current.timer);
      if (history.state?.viewingGuard) {
        // Native Back can queue two traversals before React sees either.
        // A second tap consumes this step. For a single tap finish it here.
        current.closing = true;
        current.timer = window.setTimeout(() => {
          if (history.state?.viewingGuard) history.back();
        }, 250);
        return;
      }
      entry.current = null;
      setPanel((previous) => (previous === "receipt" ? "idle" : "hidden"));
      window.scrollTo(0, current.y);
    }
    window.addEventListener("popstate", returnToFeed);
    // Reload discards the panel. Return to its feed entry once, including
    // under React's development effect replay.
    if (
      !recovering.current &&
      (history.state?.viewingOpen || history.state?.viewingGuard)
    ) {
      recovering.current = true;
      history.go(history.state.viewingOpen ? -2 : -1);
    }
    const active = entry;
    return () => {
      window.removeEventListener("popstate", returnToFeed);
      window.clearTimeout(active.current?.timer);
    };
  }, []);

  function open() {
    if (entry.current) return;
    entry.current = { y: window.scrollY, closing: false };
    history.pushState({ viewingGuard: true }, "");
    history.pushState({ viewingOpen: true }, "");
    setPanel("form");
  }
  function close() {
    const current = entry.current;
    if (!current || current.closing) return;
    current.closing = true;
    history.go(-2);
  }
  function completed() {
    // Back during a save leaves the buyer in the feed. The database-backed
    // status there conveys the outcome without reopening the receipt.
    setPanel((previous) => (previous === "hidden" ? "idle" : "receipt"));
  }
  return {
    open,
    close,
    completed,
    mounted: panel !== "idle",
    visible: panel === "form" || panel === "receipt",
  };
}
