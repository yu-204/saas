import type { fixture } from "../database/fixture";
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
    agent: agency.agent_name,
    buyer,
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
        photo,
        alt,
      }) => ({
        title,
        location,
        price,
        bedrooms,
        bathrooms,
        area,
        features,
        photo,
        alt,
      }),
    ),
  };
}
export type BuyerCollection = ReturnType<typeof toBuyer>;
