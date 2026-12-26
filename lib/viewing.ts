import { z } from "zod";

export const maxTripDays = 90;
const date = z.iso.date().refine((d) => !d.startsWith("0000"));
const slot = z.strictObject({
  day: date,
  period: z.enum(["morning", "afternoon"]),
});
export const viewing = z
  .strictObject({
    kind: z.enum(["video", "in_person"]),
    key: z.uuid(),
    selected: z.array(z.uuid()).min(1).max(15),
    arrival: date.nullable(),
    departure: date.nullable(),
    undecided: z.boolean(),
    slots: z.array(slot).max(60),
    note: z
      .string()
      .trim()
      .max(500)
      .refine((text) => !text.includes("\0")),
  })
  .refine((v) => {
    if (new Set(v.selected).size !== v.selected.length) return false;
    const { arrival, departure, slots } = v;
    if (v.undecided)
      return arrival === null && departure === null && slots.length === 0;
    return (
      !!arrival &&
      !!departure &&
      arrival <= departure &&
      Date.parse(departure) - Date.parse(arrival) < maxTripDays * 86400000 &&
      slots.length > 0 &&
      new Set(slots.map((s) => s.day + s.period)).size === slots.length &&
      slots.every((s) => arrival <= s.day && s.day <= departure)
    );
  });
export type Viewing = z.infer<typeof viewing>;

export type Receipt = {
  id: string;
  kind: Viewing["kind"];
  preview?: {
    arrival: string | null;
    departure: string | null;
    slots: Viewing["slots"];
    note: string | null;
    homes: {
      title: string;
      location: string;
      price: number;
      currency: string;
      selected: boolean;
      reason: string | null;
    }[];
  };
};

export function destinationDay(zone: string, now = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
