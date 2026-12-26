import type { fixture } from "../database/fixture";
import { buyerTheme } from "./theme";
export function toBuyer(data: typeof fixture) {
  const { agency, buyer, budget, dates, destination, purpose } = data;
  if (
    agency.id !== data.agency_id ||
    data.properties.length > 15 ||
    data.properties.some(
      (p) => p.collection_id !== data.id || p.agency_id !== agency.id,
    )
  )
    throw new Error("Invalid collection scope");
  return {
    agency: agency.name,
    theme: buyerTheme(agency),
    agent: agency.agent_name,
    timezone: agency.timezone,
    buyer,
    introduction:
      purpose +
      " · Up to " +
      new Intl.NumberFormat("en-IE", {
        style: "currency",
        currency: "EUR",
        maximumFractionDigits: 0,
      }).format(budget) +
      " · Planned visit · " +
      dates,
    budget,
    dates,
    destination,
    purpose,
    properties: data.properties.map(
      ({
        title,
        location,
        price,
        bedrooms,
        bathrooms,
        area,
        features,
        description,
        agentNote,
        images,
      }) => ({
        title,
        location,
        price,
        bedrooms,
        bathrooms,
        area,
        features,
        description,
        agentNote,
        images: images.map(({ src, alt }) => ({ src, alt })),
      }),
    ),
  };
}
type Seed = ReturnType<typeof toBuyer>;
export type Property = Seed["properties"][number] & {
  currency?: string;
  propertyId?: string;
};
export type BuyerCollection = Omit<
  Seed,
  "budget" | "purpose" | "dates" | "properties"
> & { properties: Property[]; agentPhoto?: string | null; language?: string };
