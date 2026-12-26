import "./admin.css";
import { workspace, type Workspace } from "@/lib/database/workspace";
import { FounderForm } from "@/components/founder";
import { AdminForm, WorkspaceNavigation } from "@/components/admin-form";
import { AgencyForm, GroupForm, HomeForm } from "./forms";

type Query = { agency?: string; collection?: string; view?: string };
const money = (value: number, currency: string) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
  }).format(value);
const base = (agency: string, collection?: string) =>
  "/admin?agency=" + agency + (collection ? "&collection=" + collection : "");

function History({ data }: { data: Workspace }) {
  return (
    <section className="space-y-4">
      <h2>Agent summary</h2>
      <p className="muted">
        Submitted choices only · Availability in {data.agency.timezone} local
        time
      </p>
      {!data.history.length && (
        <p className="panel">
          No preferences or viewing requests submitted yet.
        </p>
      )}
      {data.history.map((s) => (
        <article key={s.id} className="panel space-y-4">
          <div className="row">
            <h3>
              {
                {
                  shortlist_only: "Preferences submitted",
                  video: "Video viewing requested",
                  in_person: "In-person viewing requested",
                }[s.request_type]
              }
            </h3>
            <span className="muted">{s.created}</span>
          </div>
          {s.request_type !== "shortlist_only" && (
            <div className="rounded-lg bg-sage p-4">
              <strong>Availability</strong>
              <p>
                {s.arrival
                  ? s.arrival + " – " + s.departure
                  : "Dates undecided"}
              </p>
              {s.availability_slots.map((slot) => (
                <p key={slot.day + slot.period}>
                  {slot.day} · {slot.period}
                </p>
              ))}
              {s.buyer_note && (
                <p className="mt-2 whitespace-pre-wrap">
                  Buyer note · {s.buyer_note}
                </p>
              )}
            </div>
          )}
          {["saved", "rejected"].map((status) => (
            <div key={status}>
              <h4 className="eyebrow">
                {status === "saved"
                  ? "Submitted shortlist"
                  : "Rejection reasons"}
              </h4>
              {!s.homes.some((h) => h.status === status) && (
                <p className="muted">None</p>
              )}
              {s.homes
                .filter((h) => h.status === status)
                .map((h, i) => (
                  <div key={i} className="row border-b border-line py-3">
                    <div>
                      <strong>{h.title}</strong>
                      <p className="muted">
                        {h.area} · {money(h.price, h.currency)}
                      </p>
                    </div>
                    {h.selected ? (
                      <span className="chip">Viewing requested</span>
                    ) : status === "rejected" ? (
                      <span>{h.reason ?? "No reason given"}</span>
                    ) : null}
                  </div>
                ))}
            </div>
          ))}
        </article>
      ))}
    </section>
  );
}
function CollectionTools({ data }: { data: Workspace }) {
  const { agency, group: g, homes } = data;
  if (!g) return null;
  const scope = { agency: agency.id, collection: g.id };
  const link = base(agency.id, g.id);
  const active = homes.filter((h) => !h.withdrawn).length;
  return (
    <>
      <div className="panel space-y-4">
        <div className="row">
          <div>
            <h2>Private link</h2>
            <small>
              {g.state} · Expires {g.expiry} UTC
            </small>
          </div>
          {g.state === "Active" && (
            <AdminForm
              {...scope}
              action="revoke"
              variant="danger"
              label="Revoke link"
              confirm="Revoke this private link now?"
            />
          )}
        </div>
        {g.state !== "Expired" && (
          <AdminForm
            {...scope}
            action="link"
            label={
              g.state === "Active"
                ? "Replace private link"
                : "Generate private link"
            }
            confirm={
              g.state === "Active"
                ? "The current link will stop working immediately. Replace it?"
                : undefined
            }
          />
        )}
      </div>
      <section className="panel space-y-3">
        <div className="row">
          <h2>Homes · {active}/15</h2>
          {active < 15 && (
            <a className="primary" href={link + "&view=property"}>
              Add property
            </a>
          )}
        </div>
        {!active && (
          <p className="muted">Add the first property to this collection.</p>
        )}
        {homes.map((h) => (
          <div key={h.membership} className="row border-t border-line pt-3">
            <div className="flex min-w-0 flex-[1_1_220px] items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={h.image}
                alt=""
                className="size-16 shrink-0 rounded-lg object-cover"
              />
              <div>
                <h3>{h.title}</h3>
                <p className="muted">
                  {h.approx_location} · {money(h.price, h.currency)}
                </p>
                {h.internal_source_note && (
                  <details>
                    <summary>Internal source</summary>
                    <p>{h.internal_source_note}</p>
                  </details>
                )}
              </div>
            </div>
            {h.withdrawn ? (
              <span className="chip">Withdrawn</span>
            ) : (
              <AdminForm
                {...scope}
                action="withdraw"
                variant="secondary"
                label="Withdraw"
                confirm={
                  "Withdraw " +
                  h.title +
                  " from this collection? Submitted choices will be retained."
                }
              >
                <input type="hidden" name="membership" value={h.membership} />
              </AdminForm>
            )}
          </div>
        ))}
      </section>
      <div className="panel">
        <details>
          <summary>Edit collection</summary>
          <GroupForm agency={agency} source={g} />
        </details>
        <details>
          <summary>Duplicate collection</summary>
          <GroupForm agency={agency} source={g} duplicate />
        </details>
        {g.published ? (
          <p className="py-3">
            Visible on the{" "}
            <a className="underline" href="/demo">
              public demo
            </a>
            . Revoking a private link does not remove the demo.
          </p>
        ) : (
          <details>
            <summary>Use as public demo</summary>
            <AdminForm
              {...scope}
              action="publish"
              label="Publish demo"
              confirm="Replace the public demo with this fictional collection?"
            >
              <label>
                <input required type="checkbox" name="fictional" value="yes" />
                All names, notes and properties are fictional and safe to
                publish.
              </label>
            </AdminForm>
          </details>
        )}
        <details>
          <summary>Erase collection</summary>
          <AdminForm
            {...scope}
            action="erase"
            variant="danger"
            label="Permanently erase"
            confirm="Permanently erase this collection and all its submissions? This cannot be undone."
          >
            <p>
              Deletes this collection, private access, feedback and all
              submitted requests, including any associated demo visitor copies.
              Other collections remain intact.
            </p>
            <label>
              Type ERASE {g.buyer_reference} to continue
              <input name="confirmation" autoComplete="off" required />
            </label>
          </AdminForm>
        </details>
      </div>
    </>
  );
}
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const q = await searchParams;
  const data = await workspace(q.agency, q.collection);
  const { agency: a, group: g } = data;
  const url = base(a.id, g?.id);
  const view = q.view ?? (g ? "overview" : "collection");
  const heading =
    view === "agency"
      ? "New agency"
      : view === "settings"
        ? "Agency settings"
        : view === "property"
          ? "New property"
          : view === "collection"
            ? "New collection"
            : g?.buyer_reference;
  return (
    <div className="workspace">
      <header className="border-b border-line bg-white">
        <div className="wrap row min-h-18 py-3">
          <div className="flex flex-wrap items-center gap-4">
            <strong className="font-heading text-2xl tracking-tight text-forest">
              Viewfolio
            </strong>
            <span className="hidden sm:block">
              <span className="chip">Founder workspace</span>
            </span>
          </div>
          <FounderForm logout />
        </div>
      </header>
      <main className="wrap grid items-start gap-6 py-6 md:grid-cols-[260px_minmax(0,1fr)] lg:gap-9 lg:py-10">
        <WorkspaceNavigation>
          <nav aria-label="Agencies">
            <p className="eyebrow mb-2">Agencies</p>
            {data.agencies.map((item) => (
              <a
                key={item.id}
                href={base(item.id)}
                className={
                  "flex min-h-11 items-center gap-2 rounded-lg px-3 font-semibold " +
                  (item.id === a.id ? "bg-forest text-white" : "hover:bg-ivory")
                }
              >
                {item.logo_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    alt=""
                    src={item.logo_url}
                    className="size-7 rounded bg-white object-contain"
                  />
                )}
                {item.name}
              </a>
            ))}
            <a
              className="flex min-h-11 items-center px-3 font-medium text-forest"
              href="/admin?view=agency"
            >
              + New agency
            </a>
          </nav>
          <nav className="border-t border-line pt-5" aria-label="Collections">
            <p className="eyebrow mb-2">Buyer collections</p>
            {data.groups.map((item) => (
              <a
                className={
                  "block rounded-lg p-3 " +
                  (g?.id === item.id ? "bg-sage" : "hover:bg-ivory")
                }
                key={item.id}
                href={base(a.id, item.id)}
              >
                <strong>{item.buyer_reference}</strong>
                <small>
                  {item.destination_label}
                  {item.published ? " · Public demo" : ""}
                </small>
              </a>
            ))}
            <a
              className="secondary mt-3 w-full"
              href={base(a.id) + "&view=collection"}
            >
              + New collection
            </a>
          </nav>
          <a
            className="flex min-h-11 items-center justify-center underline"
            href={url + "&view=settings"}
          >
            Agency settings
          </a>
        </WorkspaceNavigation>
        <section className="min-w-0 space-y-5">
          <div className="row">
            <div>
              <p className="eyebrow mb-2">
                {view === "agency" ? "Founder workspace" : a.name}
              </p>
              <h1>{heading}</h1>
            </div>
            {g && ["summary", "overview"].includes(view) ? (
              <a
                className="secondary"
                href={view === "overview" ? url + "&view=summary" : url}
              >
                {view === "overview"
                  ? "Agent summary (" + data.history.length + ")"
                  : "Back to collection"}
              </a>
            ) : (
              <a className="secondary" href={url}>
                Cancel
              </a>
            )}
          </div>
          {view === "agency" || view === "settings" ? (
            <section className="panel">
              <AgencyForm data={view === "settings" ? a : undefined} />
            </section>
          ) : view === "collection" || !g ? (
            <section className="panel">
              <GroupForm agency={a} />
            </section>
          ) : view === "property" ? (
            <section className="panel">
              <HomeForm agency={a.id} collection={g.id} />
            </section>
          ) : view === "summary" ? (
            <History data={data} />
          ) : (
            <>
              <p className="muted">
                {g.destination_label} · {g.language.toUpperCase()} ·{" "}
                {a.agent_name}
                {g.published ? " · Public demo" : ""}
              </p>
              {g.introduction && (
                <p className="whitespace-pre-line">{g.introduction}</p>
              )}
              <CollectionTools data={data} />
            </>
          )}
        </section>
      </main>
    </div>
  );
}
