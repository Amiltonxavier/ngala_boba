import { z } from "zod";
import { idSchema, modalitySchema, moneySchema, serviceModeSchema } from "./common";

export const categorySchema = z.object({
  id: idSchema,
  name: z.string(),
  slug: z.string(),
  parentId: idSchema.nullable(),
  icon: z.string().nullable(),
});
export type Category = z.infer<typeof categorySchema>;

export const createCategorySchema = z.object({
  name: z.string().min(2).max(80),
  slug: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/),
  parentId: idSchema.optional(),
  icon: z.string().optional(),
  isActive: z.boolean().optional(),
});
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;

export const updateCategorySchema = z
  .object({
    name: z.string().min(2).max(80).optional(),
    slug: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/).optional(),
    parentId: idSchema.nullable().optional(),
    icon: z.string().max(80).nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .strict();
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

export const addonSchema = z.object({
  name: z.string().min(2).max(80),
  priceKz: moneySchema,
  durationMinutes: z.number().int().nonnegative().default(0),
});

export const createServiceSchema = z.object({
  categoryId: idSchema,
  name: z.string().min(3).max(120),
  description: z.string().min(10).max(2000),
  priceKz: moneySchema.min(100),
  homeSurchargePercent: z.number().int().min(0).max(100).optional(),
  durationMinutes: z.number().int().min(15).max(480),
  modalities: z.array(modalitySchema).min(1),
  serviceMode: serviceModeSchema.default("ESTABLISHMENT"),
  photos: z.array(z.url().max(500)).max(6).default([]),
  addons: z.array(addonSchema).default([]),
  isActive: z.boolean().default(true),
}).strict();
export type CreateServiceInput = z.infer<typeof createServiceSchema>;

export const updateServiceSchema = createServiceSchema.partial();

export const serviceEditorFormSchema = z.object({
  name: z.string().trim(),
  description: z.string().trim(),
  price: z.string().trim(),
  duration: z.string().trim(),
  categoryId: z.string().nullable(),
  serviceMode: z.enum(["ESTABLISHMENT", "DOMICILE", "BOTH"]),
  homeSurchargePercent: z.string().trim(),
  isActive: z.boolean(),
  photos: z.array(z.string()),
  addons: z.array(z.object({ name: z.string().trim(), priceKz: z.string().trim(), durationMinutes: z.string().trim() })),
});
export type ServiceEditorFormInput = z.infer<typeof serviceEditorFormSchema>;
