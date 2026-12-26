"use client";
import { useState, type ReactNode } from "react";
type Props = {
  action: string;
  agency?: string;
  collection?: string;
  children?: ReactNode;
  label: string;
  confirm?: string;
  variant?: "secondary" | "danger";
};
export function AdminForm({
  action,
  agency,
  collection,
  children,
  label,
  confirm,
  variant,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  if (link)
    return (
      <div className="space-y-3 rounded-lg bg-sage p-4">
        <label>
          Private link · shown once
          <input readOnly value={link} onFocus={(e) => e.target.select()} />
        </label>
        <p>Save this link now. Anyone with it can access this collection.</p>
        <button
          type="button"
          className="primary"
          onClick={() => location.reload()}
        >
          Done
        </button>
      </div>
    );
  return (
    <form
      method="post"
      action="/api/admin"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || (confirm && !window.confirm(confirm))) return;
        const body = new FormData(e.currentTarget);
        body.set("action", action);
        if (agency) body.set("agency", agency);
        if (collection) body.set("collection", collection);
        setBusy(true);
        setError("");
        try {
          const res = await fetch("/api/admin", {
            method: "POST",
            headers: { "X-Viewfolio": "founder" },
            body,
          });
          if (res.status === 401) {
            location.replace("/login");
            return;
          }
          const data = await res.json();
          if (!res.ok) {
            setError(data.error);
            return;
          }
          if (data.link) {
            setLink(location.origin + data.link);
            return;
          }
          const query = new URLSearchParams({ agency: data.agency });
          if (data.collection) query.set("collection", data.collection);
          location.replace("/admin?" + query);
        } catch {
          setError("Could not check the result. Refresh before trying again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy} className={children ? "space-y-4" : ""}>
        {children}
        {error && (
          <p role="alert" className="text-red-800">
            {error}
          </p>
        )}
        <button className={variant ?? "primary"}>
          {busy ? "Saving…" : label}
        </button>
      </fieldset>
    </form>
  );
}

export function WorkspaceNavigation({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <aside>
      <div className="md:hidden">
        <button
          className="secondary mb-2 w-full"
          aria-controls="workspace-menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? "Close navigation" : "Agencies and collections"}
        </button>
      </div>
      <div
        id="workspace-menu"
        className={`panel space-y-5 ${open ? "" : "hidden md:block"}`}
      >
        {children}
      </div>
    </aside>
  );
}
