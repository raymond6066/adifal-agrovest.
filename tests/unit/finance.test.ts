import { describe, expect, it } from "vitest";
import {
  allocateLargestRemainder,
  assertBalancedJournal,
  assertTargetReturnEnabled,
  calculateProductSettlement,
  calculateProfitShare,
  formatMoney,
  journalForEvent,
  parseMoney,
  sumMoney,
} from "../../packages/finance/src/index";

describe("exact financial arithmetic", () => {
  it("parses and formats naira without floating-point arithmetic", () => {
    expect(parseMoney("1000000")).toBe(100_000_000n);
    expect(parseMoney("5000.25")).toBe(500_025n);
    expect(formatMoney(100_000_000n)).toContain("1,000,000.00");
    expect(() => parseMoney("12.345")).toThrow(/decimal places/);
  });

  it("allocates every minor unit deterministically", () => {
    const allocation = allocateLargestRemainder(10n, [
      { id: "a", weight: 1n },
      { id: "b", weight: 1n },
      { id: "c", weight: 1n },
    ]);
    expect(allocation.map((line) => line.amountMinor)).toEqual([4n, 3n, 3n]);
    expect(sumMoney(allocation.map((line) => line.amountMinor))).toBe(10n);
  });

  it("shares only positive realised profit and preserves principal rules", () => {
    const result = calculateProfitShare({
      campaignId: "campaign",
      version: 1,
      contributions: [
        { investorId: "a", contributionMinor: 60_000n },
        { investorId: "b", contributionMinor: 40_000n },
      ],
      realisedRevenueMinor: 140_000n,
      allowableCostsMinor: 100_000n,
      investorShareBps: 3000,
      calculatedAt: new Date("2026-01-01T00:00:00Z"),
    });
    expect(result.investorProfitPoolMinor).toBe(12_000n);
    expect(result.adifalProfitShareMinor).toBe(28_000n);
    expect(result.lines[0]?.investorProfitMinor).toBe(7_200n);
    expect(result.residualRoundingMinor).toBe(0n);
  });

  it("does not invent profit in a loss outcome", () => {
    const result = calculateProfitShare({
      campaignId: "loss",
      version: 1,
      contributions: [{ investorId: "a", contributionMinor: 100_000n }],
      realisedRevenueMinor: 70_000n,
      allowableCostsMinor: 100_000n,
      investorShareBps: 3000,
      principalRecoveryPoolMinor: 70_000n,
      calculatedAt: new Date("2026-01-01T00:00:00Z"),
    });
    expect(result.realisedNetResultMinor).toBe(-30_000n);
    expect(result.investorProfitPoolMinor).toBe(0n);
    expect(result.lines[0]?.cashPayoutMinor).toBe(70_000n);
  });

  it("keeps target-return disabled without all compliance controls", () => {
    expect(() => assertTargetReturnEnabled({ enabled: true })).toThrow(/two named authorisers/);
    expect(() =>
      assertTargetReturnEnabled({
        enabled: true,
        complianceApprovalReference: "CMP-001",
        approvedAgreementTemplateVersion: "v2",
        effectiveFrom: new Date("2026-01-01T00:00:00Z"),
        authorisedBy: ["compliance", "executive"],
      }),
    ).not.toThrow();
  });

  it("calculates product settlement and leaves a reconciled cash residual", () => {
    expect(
      calculateProductSettlement({
        cashAllocationMinor: 100_000n,
        productValueMinor: 60_000n,
        conversionPricePerUnitMinor: 7_000n,
        deliveryChargeMinor: 3_000n,
        taxMinor: 1_000n,
      }),
    ).toEqual({
      productUnits: 8n,
      productAppliedMinor: 56_000n,
      residualCashMinor: 40_000n,
      chargesMinor: 4_000n,
    });
  });

  it("posts balanced event journals", () => {
    const journal = journalForEvent({
      event: "PAYMENT_SETTLED",
      reference: "JRN-001",
      amountMinor: 500_000n,
      effectiveAt: new Date("2026-01-01T00:00:00Z"),
    });
    expect(() => assertBalancedJournal(journal)).not.toThrow();
  });
});
