import { z } from "zod";
import {
  bookingStatusSchema,
  dateSchema,
  idSchema,
  moneySchema,
  paymentStatusSchema,
  timeSchema,
} from "./common";

export const availabilityQuerySchema = z.object({
  providerId: idSchema,
  serviceId: idSchema,
  date: dateSchema,
});
export type AvailabilityQuery = z.infer<typeof availabilityQuerySchema>;

export const createBookingSchema = z.object({
  serviceId: idSchema,
  providerId: idSchema.optional(),
  organizationId: idSchema.optional(),
  date: dateSchema,
  startTime: timeSchema,
  modality: z.enum(["salon", "home", "agreed"]),
  addonIds: z.array(idSchema).default([]),
  travelAddress: z.string().max(240).optional(),
});
export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export const cancelBookingSchema = z.object({
  reason: z.string().min(3).max(500).optional(),
});

export const rescheduleBookingSchema = z.object({
  date: dateSchema,
  startTime: timeSchema,
});

export const quoteSchema = z.object({
  servicePriceKz: moneySchema,
  addonTotalKz: moneySchema,
  travelKz: moneySchema,
  commissionKz: moneySchema,
  platformFeeKz: moneySchema,
  totalKz: moneySchema,
  providerPayoutKz: moneySchema,
});

export const bookingSchema = z.object({
  id: idSchema,
  reference: z.string(),
  status: bookingStatusSchema,
  paymentStatus: paymentStatusSchema,
  serviceName: z.string(),
  providerName: z.string(),
  date: dateSchema,
  startTime: timeSchema,
  endTime: timeSchema,
  modality: z.enum(["salon", "home", "agreed"]),
  quote: quoteSchema,
  freeCancellationAt: z.iso.datetime(),
  createdAt: z.iso.datetime(),
});
export type Booking = z.infer<typeof bookingSchema>;
