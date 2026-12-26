import { Collection } from "@/components/collection";
import { demo } from "@/lib/database";
export const dynamic = "force-dynamic";
export const metadata = { title: "Viewfolio | Buyer demo" };
export default async function Demo() {
  const data = await demo();
  if (!data)
    return <main className="wrap py-20">Demo currently unavailable.</main>;
  return <Collection data={data} />;
}
