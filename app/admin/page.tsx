import { requireFounder } from "@/lib/security/founder";
import { FounderForm } from "@/components/founder";
export default async function Admin() {
  await requireFounder();
  return (
    <main className="wrap py-10">
      <h1>Founder workspace</h1>
      <FounderForm logout />
    </main>
  );
}
