import "dotenv/config";
import { z } from "zod";

const envSchema = z
  .object({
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
    SENTRY_ENVIRONMENT: z.string().default("development"),
    LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error", "fatal"]).default("info"),
    // Escape hatch for tests/tools that provision the schema without the
    // migration history; never set it in production.
    SKIP_MIGRATION_CHECK: z.enum(["true", "false", "1", "0"]).default("false"),
    STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
    STORAGE_LOCAL_DIR: z.string().default("uploads"),
    STORAGE_PUBLIC_BASE_URL: z.string().default(""),
    STORAGE_MAX_BYTES: z.coerce.number().int().positive().default(5 * 1024 * 1024),
    S3_BUCKET: z.string().default(""),
    S3_REGION: z.string().default(""),
    S3_ENDPOINT: z.string().default(""),
    S3_ACCESS_KEY_ID: z.string().default(""),
    S3_SECRET_ACCESS_KEY: z.string().default(""),
    S3_PUBLIC_BASE_URL: z.string().default(""),
    S3_FORCE_PATH_STYLE: z.enum(["true", "false"]).default("true"),
    // Base used to build public share links. It includes the `/api/v1` prefix.
    PUBLIC_SHARE_BASE_URL: z.string().default("http://localhost:3000/api/v1"),
  })
  .superRefine((value, ctx) => {
    if (value.STORAGE_DRIVER !== "s3") return;
    const required = [
      "S3_BUCKET",
      "S3_REGION",
      "S3_ACCESS_KEY_ID",
      "S3_SECRET_ACCESS_KEY",
      "S3_PUBLIC_BASE_URL",
    ] as const;
    for (const key of required) {
      if (!value[key].trim()) {
        ctx.addIssue({ code: "custom", path: [key], message: `${key} é obrigatório com STORAGE_DRIVER=s3.` });
      }
    }
  });

export const env = envSchema.parse(process.env);
export const isDevOtp = env.DEV_OTP === "true";
