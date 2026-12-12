import { z } from "zod";

export const idSchema = z.uuid();
export const emailSchema = z.email().max(255).transform((value) => value.toLowerCase().trim());

// Angolan mobile numbers: 9 digits starting with 9, optionally prefixed by
// +244/244. Spaces and hyphens are accepted on input and stripped.
const angolaPhonePattern = /^(?:\+244|244)?(9\d{8})$/;

/** Returns the canonical `+2449XXXXXXXX` form, or `null` when the number is not a valid Angolan mobile. */
export function normalizeAngolaPhone(value: string): string | null {
  const compact = value.trim().replace(/[\s-]/g, "");
  const match = angolaPhonePattern.exec(compact);
  return match ? `+244${match[1]}` : null;
}

export const phoneSchema = z
  .string()
  .transform((value) => normalizeAngolaPhone(value))
  .refine((value): value is string => value !== null, {
    message: "Introduz um número de telemóvel válido de Angola (+244 9XX XXX XXX).",
  });
export const dateSchema = z.iso.date();
export const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const moneySchema = z.number().int().nonnegative();

export const paginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().optional(),
});

/** Pagination state carried in the response envelope `meta` for every list endpoint. */
export const pageMetaSchema = z.object({
  nextCursor: z.uuid().nullable(),
  total: z.number().int().nonnegative(),
});
export type PageMeta = z.infer<typeof pageMetaSchema>;

export interface Paginated<T> {
  items: T[];
  meta: PageMeta;
}

export const roleSchema = z.enum(["customer", "provider", "organization_admin", "admin"]);
export type Role = z.infer<typeof roleSchema>;

// The MVP supports appointments at the provider's salon only.
export const modalitySchema = z.literal("salon");
export type Modality = z.infer<typeof modalitySchema>;

/** Where the service happens: at the establishment, at the client's home, or both. */
export const serviceModeSchema = z.enum(["ESTABLISHMENT", "DOMICILE", "BOTH"]);
export type ServiceMode = z.infer<typeof serviceModeSchema>;

export const bookingStatusSchema = z.enum([
  "pending",
  "confirmed",
  "in_progress",
  "awaiting_confirmation",
  "completed",
  "cancelled",
  "expired",
  "disputed",
  "no_show",
]);
export type BookingStatus = z.infer<typeof bookingStatusSchema>;

export const paymentStatusSchema = z.enum([
  "pending",
  "processing",
  "paid",
  "failed",
  "cancelled",
  "refunded",
  "partially_refunded",
]);
export type PaymentStatus = z.infer<typeof paymentStatusSchema>;

export function successEnvelope<T>(data: T, meta: unknown = null) {
  return { success: true as const, data, meta };
}

export function errorEnvelope(code: string, message: string, details: unknown = null) {
  return { success: false as const, error: { code, message, details } };
}
