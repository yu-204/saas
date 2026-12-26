export default function Unauthorized() {
  return (
    <main className="wrap py-20">
      <h1 className="mb-4 text-3xl">Sign in to continue</h1>
      <a href="/login" className="underline">
        Founder sign-in
      </a>
    </main>
  );
}
