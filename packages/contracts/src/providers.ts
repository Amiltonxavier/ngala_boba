import { z } from "zod";
import { idSchema, modalitySchema } from "./common";

export const createProviderSchema = z.object({
  displayName: z.string().min(2).max(120),
  bio: z.string().min(10).max(2000),
  categoryIds: z.array(idSchema).min(1),
  city: z.string().min(2).max(80),
  neighborhood: z.string().min(2).max(80),
  addressLabel: z.string().max(160).optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  serviceRadiusKm: z.number().min(1).max(100).default(25),
  modalities: z.array(modalitySchema).min(1),
  photoUrl: z.url().optional(),
});
export type CreateProviderInput = z.infer<typeof createProviderSchema>;

export const portfolioSchema = z.object({
  id: idSchema,
  providerId: idSchema,
  imageUrl: z.url(),
  caption: z.string(),
});
export type PortfolioItem = z.infer<typeof portfolioSchema>;

export const submitVerificationSchema = z.object({
  documentType: z.enum(["id", "passport", "professional_license"]),
  documentUrl: z.url(),
});
