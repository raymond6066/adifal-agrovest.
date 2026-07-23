import { allocateLargestRemainder, basisPoints, sumMoney, type MoneyMinor } from "./money";

export type ReturnPolicyType = "PROFIT_SHARE" | "TARGET_RETURN" | "PRODUCT_RETURN";

export interface EligibleContribution {
  investorId: string;
  contributionMinor: MoneyMinor;
  approvedDeductionsMinor?: MoneyMinor;
  settlementPreference?: "CASH" | "PRODUCT" | "MIXED";
}

export interface ProfitShareCalculationInput {
  campaignId: string;
  version: number;
  contributions: readonly EligibleContribution[];
  realisedRevenueMinor: MoneyMinor;
  allowableCostsMinor: MoneyMinor;
  investorShareBps: number;
  principalRecoveryPoolMinor?: MoneyMinor;
  calculatedAt: Date;
}

export interface InvestorReturnLine {
  investorId: string;
  eligibleContributionMinor: MoneyMinor;
  fractionNumerator: string;
  fractionDenominator: string;
  principalReturnMinor: MoneyMinor;
  investorProfitMinor: MoneyMinor;
  deductionsMinor: MoneyMinor;
  cashPayoutMinor: MoneyMinor;
}

export interface ProfitShareCalculation {
  campaignId: string;
  version: number;
  policy: "PROFIT_SHARE";
  totalEligibleContributionsMinor: MoneyMinor;
  realisedRevenueMinor: MoneyMinor;
  allowableCostsMinor: MoneyMinor;
  realisedNetResultMinor: MoneyMinor;
  investorProfitPoolMinor: MoneyMinor;
  adifalProfitShareMinor: MoneyMinor;
  principalRecoveryPoolMinor: MoneyMinor;
  lines: InvestorReturnLine[];
  residualRoundingMinor: MoneyMinor;
  calculatedAt: Date;
}

export function calculateProfitShare(input: ProfitShareCalculationInput): ProfitShareCalculation {
  if (input.version < 1) throw new RangeError("Calculation version must be positive.");
  if (input.realisedRevenueMinor < 0n || input.allowableCostsMinor < 0n) {
    throw new RangeError("Revenue and costs cannot be negative.");
  }
  if (input.contributions.some((item) => item.contributionMinor <= 0n)) {
    throw new RangeError("Eligible contributions must be positive.");
  }
  const totalEligible = sumMoney(input.contributions.map((item) => item.contributionMinor));
  if (totalEligible <= 0n) throw new Error("At least one eligible contribution is required.");

  const realisedNetResult = input.realisedRevenueMinor - input.allowableCostsMinor;
  const positiveProfit = realisedNetResult > 0n ? realisedNetResult : 0n;
  const investorProfitPool = basisPoints(positiveProfit, input.investorShareBps);
  const adifalProfitShare = positiveProfit - investorProfitPool;
  const principalRecoveryPool =
    input.principalRecoveryPoolMinor === undefined
      ? totalEligible
      : input.principalRecoveryPoolMinor;
  if (principalRecoveryPool < 0n || principalRecoveryPool > totalEligible) {
    throw new RangeError("Principal recovery pool must be between zero and eligible principal.");
  }

  const weights = input.contributions.map((item) => ({
    id: item.investorId,
    weight: item.contributionMinor,
  }));
  const principalAllocations = new Map(
    allocateLargestRemainder(principalRecoveryPool, weights).map((item) => [
      item.id,
      item.amountMinor,
    ]),
  );
  const profitAllocations = new Map(
    allocateLargestRemainder(investorProfitPool, weights).map((item) => [
      item.id,
      item.amountMinor,
    ]),
  );

  const lines = input.contributions.map((item) => {
    const principalReturnMinor = principalAllocations.get(item.investorId) ?? 0n;
    const investorProfitMinor = profitAllocations.get(item.investorId) ?? 0n;
    const deductionsMinor = item.approvedDeductionsMinor ?? 0n;
    if (deductionsMinor < 0n) throw new RangeError("Deductions cannot be negative.");
    if (deductionsMinor > principalReturnMinor + investorProfitMinor) {
      throw new RangeError("Deductions cannot exceed the investor allocation.");
    }
    return {
      investorId: item.investorId,
      eligibleContributionMinor: item.contributionMinor,
      fractionNumerator: item.contributionMinor.toString(),
      fractionDenominator: totalEligible.toString(),
      principalReturnMinor,
      investorProfitMinor,
      deductionsMinor,
      cashPayoutMinor: principalReturnMinor + investorProfitMinor - deductionsMinor,
    };
  });

  const allocated =
    sumMoney(lines.map((line) => line.principalReturnMinor)) +
    sumMoney(lines.map((line) => line.investorProfitMinor));
  const residualRoundingMinor = principalRecoveryPool + investorProfitPool - allocated;
  if (residualRoundingMinor !== 0n) {
    throw new Error("Largest-remainder allocation failed to distribute the complete pool.");
  }

  return {
    campaignId: input.campaignId,
    version: input.version,
    policy: "PROFIT_SHARE",
    totalEligibleContributionsMinor: totalEligible,
    realisedRevenueMinor: input.realisedRevenueMinor,
    allowableCostsMinor: input.allowableCostsMinor,
    realisedNetResultMinor: realisedNetResult,
    investorProfitPoolMinor: investorProfitPool,
    adifalProfitShareMinor: adifalProfitShare,
    principalRecoveryPoolMinor: principalRecoveryPool,
    lines,
    residualRoundingMinor,
    calculatedAt: input.calculatedAt,
  };
}

export interface TargetReturnGate {
  enabled: boolean;
  complianceApprovalReference?: string;
  approvedAgreementTemplateVersion?: string;
  effectiveFrom?: Date;
  authorisedBy?: readonly string[];
}

export function assertTargetReturnEnabled(gate: TargetReturnGate): void {
  if (
    !gate.enabled ||
    !gate.complianceApprovalReference ||
    !gate.approvedAgreementTemplateVersion ||
    !gate.effectiveFrom ||
    !gate.authorisedBy ||
    gate.authorisedBy.length < 2
  ) {
    throw new Error(
      "TARGET_RETURN requires an enabled feature flag, compliance approval, approved agreement, effective date, and two named authorisers.",
    );
  }
}

export interface ProductSettlementInput {
  cashAllocationMinor: MoneyMinor;
  productValueMinor: MoneyMinor;
  conversionPricePerUnitMinor: MoneyMinor;
  deliveryChargeMinor: MoneyMinor;
  taxMinor: MoneyMinor;
}

export function calculateProductSettlement(input: ProductSettlementInput): {
  productUnits: bigint;
  productAppliedMinor: MoneyMinor;
  residualCashMinor: MoneyMinor;
  chargesMinor: MoneyMinor;
} {
  if (input.conversionPricePerUnitMinor <= 0n) {
    throw new RangeError("Product conversion price must be positive.");
  }
  if (
    input.cashAllocationMinor < 0n ||
    input.productValueMinor < 0n ||
    input.deliveryChargeMinor < 0n ||
    input.taxMinor < 0n
  ) {
    throw new RangeError("Product settlement amounts cannot be negative.");
  }
  if (input.productValueMinor > input.cashAllocationMinor) {
    throw new RangeError("Product value cannot exceed the approved investor allocation.");
  }
  const chargesMinor = input.deliveryChargeMinor + input.taxMinor;
  const productUnits = input.productValueMinor / input.conversionPricePerUnitMinor;
  const productAppliedMinor = productUnits * input.conversionPricePerUnitMinor;
  const residualCashMinor = input.cashAllocationMinor - productAppliedMinor - chargesMinor;
  if (residualCashMinor < 0n) {
    throw new RangeError("Product settlement charges exceed the remaining cash allocation.");
  }
  return { productUnits, productAppliedMinor, residualCashMinor, chargesMinor };
}
