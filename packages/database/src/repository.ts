import { createHash, randomUUID } from "node:crypto";
import { and, eq, gt, inArray, lt, sql } from "drizzle-orm";
import type { CampaignStatus } from "@agrovest/domain";
import type { MoneyMinor } from "@agrovest/finance";
import type { Role } from "@agrovest/permissions";
import type { AgrovestDatabase } from "./client";
import {
  auditEvents,
  campaignBudgetLines,
  campaignBudgets,
  campaignReturnPolicies,
  campaigns,
  contributionReservations,
  contributions,
  farms,
  idempotencyRecords,
  investors,
  journalEntries,
  journalLines,
  ledgerAccounts,
  outboxEvents,
  paymentIntents,
  paymentTransactions,
  paymentWebhookEvents,
  roles,
  userProfiles,
  userRoles,
  users,
} from "./schema";

export interface AuthenticatedDatabaseUser {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  status: string;
  role: Role;
  investorId: string | null;
  kycStatus: string | null;
  mfaEnabled: boolean;
  privilegedSessionVersion: number;
}

export interface PublicCampaignRecord {
  id: string;
  code: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  status: CampaignStatus;
  fundingMode: string;
  targetMinor: MoneyMinor;
  minimumContributionMinor: MoneyMinor;
  unitSizeMinor: MoneyMinor | null;
  amountCommittedMinor: MoneyMinor;
  amountSettledMinor: MoneyMinor;
  investorCount: number;
  hectares: string | null;
  capacityLabel: string | null;
  safeLocation: string;
  state: string;
  geopoliticalZone: string;
  fundingClosesAt: Date;
  productionStartsAt: Date;
  expectedHarvestAt: Date;
  returnPolicy: string;
  investorShareBps: number;
  demonstration: boolean;
}

export interface DatabaseCommandContext {
  actorId: string;
  actorRole: Role;
  requestId: string;
  ipAddress: string;
  userAgent: string;
  now?: Date;
}

export class PostgresWorkflowRepository {
  constructor(private readonly database: AgrovestDatabase) {}

  async findUserForAuthentication(email: string): Promise<AuthenticatedDatabaseUser | null> {
    const [row] = await this.database
      .select({
        id: users.id,
        email: users.email,
        passwordHash: users.passwordHash,
        fullName: userProfiles.fullName,
        status: users.status,
        role: roles.name,
        investorId: investors.id,
        kycStatus: investors.kycStatus,
        privilegedSessionVersion: users.privilegedSessionVersion,
      })
      .from(users)
      .innerJoin(userProfiles, eq(userProfiles.userId, users.id))
      .innerJoin(userRoles, eq(userRoles.userId, users.id))
      .innerJoin(roles, eq(roles.id, userRoles.roleId))
      .leftJoin(investors, eq(investors.userId, users.id))
      .where(eq(sql`lower(${users.email})`, email.toLowerCase()))
      .limit(1);
    if (!row) return null;
    return { ...row, mfaEnabled: ["ADMIN", "SUPER_ADMIN"].includes(row.role) };
  }

  async registerInvestor(input: {
    email: string;
    telephone: string;
    fullName: string;
    passwordHash: string;
    now?: Date;
  }): Promise<{ userId: string; investorId: string }> {
    const now = input.now ?? new Date();
    return this.database.transaction(async (transaction) => {
      const [existing] = await transaction
        .select({ id: users.id })
        .from(users)
        .where(eq(sql`lower(${users.email})`, input.email.toLowerCase()))
        .limit(1);
      if (existing) throw new Error("ACCOUNT_EXISTS");
      const [investorRole] = await transaction
        .select({ id: roles.id })
        .from(roles)
        .where(eq(roles.name, "INVESTOR"))
        .limit(1);
      if (!investorRole) throw new Error("INVESTOR_ROLE_NOT_SEEDED");
      const userId = randomUUID();
      const investorId = randomUUID();
      await transaction.insert(users).values({
        id: userId,
        email: input.email.toLowerCase(),
        telephone: input.telephone,
        passwordHash: input.passwordHash,
        status: "ACTIVE",
        emailVerifiedAt: now,
        telephoneVerifiedAt: now,
        createdAt: now,
        updatedAt: now,
      });
      await transaction.insert(userProfiles).values({
        userId,
        fullName: input.fullName,
        timezone: "Africa/Lagos",
        locale: "en-NG",
        preferredChannel: "EMAIL",
        createdAt: now,
        updatedAt: now,
      });
      await transaction.insert(investors).values({
        id: investorId,
        userId,
        type: "INDIVIDUAL",
        legalName: input.fullName,
        country: "Nigeria",
        kycStatus: "NOT_STARTED",
        reference: `INV-${now.getUTCFullYear()}-${investorId.slice(0, 8).toUpperCase()}`,
        createdAt: now,
        updatedAt: now,
      });
      await transaction.insert(userRoles).values({
        userId,
        roleId: investorRole.id,
        scopeType: "PLATFORM",
        approvalReference: "SELF-REGISTRATION",
        createdAt: now,
      });
      return { userId, investorId };
    });
  }

  async listPublicCampaigns(options?: {
    status?: readonly CampaignStatus[];
    limit?: number;
  }): Promise<PublicCampaignRecord[]> {
    const statuses = options?.status ?? [
      "OPEN",
      "FULLY_FUNDED",
      "FUNDED",
      "PRODUCTION_ACTIVE",
      "HARVESTING",
      "STORAGE",
      "SELLING",
      "RECONCILING",
      "DISTRIBUTION_PENDING",
      "DISTRIBUTING",
      "COMPLETED",
      "DELAYED",
    ];
    const rows = await this.database
      .select({
        id: campaigns.id,
        code: campaigns.code,
        slug: campaigns.slug,
        title: campaigns.title,
        summary: campaigns.summary,
        category: campaigns.category,
        status: campaigns.status,
        fundingMode: campaigns.fundingMode,
        targetMinor: campaigns.targetMinor,
        minimumContributionMinor: campaigns.minimumContributionMinor,
        unitSizeMinor: campaigns.unitSizeMinor,
        amountCommittedMinor: campaigns.amountCommittedMinor,
        amountSettledMinor: campaigns.amountSettledMinor,
        investorCount: campaigns.investorCount,
        hectares: campaigns.hectares,
        capacityLabel: campaigns.capacityLabel,
        safeLocation: farms.safePublicLocation,
        state: farms.state,
        geopoliticalZone: farms.geopoliticalZone,
        fundingClosesAt: campaigns.fundingClosesAt,
        productionStartsAt: campaigns.productionStartsAt,
        expectedHarvestAt: campaigns.expectedHarvestAt,
        returnPolicy: campaignReturnPolicies.type,
        investorShareBps: campaignReturnPolicies.investorShareBps,
        demonstration: campaigns.demonstration,
      })
      .from(campaigns)
      .innerJoin(farms, eq(farms.id, campaigns.farmId))
      .innerJoin(campaignReturnPolicies, eq(campaignReturnPolicies.campaignId, campaigns.id))
      .where(inArray(campaigns.status, statuses))
      .orderBy(campaigns.fundingClosesAt)
      .limit(Math.min(options?.limit ?? 50, 100));
    return rows;
  }

  async findPublicCampaign(identifier: string): Promise<{
    campaign: PublicCampaignRecord;
    budgetLines: Array<{
      id: string;
      category: string;
      description: string;
      plannedMinor: MoneyMinor;
      committedMinor: MoneyMinor;
      spentMinor: MoneyMinor;
    }>;
  } | null> {
    const [campaign] = await this.database
      .select({
        id: campaigns.id,
        code: campaigns.code,
        slug: campaigns.slug,
        title: campaigns.title,
        summary: campaigns.summary,
        category: campaigns.category,
        status: campaigns.status,
        fundingMode: campaigns.fundingMode,
        targetMinor: campaigns.targetMinor,
        minimumContributionMinor: campaigns.minimumContributionMinor,
        unitSizeMinor: campaigns.unitSizeMinor,
        amountCommittedMinor: campaigns.amountCommittedMinor,
        amountSettledMinor: campaigns.amountSettledMinor,
        investorCount: campaigns.investorCount,
        hectares: campaigns.hectares,
        capacityLabel: campaigns.capacityLabel,
        safeLocation: farms.safePublicLocation,
        state: farms.state,
        geopoliticalZone: farms.geopoliticalZone,
        fundingClosesAt: campaigns.fundingClosesAt,
        productionStartsAt: campaigns.productionStartsAt,
        expectedHarvestAt: campaigns.expectedHarvestAt,
        returnPolicy: campaignReturnPolicies.type,
        investorShareBps: campaignReturnPolicies.investorShareBps,
        demonstration: campaigns.demonstration,
      })
      .from(campaigns)
      .innerJoin(farms, eq(farms.id, campaigns.farmId))
      .innerJoin(campaignReturnPolicies, eq(campaignReturnPolicies.campaignId, campaigns.id))
      .where(
        sql`${campaigns.id}::text = ${identifier} or lower(${campaigns.slug}) = lower(${identifier}) or lower(${campaigns.code}) = lower(${identifier})`,
      )
      .limit(1);
    if (!campaign) return null;
    const [currentBudget] = await this.database
      .select({ id: campaignBudgets.id })
      .from(campaignBudgets)
      .where(eq(campaignBudgets.campaignId, campaign.id))
      .orderBy(sql`${campaignBudgets.version} desc`)
      .limit(1);
    const budgetLines = currentBudget
      ? await this.database
          .select({
            id: campaignBudgetLines.id,
            category: campaignBudgetLines.category,
            description: campaignBudgetLines.description,
            plannedMinor: campaignBudgetLines.plannedMinor,
            committedMinor: campaignBudgetLines.committedMinor,
            spentMinor: campaignBudgetLines.spentMinor,
          })
          .from(campaignBudgetLines)
          .where(eq(campaignBudgetLines.budgetId, currentBudget.id))
      : [];
    return { campaign, budgetLines };
  }

  async reserveContribution(input: {
    context: DatabaseCommandContext;
    campaignId: string;
    investorId: string;
    amountMinor: MoneyMinor;
    unitCount: number | null;
    idempotencyKey: string;
    reservationMinutes: number;
  }): Promise<{
    id: string;
    reference: string;
    expiresAt: Date;
    amountMinor: MoneyMinor;
    status: string;
  }> {
    return this.database.transaction(
      async (transaction) => {
        const [idempotent] = await transaction
          .select()
          .from(contributionReservations)
          .where(eq(contributionReservations.idempotencyKey, input.idempotencyKey))
          .limit(1);
        if (idempotent) {
          return {
            id: idempotent.id,
            reference: idempotent.reference,
            expiresAt: idempotent.expiresAt,
            amountMinor: idempotent.amountMinor,
            status: idempotent.status,
          };
        }

        const campaignResult = await transaction.execute(
          sql`select id, status, target_minor, minimum_contribution_minor, unit_size_minor,
                   amount_committed_minor, version
            from campaigns
            where id = ${input.campaignId}::uuid
            for update`,
        );
        const campaign = campaignResult.rows[0] as
          | {
              id: string;
              status: string;
              target_minor: string;
              minimum_contribution_minor: string;
              unit_size_minor: string | null;
              amount_committed_minor: string;
              version: number;
            }
          | undefined;
        if (!campaign) throw new Error("CAMPAIGN_NOT_FOUND");
        if (campaign.status !== "OPEN") throw new Error("CAMPAIGN_NOT_OPEN");
        if (input.amountMinor < BigInt(campaign.minimum_contribution_minor)) {
          throw new Error("BELOW_MINIMUM");
        }
        const remaining = BigInt(campaign.target_minor) - BigInt(campaign.amount_committed_minor);
        if (input.amountMinor > remaining) throw new Error("CAMPAIGN_CAPACITY_EXCEEDED");
        if (
          input.unitCount !== null &&
          campaign.unit_size_minor !== null &&
          BigInt(input.unitCount) * BigInt(campaign.unit_size_minor) !== input.amountMinor
        ) {
          throw new Error("UNIT_AMOUNT_MISMATCH");
        }

        const now = input.context.now ?? new Date();
        const reservationId = randomUUID();
        const reference = `RSV-${now.getUTCFullYear()}-${reservationId.slice(0, 8).toUpperCase()}`;
        const expiresAt = new Date(now.getTime() + input.reservationMinutes * 60_000);
        await transaction.insert(contributionReservations).values({
          id: reservationId,
          reference,
          campaignId: input.campaignId,
          investorId: input.investorId,
          amountMinor: input.amountMinor,
          unitCount: input.unitCount,
          status: "ACTIVE",
          idempotencyKey: input.idempotencyKey,
          expiresAt,
          createdAt: now,
        });
        await transaction
          .update(campaigns)
          .set({
            amountCommittedMinor: BigInt(campaign.amount_committed_minor) + input.amountMinor,
            version: campaign.version + 1,
            updatedAt: now,
          })
          .where(eq(campaigns.id, input.campaignId));
        await this.insertAudit(transaction, input.context, {
          action: "CONTRIBUTION_RESERVED",
          objectType: "ContributionReservation",
          objectId: reservationId,
          safeDiff: { campaignId: input.campaignId, amountMinor: input.amountMinor.toString() },
        });
        await transaction.insert(outboxEvents).values({
          aggregateType: "ContributionReservation",
          aggregateId: reservationId,
          type: "contribution.reserved",
          payload: { campaignId: input.campaignId, reference, investorId: input.investorId },
          availableAt: now,
        });
        return {
          id: reservationId,
          reference,
          expiresAt,
          amountMinor: input.amountMinor,
          status: "ACTIVE",
        };
      },
      { isolationLevel: "serializable" },
    );
  }

  async settleMockPayment(input: {
    context: DatabaseCommandContext;
    reservationId: string;
    providerEventId: string;
    providerReference: string;
  }): Promise<{ contributionId: string; contributionReference: string; duplicated: boolean }> {
    return this.database.transaction(
      async (transaction) => {
        const [existingWebhook] = await transaction
          .select()
          .from(paymentWebhookEvents)
          .where(eq(paymentWebhookEvents.providerEventId, input.providerEventId))
          .limit(1);
        if (existingWebhook?.processedAt) {
          const [existingContribution] = await transaction
            .select()
            .from(contributions)
            .innerJoin(
              contributionReservations,
              eq(contributionReservations.id, contributions.reservationId),
            )
            .where(eq(contributionReservations.id, input.reservationId))
            .limit(1);
          if (!existingContribution) throw new Error("DUPLICATE_EVENT_WITHOUT_CONTRIBUTION");
          return {
            contributionId: existingContribution.contributions.id,
            contributionReference: existingContribution.contributions.reference,
            duplicated: true,
          };
        }

        const reservationResult = await transaction.execute(
          sql`select *
            from contribution_reservations
            where id = ${input.reservationId}::uuid
            for update`,
        );
        const reservation = reservationResult.rows[0] as
          | {
              id: string;
              campaign_id: string;
              investor_id: string;
              amount_minor: string;
              unit_count: number | null;
              status: string;
              expires_at: Date;
            }
          | undefined;
        if (!reservation) throw new Error("RESERVATION_NOT_FOUND");
        const [alreadySettled] = await transaction
          .select()
          .from(contributions)
          .where(eq(contributions.reservationId, reservation.id))
          .limit(1);
        if (alreadySettled) {
          return {
            contributionId: alreadySettled.id,
            contributionReference: alreadySettled.reference,
            duplicated: true,
          };
        }
        const now = input.context.now ?? new Date();
        if (reservation.status !== "ACTIVE" || new Date(reservation.expires_at) <= now) {
          throw new Error("RESERVATION_EXPIRED");
        }

        const campaignResult = await transaction.execute(
          sql`select id, target_minor, amount_settled_minor, investor_count, status, version
            from campaigns where id = ${reservation.campaign_id}::uuid for update`,
        );
        const campaign = campaignResult.rows[0] as
          | {
              id: string;
              target_minor: string;
              amount_settled_minor: string;
              investor_count: number;
              status: string;
              version: number;
            }
          | undefined;
        if (!campaign) throw new Error("CAMPAIGN_NOT_FOUND");
        const amount = BigInt(reservation.amount_minor);
        const nextSettled = BigInt(campaign.amount_settled_minor) + amount;
        if (nextSettled > BigInt(campaign.target_minor)) throw new Error("OVERFUNDING_BLOCKED");
        const [priorInvestorContribution] = await transaction
          .select({ id: contributions.id })
          .from(contributions)
          .where(
            and(
              eq(contributions.campaignId, reservation.campaign_id),
              eq(contributions.investorId, reservation.investor_id),
              eq(contributions.status, "SETTLED"),
            ),
          )
          .limit(1);

        const webhookId = existingWebhook?.id ?? randomUUID();
        if (!existingWebhook) {
          await transaction.insert(paymentWebhookEvents).values({
            id: webhookId,
            provider: "MOCK_PAYMENT",
            providerEventId: input.providerEventId,
            signatureValid: true,
            payloadHash: input.providerEventId,
            status: "PROCESSING",
            createdAt: now,
          });
        }
        const [intent] = await transaction
          .select()
          .from(paymentIntents)
          .where(eq(paymentIntents.reservationId, reservation.id))
          .limit(1);
        const intentId = intent?.id ?? randomUUID();
        if (!intent) {
          await transaction.insert(paymentIntents).values({
            id: intentId,
            reference: `PAY-${now.getUTCFullYear()}-${intentId.slice(0, 8).toUpperCase()}`,
            reservationId: reservation.id,
            provider: "MOCK_PAYMENT",
            providerReference: input.providerReference,
            amountMinor: amount,
            status: "SETTLED",
            expiresAt: new Date(reservation.expires_at),
            createdAt: now,
            updatedAt: now,
          });
        }
        await transaction.insert(paymentTransactions).values({
          paymentIntentId: intentId,
          providerEventId: input.providerEventId,
          type: "SETTLEMENT",
          status: "SETTLED",
          amountMinor: amount,
          safeProviderPayload: { providerReference: input.providerReference },
          occurredAt: now,
        });

        const contributionId = randomUUID();
        const contributionReference = `CON-${now.getUTCFullYear()}-${contributionId.slice(0, 8).toUpperCase()}`;
        await transaction.insert(contributions).values({
          id: contributionId,
          reference: contributionReference,
          campaignId: reservation.campaign_id,
          investorId: reservation.investor_id,
          reservationId: reservation.id,
          amountMinor: amount,
          unitCount: reservation.unit_count,
          status: "SETTLED",
          settledAt: now,
          refundedMinor: 0n,
          createdAt: now,
        });
        await transaction
          .update(contributionReservations)
          .set({ status: "SETTLED" })
          .where(eq(contributionReservations.id, reservation.id));
        await transaction
          .update(campaigns)
          .set({
            amountSettledMinor: nextSettled,
            investorCount: campaign.investor_count + (priorInvestorContribution ? 0 : 1),
            status:
              nextSettled === BigInt(campaign.target_minor)
                ? "FULLY_FUNDED"
                : (campaign.status as CampaignStatus),
            version: campaign.version + 1,
            updatedAt: now,
          })
          .where(eq(campaigns.id, reservation.campaign_id));
        await transaction
          .update(paymentWebhookEvents)
          .set({ status: "PROCESSED", processedAt: now })
          .where(eq(paymentWebhookEvents.id, webhookId));
        await this.postContributionJournals(transaction, {
          campaignId: reservation.campaign_id,
          investorId: reservation.investor_id,
          amountMinor: amount,
          now,
          contributionId,
        });
        await this.insertAudit(transaction, input.context, {
          action: "CONTRIBUTION_SETTLED",
          objectType: "Contribution",
          objectId: contributionId,
          safeDiff: {
            campaignId: reservation.campaign_id,
            amountMinor: amount.toString(),
            providerEventId: input.providerEventId,
          },
        });
        await transaction.insert(outboxEvents).values({
          aggregateType: "Contribution",
          aggregateId: contributionId,
          type: "contribution.settled",
          payload: {
            campaignId: reservation.campaign_id,
            investorId: reservation.investor_id,
            reference: contributionReference,
          },
          availableAt: now,
        });
        return { contributionId, contributionReference, duplicated: false };
      },
      { isolationLevel: "serializable" },
    );
  }

  async expireReservations(now = new Date()): Promise<number> {
    return this.database.transaction(async (transaction) => {
      const expired = await transaction
        .select()
        .from(contributionReservations)
        .where(
          and(
            eq(contributionReservations.status, "ACTIVE"),
            lt(contributionReservations.expiresAt, now),
          ),
        )
        .for("update", { skipLocked: true })
        .limit(200);
      for (const reservation of expired) {
        await transaction
          .update(contributionReservations)
          .set({ status: "EXPIRED" })
          .where(eq(contributionReservations.id, reservation.id));
        await transaction
          .update(campaigns)
          .set({
            amountCommittedMinor: sql`${campaigns.amountCommittedMinor} - ${reservation.amountMinor}`,
            version: sql`${campaigns.version} + 1`,
            updatedAt: now,
          })
          .where(eq(campaigns.id, reservation.campaignId));
      }
      return expired.length;
    });
  }

  async getIdempotentResponse(scope: string, key: string) {
    const [record] = await this.database
      .select()
      .from(idempotencyRecords)
      .where(
        and(
          eq(idempotencyRecords.scope, scope),
          eq(idempotencyRecords.key, key),
          gt(idempotencyRecords.expiresAt, new Date()),
        ),
      )
      .limit(1);
    return record ?? null;
  }

  private async postContributionJournals(
    transaction: Parameters<Parameters<AgrovestDatabase["transaction"]>[0]>[0],
    input: {
      campaignId: string;
      investorId: string;
      amountMinor: MoneyMinor;
      now: Date;
      contributionId: string;
    },
  ): Promise<void> {
    const accountRows = await transaction
      .select({ id: ledgerAccounts.id, code: ledgerAccounts.code })
      .from(ledgerAccounts)
      .where(inArray(ledgerAccounts.code, ["1000", "2000", "2020"]));
    const accountMap = new Map(accountRows.map((account) => [account.code, account.id]));
    const trustCash = accountMap.get("1000");
    const pending = accountMap.get("2000");
    const principal = accountMap.get("2020");
    if (!trustCash || !pending || !principal) throw new Error("CHART_OF_ACCOUNTS_INCOMPLETE");
    const post = async (sourceEvent: string, debitAccountId: string, creditAccountId: string) => {
      const entryId = randomUUID();
      await transaction.insert(journalEntries).values({
        id: entryId,
        reference: `JRN-${input.now.getUTCFullYear()}-${entryId.slice(0, 8).toUpperCase()}`,
        sourceEvent,
        sourceId: input.contributionId,
        campaignId: input.campaignId,
        effectiveAt: input.now,
        postingAt: input.now,
        createdAt: input.now,
      });
      await transaction.insert(journalLines).values([
        {
          journalEntryId: entryId,
          accountId: debitAccountId,
          investorId: input.investorId,
          campaignId: input.campaignId,
          debitMinor: input.amountMinor,
          creditMinor: 0n,
          narrative: sourceEvent,
        },
        {
          journalEntryId: entryId,
          accountId: creditAccountId,
          investorId: input.investorId,
          campaignId: input.campaignId,
          debitMinor: 0n,
          creditMinor: input.amountMinor,
          narrative: sourceEvent,
        },
      ]);
    };
    await post("PAYMENT_SETTLED", trustCash, pending);
    await post("CONTRIBUTION_ACCEPTED", pending, principal);
  }

  private async insertAudit(
    transaction: Parameters<Parameters<AgrovestDatabase["transaction"]>[0]>[0],
    context: DatabaseCommandContext,
    event: {
      action: string;
      objectType: string;
      objectId: string;
      safeDiff: Record<string, unknown>;
    },
  ): Promise<void> {
    const [previous] = await transaction
      .select({ eventHash: auditEvents.eventHash })
      .from(auditEvents)
      .orderBy(sql`${auditEvents.createdAt} desc`)
      .limit(1);
    const previousHash = previous?.eventHash ?? "GENESIS";
    const now = context.now ?? new Date();
    const material = JSON.stringify({
      ...event,
      actorId: context.actorId,
      actorRole: context.actorRole,
      requestId: context.requestId,
      previousHash,
      createdAt: now.toISOString(),
    });
    const eventHash = createHash("sha256").update(material).digest("hex");
    await transaction.insert(auditEvents).values({
      id: randomUUID(),
      actorId: context.actorId,
      actorRole: context.actorRole,
      action: event.action,
      objectType: event.objectType,
      objectId: event.objectId,
      safeDiff: event.safeDiff,
      outcome: "SUCCESS",
      requestId: context.requestId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      previousHash,
      eventHash,
      createdAt: now,
    });
  }
}
