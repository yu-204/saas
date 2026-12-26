"use client";
import { useEffect, useRef, useState } from "react";
import { Video, MapPin, X, Check } from "lucide-react";
import type { Preferences } from "@/lib/preferences";
import type { BuyerCollection } from "@/lib/security/buyer";
import {
  maxTripDays,
  destinationDay,
  type Viewing,
  type Receipt,
} from "@/lib/viewing";

function labelDay(day: string, zone: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(day + "T12:00:00Z"));
}
function tripDates(arrival: string, departure: string, zone: string) {
  const format = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return format
    .formatRange(
      new Date(arrival + "T12:00:00Z"),
      new Date(departure + "T12:00:00Z"),
    )
    .replace(/\s*–\s*/g, "–");
}
const kinds = { video: "Video", in_person: "In-person" };
function Payoff({
  receipt,
  zone,
  collection,
}: {
  receipt: Receipt;
  zone: string;
  collection: BuyerCollection;
}) {
  const p = receipt.preview;
  const rejected = p?.homes.filter((h) => !h.selected) ?? [];
  return (
    <div className="space-y-5">
      <div className="grid size-12 place-items-center rounded-full bg-sage text-forest">
        <Check />
      </div>
      <h2 id="view-title" tabIndex={-1} className="text-3xl">
        {kinds[receipt.kind]} viewing requested
      </h2>
      <p>
        {p
          ? "This demo request is saved. No agent has been contacted."
          : "Your request is saved. The agent still needs to agree a time with you."}
      </p>
      {p && (
        <section className="space-y-4 rounded-xl bg-ivory p-4">
          <p className="text-xs font-semibold uppercase tracking-widest">
            Fictional agent preview
          </p>
          <h3 className="text-lg">
            {collection.buyer} · {collection.destination.split(",")[0]} viewing
            trip
            {p.arrival && p.departure
              ? " · " + tripDates(p.arrival, p.departure, zone)
              : ""}
          </h3>
          <div>
            <h4>Selected homes</h4>
            {p.homes
              .filter((h) => h.selected)
              .map((h) => (
                <p key={h.title}>
                  {h.title} · {h.location} ·{" "}
                  {new Intl.NumberFormat("en-IE", {
                    style: "currency",
                    currency: h.currency,
                    maximumFractionDigits: 0,
                  }).format(h.price)}
                </p>
              ))}
          </div>
          <div>
            <h4>
              Availability · {collection.destination.split(",")[0]} local time
            </h4>
            {p.arrival && p.departure ? (
              <>
                <p>
                  {labelDay(p.arrival, zone)} – {labelDay(p.departure, zone)}
                </p>
                {p.slots.map((s) => (
                  <p key={s.day + s.period}>
                    {labelDay(s.day, zone)} · {s.period}
                  </p>
                ))}
              </>
            ) : (
              <p>Dates undecided</p>
            )}
          </div>
          {p.note && (
            <div>
              <h4>Buyer note</h4>
              <p className="whitespace-pre-wrap">{p.note}</p>
            </div>
          )}
          <div>
            <h4>Rejection reasons</h4>
            {rejected.length ? (
              rejected.map((h) => (
                <p key={h.title}>
                  {h.title} · {h.reason ?? "No reason given"}
                </p>
              ))
            ) : (
              <p>No homes rejected</p>
            )}
          </div>
        </section>
      )}
      {p && (
        <p className="text-center font-medium">
          Founding Agency Pilot · £99 / €119 once
        </p>
      )}
    </div>
  );
}

type Props = {
  collection: BuyerCollection;
  data: Preferences;
  submit: (v: Viewing) => Promise<Receipt>;
  demo: boolean;
  visible: boolean;
  completed: () => void;
  close: () => void;
};
export function ViewingDialog({
  collection,
  data,
  submit,
  close,
  demo,
  visible,
  completed,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const zone = collection.timezone;
  const today = destinationDay(zone);
  const homes = data.homes
    .map((h, i) => ({ ...h, property: collection.properties[i] }))
    .filter((h) => h.choice.status === "saved");
  const [selected, setSelected] = useState(() => homes.map((h) => h.id));
  const [kind, setKind] = useState<Viewing["kind"]>("video");
  const [arrival, setArrival] = useState(demo ? "2027-03-12" : "");
  const [departure, setDeparture] = useState(demo ? "2027-03-15" : "");
  const [undecided, setUndecided] = useState(false);
  const [slots, setSlots] = useState<Viewing["slots"]>([]);
  const [offset, setOffset] = useState(0);
  const [note, setNote] = useState("");
  const [receipt, setReceipt] = useState<Receipt>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(false);
  const attempt = useRef<{ signature: string; key: string } | null>(null);
  const locked = useRef(false);
  useEffect(() => {
    if (!visible) return;
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, [visible]);
  useEffect(() => {
    if (visible && receipt) {
      dialog.current?.querySelector<HTMLElement>("h2")?.focus();
      dialog.current?.scrollTo(0, 0);
    }
  }, [receipt, visible]);
  const datesReady =
    arrival >= today &&
    departure >= arrival &&
    departure.length === 10 &&
    arrival.length === 10;
  const days = datesReady
    ? Math.round((Date.parse(departure) - Date.parse(arrival)) / 86400000) + 1
    : 0;
  function resetSlots() {
    setSlots([]);
    setOffset(0);
  }
  async function send() {
    if (locked.current) return;
    const chosen = selected.filter((id) =>
      homes.some((home) => home.id === id),
    );
    if (!chosen.length) return setError("Select at least one home.");
    if (!undecided && days > maxTripDays)
      return setError("Choose up to 90 days, including arrival and departure.");
    if (!undecided && (!datesReady || !slots.length))
      return setError(
        "Choose your dates and at least one time, or select Dates undecided.",
      );
    const payload = {
      selected: chosen,
      kind,
      note,
      undecided,
      arrival: undecided ? null : arrival,
      departure: undecided ? null : departure,
      slots: undecided ? [] : slots,
    };
    const signature = JSON.stringify({
      ...payload,
      note: note.trim(),
      selected: [...chosen].sort(),
      slots: payload.slots.map((s) => s.day + s.period).sort(),
    });
    if (attempt.current?.signature !== signature)
      attempt.current = { signature, key: crypto.randomUUID() };
    locked.current = true;
    setBusy(true);
    setError("");
    setRetry(false);
    try {
      setReceipt(await submit({ ...payload, key: attempt.current.key }));
      completed();
    } catch (e) {
      const status = e instanceof Error ? e.message : "";
      if (status === "409") {
        setError(
          "Your saved homes changed. Review the latest choices above before sending again.",
        );
        return;
      }
      if (["403", "404"].includes(status)) {
        close();
        return;
      }
      setRetry(status !== "400");
      setError(
        status === "400"
          ? "Check the dates and saved homes, then try again."
          : "We couldn’t verify that your request was saved. Retry to check.",
      );
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  if (!visible) return null;
  return (
    <dialog
      ref={dialog}
      aria-labelledby="view-title"
      className="viewing m-auto max-h-[94dvh] w-[94%] max-w-lg rounded-2xl bg-white text-sm leading-relaxed text-charcoal backdrop:bg-black/50"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="p-4 sm:p-7">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="brand font-semibold">{collection.agency}</span>
          <button
            type="button"
            aria-label="Close viewing"
            disabled={busy}
            onClick={close}
            className="grid size-11 place-items-center rounded-full border border-line"
          >
            <X size={19} />
          </button>
        </div>
        {receipt ? (
          <>
            <Payoff collection={collection} receipt={receipt} zone={zone} />
            <button
              className="action mt-6 min-h-12 w-full rounded-lg font-semibold"
              onClick={close}
            >
              Back to homes
            </button>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <h2 className="text-2xl" id="view-title">
              Request a viewing
            </h2>
            <p className="mt-1 mb-5">
              Choose your homes and tell {collection.agent} when you’re free.
            </p>
            <fieldset disabled={busy} className="space-y-6">
              <fieldset>
                <legend>Viewing type</legend>
                <div className="grid grid-cols-2 gap-2">
                  {(["video", "in_person"] as const).map((k) => (
                    <button
                      type="button"
                      aria-pressed={kind === k}
                      className={`flex min-h-12 items-center justify-center gap-2 rounded-lg border border-line ${kind === k ? "action" : ""}`}
                      key={k}
                      onClick={() => setKind(k)}
                    >
                      {k === "video" ? (
                        <Video size={17} />
                      ) : (
                        <MapPin size={17} />
                      )}
                      {kinds[k]}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend>Saved homes</legend>
                {homes.map(({ id, property: p }) => (
                  <label
                    key={id}
                    className="flex min-h-12 items-center gap-3 border-b border-line py-2"
                  >
                    <input
                      type="checkbox"
                      checked={selected.includes(id)}
                      onChange={(e) =>
                        setSelected(
                          e.target.checked
                            ? [...selected, id]
                            : selected.filter((i) => i !== id),
                        )
                      }
                    />
                    <span>
                      {p.title} · {p.location}
                    </span>
                  </label>
                ))}
              </fieldset>
              <fieldset>
                <legend>Availability</legend>
                <p>
                  {collection.destination} · Local time ({zone})
                </p>
                <label className="flex min-h-12 items-center gap-3">
                  <input
                    type="checkbox"
                    checked={undecided}
                    onChange={(e) => setUndecided(e.target.checked)}
                  />
                  Dates undecided
                </label>
                {!undecided && (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label>
                        {kind === "video" ? "First available date" : "Arrival"}
                        <input
                          type="date"
                          required
                          min={today}
                          max="9999-12-31"
                          value={arrival}
                          onChange={(e) => {
                            setArrival(e.target.value);
                            resetSlots();
                          }}
                        />
                      </label>
                      <label>
                        {kind === "video" ? "Last available date" : "Departure"}
                        <input
                          type="date"
                          required
                          min={arrival || today}
                          max="9999-12-31"
                          value={departure}
                          onChange={(e) => {
                            setDeparture(e.target.value);
                            resetSlots();
                          }}
                        />
                      </label>
                    </div>
                    {days > maxTripDays && (
                      <p role="alert">
                        Choose up to 90 days, including arrival and departure.
                      </p>
                    )}
                    {days > 0 && days <= maxTripDays && (
                      <div className="mt-4 rounded-xl bg-ivory p-3">
                        <h4>Preferred times · {slots.length} selected</h4>
                        {Array.from(
                          { length: Math.min(days - offset, 7) },
                          (_, i) => {
                            const day = new Date(
                              Date.parse(arrival) + (i + offset) * 86400000,
                            )
                              .toISOString()
                              .slice(0, 10);
                            return (
                              <fieldset className="mt-3" key={day}>
                                <legend>{labelDay(day, zone)}</legend>
                                <div className="flex flex-wrap justify-between gap-1">
                                  {(["morning", "afternoon"] as const).map(
                                    (period) => {
                                      const checked = slots.some(
                                        (s) =>
                                          s.day === day && s.period === period,
                                      );
                                      return (
                                        <label
                                          className="flex min-h-11 items-center gap-1.5 capitalize"
                                          key={period}
                                        >
                                          <input
                                            type="checkbox"
                                            checked={checked}
                                            disabled={
                                              !checked && slots.length >= 60
                                            }
                                            onChange={(e) =>
                                              setSlots(
                                                e.target.checked
                                                  ? [...slots, { day, period }]
                                                  : slots.filter(
                                                      (s) =>
                                                        s.day !== day ||
                                                        s.period !== period,
                                                    ),
                                              )
                                            }
                                          />
                                          {period}
                                        </label>
                                      );
                                    },
                                  )}
                                </div>
                              </fieldset>
                            );
                          },
                        )}
                        {days > 7 && (
                          <div className="flex justify-between">
                            <button
                              type="button"
                              disabled={!offset}
                              className="min-h-11 underline"
                              onClick={() => setOffset(offset - 7)}
                            >
                              Earlier dates
                            </button>
                            <button
                              type="button"
                              disabled={offset + 7 >= days}
                              className="min-h-11 underline"
                              onClick={() => setOffset(offset + 7)}
                            >
                              Later dates
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </fieldset>
              <label className="block">
                <strong>Note for {collection.agent} (optional)</strong>
                <textarea
                  maxLength={500}
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  aria-describedby="note-help"
                />
                <span id="note-help">
                  Please leave out contact, passport and financial details.
                </span>
              </label>
              {error && (
                <p role="alert" className="font-medium text-red-800">
                  {error}
                </p>
              )}
              <button className="action min-h-12 w-full rounded-lg font-semibold">
                {busy
                  ? "Saving request…"
                  : retry
                    ? "Retry request"
                    : "Send viewing request"}
              </button>
            </fieldset>
          </form>
        )}
      </div>
    </dialog>
  );
}
