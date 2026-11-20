import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url(),
  PORT: z.coerce.number().int().positive().default(3000),
  JWT_SECRET: z.string().min(16),
  JWT_EXPIRES_IN: z.string().default("7d"),
  OTP_TTL_MINUTES: z.coerce.number().int().positive().default(10),
  DEV_OTP: z.enum(["true", "false"]).default("false"),
  COMMISSION_RATE: z.coerce.number().min(0).max(1).default(0.1),
  PLATFORM_FEE_KZ: z.coerce.number().int().nonnegative().default(1000),
  CANCEL_HOURS: z.coerce.number().int().positive().default(24),
  SMTP_HOST: z.string().default(""),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().default(""),
  SMTP_PASSWORD: z.string().default(""),
  MAIL_FROM: z.string().default("Ngala boba <nao-responda@ngalaboba.ao>"),
  SENTRY_DSN: z.string().default(""),
});

export const env = envSchema.parse(process.env);
export const isDevOtp = env.DEV_OTP === "true";
