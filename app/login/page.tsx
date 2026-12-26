import { FounderForm } from "@/components/founder";
export default function Login() {
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <section className="w-full max-w-sm rounded-2xl border border-line bg-white p-7">
        <p className="mb-6 text-sm font-semibold text-forest">Viewfolio</p>
        <h1 className="mb-6 text-3xl">Founder sign-in</h1>
        <FounderForm />
      </section>
    </main>
  );
}
