"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ArrowUpRight,
  Bath,
  BedDouble,
  ChevronLeft,
  ChevronRight,
  Images,
  MapPin,
  Scaling,
} from "lucide-react";
import type { BuyerCollection, Property } from "@/lib/security/buyer";
import { Choices, SaveStatus, SendBar, usePreferences } from "./preferences";
import { UploadedImage } from "./uploaded-image";
import { Photo } from "./photo";

const label = "Fictional listings · Illustrative images";
const money = (currency = "EUR") =>
  new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  });
function Summary({
  home: p,
  detail = false,
}: {
  home: Property;
  detail?: boolean;
}) {
  const Title = detail ? "h2" : "h3";
  return (
    <>
      <p className="flex items-center gap-1.5 text-sm text-[#535e59]">
        <MapPin size={15} />
        {p.location}
      </p>
      <Title
        id={detail ? "property-heading" : undefined}
        className="mt-1 text-[22px] leading-tight"
      >
        {p.title}
      </Title>
      <p className="mt-2 text-xl font-semibold tracking-tight">
        {money(p.currency).format(p.price)}
      </p>
      <div className="spec mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-4 text-sm">
        <span>
          <BedDouble />
          {p.bedrooms} beds
        </span>
        <span>
          <Bath />
          {p.bathrooms} bath{p.bathrooms !== 1 && "s"}
        </span>
        <span>
          <Scaling />
          {p.area} m²
        </span>
      </div>
    </>
  );
}
function Brand({ data }: { data: BuyerCollection }) {
  return (
    <div className="brand flex min-w-0 items-center gap-2 text-xl font-semibold tracking-tight sm:text-2xl">
      {data.theme.logo?.startsWith("/media/") ? (
        <UploadedImage
          src={data.theme.logo}
          alt=""
          className="size-10 shrink-0 object-contain"
        />
      ) : (
        data.theme.logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={data.theme.logo}
            alt=""
            className="size-9 object-contain sm:size-11"
          />
        )
      )}
      {data.agency}
    </div>
  );
}
function Details({
  home,
  agent,
  children,
}: {
  home: Property;
  agent: string;
  children: React.ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const count = home.images.length;
  const move = (step: number) => setIndex((i) => (i + step + count) % count);
  const touch = useRef(0);
  return (
    <main className="wrap my-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
      <section aria-label="Photo gallery">
        <div
          className="relative aspect-[1.65] overflow-hidden rounded-xl bg-white sm:aspect-[2]"
          onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const dx = e.changedTouches[0].clientX - touch.current;
            if (Math.abs(dx) > 55) move(dx < 0 ? 1 : -1);
          }}
        >
          <Photo image={home.images[index]} eager large />
          <button
            className="gallery-nav left-2"
            aria-label="Previous photo"
            onClick={() => move(-1)}
          >
            <ChevronLeft />
          </button>
          <button
            className="gallery-nav right-2"
            aria-label="Next photo"
            onClick={() => move(1)}
          >
            <ChevronRight />
          </button>
          <span className="counter" aria-live="polite">
            {index + 1} / {count}
          </span>
        </div>
        <p className="mt-2 text-xs">{label}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          {home.images.map((image, i) => (
            <button
              key={image.src}
              aria-label={"Show " + image.alt}
              aria-pressed={index === i}
              className="h-14 w-24 overflow-hidden rounded-md aria-pressed:outline-2 aria-pressed:outline-offset-2"
              onClick={() => setIndex(i)}
            >
              <Photo image={image} />
            </button>
          ))}
        </div>
      </section>
      <article className="rounded-xl border border-line bg-white p-5 text-charcoal sm:p-7">
        <Summary home={home} detail />
        <div className="mt-4">{children}</div>
        <ul className="my-5 flex flex-wrap gap-2">
          {home.features.map((f) => (
            <li key={f} className="rounded-md bg-ivory px-2 py-1.5 text-sm">
              {f}
            </li>
          ))}
        </ul>
        <p className="leading-relaxed">{home.description}</p>
        {home.agentNote && (
          <aside className="mt-5 border-l-3 border-[var(--accent)] pl-4 text-sm leading-relaxed">
            <strong>A note from {agent}</strong>
            <p>{home.agentNote}</p>
          </aside>
        )}
      </article>
    </main>
  );
}
export function Collection({
  data: d,
  privateLink = false,
}: {
  data: BuyerCollection;
  privateLink?: boolean;
}) {
  const preferences = usePreferences(privateLink, d);
  const dialog = useRef<HTMLDialogElement>(null);
  const closing = useRef(false);
  function closeProperty() {
    if (!dialog.current?.open || closing.current) return;
    closing.current = true;
    history.back();
  }
  const returnY = useRef(0);
  useEffect(() => {
    function returnToFeed() {
      if (!dialog.current?.open) return;
      dialog.current.close();
      window.scrollTo(0, returnY.current);
    }
    window.addEventListener("popstate", returnToFeed);
    return () => window.removeEventListener("popstate", returnToFeed);
  }, []);
  const [selected, setSelected] = useState<Property | null>(null);
  return (
    <div
      className="buyer"
      lang={d.language}
      style={d.theme.variables as CSSProperties}
    >
      <header className="border-b border-line bg-white">
        <div className="wrap flex min-h-18 items-center justify-between gap-2 py-3 sm:min-h-20">
          <Brand data={d} />
          <span className="shrink-0 rounded-full border border-line bg-ivory px-3 py-1.5 text-xs font-medium text-charcoal">
            {privateLink ? "Private collection" : "Buyer demo"}
          </span>
        </div>
      </header>
      <main className="wrap pb-12">
        <section className="my-7 flex flex-wrap items-center justify-between gap-5 sm:my-10">
          <div>
            <p className="flex items-center gap-1.5 text-sm font-medium">
              <MapPin size={16} />
              {d.destination}
            </p>
            <h1 className="mt-2 text-[34px] leading-tight sm:text-[44px]">
              Welcome, {d.buyer}
            </h1>
            <p className="mt-2 text-[15px] sm:text-base">
              {d.agentPhoto && (
                <UploadedImage
                  src={d.agentPhoto}
                  alt=""
                  className="mr-2 inline-block size-10 rounded-full object-cover"
                />
              )}
              {d.agent} has shortlisted {d.properties.length}{" "}
              {d.properties.length === 1 ? "home" : "homes"} for sale.
            </p>
          </div>
          <p className="max-w-lg whitespace-pre-line text-sm leading-relaxed">
            {d.introduction}
          </p>
        </section>
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-1 border-t border-current/20 pt-6">
          <h2 className="text-2xl sm:text-[28px]">
            Your collection ({d.properties.length})
          </h2>
          <p className="text-xs sm:text-sm">{label}</p>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {d.properties.map((p, i) => (
            <article
              key={p.propertyId ?? p.images[0].src}
              className="group relative overflow-hidden rounded-xl border border-line bg-white text-charcoal focus-within:outline-2 focus-within:outline-offset-2"
            >
              <div className="relative">
                <div className="relative aspect-[1.55] bg-ivory">
                  <Photo image={p.images[0]} eager={i === 0} />
                  <span className="counter">
                    <Images size={15} />
                    {p.images.length} photos
                  </span>
                </div>
                <div className="p-5">
                  <Summary home={p} />
                  <button
                    aria-haspopup="dialog"
                    onClick={() => {
                      returnY.current = window.scrollY;
                      closing.current = false;
                      history.pushState({ propertyOpen: true }, "");
                      setSelected(p);
                      dialog.current?.showModal();
                      dialog.current?.scrollTo(0, 0);
                    }}
                    aria-label={"View " + p.title}
                    className="absolute inset-0 flex justify-end p-5 focus:outline-none"
                  >
                    <span className="action mt-auto mb-[70px] grid size-11 place-items-center rounded-full">
                      <ArrowUpRight size={21} />
                    </span>
                  </button>
                </div>
              </div>
              <div className="px-5 pb-5">
                <Choices controller={preferences} index={i} />
              </div>
            </article>
          ))}
        </div>
      </main>
      <SendBar controller={preferences} collection={d} />
      <dialog
        className="buyer fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none"
        ref={dialog}
        aria-labelledby="property-heading"
        onCancel={(event) => {
          event.preventDefault();
          closeProperty();
        }}
        onClose={() => setSelected(null)}
      >
        <header className="border-b border-line bg-white">
          <div className="wrap flex min-h-18 items-center justify-between gap-2 py-2">
            <Brand data={d} />
            <button
              className="action flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-3 text-sm font-medium"
              onClick={closeProperty}
            >
              <ChevronLeft size={18} />
              Back<span className="hidden sm:inline"> to collection</span>
            </button>
          </div>
        </header>
        {selected && (
          <Details home={selected} agent={d.agent}>
            <Choices
              controller={preferences}
              index={d.properties.indexOf(selected)}
            />
            <div className="mt-2 text-xs">
              <SaveStatus controller={preferences} />
            </div>
          </Details>
        )}
      </dialog>
    </div>
  );
}
