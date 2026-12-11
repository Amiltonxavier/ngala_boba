import { z } from "zod";
import { dateSchema, idSchema, modalitySchema, moneySchema, serviceModeSchema } from "./common";

export const createServiceRequestSchema = z.object({
  categoryId: idSchema,
  title: z.string().min(5).max(120),
  description: z.string().min(10).max(2000),
  modality: modalitySchema,
  serviceMode: serviceModeSchema.default("ESTABLISHMENT"),
  desiredDate: dateSchema,
  city: z.string().min(2).max(80),
  neighborhood: z.string().min(2).max(80),
  /** Up to three reference images previously uploaded with `purpose=request_reference`. */
  imageUrls: z.array(z.url()).max(3, "Podes anexar no máximo 3 imagens.").optional(),
}).strict();
export type CreateServiceRequestInput = z.infer<typeof createServiceRequestSchema>;

export const createProposalSchema = z.object({
  priceKz: moneySchema.min(100),
  message: z.string().min(5).max(1000),
  validUntil: z.iso.datetime(),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  /** Time reserved for the proposed service, used to build the booking window. */
  durationMinutes: z.number().int().min(15).max(480).default(60),
}).strict();
export type CreateProposalInput = z.infer<typeof createProposalSchema>;

export const proposalFormSchema = z.object({
  priceKz: z.string().trim(),
  message: z.string().trim(),
  validUntil: z.string().trim(),
  startTime: z.string().trim().optional(),
  duration: z.string().trim(),
});
export type ProposalFormInput = z.infer<typeof proposalFormSchema>;

export const proposalStatusSchema = z.enum(["pending", "accepted", "rejected", "expired", "closed"]);

export const serviceRequestStatusSchema = z.enum(["open", "closed"]);
