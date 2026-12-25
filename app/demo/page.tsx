import { Collection } from "@/components/collection";
import { demo } from "@/lib/database";
export const metadata = { title: demo().agency + " | Buyer demo" };
export default function Demo() {
  return <Collection data={demo()} />;
}
