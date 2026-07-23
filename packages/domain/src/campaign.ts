export const campaignStatuses = [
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
] as const;

export type CampaignStatus = (typeof campaignStatuses)[number];

const transitions: Readonly<Record<CampaignStatus, ReadonlySet<CampaignStatus>>> = {
  DRAFT: new Set(["FEASIBILITY_REVIEW", "CANCELLED"]),
  FEASIBILITY_REVIEW: new Set(["DRAFT", "BUDGET_REVIEW", "CANCELLED"]),
  BUDGET_REVIEW: new Set(["DRAFT", "RISK_REVIEW", "CANCELLED"]),
  RISK_REVIEW: new Set(["DRAFT", "COMPLIANCE_REVIEW", "CANCELLED"]),
  COMPLIANCE_REVIEW: new Set(["DRAFT", "AWAITING_APPROVAL", "CANCELLED"]),
  AWAITING_APPROVAL: new Set(["DRAFT", "APPROVED", "CANCELLED"]),
  APPROVED: new Set(["SCHEDULED", "OPEN", "CANCELLED"]),
  SCHEDULED: new Set(["OPEN", "CANCELLED", "SUSPENDED"]),
  OPEN: new Set(["FUNDING_PAUSED", "FULLY_FUNDED", "FUNDING_FAILED", "CANCELLED", "SUSPENDED"]),
  FUNDING_PAUSED: new Set(["OPEN", "FUNDING_FAILED", "CANCELLED", "SUSPENDED"]),
  FULLY_FUNDED: new Set(["FUNDED", "REFUNDING", "SUSPENDED"]),
  FUNDING_FAILED: new Set(["REFUNDING", "ARCHIVED"]),
  REFUNDING: new Set(["ARCHIVED"]),
  FUNDED: new Set(["MOBILISING", "SUSPENDED"]),
  MOBILISING: new Set(["PRODUCTION_ACTIVE", "DELAYED", "SUSPENDED"]),
  PRODUCTION_ACTIVE: new Set([
    "HARVESTING",
    "DELAYED",
    "SUSPENDED",
    "LOSS_REVIEW",
    "INSURANCE_CLAIM",
  ]),
  HARVESTING: new Set(["STORAGE", "SELLING", "DELAYED", "LOSS_REVIEW"]),
  STORAGE: new Set(["SELLING", "DELAYED", "LOSS_REVIEW"]),
  SELLING: new Set(["RECONCILING", "DELAYED", "LOSS_REVIEW"]),
  RECONCILING: new Set(["DISTRIBUTION_PENDING", "LOSS_REVIEW", "DELAYED"]),
  DISTRIBUTION_PENDING: new Set(["DISTRIBUTING", "LOSS_REVIEW"]),
  DISTRIBUTING: new Set(["COMPLETED", "DELAYED"]),
  COMPLETED: new Set(["ARCHIVED"]),
  DELAYED: new Set([
    "MOBILISING",
    "PRODUCTION_ACTIVE",
    "HARVESTING",
    "STORAGE",
    "SELLING",
    "RECONCILING",
    "RESTRUCTURED",
    "LOSS_REVIEW",
    "INSURANCE_CLAIM",
    "SUSPENDED",
  ]),
  SUSPENDED: new Set(["OPEN", "MOBILISING", "PRODUCTION_ACTIVE", "RESTRUCTURED", "CANCELLED"]),
  RESTRUCTURED: new Set(["PRODUCTION_ACTIVE", "SELLING", "RECONCILING", "LOSS_REVIEW"]),
  CANCELLED: new Set(["REFUNDING", "ARCHIVED"]),
  LOSS_REVIEW: new Set(["RECONCILING", "INSURANCE_CLAIM", "DISTRIBUTION_PENDING"]),
  INSURANCE_CLAIM: new Set(["PRODUCTION_ACTIVE", "RECONCILING", "LOSS_REVIEW"]),
  ARCHIVED: new Set(),
};

export class InvalidCampaignTransitionError extends Error {
  readonly code = "INVALID_CAMPAIGN_TRANSITION";

  constructor(
    readonly from: CampaignStatus,
    readonly to: CampaignStatus,
  ) {
    super(`Campaign cannot transition from ${from} to ${to}.`);
    this.name = "InvalidCampaignTransitionError";
  }
}

export function canTransitionCampaign(from: CampaignStatus, to: CampaignStatus): boolean {
  return transitions[from].has(to);
}

export function assertCampaignTransition(from: CampaignStatus, to: CampaignStatus): void {
  if (!canTransitionCampaign(from, to)) {
    throw new InvalidCampaignTransitionError(from, to);
  }
}

export function transitionCampaign<T extends { status: CampaignStatus; version: number }>(
  campaign: T,
  to: CampaignStatus,
  expectedVersion: number,
): T {
  if (campaign.version !== expectedVersion) {
    throw new Error(
      `Campaign version conflict. Expected ${expectedVersion}, received ${campaign.version}.`,
    );
  }
  assertCampaignTransition(campaign.status, to);
  return { ...campaign, status: to, version: campaign.version + 1 };
}

export function getAllowedCampaignTransitions(status: CampaignStatus): CampaignStatus[] {
  return [...transitions[status]];
}
