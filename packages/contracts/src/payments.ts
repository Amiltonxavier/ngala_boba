import { z } from "zod";
import { idSchema, moneySchema } from "./common";

export const paymentMethodSchema = z.enum(["cash", "multicaixa_express"]);
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;

export const createPaymentSchema = z.object({
  bookingId: idSchema,
  method: paymentMethodSchema,
  phone: z.string().min(9).max(20).optional(),
});
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
