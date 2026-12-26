import { headingFonts } from "./theme";
import { z } from "zod";
export class InputError extends Error {}
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((v) => !v.includes("\0"));
const required = (max: number) => text(max).refine(Boolean);
const language = z.enum(["en", "es", "fr"]);
const id = z.uuid();
const file = z.instanceof(File);
const colour = z.string().regex(/^#[a-fA-F0-9]{6}$/);
const collection = {
  agency: id,
  buyer: required(90),
  destination: required(100),
  language,
  introduction: text(1000),
};
const scope = { agency: id, collection: id };
const count = z
  .string()
  .regex(/^\d{1,2}$/)
  .transform(Number);
const schema = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("agency"),
    agency: id.optional(),
    name: required(100),
    agent: required(100),
    email: z.email().max(254),
    language,
    timezone: required(80).refine(
      (v) => v === "UTC" || Intl.supportedValuesOf("timeZone").includes(v),
    ),
    accent: colour,
    background: colour,
    font: z.enum(headingFonts),
    logo: file.optional(),
    portrait: file.optional(),
  }),
  z.strictObject({ action: z.literal("collection"), ...collection }),
  z.strictObject({ action: z.literal("edit"), ...collection, collection: id }),
  z.strictObject({
    action: z.literal("duplicate"),
    ...collection,
    collection: id,
  }),
  z.strictObject({
    action: z.literal("property"),
    ...scope,
    title: required(140),
    location: required(140),
    price: z
      .string()
      .regex(/^\d{1,12}(\.\d{1,2})?$/)
      .refine((n) => Number(n) > 0),
    currency: z
      .string()
      .refine((v) => Intl.supportedValuesOf("currency").includes(v)),
    bedrooms: count,
    bathrooms: count,
    area: z
      .string()
      .regex(/^[1-9]\d{0,6}$/)
      .transform(Number),
    features: z.array(required(90)).length(3),
    description: required(4000),
    note: text(1000),
    internal: text(1000),
    photos: z.array(file).min(1).max(8),
  }),
  z.strictObject({ action: z.literal("withdraw"), ...scope, membership: id }),
  z.strictObject({
    action: z.literal("erase"),
    ...scope,
    confirmation: required(100),
  }),
  z.strictObject({
    action: z.literal("publish"),
    ...scope,
    fictional: z.literal("yes"),
  }),
  z.strictObject({ action: z.literal("revoke"), ...scope }),
  z.strictObject({ action: z.literal("link"), ...scope }),
]);
export type AdminInput = z.infer<typeof schema>;
export function parseAdmin(form: FormData) {
  const fields: Record<string, unknown> = Object.create(null);
  for (const name of new Set(form.keys())) {
    const values = form
      .getAll(name)
      .filter((v) => !(v instanceof File && !v.name && !v.size));
    if (!values.length) continue;
    fields[name] =
      name === "photos" || name === "features" || values.length > 1
        ? values
        : values[0];
  }
  const result = schema.safeParse(fields);
  if (!result.success)
    throw new InputError("Check the form fields, dates and uploaded files.");
  return result.data;
}
