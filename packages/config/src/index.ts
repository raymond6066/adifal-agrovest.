import { z } from "zod";

const booleanFromEnvironment = (defaultValue: boolean) =>
  z
    .union([z.boolean(), z.enum(["true", "false"])])
    .default(defaultValue)
    .transform((value) => (typeof value === "boolean" ? value : value === "true"));

export const platformModes = [
  "DEMO",
  "INTERNAL_PILOT",
  "APPLICATION_ONLY",
  "REGULATED_CROWDFUNDING",
  "PAUSED",
] as const;

const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_URL: z.url().default("http://localhost:3000"),
  APP_NAME: z.string().min(1).default("ADIFAL AGROVEST"),
  APP_TIMEZONE: z.string().default("Africa/Lagos"),
  APP_CURRENCY: z.string().length(3).default("NGN"),
  PLATFORM_MODE: z.enum(platformModes).default("DEMO"),
  DEMO_MODE: booleanFromEnvironment(true),
  DEMO_FIXTURE_MODE: booleanFromEnvironment(false),
  E2E_TEST_MODE: booleanFromEnvironment(false),
  AUTH_SECRET: z.string().min(32).default("development-only-secret-change-before-use"),
  FIELD_ENCRYPTION_KEY: z.string().min(16).default("development-encryption-key-change-me"),
  DATABASE_URL: z
    .string()
    .min(1)
    .default("postgresql://agrovest:agrovest_dev@localhost:5432/agrovest"),
  DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(50).default(10),
  REDIS_URL: z.string().min(1).default("redis://localhost:6379"),
  STORAGE_PROVIDER: z.enum(["LOCAL", "MINIO", "S3"]).default("MINIO"),
  S3_ENDPOINT: z.url().optional(),
  S3_REGION: z.string().default("us-east-1"),
  S3_BUCKET: z.string().default("agrovest-private"),
  S3_ACCESS_KEY: z.string().default("agrovest"),
  S3_SECRET_KEY: z.string().default("agrovest_local_only"),
  S3_FORCE_PATH_STYLE: booleanFromEnvironment(true),
  MAIL_PROVIDER: z.enum(["MOCK", "SMTP"]).default("SMTP"),
  SMTP_HOST: z.string().default("localhost"),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  SMTP_FROM: z.email().default("notifications@agrovest.local"),
  SMS_PROVIDER: z.enum(["MOCK", "TERMII", "TWILIO"]).default("MOCK"),
  PAYMENT_PROVIDER: z
    .enum(["MOCK_PAYMENT", "MANUAL_BANK_TRANSFER", "PAYSTACK", "FLUTTERWAVE"])
    .default("MOCK_PAYMENT"),
  KYC_PROVIDER: z.enum(["MOCK_KYC", "EXTERNAL_IDENTITY"]).default("MOCK_KYC"),
  MAP_PROVIDER: z.enum(["LOCAL", "MAPBOX", "GOOGLE"]).default("LOCAL"),
  MONITORING_PROVIDER: z.enum(["CONSOLE", "SENTRY", "OTEL"]).default("CONSOLE"),
  MOCK_PAYMENT_WEBHOOK_SECRET: z.string().min(16).default("local-webhook-secret-change-me"),
  CONTRIBUTION_RESERVATION_MINUTES: z.coerce.number().int().min(1).max(120).default(15),
  MAX_UPLOAD_BYTES: z.coerce.number().int().min(1024).max(50_000_000).default(10_485_760),
  METRICS_TOKEN: z.string().min(8).default("local-metrics-token"),
});

export type AppConfig = z.infer<typeof environmentSchema>;

let cachedConfig: AppConfig | undefined;

export function getConfig(environment: NodeJS.ProcessEnv = process.env): AppConfig {
  if (environment === process.env && cachedConfig) {
    return cachedConfig;
  }

  const parsed = environmentSchema.safeParse(environment);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "environment"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid ADIFAL AGROVEST configuration: ${issues}`);
  }

  if (parsed.data.NODE_ENV === "production") {
    if (parsed.data.AUTH_SECRET.includes("development-only")) {
      throw new Error("AUTH_SECRET must be replaced in production.");
    }
    if (parsed.data.DEMO_FIXTURE_MODE && !parsed.data.E2E_TEST_MODE) {
      throw new Error("DEMO_FIXTURE_MODE cannot be enabled in production.");
    }
  }

  if (environment === process.env) {
    cachedConfig = parsed.data;
  }
  return parsed.data;
}

export const demonstrationAssumptions = {
  referenceCostPerHectareMinor: 100_000_000n,
  minimumContributionMinor: 500_000n,
  unitSizeMinor: 1_000_000n,
  investorProfitShareBps: 3000,
  adifalProfitShareBps: 7000,
  fundingMode: "ALL_OR_NOTHING",
  returnType: "PROFIT_SHARE",
  currency: "NGN",
  timezone: "Africa/Lagos",
} as const;
