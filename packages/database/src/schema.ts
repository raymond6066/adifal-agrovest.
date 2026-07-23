import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();
const id = () => uuid("id").primaryKey().defaultRandom();
const money = (name: string) =>
  bigint(name, { mode: "bigint" })
    .notNull()
    .default(sql`0`);

export const roleNameEnum = pgEnum("role_name", [
  "GUEST",
  "INVESTOR",
  "INVESTOR_ORGANISATION_REPRESENTATIVE",
  "FARM_MANAGER",
  "FIELD_OFFICER",
  "FARM_SUPERVISOR",
  "OPERATIONS_OFFICER",
  "OPERATIONS_MANAGER",
  "FINANCE_OFFICER",
  "FINANCE_MANAGER",
  "PAYOUT_APPROVER",
  "KYC_OFFICER",
  "COMPLIANCE_OFFICER",
  "COMPLIANCE_MANAGER",
  "CUSTOMER_SUPPORT",
  "CONTENT_MANAGER",
  "INTERNAL_AUDITOR",
  "EXECUTIVE_VIEWER",
  "ADMIN",
  "SUPER_ADMIN",
]);

export const kycStatusEnum = pgEnum("kyc_status", [
  "NOT_STARTED",
  "IN_PROGRESS",
  "SUBMITTED",
  "NEEDS_INFORMATION",
  "UNDER_REVIEW",
  "VERIFIED",
  "REJECTED",
  "EXPIRED",
  "SUSPENDED",
]);

export const campaignStatusEnum = pgEnum("campaign_status", [
  "DRAFT",
  "FEASIBILITY_REVIEW",
  "BUDGET_REVIEW",
  "RISK_REVIEW",
  "COMPLIANCE_REVIEW",
  "AWAITING_APPROVAL",
  "APPROVED",
  "SCHEDULED",
  "OPEN",
  "FUNDING_PAUSED",
  "FULLY_FUNDED",
  "FUNDING_FAILED",
  "REFUNDING",
  "FUNDED",
  "MOBILISING",
  "PRODUCTION_ACTIVE",
  "HARVESTING",
  "STORAGE",
  "SELLING",
  "RECONCILING",
  "DISTRIBUTION_PENDING",
  "DISTRIBUTING",
  "COMPLETED",
  "DELAYED",
  "SUSPENDED",
  "RESTRUCTURED",
  "CANCELLED",
  "LOSS_REVIEW",
  "INSURANCE_CLAIM",
  "ARCHIVED",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "CREATED",
  "PENDING",
  "PROCESSING",
  "AWAITING_EVIDENCE",
  "EVIDENCE_SUBMITTED",
  "UNDER_REVIEW",
  "SETTLED",
  "FAILED",
  "EXPIRED",
  "CANCELLED",
  "REVERSED",
  "PARTIALLY_REFUNDED",
  "REFUNDED",
  "DISPUTED",
]);

export const users = pgTable(
  "users",
  {
    id: id(),
    email: text("email").notNull(),
    telephone: text("telephone"),
    passwordHash: text("password_hash").notNull(),
    status: text("status").notNull().default("ACTIVE"),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    telephoneVerifiedAt: timestamp("telephone_verified_at", { withTimezone: true }),
    failedLoginCount: integer("failed_login_count").notNull().default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
    privilegedSessionVersion: integer("privileged_session_version").notNull().default(1),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("users_email_unique").on(sql`lower(${table.email})`),
    uniqueIndex("users_telephone_unique").on(table.telephone),
  ],
);

export const userProfiles = pgTable("user_profiles", {
  id: id(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  fullName: text("full_name").notNull(),
  preferredChannel: text("preferred_channel").notNull().default("EMAIL"),
  timezone: text("timezone").notNull().default("Africa/Lagos"),
  locale: text("locale").notNull().default("en-NG"),
  avatarObjectKey: text("avatar_object_key"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const organisations = pgTable("organisations", {
  id: id(),
  name: text("name").notNull(),
  incorporationNumberCiphertext: text("incorporation_number_ciphertext"),
  taxIdCiphertext: text("tax_id_ciphertext"),
  status: text("status").notNull().default("ACTIVE"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const organisationRepresentatives = pgTable(
  "organisation_representatives",
  {
    id: id(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    title: text("title").notNull(),
    authorityEvidenceObjectKey: text("authority_evidence_object_key"),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex("organisation_representative_unique").on(table.organisationId, table.userId),
  ],
);

export const roles = pgTable("roles", {
  id: id(),
  name: roleNameEnum("name").notNull().unique(),
  description: text("description").notNull(),
  privileged: boolean("privileged").notNull().default(false),
  createdAt: createdAt(),
});

export const permissions = pgTable("permissions", {
  id: id(),
  code: text("code").notNull().unique(),
  description: text("description").notNull(),
  createdAt: createdAt(),
});

export const rolePermissions = pgTable(
  "role_permissions",
  {
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "cascade" }),
    permissionId: uuid("permission_id")
      .notNull()
      .references(() => permissions.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (table) => [primaryKey({ columns: [table.roleId, table.permissionId] })],
);

export const userRoles = pgTable(
  "user_roles",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id),
    scopeType: text("scope_type").notNull().default("PLATFORM"),
    scopeId: uuid("scope_id"),
    assignedBy: uuid("assigned_by").references(() => users.id),
    approvalReference: text("approval_reference"),
    validUntil: timestamp("valid_until", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex("user_role_scope_unique").on(table.userId, table.roleId, table.scopeType),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    ipAddress: text("ip_address").notNull(),
    userAgent: text("user_agent").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [index("sessions_user_active_idx").on(table.userId, table.expiresAt)],
);

export const mfaMethods = pgTable("mfa_methods", {
  id: id(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  secretCiphertext: text("secret_ciphertext").notNull(),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const backupCodes = pgTable("backup_codes", {
  id: id(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  codeHash: text("code_hash").notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const loginEvents = pgTable(
  "login_events",
  {
    id: id(),
    userId: uuid("user_id").references(() => users.id),
    emailHash: text("email_hash").notNull(),
    outcome: text("outcome").notNull(),
    ipAddress: text("ip_address").notNull(),
    userAgent: text("user_agent").notNull(),
    requestId: text("request_id").notNull(),
    createdAt: createdAt(),
  },
  (table) => [index("login_events_user_time_idx").on(table.userId, table.createdAt)],
);

export const trustedDevices = pgTable("trusted_devices", {
  id: id(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  fingerprintHash: text("fingerprint_hash").notNull(),
  displayName: text("display_name").notNull(),
  trustedUntil: timestamp("trusted_until", { withTimezone: true }).notNull(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const invitations = pgTable("invitations", {
  id: id(),
  email: text("email").notNull(),
  roleName: roleNameEnum("role_name").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  invitedBy: uuid("invited_by")
    .notNull()
    .references(() => users.id),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const investors = pgTable("investors", {
  id: id(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.id),
  organisationId: uuid("organisation_id").references(() => organisations.id),
  type: text("type").notNull(),
  legalName: text("legal_name").notNull(),
  dateOfBirth: date("date_of_birth"),
  addressCiphertext: text("address_ciphertext"),
  city: text("city"),
  state: text("state"),
  country: text("country").notNull().default("Nigeria"),
  nationality: text("nationality"),
  occupationOrSector: text("occupation_or_sector"),
  pepDeclared: boolean("pep_declared").notNull().default(false),
  sourceOfFunds: text("source_of_funds"),
  kycStatus: kycStatusEnum("kyc_status").notNull().default("NOT_STARTED"),
  reference: text("reference").notNull().unique(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const investorBankAccounts = pgTable("investor_bank_accounts", {
  id: id(),
  investorId: uuid("investor_id")
    .notNull()
    .references(() => investors.id),
  bankCode: text("bank_code").notNull(),
  accountName: text("account_name").notNull(),
  accountNumberCiphertext: text("account_number_ciphertext").notNull(),
  accountNumberLast4: text("account_number_last4").notNull(),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const nextOfKin = pgTable("next_of_kin", {
  id: id(),
  investorId: uuid("investor_id")
    .notNull()
    .references(() => investors.id),
  nameCiphertext: text("name_ciphertext").notNull(),
  telephoneCiphertext: text("telephone_ciphertext").notNull(),
  relationship: text("relationship"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const identityDocuments = pgTable("identity_documents", {
  id: id(),
  investorId: uuid("investor_id")
    .notNull()
    .references(() => investors.id),
  type: text("type").notNull(),
  numberCiphertext: text("number_ciphertext").notNull(),
  maskedNumber: text("masked_number").notNull(),
  objectKey: text("object_key").notNull(),
  contentHash: text("content_hash").notNull(),
  expiresAt: date("expires_at"),
  createdAt: createdAt(),
});

export const kycCases = pgTable(
  "kyc_cases",
  {
    id: id(),
    investorId: uuid("investor_id")
      .notNull()
      .references(() => investors.id),
    reference: text("reference").notNull().unique(),
    status: kycStatusEnum("status").notNull(),
    assignedTo: uuid("assigned_to").references(() => users.id),
    reasonCode: text("reason_code"),
    reviewerNotesCiphertext: text("reviewer_notes_ciphertext"),
    version: integer("version").notNull().default(1),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("kyc_cases_status_time_idx").on(table.status, table.createdAt)],
);

export const suitabilityAssessments = pgTable("suitability_assessments", {
  id: id(),
  investorId: uuid("investor_id")
    .notNull()
    .references(() => investors.id),
  disclosureVersion: text("disclosure_version").notNull(),
  score: integer("score").notNull(),
  outcome: text("outcome").notNull(),
  annualIncomeBand: text("annual_income_band"),
  evidence: jsonb("evidence").notNull(),
  validUntil: timestamp("valid_until", { withTimezone: true }).notNull(),
  createdAt: createdAt(),
});

export const riskAcknowledgements = pgTable("risk_acknowledgements", {
  id: id(),
  investorId: uuid("investor_id")
    .notNull()
    .references(() => investors.id),
  campaignId: uuid("campaign_id"),
  disclosureVersion: text("disclosure_version").notNull(),
  ipAddress: text("ip_address").notNull(),
  userAgent: text("user_agent").notNull(),
  evidenceHash: text("evidence_hash").notNull(),
  acknowledgedAt: timestamp("acknowledged_at", { withTimezone: true }).notNull(),
});

export const farms = pgTable("farms", {
  id: id(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  ownershipStatus: text("ownership_status").notNull(),
  addressCiphertext: text("address_ciphertext"),
  state: text("state").notNull(),
  lga: text("lga").notNull(),
  geopoliticalZone: text("geopolitical_zone").notNull(),
  safePublicLocation: text("safe_public_location").notNull(),
  gpsCentre: jsonb("gps_centre"),
  boundaryGeoJson: jsonb("boundary_geo_json"),
  totalHectares: numeric("total_hectares", { precision: 12, scale: 2 }).notNull(),
  usableHectares: numeric("usable_hectares", { precision: 12, scale: 2 }).notNull(),
  managerId: uuid("manager_id").references(() => users.id),
  status: text("status").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const plots = pgTable(
  "plots",
  {
    id: id(),
    farmId: uuid("farm_id")
      .notNull()
      .references(() => farms.id),
    code: text("code").notNull(),
    areaHectares: numeric("area_hectares", { precision: 12, scale: 2 }).notNull(),
    boundaryGeoJson: jsonb("boundary_geo_json"),
    status: text("status").notNull(),
    version: integer("version").notNull().default(1),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [uniqueIndex("plots_farm_code_unique").on(table.farmId, table.code)],
);

export const campaigns = pgTable(
  "campaigns",
  {
    id: id(),
    code: text("code").notNull().unique(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    category: text("category").notNull(),
    farmId: uuid("farm_id")
      .notNull()
      .references(() => farms.id),
    status: campaignStatusEnum("status").notNull().default("DRAFT"),
    fundingMode: text("funding_mode").notNull().default("ALL_OR_NOTHING"),
    fundingThresholdBps: integer("funding_threshold_bps").notNull().default(10_000),
    productionModel: text("production_model").notNull(),
    hectares: numeric("hectares", { precision: 12, scale: 2 }),
    capacityLabel: text("capacity_label"),
    targetMinor: money("target_minor"),
    minimumContributionMinor: money("minimum_contribution_minor"),
    unitSizeMinor: bigint("unit_size_minor", { mode: "bigint" }),
    amountCommittedMinor: money("amount_committed_minor"),
    amountSettledMinor: money("amount_settled_minor"),
    investorCount: integer("investor_count").notNull().default(0),
    currency: text("currency").notNull().default("NGN"),
    fundingOpensAt: timestamp("funding_opens_at", { withTimezone: true }).notNull(),
    fundingClosesAt: timestamp("funding_closes_at", { withTimezone: true }).notNull(),
    productionStartsAt: timestamp("production_starts_at", { withTimezone: true }).notNull(),
    expectedHarvestAt: timestamp("expected_harvest_at", { withTimezone: true }).notNull(),
    version: integer("version").notNull().default(1),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    demonstration: boolean("demonstration").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index("campaigns_status_close_idx").on(table.status, table.fundingClosesAt),
    check(
      "campaign_money_nonnegative",
      sql`${table.targetMinor} >= 0 and ${table.amountCommittedMinor} >= 0 and ${table.amountSettledMinor} >= 0`,
    ),
    check("campaign_not_overcommitted", sql`${table.amountCommittedMinor} <= ${table.targetMinor}`),
    check("campaign_not_oversettled", sql`${table.amountSettledMinor} <= ${table.targetMinor}`),
    check("campaign_minimum_positive", sql`${table.minimumContributionMinor} > 0`),
  ],
);

export const campaignVersions = pgTable(
  "campaign_versions",
  {
    id: id(),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => campaigns.id),
    version: integer("version").notNull(),
    snapshot: jsonb("snapshot").notNull(),
    materialChanges: jsonb("material_changes").notNull().default({}),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    createdAt: createdAt(),
  },
  (table) => [uniqueIndex("campaign_version_unique").on(table.campaignId, table.version)],
);

export const campaignBudgets = pgTable("campaign_budgets", {
  id: id(),
  campaignId: uuid("campaign_id")
    .notNull()
    .references(() => campaigns.id),
  version: integer("version").notNull(),
  status: text("status").notNull(),
  totalMinor: money("total_minor"),
  currency: text("currency").notNull().default("NGN"),
  approvedBy: uuid("approved_by").references(() => users.id),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const campaignBudgetLines = pgTable(
  "campaign_budget_lines",
  {
    id: id(),
    budgetId: uuid("budget_id")
      .notNull()
      .references(() => campaignBudgets.id, { onDelete: "cascade" }),
    category: text("category").notNull(),
    description: text("description").notNull(),
    plannedMinor: money("planned_minor"),
    committedMinor: money("committed_minor"),
    spentMinor: money("spent_minor"),
    createdAt: createdAt(),
  },
  (table) => [
    index("campaign_budget_lines_budget_idx").on(table.budgetId),
    check(
      "budget_line_nonnegative",
      sql`${table.plannedMinor} >= 0 and ${table.committedMinor} >= 0 and ${table.spentMinor} >= 0`,
    ),
  ],
);

export const campaignApprovals = pgTable("campaign_approvals", {
  id: id(),
  campaignId: uuid("campaign_id")
    .notNull()
    .references(() => campaigns.id),
  stage: text("stage").notNull(),
  decision: text("decision").notNull(),
  approverId: uuid("approver_id")
    .notNull()
    .references(() => users.id),
  approverRole: roleNameEnum("approver_role").notNull(),
  comment: text("comment").notNull(),
  conditions: jsonb("conditions").notNull().default([]),
  recordVersion: integer("record_version").notNull(),
  createdAt: createdAt(),
});

export const campaignReturnPolicies = pgTable("campaign_return_policies", {
  id: id(),
  campaignId: uuid("campaign_id")
    .notNull()
    .references(() => campaigns.id),
  version: integer("version").notNull(),
  type: text("type").notNull(),
  investorShareBps: integer("investor_share_bps").notNull().default(3000),
  adifalShareBps: integer("adifal_share_bps").notNull().default(7000),
  lossAllocation: jsonb("loss_allocation").notNull(),
  productSettlementEnabled: boolean("product_settlement_enabled").notNull().default(false),
  targetReturnEnabled: boolean("target_return_enabled").notNull().default(false),
  complianceApprovalId: uuid("compliance_approval_id"),
  effectiveFrom: timestamp("effective_from", { withTimezone: true }).notNull(),
  createdAt: createdAt(),
});

export const contributionReservations = pgTable(
  "contribution_reservations",
  {
    id: id(),
    reference: text("reference").notNull().unique(),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => campaigns.id),
    investorId: uuid("investor_id")
      .notNull()
      .references(() => investors.id),
    amountMinor: money("amount_minor"),
    unitCount: integer("unit_count"),
    status: text("status").notNull(),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    index("reservation_campaign_status_expiry_idx").on(
      table.campaignId,
      table.status,
      table.expiresAt,
    ),
    check("reservation_amount_positive", sql`${table.amountMinor} > 0`),
  ],
);

export const contributions = pgTable(
  "contributions",
  {
    id: id(),
    reference: text("reference").notNull().unique(),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => campaigns.id),
    investorId: uuid("investor_id")
      .notNull()
      .references(() => investors.id),
    reservationId: uuid("reservation_id")
      .notNull()
      .unique()
      .references(() => contributionReservations.id),
    amountMinor: money("amount_minor"),
    unitCount: integer("unit_count"),
    status: text("status").notNull(),
    settledAt: timestamp("settled_at", { withTimezone: true }).notNull(),
    refundedMinor: money("refunded_minor"),
    createdAt: createdAt(),
  },
  (table) => [
    index("contributions_investor_time_idx").on(table.investorId, table.createdAt),
    index("contributions_campaign_status_idx").on(table.campaignId, table.status),
    check("contribution_amount_positive", sql`${table.amountMinor} > 0`),
    check(
      "contribution_refund_bounded",
      sql`${table.refundedMinor} between 0 and ${table.amountMinor}`,
    ),
  ],
);

export const contributionUnits = pgTable("contribution_units", {
  id: id(),
  contributionId: uuid("contribution_id")
    .notNull()
    .references(() => contributions.id),
  unitNumber: integer("unit_number").notNull(),
  unitValueMinor: money("unit_value_minor"),
  createdAt: createdAt(),
});

export const paymentIntents = pgTable("payment_intents", {
  id: id(),
  reference: text("reference").notNull().unique(),
  reservationId: uuid("reservation_id")
    .notNull()
    .references(() => contributionReservations.id),
  provider: text("provider").notNull(),
  providerReference: text("provider_reference"),
  amountMinor: money("amount_minor"),
  status: paymentStatusEnum("status").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const paymentTransactions = pgTable("payment_transactions", {
  id: id(),
  paymentIntentId: uuid("payment_intent_id")
    .notNull()
    .references(() => paymentIntents.id),
  providerEventId: text("provider_event_id").notNull().unique(),
  type: text("type").notNull(),
  status: paymentStatusEnum("status").notNull(),
  amountMinor: money("amount_minor"),
  safeProviderPayload: jsonb("safe_provider_payload").notNull(),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
  createdAt: createdAt(),
});

export const paymentEvidence = pgTable("payment_evidence", {
  id: id(),
  paymentIntentId: uuid("payment_intent_id")
    .notNull()
    .references(() => paymentIntents.id),
  objectKey: text("object_key").notNull(),
  contentHash: text("content_hash").notNull(),
  payerName: text("payer_name").notNull(),
  originatingBank: text("originating_bank").notNull(),
  bankReferenceHash: text("bank_reference_hash").notNull(),
  transactionAt: timestamp("transaction_at", { withTimezone: true }).notNull(),
  reviewStatus: text("review_status").notNull(),
  reviewedBy: uuid("reviewed_by").references(() => users.id),
  createdAt: createdAt(),
});

export const paymentWebhookEvents = pgTable("payment_webhook_events", {
  id: id(),
  provider: text("provider").notNull(),
  providerEventId: text("provider_event_id").notNull().unique(),
  signatureValid: boolean("signature_valid").notNull(),
  payloadHash: text("payload_hash").notNull(),
  status: text("status").notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const refunds = pgTable("refunds", {
  id: id(),
  reference: text("reference").notNull().unique(),
  contributionId: uuid("contribution_id")
    .notNull()
    .references(() => contributions.id),
  amountMinor: money("amount_minor"),
  status: paymentStatusEnum("status").notNull(),
  initiatedBy: uuid("initiated_by")
    .notNull()
    .references(() => users.id),
  approvedBy: uuid("approved_by").references(() => users.id),
  settledAt: timestamp("settled_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const idempotencyRecords = pgTable(
  "idempotency_records",
  {
    id: id(),
    scope: text("scope").notNull(),
    key: text("key").notNull(),
    requestHash: text("request_hash").notNull(),
    responseStatus: integer("response_status").notNull(),
    responseBody: jsonb("response_body").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (table) => [uniqueIndex("idempotency_scope_key_unique").on(table.scope, table.key)],
);

export const productionCycles = pgTable("production_cycles", {
  id: id(),
  campaignId: uuid("campaign_id")
    .notNull()
    .references(() => campaigns.id),
  plannedStart: date("planned_start").notNull(),
  actualStart: date("actual_start"),
  expectedHarvest: date("expected_harvest").notNull(),
  actualHarvest: date("actual_harvest"),
  varietyOrBreed: text("variety_or_breed").notNull(),
  agronomyPlan: jsonb("agronomy_plan").notNull(),
  yieldTarget: text("yield_target").notNull(),
  status: text("status").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const fieldLogs = pgTable(
  "field_logs",
  {
    id: id(),
    reference: text("reference").notNull().unique(),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => campaigns.id),
    plotId: uuid("plot_id")
      .notNull()
      .references(() => plots.id),
    actorId: uuid("actor_id")
      .notNull()
      .references(() => users.id),
    activity: text("activity").notNull(),
    details: jsonb("details").notNull(),
    completionPercent: integer("completion_percent").notNull(),
    geotag: jsonb("geotag"),
    offlineCreatedAt: timestamp("offline_created_at", { withTimezone: true }).notNull(),
    serverSynchronizedAt: timestamp("server_synchronized_at", { withTimezone: true }).notNull(),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    status: text("status").notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    index("field_logs_campaign_time_idx").on(table.campaignId, table.createdAt),
    check("field_log_completion_valid", sql`${table.completionPercent} between 0 and 100`),
  ],
);

export const progressUpdates = pgTable("progress_updates", {
  id: id(),
  campaignId: uuid("campaign_id")
    .notNull()
    .references(() => campaigns.id),
  sourceFieldLogId: uuid("source_field_log_id").references(() => fieldLogs.id),
  title: text("title").notNull(),
  narrative: text("narrative").notNull(),
  progressPercent: integer("progress_percent").notNull(),
  status: text("status").notNull(),
  verifiedBy: uuid("verified_by").references(() => users.id),
  publishedBy: uuid("published_by").references(() => users.id),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const incidents = pgTable("incidents", {
  id: id(),
  reference: text("reference").notNull().unique(),
  campaignId: uuid("campaign_id")
    .notNull()
    .references(() => campaigns.id),
  category: text("category").notNull(),
  severity: text("severity").notNull(),
  probability: text("probability"),
  exposureMinor: money("exposure_minor"),
  summary: text("summary").notNull(),
  action: text("action").notNull(),
  ownerId: uuid("owner_id").references(() => users.id),
  status: text("status").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const ledgerAccounts = pgTable("ledger_accounts", {
  id: id(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  type: text("type").notNull(),
  currency: text("currency").notNull().default("NGN"),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const journalEntries = pgTable("journal_entries", {
  id: id(),
  reference: text("reference").notNull().unique(),
  sourceEvent: text("source_event").notNull(),
  sourceId: uuid("source_id"),
  campaignId: uuid("campaign_id").references(() => campaigns.id),
  effectiveAt: timestamp("effective_at", { withTimezone: true }).notNull(),
  postingAt: timestamp("posting_at", { withTimezone: true }).notNull().defaultNow(),
  reversalOfId: uuid("reversal_of_id"),
  approvedBy: uuid("approved_by").references(() => users.id),
  createdAt: createdAt(),
});

export const journalLines = pgTable(
  "journal_lines",
  {
    id: id(),
    journalEntryId: uuid("journal_entry_id")
      .notNull()
      .references(() => journalEntries.id),
    accountId: uuid("account_id")
      .notNull()
      .references(() => ledgerAccounts.id),
    investorId: uuid("investor_id").references(() => investors.id),
    campaignId: uuid("campaign_id").references(() => campaigns.id),
    debitMinor: money("debit_minor"),
    creditMinor: money("credit_minor"),
    narrative: text("narrative").notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    index("journal_lines_entry_idx").on(table.journalEntryId),
    check(
      "journal_line_one_side",
      sql`(${table.debitMinor} > 0 and ${table.creditMinor} = 0) or (${table.creditMinor} > 0 and ${table.debitMinor} = 0)`,
    ),
  ],
);

export const returnCalculations = pgTable("return_calculations", {
  id: id(),
  campaignId: uuid("campaign_id")
    .notNull()
    .references(() => campaigns.id),
  version: integer("version").notNull(),
  policyType: text("policy_type").notNull(),
  realisedRevenueMinor: money("realised_revenue_minor"),
  allowableCostsMinor: money("allowable_costs_minor"),
  netResultMinor: bigint("net_result_minor", { mode: "bigint" }).notNull(),
  investorPoolMinor: money("investor_pool_minor"),
  adifalPoolMinor: money("adifal_pool_minor"),
  calculationHash: text("calculation_hash").notNull(),
  status: text("status").notNull(),
  preparedBy: uuid("prepared_by")
    .notNull()
    .references(() => users.id),
  finalisedAt: timestamp("finalised_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const returnCalculationLines = pgTable("return_calculation_lines", {
  id: id(),
  calculationId: uuid("calculation_id")
    .notNull()
    .references(() => returnCalculations.id),
  investorId: uuid("investor_id")
    .notNull()
    .references(() => investors.id),
  eligibleContributionMinor: money("eligible_contribution_minor"),
  principalReturnMinor: money("principal_return_minor"),
  profitMinor: money("profit_minor"),
  deductionsMinor: money("deductions_minor"),
  cashPayoutMinor: money("cash_payout_minor"),
  productValueMinor: money("product_value_minor"),
  createdAt: createdAt(),
});

export const distributionBatches = pgTable("distribution_batches", {
  id: id(),
  reference: text("reference").notNull().unique(),
  calculationId: uuid("calculation_id")
    .notNull()
    .references(() => returnCalculations.id),
  status: text("status").notNull(),
  preparedBy: uuid("prepared_by")
    .notNull()
    .references(() => users.id),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const distributionLines = pgTable("distribution_lines", {
  id: id(),
  distributionBatchId: uuid("distribution_batch_id")
    .notNull()
    .references(() => distributionBatches.id),
  investorId: uuid("investor_id")
    .notNull()
    .references(() => investors.id),
  amountMinor: money("amount_minor"),
  status: text("status").notNull(),
  createdAt: createdAt(),
});

export const payouts = pgTable("payouts", {
  id: id(),
  reference: text("reference").notNull().unique(),
  distributionLineId: uuid("distribution_line_id")
    .notNull()
    .references(() => distributionLines.id),
  provider: text("provider").notNull(),
  providerReference: text("provider_reference"),
  amountMinor: money("amount_minor"),
  status: paymentStatusEnum("status").notNull(),
  settledAt: timestamp("settled_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const generatedDocuments = pgTable("generated_documents", {
  id: id(),
  reference: text("reference").notNull().unique(),
  type: text("type").notNull(),
  subjectType: text("subject_type").notNull(),
  subjectId: uuid("subject_id").notNull(),
  templateVersionId: uuid("template_version_id"),
  objectKey: text("object_key").notNull(),
  contentHash: text("content_hash").notNull(),
  verificationCode: text("verification_code").notNull().unique(),
  issuedAt: timestamp("issued_at", { withTimezone: true }).notNull(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const notifications = pgTable(
  "notifications",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    type: text("type").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    link: text("link"),
    mandatory: boolean("mandatory").notNull().default(false),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [index("notifications_user_unread_idx").on(table.userId, table.readAt)],
);

export const supportTickets = pgTable("support_tickets", {
  id: id(),
  reference: text("reference").notNull().unique(),
  requesterId: uuid("requester_id")
    .notNull()
    .references(() => users.id),
  category: text("category").notNull(),
  subject: text("subject").notNull(),
  priority: text("priority").notNull(),
  status: text("status").notNull(),
  restrictedToGroup: text("restricted_to_group"),
  assignedTo: uuid("assigned_to").references(() => users.id),
  slaDueAt: timestamp("sla_due_at", { withTimezone: true }),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const auditEvents = pgTable(
  "audit_events",
  {
    id: uuid("id").primaryKey(),
    actorId: uuid("actor_id").references(() => users.id),
    actorRole: text("actor_role").notNull(),
    action: text("action").notNull(),
    objectType: text("object_type").notNull(),
    objectId: text("object_id").notNull(),
    safeDiff: jsonb("safe_diff").notNull(),
    reason: text("reason"),
    outcome: text("outcome").notNull(),
    requestId: text("request_id").notNull(),
    ipAddress: text("ip_address").notNull(),
    userAgent: text("user_agent").notNull(),
    previousHash: text("previous_hash").notNull(),
    eventHash: text("event_hash").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    index("audit_events_object_time_idx").on(table.objectType, table.objectId, table.createdAt),
  ],
);

export const outboxEvents = pgTable(
  "outbox_events",
  {
    id: id(),
    aggregateType: text("aggregate_type").notNull(),
    aggregateId: uuid("aggregate_id").notNull(),
    type: text("type").notNull(),
    payload: jsonb("payload").notNull(),
    attempts: integer("attempts").notNull().default(0),
    availableAt: timestamp("available_at", { withTimezone: true }).notNull().defaultNow(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    lastError: text("last_error"),
    createdAt: createdAt(),
  },
  (table) => [index("outbox_pending_idx").on(table.processedAt, table.availableAt)],
);

export const systemSettings = pgTable("system_settings", {
  id: id(),
  key: text("key").notNull().unique(),
  value: jsonb("value").notNull(),
  sensitive: boolean("sensitive").notNull().default(false),
  version: integer("version").notNull().default(1),
  approvedBy: uuid("approved_by").references(() => users.id),
  effectiveFrom: timestamp("effective_from", { withTimezone: true }).notNull().defaultNow(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

function governedEntityTable(name: string) {
  return pgTable(
    name,
    {
      id: id(),
      reference: text("reference").notNull(),
      status: text("status").notNull().default("ACTIVE"),
      data: jsonb("data").notNull().default({}),
      ownerId: uuid("owner_id").references(() => users.id),
      campaignId: uuid("campaign_id").references(() => campaigns.id),
      version: integer("version").notNull().default(1),
      createdAt: createdAt(),
      updatedAt: updatedAt(),
    },
    (table) => [
      uniqueIndex(`${name}_reference_unique`).on(table.reference),
      index(`${name}_campaign_status_idx`).on(table.campaignId, table.status),
    ],
  );
}

// Normalised governed aggregates that are not yet performance-critical use a consistent
// metadata envelope. Their domain-specific fields live in validated JSON until a workflow
// needs dedicated indexed columns. This keeps every master-prompt entity migratable and auditable.
export const screeningCases = governedEntityTable("screening_cases");
export const privacyConsents = governedEntityTable("privacy_consents");
export const investorLimits = governedEntityTable("investor_limits");
export const complianceOverrides = governedEntityTable("compliance_overrides");
export const dataSubjectRequests = governedEntityTable("data_subject_requests");
export const farmBoundaries = governedEntityTable("farm_boundaries");
export const farmDocuments = governedEntityTable("farm_documents");
export const staffAssignments = governedEntityTable("staff_assignments");
export const agronomyPlans = governedEntityTable("agronomy_plans");
export const milestones = governedEntityTable("milestones");
export const tasks = governedEntityTable("tasks");
export const taskDependencies = governedEntityTable("task_dependencies");
export const fieldMedia = governedEntityTable("field_media");
export const riskRegisterItems = governedEntityTable("risk_register_items");
export const weatherObservations = governedEntityTable("weather_observations");
export const campaignDocuments = governedEntityTable("campaign_documents");
export const campaignMedia = governedEntityTable("campaign_media");
export const campaignFaqs = governedEntityTable("campaign_faqs");
export const campaignDisclosures = governedEntityTable("campaign_disclosures");
export const campaignUpdateSubscriptions = governedEntityTable("campaign_update_subscriptions");
export const chargebackDisputes = governedEntityTable("chargeback_disputes");
export const documentTemplates = governedEntityTable("document_templates");
export const documentTemplateVersions = governedEntityTable("document_template_versions");
export const signatureRequests = governedEntityTable("signature_requests");
export const signatures = governedEntityTable("signatures");
export const verificationCodes = governedEntityTable("verification_codes");
export const items = governedEntityTable("items");
export const suppliers = governedEntityTable("suppliers");
export const warehouses = governedEntityTable("warehouses");
export const stockLots = governedEntityTable("stock_lots");
export const stockBalances = governedEntityTable("stock_balances");
export const inventoryTransactions = governedEntityTable("inventory_transactions");
export const equipment = governedEntityTable("equipment");
export const equipmentAssignments = governedEntityTable("equipment_assignments");
export const maintenanceRecords = governedEntityTable("maintenance_records");
export const purchaseRequests = governedEntityTable("purchase_requests");
export const quotations = governedEntityTable("quotations");
export const purchaseOrders = governedEntityTable("purchase_orders");
export const goodsReceipts = governedEntityTable("goods_receipts");
export const supplierInvoices = governedEntityTable("supplier_invoices");
export const harvestBatches = governedEntityTable("harvest_batches");
export const qualityInspections = governedEntityTable("quality_inspections");
export const processingBatches = governedEntityTable("processing_batches");
export const buyers = governedEntityTable("buyers");
export const offtakeContracts = governedEntityTable("offtake_contracts");
export const sales = governedEntityTable("sales");
export const saleLines = governedEntityTable("sale_lines");
export const dispatches = governedEntityTable("dispatches");
export const deliveryEvidence = governedEntityTable("delivery_evidence");
export const customerInvoices = governedEntityTable("customer_invoices");
export const customerPayments = governedEntityTable("customer_payments");
export const budgetCommitments = governedEntityTable("budget_commitments");
export const expenseRequests = governedEntityTable("expense_requests");
export const expenses = governedEntityTable("expenses");
export const advances = governedEntityTable("advances");
export const bankStatementImports = governedEntityTable("bank_statement_imports");
export const bankStatementLines = governedEntityTable("bank_statement_lines");
export const reconciliationMatches = governedEntityTable("reconciliation_matches");
export const productSettlements = governedEntityTable("product_settlements");
export const notificationDeliveries = governedEntityTable("notification_deliveries");
export const supportMessages = governedEntityTable("support_messages");
export const complaints = governedEntityTable("complaints");
export const approvalRequests = governedEntityTable("approval_requests");
export const approvalDecisions = governedEntityTable("approval_decisions");
export const featureFlags = governedEntityTable("feature_flags");
export const regulatoryApprovals = governedEntityTable("regulatory_approvals");
export const backgroundJobRecords = governedEntityTable("background_job_records");
