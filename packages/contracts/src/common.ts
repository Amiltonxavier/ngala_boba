import { z } from "zod";

export const idSchema = z.uuid();
export const emailSchema = z.email().max(255).transform((value) => value.toLowerCase().trim());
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

export const bookingStatusSchema = z.enum([
  "pending",
  "confirmed",
  "in_progress",
  "completed",
  "cancelled",
  "expired",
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
