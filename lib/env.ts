import { config as loadDotenv } from "dotenv";
import { z } from "zod";

function emptyStringToUndefined(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

const optionalString = z.preprocess(emptyStringToUndefined, z.string().optional());
const optionalUrl = z.preprocess(emptyStringToUndefined, z.string().url().optional());
const optionalRedisUrl = z.preprocess(
  emptyStringToUndefined,
  z
    .string()
    .url()
    .refine((value) => ["redis:", "rediss:"].includes(new URL(value).protocol))
    .optional(),
);
const optionalPositiveNumber = z.preprocess(
  emptyStringToUndefined,
  z.coerce.number().positive().optional(),
);
const optionalPositiveInteger = z.preprocess(
  emptyStringToUndefined,
  z.coerce.number().int().positive().optional(),
);

const serverEnvSchema = z
  .object({
    NODE_ENV: z.preprocess(
      emptyStringToUndefined,
      z.enum(["development", "test", "production"]).default("development"),
    ),
    APP_URL: z.preprocess(
      emptyStringToUndefined,
      z.string().url().default("https://pureera.co.in"),
    ),
    TRUST_PROXY: z.preprocess(
      emptyStringToUndefined,
      z.enum(["true", "false"]).default("false"),
    ),
    AUTH_SECRET: z.string().min(32),
    DATABASE_URL: z
      .string()
      .url()
      .refine((value) => new URL(value).protocol === "mysql:", {
        message: "must use the mysql: protocol",
      }),
    GOOGLE_CLIENT_ID: optionalString,
    GOOGLE_CLIENT_SECRET: optionalString,
    GOOGLE_REDIRECT_URI: optionalUrl,
    AUTH_GOOGLE_ID: optionalString,
    AUTH_GOOGLE_SECRET: optionalString,
    APPLE_ID: optionalString,
    APPLE_SECRET: optionalString,
    AUTH_APPLE_ID: optionalString,
    AUTH_APPLE_SECRET: optionalString,
    RAZORPAY_KEY_ID: optionalString,
    RAZORPAY_KEY_SECRET: optionalString,
    RAZORPAY_WEBHOOK_SECRET: optionalString,
    SMTP_HOST: optionalString,
    SMTP_PORT: optionalPositiveInteger,
    SMTP_USER: optionalString,
    SMTP_PASSWORD: optionalString,
    SMTP_ENCRYPTION: optionalString,
    SMTP_FROM_ADDRESS: z.preprocess(emptyStringToUndefined, z.string().email().optional()),
    SMTP_FROM_NAME: optionalString,
    MAIL_QUEUE_SECRET: z.preprocess(
      emptyStringToUndefined,
      z.string().min(32).optional(),
    ),
    LORRIGO_BASE_URL: optionalUrl,
    LORRIGO_API_EMAIL: optionalString,
    LORRIGO_API_PASSWORD: optionalString,
    LORRIGO_API_TOKEN: optionalString,
    LORRIGO_WEBHOOK_SECRET: optionalString,
    LORRIGO_PICKUP_NAME: optionalString,
    LORRIGO_PICKUP_ADDRESS: optionalString,
    LORRIGO_PICKUP_CITY: optionalString,
    LORRIGO_PICKUP_STATE: optionalString,
    LORRIGO_PICKUP_PINCODE: optionalString,
    LORRIGO_PICKUP_PHONE: optionalString,
    LORRIGO_DEFAULT_LENGTH: optionalPositiveNumber,
    LORRIGO_DEFAULT_WIDTH: optionalPositiveNumber,
    LORRIGO_DEFAULT_HEIGHT: optionalPositiveNumber,
    LORRIGO_DEFAULT_WEIGHT: optionalPositiveNumber,
    LORRIGO_CONNECT_TIMEOUT: optionalPositiveInteger,
    LORRIGO_REQUEST_TIMEOUT: optionalPositiveInteger,
    UPLOAD_DIR: optionalString,
    REDIS_URL: optionalRedisUrl,
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;

const BUILD_PHASE_PLACEHOLDER_ENV: ServerEnv = {
  NODE_ENV: "production",
  APP_URL: "https://localhost",
  TRUST_PROXY: "false",
  AUTH_SECRET: "build-phase-placeholder-secret-32-chars",
  DATABASE_URL: "mysql://build:build@localhost:3306/pureera",
  REDIS_URL: "redis://localhost:6379",
  MAIL_QUEUE_SECRET: "build-phase-placeholder-secret-32-chars",
};

let envFilesLoaded = false;

export function loadEnv(): ServerEnv {
  if (!envFilesLoaded && process.env.NEXT_PHASE !== "phase-production-build") {
    envFilesLoaded = true;
    loadDotenv({ path: [".env.local", ".env"], quiet: true });
  }

  const result = serverEnvSchema.safeParse(process.env);

  if (!result.success) {
    if (process.env.NEXT_PHASE === "phase-production-build") {
      return BUILD_PHASE_PLACEHOLDER_ENV;
    }
    const names = [...new Set(result.error.issues.map((issue) => String(issue.path[0])))].sort();
    throw new Error(`Invalid server environment configuration. Check: ${names.join(", ")}`);
  }

  return {
    ...result.data,
    GOOGLE_CLIENT_ID: result.data.GOOGLE_CLIENT_ID ?? result.data.AUTH_GOOGLE_ID,
    GOOGLE_CLIENT_SECRET: result.data.GOOGLE_CLIENT_SECRET ?? result.data.AUTH_GOOGLE_SECRET,
    APPLE_ID: result.data.APPLE_ID ?? result.data.AUTH_APPLE_ID,
    APPLE_SECRET: result.data.APPLE_SECRET ?? result.data.AUTH_APPLE_SECRET,
  };
}
