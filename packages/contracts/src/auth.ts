import { z } from "zod";
import { emailSchema, idSchema, phoneSchema, roleSchema } from "./common";

export const registerSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: emailSchema,
  phone: phoneSchema,
}).strict();
export type RegisterInput = z.infer<typeof registerSchema>;

export const requestOtpSchema = z.object({ email: emailSchema });
export type RequestOtpInput = z.infer<typeof requestOtpSchema>;

export interface RequestOtpResponse {
  sentTo: string;
  expiresAt: string;
  devCode?: string;
  /** Link de pré-visualização quando o SMTP é Ethereal (captura, não entrega real). */
  mailPreviewUrl?: string;
}

export const verifyOtpSchema = z.object({
  email: emailSchema,
  code: z.string().regex(/^\d{6}$/),
});
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;

/**
 * Editable profile fields. `null` clears an optional value; `phone` is required
 * for every account, so it can only be replaced with another valid number.
 */
export const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  phone: phoneSchema.optional(),
  city: z.union([z.string().min(2).max(80), z.null()]).optional(),
  neighborhood: z.union([z.string().min(2).max(80), z.null()]).optional(),
  /** Where the new location came from; recorded with the consent date. */
  locationSource: z.enum(["device", "manual"]).optional(),
  avatarUrl: z.union([z.url(), z.null()]).optional(),
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const manualLocationSchema = z.object({
  city: z.string().trim().min(2).max(80),
  neighborhood: z.string().trim().min(2).max(80),
}).strict();
export type ManualLocationInput = z.infer<typeof manualLocationSchema>;

export const sessionSchema = z.object({
  accessToken: z.string(),
  expiresAt: z.iso.datetime(),
  user: z.object({
    id: idSchema,
    fullName: z.string(),
    email: emailSchema,
    role: roleSchema,
    isVerified: z.boolean(),
    /** `Provider.isVerified`: identity approved by the admin, not the email OTP. */
    providerIsVerified: z.boolean(),
    /** Saved discovery location, so a new login does not ask for it again. */
    city: z.string().nullable(),
    neighborhood: z.string().nullable(),
  }),
});
export type Session = z.infer<typeof sessionSchema>;
