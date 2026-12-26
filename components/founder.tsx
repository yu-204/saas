"use client";
import { useState } from "react";
export function FounderForm({ logout = false }: { logout?: boolean }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      method="post"
      action={logout ? "/api/admin/session" : "/api/session"}
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const key = new FormData(form).get("key");
        form.reset();
        setBusy(true);
        try {
          const result = await fetch(
            logout ? "/api/admin/session" : "/api/session",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-Viewfolio": "founder",
              },
              body: JSON.stringify({ key }),
            },
          );
          if (result.ok || (logout && result.status === 401))
            location.replace(logout ? "/login" : "/admin");
          else
            setMessage(
              result.status === 429
                ? "Please wait a minute before trying again."
                : "Sign-in failed. Check your founder key.",
            );
        } catch {
          setMessage("Connection failed. Try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {!logout && (
        <label className="block text-sm font-medium">
          Founder key
          <input
            name="key"
            type="password"
            required
            autoComplete="current-password"
            className="mt-2 block min-h-12 w-full rounded-lg border border-secondary px-3"
          />
        </label>
      )}
      {message && (
        <p role="alert" className="text-red-800">
          {message}
        </p>
      )}
      <button
        className={
          logout
            ? "min-h-11 text-sm font-medium underline"
            : "min-h-12 w-full rounded-lg bg-forest text-white"
        }
        disabled={busy}
      >
        {logout ? "Sign out" : "Sign in"}
      </button>
    </form>
  );
}
