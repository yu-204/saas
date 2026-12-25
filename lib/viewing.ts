import { z } from "zod";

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
      slots.length > 0 &&
      new Set(slots.map((s) => s.day + s.period)).size === slots.length &&
      slots.every((s) => arrival <= s.day && s.day <= departure)
    );
  });
export type Viewing = z.infer<typeof viewing>;
