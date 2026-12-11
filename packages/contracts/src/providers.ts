import { z } from "zod";
import { idSchema, modalitySchema } from "./common";

export const createProviderSchema = z.object({
  displayName: z.string().min(2).max(120),
  bio: z.string().min(10).max(2000),
  categoryIds: z.array(idSchema).min(1),
  city: z.string().min(2).max(80),
  neighborhood: z.string().min(2).max(80),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  serviceRadiusKm: z.number().min(1).max(100).default(25),
  modalities: z.array(modalitySchema).min(1),
  photoUrl: z.url().nullable().optional(),
}).strict();
export type CreateProviderInput = z.infer<typeof createProviderSchema>;

export const portfolioSchema = z.object({
  id: idSchema,
  providerId: idSchema,
  imageUrl: z.url(),
  caption: z.string(),
  createdAt: z.coerce.date(),
});
export type PortfolioItem = z.infer<typeof portfolioSchema>;

export const providerPortfolioInputSchema = z.object({
  imageUrl: z.url(),
  caption: z.string().trim().min(2).max(200),
}).strict();
export type ProviderPortfolioInput = z.infer<typeof providerPortfolioInputSchema>;

export const providerPortfolioUpdateSchema = providerPortfolioInputSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, { message: "Indica pelo menos um campo a actualizar." });
export type ProviderPortfolioUpdateInput = z.infer<typeof providerPortfolioUpdateSchema>;

export const providerLocationSchema = z.object({
  id: idSchema,
  providerId: idSchema,
  label: z.string(),
  latitude: z.number(),
  longitude: z.number(),
});
export type ProviderLocationItem = z.infer<typeof providerLocationSchema>;

export const providerLocationInputSchema = z.object({
  label: z.string().trim().min(2).max(120),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
}).strict();
export type ProviderLocationInput = z.infer<typeof providerLocationInputSchema>;

export const providerLocationUpdateSchema = providerLocationInputSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, { message: "Indica pelo menos um campo a actualizar." });
export type ProviderLocationUpdateInput = z.infer<typeof providerLocationUpdateSchema>;

export const submitVerificationSchema = z.object({
  documentType: z.enum(["id", "passport", "professional_license"]),
  documentUrl: z.url(),
});
export type SubmitVerificationInput = z.infer<typeof submitVerificationSchema>;

/** Channel used to reveal a provider contact; the phone itself is never logged. */
export const providerContactChannelSchema = z.enum(["call", "whatsapp", "sms", "email"]);
export type ProviderContactChannel = z.infer<typeof providerContactChannelSchema>;

export const providerContactRevealSchema = z.object({
  channel: providerContactChannelSchema,
});
export type ProviderContactRevealInput = z.infer<typeof providerContactRevealSchema>;

export const travelTierSchema = z.object({
  distanceUpToKm: z.number().int().positive(),
  feeKz: z.number().int().nonnegative(),
});
export type TravelTierInput = z.infer<typeof travelTierSchema>;

export const travelConfigSchema = z.object({
  baseLatitude: z.number().min(-90).max(90),
  baseLongitude: z.number().min(-180).max(180),
  maxRadiusKm: z.number().int().positive().max(500),
  minValueKz: z.number().int().nonnegative().nullable().optional(),
  distanceFactor: z.number().positive().max(10).default(1.3),
  tiers: z.array(travelTierSchema).min(1),
}).strict();
export type TravelConfigInput = z.infer<typeof travelConfigSchema>;

export const travelConfigFormSchema = z.object({
  baseLatitude: z.string().trim(),
  baseLongitude: z.string().trim(),
  maxRadiusKm: z.string().trim(),
  minValueKz: z.string().trim().optional(),
  distanceFactor: z.string().trim(),
  tiers: z.array(z.object({ distanceUpToKm: z.string().trim(), feeKz: z.string().trim() })),
});
export type TravelConfigFormInput = z.infer<typeof travelConfigFormSchema>;

export const providerProfileFormSchema = z.object({
  displayName: z.string().trim(),
  bio: z.string().trim(),
  categoryIds: z.array(z.string()),
  zoneId: z.string().nullable(),
  radius: z.string().trim(),
  photoUrl: z.string().nullable().optional(),
});
export type ProviderProfileFormInput = z.infer<typeof providerProfileFormSchema>;
