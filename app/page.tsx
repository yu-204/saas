import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui";
export default function Home() {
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
          See the six homes Solara Homes picked for James’s trip to Alicante.
        </p>
        <Button asChild>
          <a href="/demo">
            Experience the buyer demo <ArrowRight size={18} />
          </a>
        </Button>
      </div>
      <div
        aria-hidden
        className="aspect-square rounded-2xl bg-[url(/alicante.png)] bg-size-[303%_202%] bg-position-[0.25%_0.5%]"
      />
    </main>
  );
}
