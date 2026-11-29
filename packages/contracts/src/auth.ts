import { z } from "zod";
import { emailSchema, idSchema, roleSchema } from "./common";

export const registerSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: emailSchema,
  phone: z.string().min(9).max(20).optional(),
}).strict();
export type RegisterInput = z.infer<typeof registerSchema>;

export const requestOtpSchema = z.object({ email: emailSchema });
export type RequestOtpInput = z.infer<typeof requestOtpSchema>;

export const verifyOtpSchema = z.object({
  email: emailSchema,
  code: z.string().regex(/^\d{6}$/),
});
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;

/** Editable profile fields. `null` clears an optional value. */
export const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  phone: z.union([z.string().min(9).max(20), z.null()]).optional(),
  city: z.union([z.string().min(2).max(80), z.null()]).optional(),
  neighborhood: z.union([z.string().min(2).max(80), z.null()]).optional(),
  avatarUrl: z.union([z.url(), z.null()]).optional(),
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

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
  }),
});
export type Session = z.infer<typeof sessionSchema>;
