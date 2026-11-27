import { z } from "zod";
import { idSchema, moneySchema } from "./common";

export const paymentMethodSchema = z.enum(["cash", "multicaixa_express"]);
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;

// The MVP only records the payment; it never processes it.
export const createPaymentSchema = z.object({
  bookingId: idSchema,
  method: paymentMethodSchema,
  amountKz: moneySchema,
});
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;

export const failPaymentSchema = z.object({
  reason: z.string().min(3).max(500).optional(),
});
export type FailPaymentInput = z.infer<typeof failPaymentSchema>;
