import { forbidden, notFound } from "next/navigation";
import { Collection } from "@/components/collection";
import { privateCollection } from "@/lib/database";
const title = "Your personalised property shortlist | Solara Homes";
export const metadata = {
  title,
  robots: { index: false, follow: false },
  openGraph: { title },
};
export default async function PrivatePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const data = await privateCollection((await params).token);
  if (!data) notFound();
  if (data === "forbidden") forbidden();
  return <Collection data={data} />;
}
