import { randomUUID } from "node:crypto";
import {
  calculateProfitShare,
  journalForEvent,
  sumMoney,
  type JournalEntryInput,
  type MoneyMinor,
} from "@agrovest/finance";
import { assertPermission, type Role } from "@agrovest/permissions";
import { appendAuditEvent, type AuditEvent } from "./audit";
import { assertCampaignTransition } from "./campaign";
import { demonstrationCampaigns, demonstrationUsers } from "./demo-data";
import type {
  Campaign,
  CampaignApproval,
  Contribution,
  ContributionReservation,
  DistributionBatch,
  DomainUser,
  FieldLog,
  HarvestRecord,
  Incident,
  KycCase,
  NotificationRecord,
  ProgressUpdate,
  RefundRecord,
  SaleRecord,
  SupportTicketRecord,
} from "./types";

class AsyncMutex {
  private tail: Promise<void> = Promise.resolve();

  async runExclusive<T>(operation: () => Promise<T> | T): Promise<T> {
    const prior = this.tail;
    let release: (() => void) | undefined;
    this.tail = new Promise<void>((resolve) => {
      release = resolve;
    });
    await prior;
    try {
      return await operation();
    } finally {
      release?.();
    }
  }
}

export class DomainError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status = 400,
  ) {
    super(message);
    this.name = "DomainError";
  }
}

export interface CommandContext {
  actor: DomainUser;
  requestId: string;
  ipAddress?: string;
  userAgent?: string;
  now?: Date;
}

export interface DemoStoreSnapshot {
  campaigns: Campaign[];
  users: DomainUser[];
  reservations: ContributionReservation[];
  contributions: Contribution[];
  kycCases: KycCase[];
  approvals: CampaignApproval[];
  fieldLogs: FieldLog[];
  progressUpdates: ProgressUpdate[];
  incidents: Incident[];
  harvests: HarvestRecord[];
  sales: SaleRecord[];
  distributions: DistributionBatch[];
  refunds: RefundRecord[];
  journals: JournalEntryInput[];
  notifications: NotificationRecord[];
  tickets: SupportTicketRecord[];
  auditEvents: AuditEvent[];
}

const clone = <T>(value: T): T => structuredClone(value);

export class DemoWorkflowStore {
  private readonly mutex = new AsyncMutex();
  private campaigns = clone(demonstrationCampaigns);
  private users = clone(demonstrationUsers);
  private reservations: ContributionReservation[] = [
    {
      id: "41000000-0000-4000-8000-000000000002",
      reference: "RSV-DEMO-PENDING",
      campaignId: "10000000-0000-4000-8000-000000000001",
      investorId: "21000000-0000-4000-8000-000000000001",
      amountMinor: 4_000_000n,
      unitCount: 4,
      status: "ACTIVE",
      createdAt: new Date("2026-07-20T10:00:00Z"),
      expiresAt: new Date("2026-07-20T10:15:00Z"),
      idempotencyKey: "demo-expiring-reservation",
    },
  ];
  private contributions: Contribution[] = [
    {
      id: "40000000-0000-4000-8000-000000000001",
      reference: "CON-DEMO-0001",
      campaignId: "10000000-0000-4000-8000-000000000004",
      investorId: "21000000-0000-4000-8000-000000000001",
      reservationId: "41000000-0000-4000-8000-000000000001",
      amountMinor: 10_000_000n,
      unitCount: 10,
      paymentReference: "MOCK-DEMO-0001",
      status: "SETTLED",
      settledAt: new Date("2025-04-10T10:00:00Z"),
      documentReferences: ["RCT-DEMO-0001", "CERT-DEMO-0001", "AGR-DEMO-0001"],
    },
  ];
  private kycCases: KycCase[] = [
    {
      id: "42000000-0000-4000-8000-000000000001",
      investorId: "21000000-0000-4000-8000-000000000001",
      reference: "KYC-DEMO-0001",
      status: "VERIFIED",
      maskedIdentityNumber: "12******90",
      politicallyExposed: false,
      sourceOfFunds: "Employment income",
      submittedAt: new Date("2025-02-01T08:00:00Z"),
      reviewedAt: new Date("2025-02-02T11:00:00Z"),
      reviewerId: "20000000-0000-4000-8000-000000000007",
      decisionReason: "Mock provider checks and manual review passed.",
      version: 2,
    },
  ];
  private approvals: CampaignApproval[] = [];
  private fieldLogs: FieldLog[] = [];
  private progressUpdates: ProgressUpdate[] = [
    {
      id: "43000000-0000-4000-8000-000000000001",
      campaignId: "10000000-0000-4000-8000-000000000003",
      sourceFieldLogId: "43000000-0000-4000-8000-000000000099",
      title: "Week six veterinary milestone verified",
      narrative:
        "The demonstration flock completed the scheduled veterinary review. Feed and mortality records were reconciled by the supervisor.",
      progressPercent: 64,
      status: "PUBLISHED",
      verifiedBy: "20000000-0000-4000-8000-000000000004",
      publishedBy: "20000000-0000-4000-8000-000000000005",
      publishedAt: new Date("2026-07-16T10:00:00Z"),
    },
  ];
  private incidents: Incident[] = [
    {
      id: "44000000-0000-4000-8000-000000000001",
      reference: "INC-FISH-0001",
      campaignId: "10000000-0000-4000-8000-000000000005",
      category: "OTHER",
      severity: "HIGH",
      summary: "A demonstration water-quality variance reduced feeding for four days.",
      action: "Water treatment completed, enhanced monitoring active, harvest milestone revised.",
      actorId: "20000000-0000-4000-8000-000000000002",
      status: "MITIGATING",
      createdAt: new Date("2026-07-12T07:30:00Z"),
    },
  ];
  private harvests: HarvestRecord[] = [
    {
      id: "45000000-0000-4000-8000-000000000001",
      campaignId: "10000000-0000-4000-8000-000000000004",
      reference: "HAR-GNT-0001",
      product: "Groundnut",
      quantity: "3.40",
      unit: "tonnes",
      grade: "Grade A demonstration lot",
      warehouse: "Fictional Kano Store",
      recordedBy: "20000000-0000-4000-8000-000000000005",
      recordedAt: new Date("2025-10-14T14:00:00Z"),
    },
  ];
  private sales: SaleRecord[] = [
    {
      id: "46000000-0000-4000-8000-000000000001",
      campaignId: "10000000-0000-4000-8000-000000000004",
      reference: "SALE-GNT-0001",
      buyer: "Fictional Northern Foods Limited",
      quantity: "3.40",
      unit: "tonnes",
      revenueMinor: 238_000_000n,
      reconciled: true,
      recordedBy: "20000000-0000-4000-8000-000000000006",
      recordedAt: new Date("2025-11-20T12:00:00Z"),
    },
  ];
  private distributions: DistributionBatch[] = [];
  private refunds: RefundRecord[] = [];
  private journals: JournalEntryInput[] = [];
  private notifications: NotificationRecord[] = [
    {
      id: "47000000-0000-4000-8000-000000000001",
      userId: "20000000-0000-4000-8000-000000000001",
      title: "Broiler milestone published",
      body: "A verified week-six update is available.",
      link: "/campaigns/abuja-3000-broiler-cycle-2026",
      createdAt: new Date("2026-07-16T10:05:00Z"),
    },
  ];
  private tickets: SupportTicketRecord[] = [
    {
      id: "48000000-0000-4000-8000-000000000001",
      reference: "SUP-DEMO-0001",
      userId: "20000000-0000-4000-8000-000000000001",
      category: "STATEMENT",
      subject: "Clarification about annual statement",
      status: "IN_PROGRESS",
      priority: "NORMAL",
      createdAt: new Date("2026-07-18T09:00:00Z"),
    },
  ];
  private auditEvents: AuditEvent[] = [];
  private suitabilityPassed = new Set(["21000000-0000-4000-8000-000000000001"]);
  private processedPaymentEvents = new Set<string>();

  snapshot(): DemoStoreSnapshot {
    return clone({
      campaigns: this.campaigns,
      users: this.users,
      reservations: this.reservations,
      contributions: this.contributions,
      kycCases: this.kycCases,
      approvals: this.approvals,
      fieldLogs: this.fieldLogs,
      progressUpdates: this.progressUpdates,
      incidents: this.incidents,
      harvests: this.harvests,
      sales: this.sales,
      distributions: this.distributions,
      refunds: this.refunds,
      journals: this.journals,
      notifications: this.notifications,
      tickets: this.tickets,
      auditEvents: this.auditEvents,
    });
  }

  reset(): void {
    const fresh = new DemoWorkflowStore();
    Object.assign(this, fresh);
  }

  getUserByEmail(email: string): DomainUser | undefined {
    const user = this.users.find((candidate) => candidate.email === email.toLowerCase());
    return user ? clone(user) : undefined;
  }

  getUser(id: string): DomainUser | undefined {
    const user = this.users.find((candidate) => candidate.id === id);
    return user ? clone(user) : undefined;
  }

  listCampaigns(): Campaign[] {
    return clone(this.campaigns);
  }

  getCampaign(identifier: string): Campaign | undefined {
    const campaign = this.campaigns.find(
      (candidate) =>
        candidate.id === identifier ||
        candidate.slug === identifier ||
        candidate.code.toLowerCase() === identifier.toLowerCase(),
    );
    return campaign ? clone(campaign) : undefined;
  }

  getInvestorContributions(investorId: string): Contribution[] {
    return clone(this.contributions.filter((item) => item.investorId === investorId));
  }

  getNotifications(userId: string): NotificationRecord[] {
    return clone(
      this.notifications
        .filter((item) => item.userId === userId)
        .sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime()),
    );
  }

  async createCampaignDraft(input: {
    context: CommandContext;
    title: string;
    code: string;
    slug: string;
    category: string;
    state: string;
    farmName: string;
    managerName: string;
    hectares: string;
    targetMinor: MoneyMinor;
    minimumContributionMinor: MoneyMinor;
    unitSizeMinor: MoneyMinor;
    fundingOpensAt: Date;
    fundingClosesAt: Date;
    productionStartsAt: Date;
    expectedHarvestAt: Date;
  }): Promise<Campaign> {
    return this.mutex.runExclusive(() => {
      assertPermission(input.context.actor.role, "campaign:create");
      if (
        this.campaigns.some(
          (campaign) =>
            campaign.code.toLowerCase() === input.code.toLowerCase() ||
            campaign.slug.toLowerCase() === input.slug.toLowerCase(),
        )
      ) {
        throw new DomainError("CAMPAIGN_EXISTS", "Campaign code and slug must be unique.", 409);
      }
      if (
        input.targetMinor <= 0n ||
        input.minimumContributionMinor <= 0n ||
        input.unitSizeMinor <= 0n ||
        input.minimumContributionMinor > input.targetMinor
      ) {
        throw new DomainError("INVALID_CAMPAIGN_FUNDING", "Campaign funding values are invalid.");
      }
      if (
        input.fundingClosesAt <= input.fundingOpensAt ||
        input.productionStartsAt <= input.fundingClosesAt ||
        input.expectedHarvestAt <= input.productionStartsAt
      ) {
        throw new DomainError("INVALID_CAMPAIGN_DATES", "Campaign dates must be chronological.");
      }
      const now = input.context.now ?? new Date();
      const campaign: Campaign = {
        id: randomUUID(),
        code: input.code.toUpperCase(),
        slug: input.slug.toLowerCase(),
        title: input.title,
        summary: `${input.title} is a controlled fractional agricultural crowdfunding campaign.`,
        category: input.category,
        productionModel: "HECTARES",
        hectares: input.hectares,
        capacityLabel: null,
        costPerHectareMinor: input.targetMinor,
        targetMinor: input.targetMinor,
        minimumContributionMinor: input.minimumContributionMinor,
        unitSizeMinor: input.unitSizeMinor,
        amountCommittedMinor: 0n,
        amountSettledMinor: 0n,
        investorCount: 0,
        fundingMode: "ALL_OR_NOTHING",
        fundingThresholdBps: 10_000,
        returnPolicy: "PROFIT_SHARE",
        investorProfitShareBps: 3000,
        adifalProfitShareBps: 7000,
        status: "DRAFT",
        riskLevel: "MODERATE",
        state: input.state,
        geopoliticalZone: "Pending verified classification",
        safeLocation: `${input.state} operational area`,
        farmName: input.farmName,
        managerName: input.managerName,
        fundingOpensAt: input.fundingOpensAt,
        fundingClosesAt: input.fundingClosesAt,
        productionStartsAt: input.productionStartsAt,
        expectedHarvestAt: input.expectedHarvestAt,
        version: 1,
        createdBy: input.context.actor.id,
        demonstration: true,
        insuranceSummary: "Insurance evidence must be approved before publication.",
        agronomySummary: "Agronomy plan is pending the multi-stage approval workflow.",
        risks: ["Weather variability", "Production variance", "Market price movement"],
        timeline: [
          { label: "Internal approvals", date: now, state: "CURRENT" },
          { label: "Crowdfunding opens", date: input.fundingOpensAt, state: "UPCOMING" },
          { label: "Production starts", date: input.productionStartsAt, state: "UPCOMING" },
          { label: "Expected harvest", date: input.expectedHarvestAt, state: "UPCOMING" },
        ],
        budgetLines: [
          {
            id: randomUUID(),
            category: "PERMITTED_FEES",
            description: "Approved campaign budget envelope",
            amountMinor: input.targetMinor,
            spentMinor: 0n,
          },
        ],
      };
      this.campaigns.push(campaign);
      this.audit(input.context, "CAMPAIGN_DRAFT_CREATED", "Campaign", campaign.id, {
        code: campaign.code,
        targetMinor: campaign.targetMinor.toString(),
        minimumContributionMinor: campaign.minimumContributionMinor.toString(),
      });
      return clone(campaign);
    });
  }

  async registerInvestor(input: {
    email: string;
    fullName: string;
    telephone: string;
    now?: Date;
  }): Promise<DomainUser> {
    return this.mutex.runExclusive(() => {
      if (this.users.some((user) => user.email === input.email.toLowerCase())) {
        throw new DomainError("ACCOUNT_EXISTS", "An account already exists for this email.", 409);
      }
      const user: DomainUser = {
        id: randomUUID(),
        investorId: randomUUID(),
        email: input.email.toLowerCase(),
        fullName: input.fullName,
        role: "INVESTOR",
        kycStatus: "NOT_STARTED",
        mfaEnabled: false,
        accountStatus: "ACTIVE",
      };
      this.users.push(user);
      const context: CommandContext = {
        actor: user,
        requestId: randomUUID(),
        now: input.now ?? new Date(),
      };
      this.audit(context, "INVESTOR_REGISTERED", "User", user.id, {
        emailDomain: user.email.split("@")[1] ?? "unknown",
        telephoneLast4: input.telephone.replace(/\D/g, "").slice(-4),
      });
      this.notify(
        user.id,
        "Welcome to ADIFAL AGROVEST",
        "Complete identity verification and investor education before contributing.",
        "/portal/investor",
        input.now ?? new Date(),
      );
      return clone(user);
    });
  }

  async reserveContribution(input: {
    context: CommandContext;
    campaignId: string;
    amountMinor: MoneyMinor;
    unitCount?: number;
    idempotencyKey: string;
    reservationMinutes?: number;
  }): Promise<ContributionReservation> {
    return this.mutex.runExclusive(() => {
      assertPermission(input.context.actor.role, "contribution:create");
      const investorId = input.context.actor.investorId;
      if (!investorId)
        throw new DomainError("INVESTOR_PROFILE_REQUIRED", "Investor profile required.");
      if (input.context.actor.kycStatus !== "VERIFIED") {
        throw new DomainError("KYC_REQUIRED", "Verified KYC is required before contributing.", 403);
      }
      if (!this.suitabilityPassed.has(investorId)) {
        throw new DomainError(
          "SUITABILITY_REQUIRED",
          "Complete the investor education and suitability assessment.",
          403,
        );
      }
      const existing = this.reservations.find(
        (reservation) => reservation.idempotencyKey === input.idempotencyKey,
      );
      if (existing) return clone(existing);

      const campaign = this.requireCampaign(input.campaignId);
      const now = input.context.now ?? new Date();
      for (const staleReservation of this.reservations.filter(
        (reservation) =>
          reservation.campaignId === campaign.id &&
          reservation.status === "ACTIVE" &&
          reservation.expiresAt <= now,
      )) {
        staleReservation.status = "EXPIRED";
        campaign.amountCommittedMinor -= staleReservation.amountMinor;
        campaign.version += 1;
      }
      if (campaign.status !== "OPEN") {
        throw new DomainError("CAMPAIGN_NOT_OPEN", "This campaign is not accepting contributions.");
      }
      if (input.amountMinor < campaign.minimumContributionMinor) {
        throw new DomainError(
          "BELOW_MINIMUM",
          `Minimum contribution is ${campaign.minimumContributionMinor.toString()} minor units.`,
        );
      }
      if (input.amountMinor <= 0n) {
        throw new DomainError("INVALID_AMOUNT", "Contribution amount must be positive.");
      }
      const remaining = campaign.targetMinor - campaign.amountCommittedMinor;
      if (input.amountMinor > remaining) {
        throw new DomainError(
          "CAMPAIGN_CAPACITY_EXCEEDED",
          `Only ${remaining.toString()} minor units remain available.`,
          409,
        );
      }
      if (
        input.unitCount !== undefined &&
        campaign.unitSizeMinor !== null &&
        BigInt(input.unitCount) * campaign.unitSizeMinor !== input.amountMinor
      ) {
        throw new DomainError(
          "UNIT_AMOUNT_MISMATCH",
          "Unit count does not match the contribution amount.",
        );
      }

      const reservation: ContributionReservation = {
        id: randomUUID(),
        reference: this.reference("RSV"),
        campaignId: campaign.id,
        investorId,
        amountMinor: input.amountMinor,
        unitCount: input.unitCount ?? null,
        status: "ACTIVE",
        createdAt: now,
        expiresAt: new Date(now.getTime() + (input.reservationMinutes ?? 15) * 60 * 1000),
        idempotencyKey: input.idempotencyKey,
      };
      campaign.amountCommittedMinor += input.amountMinor;
      campaign.version += 1;
      this.reservations.push(reservation);
      this.audit(
        input.context,
        "CONTRIBUTION_RESERVED",
        "ContributionReservation",
        reservation.id,
        {
          campaignId: campaign.id,
          amountMinor: input.amountMinor.toString(),
        },
      );
      return clone(reservation);
    });
  }

  async settleContribution(input: {
    context: CommandContext;
    reservationId: string;
    paymentEventId: string;
    paymentReference: string;
  }): Promise<Contribution> {
    return this.mutex.runExclusive(() => {
      if (
        input.context.actor.role !== "SUPER_ADMIN" &&
        input.context.actor.role !== "INVESTOR" &&
        input.context.actor.role !== "FINANCE_OFFICER" &&
        input.context.actor.role !== "FINANCE_MANAGER"
      ) {
        throw new DomainError("PERMISSION_DENIED", "Role cannot settle a contribution.", 403);
      }
      const reservation = this.reservations.find((item) => item.id === input.reservationId);
      if (!reservation)
        throw new DomainError("RESERVATION_NOT_FOUND", "Reservation not found.", 404);
      const duplicate = this.contributions.find(
        (contribution) => contribution.reservationId === reservation.id,
      );
      if (duplicate) return clone(duplicate);
      if (this.processedPaymentEvents.has(input.paymentEventId)) {
        throw new DomainError("DUPLICATE_PAYMENT_EVENT", "Payment event already processed.", 409);
      }
      const now = input.context.now ?? new Date();
      if (reservation.status !== "ACTIVE" || reservation.expiresAt <= now) {
        throw new DomainError("RESERVATION_EXPIRED", "Reservation is no longer active.", 409);
      }
      const campaign = this.requireCampaign(reservation.campaignId);
      if (campaign.amountSettledMinor + reservation.amountMinor > campaign.targetMinor) {
        throw new DomainError(
          "OVERFUNDING_BLOCKED",
          "Settlement would exceed campaign target.",
          409,
        );
      }

      reservation.status = "SETTLED";
      campaign.amountSettledMinor += reservation.amountMinor;
      campaign.investorCount += this.contributions.some(
        (item) =>
          item.campaignId === campaign.id &&
          item.investorId === reservation.investorId &&
          item.status === "SETTLED",
      )
        ? 0
        : 1;
      campaign.version += 1;
      if (campaign.amountSettledMinor === campaign.targetMinor && campaign.status === "OPEN") {
        campaign.status = "FULLY_FUNDED";
      }
      const contribution: Contribution = {
        id: randomUUID(),
        reference: this.reference("CON"),
        campaignId: campaign.id,
        investorId: reservation.investorId,
        reservationId: reservation.id,
        amountMinor: reservation.amountMinor,
        unitCount: reservation.unitCount,
        paymentReference: input.paymentReference,
        status: "SETTLED",
        settledAt: now,
        documentReferences: [this.reference("RCT"), this.reference("CERT"), this.reference("AGR")],
      };
      this.contributions.push(contribution);
      this.processedPaymentEvents.add(input.paymentEventId);
      this.journals.push(
        journalForEvent({
          event: "PAYMENT_SETTLED",
          reference: this.reference("JRN"),
          amountMinor: contribution.amountMinor,
          effectiveAt: now,
          campaignId: campaign.id,
          investorId: reservation.investorId,
        }),
        journalForEvent({
          event: "CONTRIBUTION_ACCEPTED",
          reference: this.reference("JRN"),
          amountMinor: contribution.amountMinor,
          effectiveAt: now,
          campaignId: campaign.id,
          investorId: reservation.investorId,
        }),
      );
      const user = this.users.find((candidate) => candidate.investorId === reservation.investorId);
      if (user) {
        this.notify(
          user.id,
          "Contribution settled",
          `${contribution.reference} is settled and documents are ready.`,
          `/portal/investor?contribution=${contribution.id}`,
          now,
        );
      }
      this.audit(input.context, "CONTRIBUTION_SETTLED", "Contribution", contribution.id, {
        campaignId: campaign.id,
        amountMinor: contribution.amountMinor.toString(),
        paymentEventId: input.paymentEventId,
      });
      return clone(contribution);
    });
  }

  async expireReservations(now = new Date()): Promise<number> {
    return this.mutex.runExclusive(() => {
      let count = 0;
      for (const reservation of this.reservations) {
        if (reservation.status === "ACTIVE" && reservation.expiresAt <= now) {
          reservation.status = "EXPIRED";
          const campaign = this.requireCampaign(reservation.campaignId);
          campaign.amountCommittedMinor -= reservation.amountMinor;
          campaign.version += 1;
          count += 1;
        }
      }
      return count;
    });
  }

  async submitKyc(input: {
    context: CommandContext;
    identityNumber: string;
    politicallyExposed: boolean;
    sourceOfFunds: string;
  }): Promise<KycCase> {
    return this.mutex.runExclusive(() => {
      assertPermission(input.context.actor.role, "kyc:submit");
      const investorId = input.context.actor.investorId;
      if (!investorId)
        throw new DomainError("INVESTOR_PROFILE_REQUIRED", "Investor profile required.");
      const active = this.kycCases.find(
        (item) => item.investorId === investorId && !["REJECTED", "EXPIRED"].includes(item.status),
      );
      if (active) return clone(active);
      const now = input.context.now ?? new Date();
      const masked =
        input.identityNumber.length < 4
          ? "****"
          : `${input.identityNumber.slice(0, 2)}******${input.identityNumber.slice(-2)}`;
      const kycCase: KycCase = {
        id: randomUUID(),
        investorId,
        reference: this.reference("KYC"),
        status: "SUBMITTED",
        maskedIdentityNumber: masked,
        politicallyExposed: input.politicallyExposed,
        sourceOfFunds: input.sourceOfFunds,
        submittedAt: now,
        version: 1,
      };
      this.kycCases.push(kycCase);
      input.context.actor.kycStatus = "SUBMITTED";
      this.audit(input.context, "KYC_SUBMITTED", "KycCase", kycCase.id, {
        status: kycCase.status,
        maskedIdentityNumber: masked,
      });
      return clone(kycCase);
    });
  }

  async reviewKyc(input: {
    context: CommandContext;
    kycCaseId: string;
    decision: "VERIFIED" | "NEEDS_INFORMATION" | "REJECTED";
    reason: string;
  }): Promise<KycCase> {
    return this.mutex.runExclusive(() => {
      assertPermission(input.context.actor.role, "kyc:review");
      const kycCase = this.kycCases.find((item) => item.id === input.kycCaseId);
      if (!kycCase) throw new DomainError("KYC_NOT_FOUND", "KYC case not found.", 404);
      const now = input.context.now ?? new Date();
      kycCase.status = input.decision;
      kycCase.reviewerId = input.context.actor.id;
      kycCase.reviewedAt = now;
      kycCase.decisionReason = input.reason;
      kycCase.version += 1;
      const user = this.users.find((candidate) => candidate.investorId === kycCase.investorId);
      if (user) {
        user.kycStatus = input.decision;
        if (input.decision === "VERIFIED") this.suitabilityPassed.add(kycCase.investorId);
        this.notify(
          user.id,
          `KYC ${input.decision.toLowerCase().replace("_", " ")}`,
          input.reason,
          "/portal/investor",
          now,
        );
      }
      this.audit(input.context, "KYC_REVIEWED", "KycCase", kycCase.id, {
        status: input.decision,
        reason: input.reason,
      });
      return clone(kycCase);
    });
  }

  async approveCampaignStage(input: {
    context: CommandContext;
    campaignId: string;
    stage: CampaignApproval["stage"];
    decision: CampaignApproval["decision"];
    comment: string;
  }): Promise<CampaignApproval> {
    return this.mutex.runExclusive(() => {
      assertPermission(input.context.actor.role, "campaign:approve");
      const campaign = this.requireCampaign(input.campaignId);
      if (campaign.createdBy === input.context.actor.id) {
        throw new DomainError(
          "MAKER_CHECKER_VIOLATION",
          "Campaign creator cannot approve the same campaign.",
          409,
        );
      }
      const stageRoles: Record<CampaignApproval["stage"], Role[]> = {
        OPERATIONS: ["OPERATIONS_MANAGER", "ADMIN", "SUPER_ADMIN"],
        FINANCE: ["FINANCE_MANAGER", "ADMIN", "SUPER_ADMIN"],
        RISK: ["OPERATIONS_MANAGER", "ADMIN", "SUPER_ADMIN"],
        COMPLIANCE: ["COMPLIANCE_MANAGER", "ADMIN", "SUPER_ADMIN"],
        EXECUTIVE: ["EXECUTIVE_VIEWER", "ADMIN", "SUPER_ADMIN"],
      };
      if (!stageRoles[input.stage].includes(input.context.actor.role)) {
        throw new DomainError(
          "APPROVER_ROLE_MISMATCH",
          `${input.context.actor.role} cannot approve ${input.stage}.`,
          403,
        );
      }
      if (
        this.approvals.some(
          (item) =>
            item.campaignId === campaign.id &&
            item.stage === input.stage &&
            item.decision === "APPROVED" &&
            item.recordVersion === campaign.version,
        )
      ) {
        throw new DomainError("STAGE_ALREADY_APPROVED", "This stage is already approved.", 409);
      }
      const approval: CampaignApproval = {
        id: randomUUID(),
        campaignId: campaign.id,
        stage: input.stage,
        decision: input.decision,
        actorId: input.context.actor.id,
        actorRole: input.context.actor.role,
        comment: input.comment,
        recordVersion: campaign.version,
        createdAt: input.context.now ?? new Date(),
      };
      this.approvals.push(approval);
      if (input.decision === "REJECTED") {
        campaign.status = "DRAFT";
        campaign.version += 1;
      } else {
        const approvedStages = new Set(
          this.approvals
            .filter(
              (item) =>
                item.campaignId === campaign.id &&
                item.decision === "APPROVED" &&
                item.recordVersion === campaign.version,
            )
            .map((item) => item.stage),
        );
        if (
          ["OPERATIONS", "FINANCE", "RISK", "COMPLIANCE", "EXECUTIVE"].every((stage) =>
            approvedStages.has(stage as CampaignApproval["stage"]),
          )
        ) {
          campaign.status = "APPROVED";
          campaign.version += 1;
        }
      }
      this.audit(input.context, "CAMPAIGN_STAGE_DECIDED", "Campaign", campaign.id, {
        stage: input.stage,
        decision: input.decision,
        recordVersion: approval.recordVersion,
      });
      return clone(approval);
    });
  }

  async publishCampaign(context: CommandContext, campaignId: string): Promise<Campaign> {
    return this.mutex.runExclusive(() => {
      assertPermission(context.actor.role, "campaign:publish");
      const campaign = this.requireCampaign(campaignId);
      assertCampaignTransition(campaign.status, "OPEN");
      campaign.status = "OPEN";
      campaign.version += 1;
      this.audit(context, "CAMPAIGN_PUBLISHED", "Campaign", campaign.id, {
        code: campaign.code,
        version: campaign.version,
      });
      return clone(campaign);
    });
  }

  async startProduction(context: CommandContext, campaignId: string): Promise<Campaign> {
    return this.mutex.runExclusive(() => {
      assertPermission(context.actor.role, "campaign:manage");
      const campaign = this.requireCampaign(campaignId);
      for (const nextStatus of ["FUNDED", "MOBILISING", "PRODUCTION_ACTIVE"] as const) {
        assertCampaignTransition(campaign.status, nextStatus);
        campaign.status = nextStatus;
        campaign.version += 1;
      }
      this.audit(context, "CAMPAIGN_PRODUCTION_STARTED", "Campaign", campaign.id, {
        status: campaign.status,
        version: campaign.version,
      });
      return clone(campaign);
    });
  }

  async submitFieldLog(input: {
    context: CommandContext;
    campaignId: string;
    plotId: string;
    activity: string;
    condition: string;
    challenge?: string;
    correctiveAction?: string;
    nextAction: string;
    completionPercent: number;
    latitude?: number;
    longitude?: number;
    offlineCreatedAt: Date;
    idempotencyKey: string;
  }): Promise<FieldLog> {
    return this.mutex.runExclusive(() => {
      assertPermission(input.context.actor.role, "field-log:create");
      const existing = this.fieldLogs.find((item) => item.idempotencyKey === input.idempotencyKey);
      if (existing) return clone(existing);
      this.requireCampaign(input.campaignId);
      const fieldLog: FieldLog = {
        id: randomUUID(),
        reference: this.reference("FLD"),
        campaignId: input.campaignId,
        plotId: input.plotId,
        actorId: input.context.actor.id,
        activity: input.activity,
        condition: input.condition,
        challenge: input.challenge,
        correctiveAction: input.correctiveAction,
        nextAction: input.nextAction,
        completionPercent: input.completionPercent,
        latitude: input.latitude,
        longitude: input.longitude,
        offlineCreatedAt: input.offlineCreatedAt,
        serverSynchronizedAt: input.context.now ?? new Date(),
        status: "SUBMITTED",
        idempotencyKey: input.idempotencyKey,
      };
      this.fieldLogs.push(fieldLog);
      this.audit(input.context, "FIELD_LOG_SUBMITTED", "FieldLog", fieldLog.id, {
        campaignId: fieldLog.campaignId,
        completionPercent: fieldLog.completionPercent,
        offlineCreatedAt: fieldLog.offlineCreatedAt.toISOString(),
      });
      return clone(fieldLog);
    });
  }

  async approveProgressUpdate(input: {
    context: CommandContext;
    fieldLogId: string;
    title: string;
    narrative: string;
  }): Promise<ProgressUpdate> {
    return this.mutex.runExclusive(() => {
      assertPermission(input.context.actor.role, "field-log:review");
      const fieldLog = this.fieldLogs.find((item) => item.id === input.fieldLogId);
      if (!fieldLog) throw new DomainError("FIELD_LOG_NOT_FOUND", "Field log not found.", 404);
      if (fieldLog.actorId === input.context.actor.id) {
        throw new DomainError(
          "MAKER_CHECKER_VIOLATION",
          "Submitter cannot verify the same field log.",
          409,
        );
      }
      fieldLog.status = "VERIFIED";
      const update: ProgressUpdate = {
        id: randomUUID(),
        campaignId: fieldLog.campaignId,
        sourceFieldLogId: fieldLog.id,
        title: input.title,
        narrative: input.narrative,
        progressPercent: fieldLog.completionPercent,
        status: "SUPERVISOR_VERIFIED",
        verifiedBy: input.context.actor.id,
      };
      this.progressUpdates.push(update);
      this.audit(input.context, "FIELD_LOG_VERIFIED", "FieldLog", fieldLog.id, {
        progressUpdateId: update.id,
      });
      return clone(update);
    });
  }

  async publishProgressUpdate(
    context: CommandContext,
    progressUpdateId: string,
  ): Promise<ProgressUpdate> {
    return this.mutex.runExclusive(() => {
      assertPermission(context.actor.role, "progress:publish");
      const update = this.progressUpdates.find((item) => item.id === progressUpdateId);
      if (!update) throw new DomainError("UPDATE_NOT_FOUND", "Progress update not found.", 404);
      if (update.status !== "SUPERVISOR_VERIFIED") {
        throw new DomainError("UPDATE_NOT_VERIFIED", "Supervisor verification is required.", 409);
      }
      update.status = "PUBLISHED";
      update.publishedBy = context.actor.id;
      update.publishedAt = context.now ?? new Date();
      const investorIds = new Set(
        this.contributions
          .filter((item) => item.campaignId === update.campaignId && item.status === "SETTLED")
          .map((item) => item.investorId),
      );
      for (const user of this.users.filter(
        (candidate) => candidate.investorId && investorIds.has(candidate.investorId),
      )) {
        this.notify(
          user.id,
          update.title,
          update.narrative,
          `/portal/investor?campaign=${update.campaignId}`,
          update.publishedAt,
        );
      }
      this.audit(context, "PROGRESS_UPDATE_PUBLISHED", "ProgressUpdate", update.id, {
        campaignId: update.campaignId,
        progressPercent: update.progressPercent,
      });
      return clone(update);
    });
  }

  async reportIncident(input: {
    context: CommandContext;
    campaignId: string;
    category: string;
    severity: Incident["severity"];
    summary: string;
    action: string;
  }): Promise<Incident> {
    return this.mutex.runExclusive(() => {
      assertPermission(input.context.actor.role, "incident:create");
      const campaign = this.requireCampaign(input.campaignId);
      const incident: Incident = {
        id: randomUUID(),
        reference: this.reference("INC"),
        campaignId: campaign.id,
        category: input.category,
        severity: input.severity,
        summary: input.summary,
        action: input.action,
        actorId: input.context.actor.id,
        status: "OPEN",
        createdAt: input.context.now ?? new Date(),
      };
      this.incidents.push(incident);
      if (
        ["HIGH", "CRITICAL"].includes(input.severity) &&
        campaign.status !== "DELAYED" &&
        ["MOBILISING", "PRODUCTION_ACTIVE", "HARVESTING", "STORAGE", "SELLING"].includes(
          campaign.status,
        )
      ) {
        assertCampaignTransition(campaign.status, "DELAYED");
        campaign.status = "DELAYED";
        campaign.version += 1;
      }
      for (const user of this.users.filter((candidate) =>
        ["OPERATIONS_MANAGER", "FARM_SUPERVISOR", "ADMIN"].includes(candidate.role),
      )) {
        this.notify(
          user.id,
          `${input.severity} farm incident`,
          input.summary,
          `/portal/operations?incident=${incident.id}`,
          incident.createdAt,
        );
      }
      this.audit(input.context, "INCIDENT_REPORTED", "Incident", incident.id, {
        campaignId: campaign.id,
        severity: incident.severity,
        category: incident.category,
      });
      return clone(incident);
    });
  }

  async recordHarvest(input: {
    context: CommandContext;
    campaignId: string;
    product: string;
    quantity: string;
    unit: string;
    grade: string;
    warehouse: string;
  }): Promise<HarvestRecord> {
    return this.mutex.runExclusive(() => {
      assertPermission(input.context.actor.role, "harvest:record");
      const campaign = this.requireCampaign(input.campaignId);
      if (campaign.status === "PRODUCTION_ACTIVE") {
        assertCampaignTransition(campaign.status, "HARVESTING");
        campaign.status = "HARVESTING";
        campaign.version += 1;
      }
      const harvest: HarvestRecord = {
        id: randomUUID(),
        campaignId: campaign.id,
        reference: this.reference("HAR"),
        product: input.product,
        quantity: input.quantity,
        unit: input.unit,
        grade: input.grade,
        warehouse: input.warehouse,
        recordedBy: input.context.actor.id,
        recordedAt: input.context.now ?? new Date(),
      };
      this.harvests.push(harvest);
      this.audit(input.context, "HARVEST_RECORDED", "HarvestBatch", harvest.id, {
        campaignId: campaign.id,
        quantity: input.quantity,
        unit: input.unit,
      });
      return clone(harvest);
    });
  }

  async recordAndReconcileSale(input: {
    context: CommandContext;
    campaignId: string;
    buyer: string;
    quantity: string;
    unit: string;
    revenueMinor: MoneyMinor;
  }): Promise<SaleRecord> {
    return this.mutex.runExclusive(() => {
      assertPermission(input.context.actor.role, "reconciliation:manage");
      const campaign = this.requireCampaign(input.campaignId);
      if (input.revenueMinor <= 0n)
        throw new DomainError("INVALID_REVENUE", "Revenue must be positive.");
      const sale: SaleRecord = {
        id: randomUUID(),
        campaignId: campaign.id,
        reference: this.reference("SALE"),
        buyer: input.buyer,
        quantity: input.quantity,
        unit: input.unit,
        revenueMinor: input.revenueMinor,
        reconciled: true,
        recordedBy: input.context.actor.id,
        recordedAt: input.context.now ?? new Date(),
      };
      this.sales.push(sale);
      this.journals.push(
        journalForEvent({
          event: "SALE_INVOICE",
          reference: this.reference("JRN"),
          amountMinor: input.revenueMinor,
          effectiveAt: sale.recordedAt,
          campaignId: campaign.id,
        }),
        journalForEvent({
          event: "SALE_PAYMENT",
          reference: this.reference("JRN"),
          amountMinor: input.revenueMinor,
          effectiveAt: sale.recordedAt,
          campaignId: campaign.id,
        }),
      );
      if (["HARVESTING", "STORAGE", "SELLING", "DELAYED"].includes(campaign.status)) {
        campaign.status = "RECONCILING";
        campaign.version += 1;
      }
      this.audit(input.context, "SALE_RECONCILED", "Sale", sale.id, {
        campaignId: campaign.id,
        revenueMinor: input.revenueMinor.toString(),
      });
      return clone(sale);
    });
  }

  async prepareDistribution(input: {
    context: CommandContext;
    campaignId: string;
    allowableCostsMinor?: MoneyMinor;
    principalRecoveryPoolMinor?: MoneyMinor;
  }): Promise<DistributionBatch> {
    return this.mutex.runExclusive(() => {
      assertPermission(input.context.actor.role, "distribution:prepare");
      const campaign = this.requireCampaign(input.campaignId);
      if (
        !["RECONCILING", "DISTRIBUTION_PENDING", "LOSS_REVIEW", "COMPLETED"].includes(
          campaign.status,
        )
      ) {
        throw new DomainError(
          "CAMPAIGN_NOT_RECONCILED",
          "Campaign must be reconciled before return calculation.",
          409,
        );
      }
      const contributions = this.contributions.filter(
        (item) => item.campaignId === campaign.id && item.status === "SETTLED",
      );
      if (contributions.length === 0) {
        throw new DomainError("NO_ELIGIBLE_CONTRIBUTIONS", "No eligible contributions found.", 409);
      }
      const revenue = sumMoney(
        this.sales
          .filter((item) => item.campaignId === campaign.id && item.reconciled)
          .map((item) => item.revenueMinor),
      );
      const costs =
        input.allowableCostsMinor ??
        sumMoney(campaign.budgetLines.map((line) => line.spentMinor || line.amountMinor));
      const calculation = calculateProfitShare({
        campaignId: campaign.id,
        version: this.distributions.filter((item) => item.campaignId === campaign.id).length + 1,
        contributions: contributions.map((item) => ({
          investorId: item.investorId,
          contributionMinor: item.amountMinor,
        })),
        realisedRevenueMinor: revenue,
        allowableCostsMinor: costs,
        investorShareBps: campaign.investorProfitShareBps,
        principalRecoveryPoolMinor: input.principalRecoveryPoolMinor,
        calculatedAt: input.context.now ?? new Date(),
      });
      const batch: DistributionBatch = {
        id: randomUUID(),
        campaignId: campaign.id,
        reference: this.reference("DST"),
        status: "PREPARED",
        preparedBy: input.context.actor.id,
        approvedBy: [],
        calculation,
        createdAt: calculation.calculatedAt,
      };
      this.distributions.push(batch);
      if (campaign.status !== "COMPLETED") {
        campaign.status = "DISTRIBUTION_PENDING";
        campaign.version += 1;
      }
      this.audit(input.context, "DISTRIBUTION_PREPARED", "DistributionBatch", batch.id, {
        campaignId: campaign.id,
        investorPoolMinor: calculation.investorProfitPoolMinor.toString(),
      });
      return clone(batch);
    });
  }

  async approveDistribution(
    context: CommandContext,
    distributionId: string,
  ): Promise<DistributionBatch> {
    return this.mutex.runExclusive(() => {
      assertPermission(context.actor.role, "distribution:approve");
      const batch = this.distributions.find((item) => item.id === distributionId);
      if (!batch) throw new DomainError("DISTRIBUTION_NOT_FOUND", "Distribution not found.", 404);
      if (batch.preparedBy === context.actor.id || batch.approvedBy.includes(context.actor.id)) {
        throw new DomainError(
          "MAKER_CHECKER_VIOLATION",
          "A user cannot prepare and approve, or approve twice.",
          409,
        );
      }
      if (
        batch.status === "PREPARED" &&
        !["FINANCE_MANAGER", "SUPER_ADMIN"].includes(context.actor.role)
      ) {
        throw new DomainError(
          "FINANCE_APPROVAL_REQUIRED",
          "Finance manager approval is first.",
          403,
        );
      }
      if (
        batch.status === "FINANCE_APPROVED" &&
        !["COMPLIANCE_MANAGER", "SUPER_ADMIN"].includes(context.actor.role)
      ) {
        throw new DomainError("COMPLIANCE_APPROVAL_REQUIRED", "Compliance approval is next.", 403);
      }
      if (
        batch.status === "COMPLIANCE_APPROVED" &&
        !["PAYOUT_APPROVER", "SUPER_ADMIN"].includes(context.actor.role)
      ) {
        throw new DomainError(
          "PAYOUT_AUTHORISER_REQUIRED",
          "Payout authoriser approval is next.",
          403,
        );
      }
      batch.approvedBy.push(context.actor.id);
      batch.status =
        batch.status === "PREPARED"
          ? "FINANCE_APPROVED"
          : batch.status === "FINANCE_APPROVED"
            ? "COMPLIANCE_APPROVED"
            : "AUTHORISED";
      this.audit(context, "DISTRIBUTION_APPROVED", "DistributionBatch", batch.id, {
        status: batch.status,
      });
      return clone(batch);
    });
  }

  async executePayout(context: CommandContext, distributionId: string): Promise<DistributionBatch> {
    return this.mutex.runExclusive(() => {
      assertPermission(context.actor.role, "payout:execute");
      const batch = this.distributions.find((item) => item.id === distributionId);
      if (!batch) throw new DomainError("DISTRIBUTION_NOT_FOUND", "Distribution not found.", 404);
      if (batch.status !== "AUTHORISED") {
        throw new DomainError("DISTRIBUTION_NOT_AUTHORISED", "All approvals are required.", 409);
      }
      if (batch.preparedBy === context.actor.id || batch.approvedBy.includes(context.actor.id)) {
        throw new DomainError(
          "MAKER_CHECKER_VIOLATION",
          "A preparer or approver cannot execute the same payout.",
          409,
        );
      }
      const campaign = this.requireCampaign(batch.campaignId);
      for (const line of batch.calculation.lines) {
        if (line.cashPayoutMinor === 0n) continue;
        this.journals.push(
          journalForEvent({
            event: "PAYOUT",
            reference: this.reference("JRN"),
            amountMinor: line.cashPayoutMinor,
            effectiveAt: context.now ?? new Date(),
            campaignId: campaign.id,
            investorId: line.investorId,
          }),
        );
        const user = this.users.find((candidate) => candidate.investorId === line.investorId);
        if (user) {
          this.notify(
            user.id,
            "Distribution settled",
            `Campaign ${campaign.code} distribution has settled.`,
            "/portal/investor",
            context.now ?? new Date(),
          );
        }
      }
      batch.status = "PAID";
      if (campaign.status !== "COMPLETED") {
        campaign.status = "COMPLETED";
        campaign.version += 1;
      }
      this.audit(context, "PAYOUT_BATCH_EXECUTED", "DistributionBatch", batch.id, {
        campaignId: campaign.id,
        status: batch.status,
      });
      return clone(batch);
    });
  }

  async failCampaignAndRefund(
    context: CommandContext,
    campaignId: string,
  ): Promise<RefundRecord[]> {
    return this.mutex.runExclusive(() => {
      assertPermission(context.actor.role, "payment:refund");
      const campaign = this.requireCampaign(campaignId);
      if (!["OPEN", "FUNDING_PAUSED", "FUNDING_FAILED"].includes(campaign.status)) {
        throw new DomainError("CAMPAIGN_CANNOT_FAIL", "Campaign is not in a fundable state.", 409);
      }
      campaign.status = "REFUNDING";
      campaign.version += 1;
      const eligible = this.contributions.filter(
        (item) => item.campaignId === campaign.id && item.status === "SETTLED",
      );
      const created = eligible.map<RefundRecord>((contribution) => {
        contribution.status = "REFUNDED";
        const refund: RefundRecord = {
          id: randomUUID(),
          campaignId: campaign.id,
          contributionId: contribution.id,
          reference: this.reference("RFD"),
          amountMinor: contribution.amountMinor,
          status: "SETTLED",
          settledAt: context.now ?? new Date(),
        };
        this.journals.push(
          journalForEvent({
            event: "FAILED_CAMPAIGN_REFUND",
            reference: this.reference("JRN"),
            amountMinor: contribution.amountMinor,
            effectiveAt: refund.settledAt ?? new Date(),
            campaignId: campaign.id,
            investorId: contribution.investorId,
          }),
        );
        return refund;
      });
      this.refunds.push(...created);
      campaign.status = "ARCHIVED";
      campaign.amountSettledMinor = 0n;
      campaign.amountCommittedMinor = 0n;
      campaign.version += 1;
      this.audit(context, "FAILED_CAMPAIGN_REFUNDED", "Campaign", campaign.id, {
        refundCount: created.length,
        refundTotalMinor: sumMoney(created.map((item) => item.amountMinor)).toString(),
      });
      return clone(created);
    });
  }

  async createSupportTicket(input: {
    context: CommandContext;
    category: string;
    subject: string;
    priority?: SupportTicketRecord["priority"];
  }): Promise<SupportTicketRecord> {
    return this.mutex.runExclusive(() => {
      assertPermission(input.context.actor.role, "support:create");
      const ticket: SupportTicketRecord = {
        id: randomUUID(),
        reference: this.reference("SUP"),
        userId: input.context.actor.id,
        category: input.category,
        subject: input.subject,
        status: "OPEN",
        priority: input.priority ?? "NORMAL",
        createdAt: input.context.now ?? new Date(),
      };
      this.tickets.push(ticket);
      this.audit(input.context, "SUPPORT_TICKET_CREATED", "SupportTicket", ticket.id, {
        category: ticket.category,
        priority: ticket.priority,
      });
      return clone(ticket);
    });
  }

  async createAnnouncement(input: {
    context: CommandContext;
    title: string;
    body: string;
    audience: "ALL" | "INVESTORS" | "STAFF";
  }): Promise<{ reference: string; recipients: number }> {
    return this.mutex.runExclusive(() => {
      assertPermission(input.context.actor.role, "content:manage");
      const recipients = this.users.filter((user) => {
        if (input.audience === "ALL") return user.accountStatus === "ACTIVE";
        if (input.audience === "INVESTORS") {
          return ["INVESTOR", "INVESTOR_ORGANISATION_REPRESENTATIVE"].includes(user.role);
        }
        return !["GUEST", "INVESTOR", "INVESTOR_ORGANISATION_REPRESENTATIVE"].includes(user.role);
      });
      const now = input.context.now ?? new Date();
      for (const user of recipients) {
        this.notify(user.id, input.title, input.body, "/portal", now);
      }
      const reference = this.reference("ANN");
      this.audit(input.context, "ANNOUNCEMENT_PUBLISHED", "Notification", reference, {
        audience: input.audience,
        recipients: recipients.length,
      });
      return { reference, recipients: recipients.length };
    });
  }

  async enableMfa(context: CommandContext): Promise<{ enabled: true; backupCodes: string[] }> {
    return this.mutex.runExclusive(() => {
      const user = this.users.find((candidate) => candidate.id === context.actor.id);
      if (!user) throw new DomainError("USER_NOT_FOUND", "User not found.", 404);
      user.mfaEnabled = true;
      const backupCodes = Array.from({ length: 8 }, () =>
        randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase(),
      );
      this.audit(context, "MFA_ENABLED", "User", user.id, { enabled: true });
      return { enabled: true, backupCodes };
    });
  }

  async recordSecurityAction(
    context: CommandContext,
    action: "SESSIONS_REVOKED" | "NOTIFICATION_PREFERENCES_UPDATED",
    details: Record<string, unknown>,
  ): Promise<{ status: "COMPLETED"; reference: string }> {
    return this.mutex.runExclusive(() => {
      const reference = this.reference("SEC");
      this.audit(context, action, "User", context.actor.id, { ...details, reference });
      return { status: "COMPLETED", reference };
    });
  }

  getDashboardMetrics(): {
    investors: number;
    verifiedInvestors: number;
    campaigns: number;
    openCampaigns: number;
    targetMinor: MoneyMinor;
    settledMinor: MoneyMinor;
    activeHectares: string;
    incidents: number;
    pendingPayoutMinor: MoneyMinor;
    supportTickets: number;
  } {
    const activeHectaresHundredths = this.campaigns
      .filter(
        (campaign) => campaign.hectares && !["ARCHIVED", "CANCELLED"].includes(campaign.status),
      )
      .reduce((total, campaign) => total + Math.round(Number(campaign.hectares) * 100), 0);
    return {
      investors: this.users.filter((user) => user.role === "INVESTOR").length,
      verifiedInvestors: this.users.filter(
        (user) => user.role === "INVESTOR" && user.kycStatus === "VERIFIED",
      ).length,
      campaigns: this.campaigns.length,
      openCampaigns: this.campaigns.filter((campaign) => campaign.status === "OPEN").length,
      targetMinor: sumMoney(this.campaigns.map((campaign) => campaign.targetMinor)),
      settledMinor: sumMoney(this.campaigns.map((campaign) => campaign.amountSettledMinor)),
      activeHectares: (activeHectaresHundredths / 100).toFixed(2),
      incidents: this.incidents.filter((incident) => incident.status !== "RESOLVED").length,
      pendingPayoutMinor: sumMoney(
        this.distributions
          .filter((batch) => batch.status !== "PAID")
          .flatMap((batch) => batch.calculation.lines.map((line) => line.cashPayoutMinor)),
      ),
      supportTickets: this.tickets.filter((ticket) => ticket.status !== "RESOLVED").length,
    };
  }

  private requireCampaign(campaignId: string): Campaign {
    const campaign = this.campaigns.find((item) => item.id === campaignId);
    if (!campaign) throw new DomainError("CAMPAIGN_NOT_FOUND", "Campaign not found.", 404);
    return campaign;
  }

  private reference(prefix: string): string {
    return `${prefix}-${new Date().getUTCFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`;
  }

  private notify(userId: string, title: string, body: string, link: string, createdAt: Date): void {
    this.notifications.push({ id: randomUUID(), userId, title, body, link, createdAt });
  }

  private audit(
    context: CommandContext,
    action: string,
    objectType: string,
    objectId: string,
    safeDiff: Record<string, unknown>,
  ): void {
    const previous = this.auditEvents.at(-1);
    this.auditEvents.push(
      appendAuditEvent(previous, {
        id: randomUUID(),
        actorId: context.actor.id,
        actorRole: context.actor.role,
        action,
        objectType,
        objectId,
        safeDiff,
        outcome: "SUCCESS",
        requestId: context.requestId,
        ipAddress: context.ipAddress ?? "127.0.0.1",
        userAgent: context.userAgent ?? "ADIFAL-AGROVEST-Demo",
        createdAt: context.now ?? new Date(),
      }),
    );
  }
}

const globalKey = "__adifalAgrovestDemoWorkflowStore" as const;
type GlobalWithStore = typeof globalThis & { [globalKey]?: DemoWorkflowStore };

export function getDemoWorkflowStore(): DemoWorkflowStore {
  const globalObject = globalThis as GlobalWithStore;
  globalObject[globalKey] ??= new DemoWorkflowStore();
  return globalObject[globalKey];
}
