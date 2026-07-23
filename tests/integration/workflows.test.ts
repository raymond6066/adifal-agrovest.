import { describe, expect, it } from "vitest";
import {
  DemoWorkflowStore,
  DomainError,
  type CommandContext,
  type DomainUser,
} from "../../packages/domain/src/index";
import { assertBalancedJournal, sumMoney } from "../../packages/finance/src/index";

function context(actor: DomainUser, suffix: string, now = new Date("2026-07-23T12:00:00Z")) {
  return {
    actor,
    requestId: `request-${suffix}`,
    ipAddress: "127.0.0.1",
    userAgent: "vitest",
    now,
  } satisfies CommandContext;
}

function user(store: DemoWorkflowStore, email: string): DomainUser {
  const actor = store.getUserByEmail(email);
  if (!actor) throw new Error(`Missing demonstration user ${email}`);
  return actor;
}

async function onboardInvestor(store: DemoWorkflowStore, sequence: number): Promise<DomainUser> {
  const investor = await store.registerInvestor({
    email: `investor${sequence}@example.test`,
    fullName: `Investor ${sequence}`,
    telephone: `+23480000000${sequence}`,
  });
  const submitted = await store.submitKyc({
    context: context(investor, `kyc-submit-${sequence}`),
    identityNumber: `1234567890${sequence}`,
    politicallyExposed: false,
    sourceOfFunds: "Documented business income",
  });
  await store.reviewKyc({
    context: context(user(store, "compliance@agrovest.local"), `kyc-review-${sequence}`),
    kycCaseId: submitted.id,
    decision: "VERIFIED",
    reason: "Identity and source-of-funds evidence verified.",
  });
  return user(store, investor.email);
}

describe("acceptance workflow A: governed campaign creation", () => {
  it("requires multi-role approval and then publishes a fractional campaign", async () => {
    const store = new DemoWorkflowStore();
    const creator = user(store, "operations@agrovest.local");
    const campaign = await store.createCampaignDraft({
      context: context(creator, "campaign-create"),
      title: "Test One-Hectare Maize",
      code: "AGV-TEST-2027-001",
      slug: "test-one-hectare-maize",
      category: "Maize",
      state: "Kaduna",
      farmName: "Fictional Test Farm",
      managerName: "Amina Bello",
      hectares: "1.00",
      targetMinor: 100_000_000n,
      minimumContributionMinor: 500_000n,
      unitSizeMinor: 1_000_000n,
      fundingOpensAt: new Date("2027-01-01T08:00:00Z"),
      fundingClosesAt: new Date("2027-02-01T16:00:00Z"),
      productionStartsAt: new Date("2027-02-10T08:00:00Z"),
      expectedHarvestAt: new Date("2027-06-30T08:00:00Z"),
    });
    expect(campaign.minimumContributionMinor).toBe(500_000n);
    expect(campaign.targetMinor).toBe(100_000_000n);
    await expect(
      store.approveCampaignStage({
        context: context(creator, "maker-cannot-check"),
        campaignId: campaign.id,
        stage: "OPERATIONS",
        decision: "APPROVED",
        comment: "Attempt by creator.",
      }),
    ).rejects.toMatchObject({ code: "MAKER_CHECKER_VIOLATION" });

    const approvals = [
      ["OPERATIONS", "admin@agrovest.local"],
      ["FINANCE", "finance@agrovest.local"],
      ["RISK", "admin@agrovest.local"],
      ["COMPLIANCE", "compliance@agrovest.local"],
      ["EXECUTIVE", "executive@agrovest.local"],
    ] as const;
    for (const [stage, email] of approvals) {
      await store.approveCampaignStage({
        context: context(user(store, email), `approve-${stage}`),
        campaignId: campaign.id,
        stage,
        decision: "APPROVED",
        comment: `${stage} evidence reviewed and approved.`,
      });
    }
    expect(store.getCampaign(campaign.id)?.status).toBe("APPROVED");
    const published = await store.publishCampaign(
      context(user(store, "admin@agrovest.local"), "publish"),
      campaign.id,
    );
    expect(published.status).toBe("OPEN");
  });
});

describe("acceptance workflow B: crowdfunded settlement", () => {
  it("lets multiple small investors complete a one-hectare target without overfunding", async () => {
    const store = new DemoWorkflowStore();
    const first = await onboardInvestor(store, 1);
    const second = await onboardInvestor(store, 2);
    const campaignId = "10000000-0000-4000-8000-000000000001";

    const firstReservation = await store.reserveContribution({
      context: context(first, "reserve-first"),
      campaignId,
      amountMinor: 30_000_000n,
      unitCount: 30,
      idempotencyKey: "reserve-first",
    });
    const duplicate = await store.reserveContribution({
      context: context(first, "reserve-first-retry"),
      campaignId,
      amountMinor: 30_000_000n,
      unitCount: 30,
      idempotencyKey: "reserve-first",
    });
    expect(duplicate.id).toBe(firstReservation.id);
    await store.settleContribution({
      context: context(first, "settle-first"),
      reservationId: firstReservation.id,
      paymentEventId: "MOCK-EVENT-INTEGRATION-FIRST",
      paymentReference: "MOCK-PAY-FIRST",
    });

    const secondReservation = await store.reserveContribution({
      context: context(second, "reserve-second"),
      campaignId,
      amountMinor: 28_000_000n,
      unitCount: 28,
      idempotencyKey: "reserve-second",
    });
    await store.settleContribution({
      context: context(second, "settle-second"),
      reservationId: secondReservation.id,
      paymentEventId: "MOCK-EVENT-INTEGRATION-SECOND",
      paymentReference: "MOCK-PAY-SECOND",
    });
    const funded = store.getCampaign(campaignId);
    expect(funded?.amountSettledMinor).toBe(100_000_000n);
    expect(funded?.status).toBe("FULLY_FUNDED");

    await expect(
      store.reserveContribution({
        context: context(first, "reserve-over"),
        campaignId,
        amountMinor: 500_000n,
        idempotencyKey: "reserve-over",
      }),
    ).rejects.toBeInstanceOf(DomainError);
    for (const journal of store.snapshot().journals) assertBalancedJournal(journal);
  });

  it("serialises concurrent reservations so only available capacity succeeds", async () => {
    const store = new DemoWorkflowStore();
    const first = await onboardInvestor(store, 3);
    const second = await onboardInvestor(store, 4);
    const campaignId = "10000000-0000-4000-8000-000000000002";
    const attempts = await Promise.allSettled([
      store.reserveContribution({
        context: context(first, "race-a"),
        campaignId,
        amountMinor: 200_000_000n,
        unitCount: 200,
        idempotencyKey: "race-a",
      }),
      store.reserveContribution({
        context: context(second, "race-b"),
        campaignId,
        amountMinor: 200_000_000n,
        unitCount: 200,
        idempotencyKey: "race-b",
      }),
    ]);
    expect(attempts.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(attempts.filter((result) => result.status === "rejected")).toHaveLength(1);
    expect(store.getCampaign(campaignId)?.amountCommittedMinor).toBeLessThanOrEqual(460_000_000n);
  });
});

describe("acceptance workflow C: offline field evidence and investor updates", () => {
  it("retains offline time, applies maker-checker verification and publishes", async () => {
    const store = new DemoWorkflowStore();
    const submitted = await store.submitFieldLog({
      context: context(user(store, "farm.manager@agrovest.local"), "field-log"),
      campaignId: "10000000-0000-4000-8000-000000000003",
      plotId: "plot-broiler-demo",
      activity: "Veterinary inspection",
      condition: "Healthy flock with reconciled mortality count",
      nextAction: "Continue feeding schedule",
      completionPercent: 72,
      latitude: 9.0579,
      longitude: 7.4951,
      offlineCreatedAt: new Date("2026-07-22T06:30:00Z"),
      idempotencyKey: "offline-field-001",
    });
    const retry = await store.submitFieldLog({
      context: context(user(store, "farm.manager@agrovest.local"), "field-log-retry"),
      campaignId: "10000000-0000-4000-8000-000000000003",
      plotId: "plot-broiler-demo",
      activity: "Veterinary inspection",
      condition: "Healthy flock with reconciled mortality count",
      nextAction: "Continue feeding schedule",
      completionPercent: 72,
      offlineCreatedAt: new Date("2026-07-22T06:30:00Z"),
      idempotencyKey: "offline-field-001",
    });
    expect(retry.id).toBe(submitted.id);
    expect(submitted.offlineCreatedAt).not.toEqual(submitted.serverSynchronizedAt);

    const verified = await store.approveProgressUpdate({
      context: context(user(store, "supervisor@agrovest.local"), "field-verify"),
      fieldLogId: submitted.id,
      title: "Veterinary milestone verified",
      narrative: "The field evidence, mortality count and veterinary record were reconciled.",
    });
    const published = await store.publishProgressUpdate(
      context(user(store, "operations@agrovest.local"), "field-publish"),
      verified.id,
    );
    expect(published.status).toBe("PUBLISHED");
  });
});

describe("acceptance workflow D: reconciliation and distribution", () => {
  it("prepares, independently approves and pays a reconciled investor distribution", async () => {
    const store = new DemoWorkflowStore();
    const campaignId = "10000000-0000-4000-8000-000000000004";
    const batch = await store.prepareDistribution({
      context: context(user(store, "finance.officer@agrovest.local"), "distribution-prepare"),
      campaignId,
      allowableCostsMinor: 176_000_000n,
      principalRecoveryPoolMinor: 10_000_000n,
    });
    expect(batch.calculation.realisedNetResultMinor).toBe(62_000_000n);
    expect(batch.calculation.investorProfitPoolMinor).toBe(18_600_000n);

    await expect(
      store.approveDistribution(
        context(user(store, "finance.officer@agrovest.local"), "prepare-cannot-approve"),
        batch.id,
      ),
    ).rejects.toMatchObject({ code: "PERMISSION_DENIED" });
    await store.approveDistribution(
      context(user(store, "finance@agrovest.local"), "finance-approval"),
      batch.id,
    );
    await store.approveDistribution(
      context(user(store, "compliance@agrovest.local"), "compliance-approval"),
      batch.id,
    );
    await store.approveDistribution(
      context(user(store, "payout.approver@agrovest.local"), "payout-approval"),
      batch.id,
    );
    await expect(
      store.executePayout(
        context(user(store, "payout.approver@agrovest.local"), "payout-self-execute"),
        batch.id,
      ),
    ).rejects.toMatchObject({ code: "MAKER_CHECKER_VIOLATION" });
    const paid = await store.executePayout(
      context(user(store, "superadmin@agrovest.local"), "payout-execute"),
      batch.id,
    );
    expect(paid.status).toBe("PAID");
    expect(sumMoney(paid.calculation.lines.map((line) => line.cashPayoutMinor))).toBe(28_600_000n);
    for (const journal of store.snapshot().journals) assertBalancedJournal(journal);
  });
});

describe("acceptance workflow E: failed campaign refund", () => {
  it("refunds every settled contribution, posts journals and archives the campaign", async () => {
    const store = new DemoWorkflowStore();
    const investor = await onboardInvestor(store, 5);
    const campaignId = "10000000-0000-4000-8000-000000000002";
    const reservation = await store.reserveContribution({
      context: context(investor, "refund-reserve"),
      campaignId,
      amountMinor: 1_000_000n,
      unitCount: 1,
      idempotencyKey: "refund-reserve",
    });
    await store.settleContribution({
      context: context(investor, "refund-settle"),
      reservationId: reservation.id,
      paymentEventId: "MOCK-EVENT-REFUND-INTEGRATION",
      paymentReference: "MOCK-PAY-REFUND",
    });
    const refunds = await store.failCampaignAndRefund(
      context(user(store, "finance@agrovest.local"), "refund-execute"),
      campaignId,
    );
    expect(refunds).toHaveLength(1);
    expect(refunds[0]?.amountMinor).toBe(1_000_000n);
    expect(store.getCampaign(campaignId)?.status).toBe("ARCHIVED");
    expect(store.getCampaign(campaignId)?.amountSettledMinor).toBe(0n);
    for (const journal of store.snapshot().journals) assertBalancedJournal(journal);
  });
});
