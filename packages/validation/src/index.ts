import { z } from "zod";

export const uuidSchema = z.uuid();

export const paginationSchema = z.object({
  cursor: z.string().min(1).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  sort: z.string().trim().max(50).optional(),
  direction: z.enum(["asc", "desc"]).default("desc"),
});

export const nigerianPhoneSchema = z
  .string()
  .trim()
  .regex(/^(\+234|0)[789][01]\d{8}$/, "Enter a valid Nigerian telephone number.");

export const moneyInputSchema = z
  .string()
  .trim()
  .regex(/^\d{1,15}(\.\d{1,2})?$/, "Enter a positive amount with at most two decimals.");

export const registrationSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.email().transform((value) => value.toLowerCase()),
  telephone: nigerianPhoneSchema,
  password: z
    .string()
    .min(12)
    .max(128)
    .regex(/[A-Z]/, "Include an uppercase letter.")
    .regex(/[a-z]/, "Include a lowercase letter.")
    .regex(/\d/, "Include a number.")
    .regex(/[^A-Za-z0-9]/, "Include a symbol."),
  acceptPrivacy: z.literal(true),
  acceptTerms: z.literal(true),
  referralCode: z.string().trim().max(32).optional(),
});

export const loginSchema = z.object({
  email: z.email().transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(128),
});

export const contributionReservationSchema = z.object({
  campaignId: z.uuid(),
  amount: moneyInputSchema,
  unitCount: z.coerce.number().int().positive().max(100_000).optional(),
  consent: z.literal(true),
  riskAcknowledged: z.literal(true),
  idempotencyKey: z.string().min(16).max(100),
});

export const kycSubmissionSchema = z.object({
  investorType: z.enum(["INDIVIDUAL", "ORGANISATION"]),
  legalName: z.string().trim().min(2).max(160),
  dateOfBirth: z.iso.date().optional(),
  incorporationNumber: z.string().trim().max(80).optional(),
  address: z.string().trim().min(5).max(240),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  country: z.string().trim().min(2).max(80),
  nationality: z.string().trim().min(2).max(80),
  identificationType: z.enum(["NIN", "PASSPORT", "DRIVERS_LICENCE", "CAC"]),
  identificationNumber: z.string().trim().min(4).max(80),
  taxId: z.string().trim().max(80).optional(),
  occupationOrSector: z.string().trim().min(2).max(120),
  politicallyExposed: z.boolean(),
  sourceOfFunds: z.string().trim().min(2).max(200),
  nextOfKinName: z.string().trim().min(2).max(120),
  nextOfKinTelephone: nigerianPhoneSchema,
});

export const fieldLogSchema = z.object({
  campaignId: z.uuid(),
  plotId: z.uuid(),
  activity: z.string().trim().min(3).max(200),
  condition: z.string().trim().min(3).max(300),
  challenge: z.string().trim().max(500).optional(),
  correctiveAction: z.string().trim().max(500).optional(),
  nextAction: z.string().trim().min(3).max(300),
  completionPercent: z.coerce.number().int().min(0).max(100),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  offlineCreatedAt: z.iso.datetime(),
  idempotencyKey: z.string().min(16).max(100),
});

export const incidentSchema = z.object({
  campaignId: z.uuid(),
  category: z.enum([
    "DROUGHT",
    "FLOODING",
    "FIRE",
    "PEST",
    "DISEASE",
    "MORTALITY",
    "THEFT",
    "SECURITY",
    "EQUIPMENT_FAILURE",
    "INPUT_SHORTAGE",
    "LABOUR_ISSUE",
    "DELAYED_PLANTING",
    "DELAYED_HARVEST",
    "CROP_FAILURE",
    "MARKET_PRICE_SHOCK",
    "TRANSPORT_FAILURE",
    "STORAGE_LOSS",
    "QUALITY_REJECTION",
    "REGULATORY_ISSUE",
    "OTHER",
  ]),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  summary: z.string().trim().min(10).max(1000),
  action: z.string().trim().min(3).max(1000),
  idempotencyKey: z.string().min(16).max(100),
});

export const standardErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    requestId: z.string(),
    details: z.record(z.string(), z.unknown()).optional(),
  }),
});

export type StandardError = z.infer<typeof standardErrorSchema>;

export function safeIdentifier(value: string): string {
  if (value.length <= 4) return "****";
  return `${value.slice(0, 2)}${"*".repeat(Math.min(8, value.length - 4))}${value.slice(-2)}`;
}

export function safeBankAccount(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits.length < 4 ? "****" : `******${digits.slice(-4)}`;
}
