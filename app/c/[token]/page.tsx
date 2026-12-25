import { cache } from "react";
import { forbidden, notFound } from "next/navigation";
import { Collection } from "@/components/collection";
import { privateCollection } from "@/lib/database";
type Props = { params: Promise<{ token: string }> };
const read = cache(privateCollection);
export async function generateMetadata({ params }: Props) {
  const data = await read((await params).token);
  const title =
    "Your personalised property shortlist" +
    (data && data !== "forbidden" ? " | " + data.agency : "");
  return {
    title,
    robots: { index: false, follow: false },
    openGraph: { title },
  };
}
export default async function PrivatePage({ params }: Props) {
  const data = await read((await params).token);
  if (!data) notFound();
  if (data === "forbidden") forbidden();
  return <Collection data={data} privateLink />;
}
