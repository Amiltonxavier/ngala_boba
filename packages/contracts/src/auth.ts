import { z } from "zod";
import { emailSchema, idSchema, roleSchema } from "./common";

export const registerSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: emailSchema,
  phone: z.string().min(9).max(20).optional(),
  role: roleSchema.default("customer"),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const requestOtpSchema = z.object({ email: emailSchema });
export type RequestOtpInput = z.infer<typeof requestOtpSchema>;

export const verifyOtpSchema = z.object({
  email: emailSchema,
  code: z.string().regex(/^\d{6}$/),
});
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;

export const sessionSchema = z.object({
  accessToken: z.string(),
  expiresAt: z.iso.datetime(),
  user: z.object({
    id: idSchema,
    fullName: z.string(),
    email: emailSchema,
    role: roleSchema,
    isVerified: z.boolean(),
  }),
});
export type Session = z.infer<typeof sessionSchema>;
