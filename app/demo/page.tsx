import { Collection } from "@/components/collection";
import { demo } from "@/lib/database";
export const metadata = { title: "Solara Homes | Buyer demo" };
export default function Demo() {
  return <Collection data={demo()} />;
}
