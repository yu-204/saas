import {
  Bath,
  BedDouble,
  CalendarDays,
  MapPin,
  Scaling,
  Sunrise,
  Wallet,
  House,
} from "lucide-react";
import { Card, Badge } from "./ui";
import type { BuyerCollection } from "@/lib/security/buyer";
const euros = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});
function PropertyCard({
  home: p,
}: {
  home: BuyerCollection["properties"][number];
}) {
  return (
    <Card>
      <div className="aspect-[1.56] overflow-hidden">
        <div
          role="img"
          aria-label={p.alt}
          className="aspect-square -translate-y-[18%] bg-[url(/alicante.png)] bg-size-[303%_202%]"
          style={{
            backgroundPosition:
              [0.25, 50, 99.75][p.photo % 3] +
              "% " +
              (p.photo < 3 ? 0.5 : 99.5) +
              "%",
          }}
        />
      </div>
      <div className="p-5">
        <p className="text-[22px] font-bold tracking-tight text-forest">
          {euros.format(p.price)}
        </p>
        <h3 className="mt-1 text-xl text-charcoal">{p.title}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-[#58645e]">
          <MapPin size={15} />
          {p.location}
        </p>
        <div className="spec my-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-4 text-sm">
          <span className="flex gap-2">
            <BedDouble />
            {p.bedrooms} bed{p.bedrooms !== 1 && "s"}
          </span>
          <span className="flex gap-2">
            <Bath />
            {p.bathrooms} bath{p.bathrooms !== 1 && "s"}
          </span>
          <span className="flex gap-2">
            <Scaling />
            {p.area} m²
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {p.features.map((f) => (
            <Badge key={f}>{f}</Badge>
          ))}
        </div>
      </div>
    </Card>
  );
}
export function Collection({ data: d }: { data: BuyerCollection }) {
  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="wrap flex h-17 items-center justify-between md:h-20">
          <div className="flex items-center gap-2 font-serif text-2xl tracking-tight text-forest md:text-[29px]">
            <Sunrise
              className="size-8 text-clay md:size-10"
              strokeWidth={1.5}
            />
            {d.agency}
          </div>
          <Badge className="rounded-full border border-line bg-ivory px-3 py-1.5">
            <span className="mr-2 size-1.5 rounded-full bg-clay" />
            Buyer demo
          </Badge>
        </div>
      </header>
      <main className="wrap pb-12">
        <section className="intro mt-5 rounded-2xl p-5 sm:mt-8 sm:p-9">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-forest">
            <MapPin className="text-clay" size={17} />
            {d.destination}
          </p>
          <h1 className="mt-3 text-[32px] leading-tight sm:text-[42px]">
            Welcome, {d.buyer}
          </h1>
          <p className="mt-2 text-[15px] text-[#43584f] sm:text-base">
            {d.agent} has picked {d.properties.length} homes for your upcoming
            trip to Alicante.
          </p>
          <ul className="spec mt-5 flex flex-wrap gap-x-6 gap-y-3 text-[13px] font-medium text-forest sm:text-sm">
            <li className="flex gap-2">
              <CalendarDays />
              {d.dates}
            </li>
            <li className="flex gap-2">
              <Wallet />
              Up to {euros.format(d.budget)}
            </li>
            <li className="flex gap-2">
              <House />
              {d.purpose}
            </li>
          </ul>
        </section>
        <div className="mt-7 mb-5 flex flex-wrap items-baseline justify-between gap-1 sm:mt-9">
          <h2 className="text-2xl sm:text-[28px]">
            Your collection{" "}
            <span className="ml-1 text-lg font-normal text-secondary">
              ({d.properties.length})
            </span>
          </h2>
          <p className="text-xs text-[#57635e] sm:text-sm">
            Fictional listings · Illustrative images
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {d.properties.map((p) => (
            <PropertyCard key={p.title} home={p} />
          ))}
        </div>
      </main>
    </>
  );
}
