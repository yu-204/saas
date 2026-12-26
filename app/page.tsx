import { demo } from "@/lib/database";
import { Photo } from "@/components/photo";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function Home() {
  const d = await demo();
  return (
    <main className="wrap grid min-h-svh items-center gap-8 py-10 md:grid-cols-2">
      <div>
        <p className="text-xl font-bold tracking-tight text-forest">
          Viewfolio
        </p>
        <h1 className="my-6 max-w-lg text-4xl leading-[1.08] sm:text-5xl">
          Know which properties your buyers want to visit before they land.
        </h1>
        <p className="mb-7 max-w-sm text-secondary">
          {d ? (
            <>
              Explore the {d.destination} shortlist prepared by {d.agency} for{" "}
              {d.buyer}.
            </>
          ) : (
            "The buyer demo is currently unavailable."
          )}
        </p>
        {d && (
          <Button asChild>
            <a href="/demo">
              Experience the buyer demo <ArrowRight size={18} />
            </a>
          </Button>
        )}
      </div>
      {d?.properties.length ? (
        <figure>
          <div className="aspect-[1.35] rounded-2xl overflow-hidden">
            <Photo image={d.properties[0].images[0]} large eager />
          </div>
          <figcaption className="mt-2 text-sm">
            Fictional listings · Illustrative images
          </figcaption>
        </figure>
      ) : null}
    </main>
  );
}
