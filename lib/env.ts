import { z } from "zod";

function emptyStringToUndefined(value: unknown): unknown {
  return typeof value === "string" && value.trim() === "" ? undefined : value;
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
    APP_URL: z.string().url(),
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
  })
  .superRefine((values, context) => {
    if (values.NODE_ENV === "production" && new URL(values.APP_URL).protocol !== "https:") {
      context.addIssue({
        code: "custom",
        path: ["APP_URL"],
        message: "must use HTTPS in production",
      });
    }

    const groups = [
      ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET"],
      [
        "SMTP_HOST",
        "SMTP_PORT",
        "SMTP_USER",
        "SMTP_PASSWORD",
        "SMTP_ENCRYPTION",
        "SMTP_FROM_ADDRESS",
        "SMTP_FROM_NAME",
      ],
    ] as const;

    for (const group of groups) {
      const configured = group.some((key) => {
        const value = values[key];
        return value !== undefined && String(value).trim() !== "";
      });
      if (configured || values.NODE_ENV === "production") {
        for (const key of group) {
          const value = values[key];
          if (value === undefined || String(value).trim() === "") {
            context.addIssue({
              code: "custom",
              path: [key],
              message: "is required when this integration is configured",
            });
          }
        }
      }
    }

    const googleKeys = [
      "GOOGLE_CLIENT_ID",
      "GOOGLE_CLIENT_SECRET",
      "GOOGLE_REDIRECT_URI",
    ] as const;
    if (googleKeys.some((key) => values[key] !== undefined)) {
      for (const key of googleKeys) {
        if (values[key] === undefined) {
          context.addIssue({
            code: "custom",
            path: [key],
            message: "is required when Google login is configured",
          });
        }
      }
    }

    const lorrigoKeys = [
      "LORRIGO_BASE_URL",
      "LORRIGO_API_EMAIL",
      "LORRIGO_API_PASSWORD",
      "LORRIGO_API_TOKEN",
      "LORRIGO_WEBHOOK_SECRET",
    ] as const;
    const lorrigoConfigured =
      lorrigoKeys.some((key) => {
        const value = values[key];
        return value !== undefined && String(value).trim() !== "";
      }) || values.NODE_ENV === "production";

    if (lorrigoConfigured) {
      for (const key of [
        "LORRIGO_BASE_URL",
        "LORRIGO_API_EMAIL",
        "LORRIGO_WEBHOOK_SECRET",
        "LORRIGO_PICKUP_NAME",
        "LORRIGO_PICKUP_ADDRESS",
        "LORRIGO_PICKUP_CITY",
        "LORRIGO_PICKUP_STATE",
        "LORRIGO_PICKUP_PINCODE",
        "LORRIGO_PICKUP_PHONE",
      ] as const) {
        const value = values[key];
        if (value === undefined || String(value).trim() === "") {
          context.addIssue({
            code: "custom",
            path: [key],
            message: "is required when Lorrigo is configured",
          });
        }
      }

      if (values.NODE_ENV === "production") {
        for (const key of [
          "LORRIGO_DEFAULT_LENGTH",
          "LORRIGO_DEFAULT_WIDTH",
          "LORRIGO_DEFAULT_HEIGHT",
          "LORRIGO_DEFAULT_WEIGHT",
          "LORRIGO_CONNECT_TIMEOUT",
          "LORRIGO_REQUEST_TIMEOUT",
        ] as const) {
          if (values[key] === undefined) {
            context.addIssue({
              code: "custom",
              path: [key],
              message: "is required in production",
            });
          }
        }
      }

      if (!values.LORRIGO_API_PASSWORD && !values.LORRIGO_API_TOKEN) {
        context.addIssue({
          code: "custom",
          path: ["LORRIGO_API_PASSWORD"],
          message: "or LORRIGO_API_TOKEN is required when Lorrigo is configured",
        });
      }
    }

    if (values.NODE_ENV === "production" && values.REDIS_URL === undefined) {
      context.addIssue({
        code: "custom",
        path: ["REDIS_URL"],
        message: "is required in production",
      });
    }

    if (values.NODE_ENV === "production" && values.MAIL_QUEUE_SECRET === undefined) {
      context.addIssue({
        code: "custom",
        path: ["MAIL_QUEUE_SECRET"],
        message: "is required in production",
      });
    }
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

export function loadEnv(): ServerEnv {
  const result = serverEnvSchema.safeParse(process.env);

  if (!result.success) {
    if (process.env.NEXT_PHASE === "phase-production-build") {
      return BUILD_PHASE_PLACEHOLDER_ENV;
    }
    const names = [...new Set(result.error.issues.map((issue) => String(issue.path[0])))].sort();
    throw new Error(`Invalid server environment configuration. Check: ${names.join(", ")}`);
  }

  return result.data;
}
