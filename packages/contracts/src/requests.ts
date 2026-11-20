import { z } from "zod";
import { dateSchema, idSchema, modalitySchema, moneySchema } from "./common";

export const createServiceRequestSchema = z.object({
  categoryId: idSchema,
  title: z.string().min(5).max(120),
  description: z.string().min(10).max(2000),
  modality: modalitySchema,
  desiredDate: dateSchema,
  city: z.string().min(2).max(80),
  neighborhood: z.string().min(2).max(80),
  photoUrl: z.url().optional(),
});
export type CreateServiceRequestInput = z.infer<typeof createServiceRequestSchema>;

export const createProposalSchema = z.object({
  priceKz: moneySchema.min(100),
  travelKz: moneySchema.default(0),
  message: z.string().min(5).max(1000),
  validUntil: z.iso.datetime(),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
});
export type CreateProposalInput = z.infer<typeof createProposalSchema>;

export const proposalStatusSchema = z.enum(["pending", "accepted", "rejected", "expired", "closed"]);
