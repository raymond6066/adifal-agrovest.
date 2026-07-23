import type { MoneyMinor, ProfitShareCalculation } from "@agrovest/finance";
import type { Role } from "@agrovest/permissions";
import type { CampaignStatus } from "./campaign";

export type FundingMode = "ALL_OR_NOTHING" | "FLEXIBLE_FUNDING";
export type ReturnPolicy = "PROFIT_SHARE" | "TARGET_RETURN" | "PRODUCT_RETURN";
export type RiskLevel = "LOW" | "MODERATE" | "HIGH";
export type KycStatus =
  | "NOT_STARTED"
  | "IN_PROGRESS"
  | "SUBMITTED"
  | "NEEDS_INFORMATION"
  | "UNDER_REVIEW"
  | "VERIFIED"
  | "REJECTED"
  | "EXPIRED"
  | "SUSPENDED";

export interface CampaignBudgetLine {
  id: string;
  category:
    | "LAND_PREPARATION"
    | "SEED_OR_STOCK"
    | "FERTILISER"
    | "CROP_PROTECTION"
    | "FEED"
    | "VETERINARY_CARE"
    | "IRRIGATION"
    | "LABOUR"
    | "EQUIPMENT"
    | "LOGISTICS"
    | "INSURANCE"
    | "STORAGE"
    | "MONITORING"
    | "CONTINGENCY"
    | "PERMITTED_FEES";
  description: string;
  amountMinor: MoneyMinor;
  spentMinor: MoneyMinor;
}

export interface Campaign {
  id: string;
  code: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  productionModel: "HECTARES" | "CAPACITY";
  hectares: string | null;
  capacityLabel: string | null;
  costPerHectareMinor: MoneyMinor | null;
  targetMinor: MoneyMinor;
  minimumContributionMinor: MoneyMinor;
  unitSizeMinor: MoneyMinor | null;
  amountCommittedMinor: MoneyMinor;
  amountSettledMinor: MoneyMinor;
  investorCount: number;
  fundingMode: FundingMode;
  fundingThresholdBps: number;
  returnPolicy: ReturnPolicy;
  investorProfitShareBps: number;
  adifalProfitShareBps: number;
  status: CampaignStatus;
  riskLevel: RiskLevel;
  state: string;
  geopoliticalZone: string;
  safeLocation: string;
  farmName: string;
  managerName: string;
  fundingOpensAt: Date;
  fundingClosesAt: Date;
  productionStartsAt: Date;
  expectedHarvestAt: Date;
  version: number;
  createdBy: string;
  demonstration: boolean;
  insuranceSummary: string;
  agronomySummary: string;
  risks: string[];
  timeline: Array<{ label: string; date: Date; state: "COMPLETE" | "CURRENT" | "UPCOMING" }>;
  budgetLines: CampaignBudgetLine[];
}

export interface DomainUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  kycStatus: KycStatus;
  mfaEnabled: boolean;
  accountStatus: "ACTIVE" | "SUSPENDED";
  investorId?: string;
}

export interface ContributionReservation {
  id: string;
  reference: string;
  campaignId: string;
  investorId: string;
  amountMinor: MoneyMinor;
  unitCount: number | null;
  status: "ACTIVE" | "SETTLED" | "EXPIRED" | "CANCELLED";
  expiresAt: Date;
  createdAt: Date;
  idempotencyKey: string;
}

export interface Contribution {
  id: string;
  reference: string;
  campaignId: string;
  investorId: string;
  reservationId: string;
  amountMinor: MoneyMinor;
  unitCount: number | null;
  paymentReference: string;
  status: "SETTLED" | "REFUNDED" | "PARTIALLY_REFUNDED";
  settledAt: Date;
  documentReferences: string[];
}

export interface KycCase {
  id: string;
  investorId: string;
  reference: string;
  status: KycStatus;
  maskedIdentityNumber: string;
  politicallyExposed: boolean;
  sourceOfFunds: string;
  submittedAt: Date;
  reviewedAt?: Date;
  reviewerId?: string;
  decisionReason?: string;
  version: number;
}

export interface CampaignApproval {
  id: string;
  campaignId: string;
  stage: "OPERATIONS" | "FINANCE" | "RISK" | "COMPLIANCE" | "EXECUTIVE";
  decision: "APPROVED" | "REJECTED";
  actorId: string;
  actorRole: Role;
  comment: string;
  recordVersion: number;
  createdAt: Date;
}

export interface FieldLog {
  id: string;
  reference: string;
  campaignId: string;
  plotId: string;
  actorId: string;
  activity: string;
  condition: string;
  challenge?: string;
  correctiveAction?: string;
  nextAction: string;
  completionPercent: number;
  latitude?: number;
  longitude?: number;
  offlineCreatedAt: Date;
  serverSynchronizedAt: Date;
  status: "SUBMITTED" | "VERIFIED";
  idempotencyKey: string;
}

export interface ProgressUpdate {
  id: string;
  campaignId: string;
  sourceFieldLogId: string;
  title: string;
  narrative: string;
  progressPercent: number;
  status: "DRAFT" | "SUPERVISOR_VERIFIED" | "PUBLISHED";
  verifiedBy?: string;
  publishedBy?: string;
  publishedAt?: Date;
}

export interface Incident {
  id: string;
  reference: string;
  campaignId: string;
  category: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  summary: string;
  action: string;
  actorId: string;
  status: "OPEN" | "MITIGATING" | "RESOLVED";
  createdAt: Date;
}

export interface HarvestRecord {
  id: string;
  campaignId: string;
  reference: string;
  product: string;
  quantity: string;
  unit: string;
  grade: string;
  warehouse: string;
  recordedBy: string;
  recordedAt: Date;
}

export interface SaleRecord {
  id: string;
  campaignId: string;
  reference: string;
  buyer: string;
  quantity: string;
  unit: string;
  revenueMinor: MoneyMinor;
  reconciled: boolean;
  recordedBy: string;
  recordedAt: Date;
}

export interface DistributionBatch {
  id: string;
  campaignId: string;
  reference: string;
  status: "PREPARED" | "FINANCE_APPROVED" | "COMPLIANCE_APPROVED" | "AUTHORISED" | "PAID";
  preparedBy: string;
  approvedBy: string[];
  calculation: ProfitShareCalculation;
  createdAt: Date;
}

export interface RefundRecord {
  id: string;
  campaignId: string;
  contributionId: string;
  reference: string;
  amountMinor: MoneyMinor;
  status: "PENDING" | "SETTLED";
  settledAt?: Date;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  body: string;
  link: string;
  readAt?: Date;
  createdAt: Date;
}

export interface SupportTicketRecord {
  id: string;
  reference: string;
  userId: string;
  category: string;
  subject: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  priority: "LOW" | "NORMAL" | "HIGH" | "URGENT";
  createdAt: Date;
}
