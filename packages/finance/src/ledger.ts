import { sumMoney, type MoneyMinor } from "./money";

export interface JournalLineInput {
  accountCode: string;
  debitMinor: MoneyMinor;
  creditMinor: MoneyMinor;
  campaignId?: string;
  investorId?: string;
  narrative: string;
}

export interface JournalEntryInput {
  reference: string;
  sourceEvent: string;
  effectiveAt: Date;
  lines: readonly JournalLineInput[];
  reversalOfReference?: string;
}

export function assertBalancedJournal(entry: JournalEntryInput): void {
  if (entry.lines.length < 2) throw new Error("A journal entry requires at least two lines.");
  for (const line of entry.lines) {
    if (line.debitMinor < 0n || line.creditMinor < 0n) {
      throw new RangeError("Journal debits and credits cannot be negative.");
    }
    if ((line.debitMinor === 0n) === (line.creditMinor === 0n)) {
      throw new Error("Each journal line must contain exactly one positive debit or credit.");
    }
  }
  const debits = sumMoney(entry.lines.map((line) => line.debitMinor));
  const credits = sumMoney(entry.lines.map((line) => line.creditMinor));
  if (debits !== credits) {
    throw new Error(
      `Unbalanced journal ${entry.reference}: debits ${debits.toString()} do not equal credits ${credits.toString()}.`,
    );
  }
}

export function reverseJournal(
  original: JournalEntryInput,
  reversalReference: string,
  effectiveAt: Date,
): JournalEntryInput {
  if (original.reversalOfReference) {
    throw new Error("A reversal journal cannot itself be reversed by this helper.");
  }
  const reversal: JournalEntryInput = {
    reference: reversalReference,
    sourceEvent: "JOURNAL_REVERSAL",
    effectiveAt,
    reversalOfReference: original.reference,
    lines: original.lines.map((line) => ({
      ...line,
      debitMinor: line.creditMinor,
      creditMinor: line.debitMinor,
      narrative: `Reversal: ${line.narrative}`,
    })),
  };
  assertBalancedJournal(reversal);
  return reversal;
}

export const chartOfAccounts = [
  { code: "1000", name: "Trust cash", type: "ASSET" },
  { code: "1010", name: "Payment provider clearing", type: "ASSET" },
  { code: "1100", name: "Sales receivable", type: "ASSET" },
  { code: "1110", name: "Insurance receivable", type: "ASSET" },
  { code: "1200", name: "Agricultural inventory", type: "ASSET" },
  { code: "1990", name: "Suspense", type: "ASSET" },
  { code: "2000", name: "Investor funds pending", type: "LIABILITY" },
  { code: "2010", name: "Refunds payable", type: "LIABILITY" },
  { code: "2020", name: "Investor principal liability", type: "LIABILITY" },
  { code: "2030", name: "Investor distribution payable", type: "LIABILITY" },
  { code: "2040", name: "Taxes and withholding payable", type: "LIABILITY" },
  { code: "3000", name: "ADIFAL campaign interest", type: "EQUITY" },
  { code: "4000", name: "Agricultural sales revenue", type: "REVENUE" },
  { code: "4010", name: "Insurance recovery income", type: "REVENUE" },
  { code: "4020", name: "Permitted platform fees", type: "REVENUE" },
  { code: "5000", name: "Campaign production expenses", type: "EXPENSE" },
  { code: "5010", name: "Payment provider fees", type: "EXPENSE" },
  { code: "5020", name: "Storage and logistics", type: "EXPENSE" },
] as const;

export type FinancialEvent =
  | "PAYMENT_SETTLED"
  | "CONTRIBUTION_ACCEPTED"
  | "FAILED_CAMPAIGN_REFUND"
  | "CAMPAIGN_DISBURSEMENT"
  | "SALE_INVOICE"
  | "SALE_PAYMENT"
  | "PROFIT_ALLOCATION"
  | "PAYOUT";

export function journalForEvent(input: {
  event: FinancialEvent;
  reference: string;
  amountMinor: MoneyMinor;
  effectiveAt: Date;
  campaignId?: string;
  investorId?: string;
}): JournalEntryInput {
  if (input.amountMinor <= 0n) throw new RangeError("Financial event amount must be positive.");
  const context = {
    campaignId: input.campaignId,
    investorId: input.investorId,
  };
  const pair = (
    debitAccount: string,
    creditAccount: string,
    narrative: string,
  ): JournalEntryInput => ({
    reference: input.reference,
    sourceEvent: input.event,
    effectiveAt: input.effectiveAt,
    lines: [
      {
        ...context,
        accountCode: debitAccount,
        debitMinor: input.amountMinor,
        creditMinor: 0n,
        narrative,
      },
      {
        ...context,
        accountCode: creditAccount,
        debitMinor: 0n,
        creditMinor: input.amountMinor,
        narrative,
      },
    ],
  });

  const entry = (() => {
    switch (input.event) {
      case "PAYMENT_SETTLED":
        return pair("1000", "2000", "Investor payment settled into trust cash");
      case "CONTRIBUTION_ACCEPTED":
        return pair("2000", "2020", "Settled funds accepted as investor principal");
      case "FAILED_CAMPAIGN_REFUND":
        return pair("2010", "1000", "Failed campaign refund paid");
      case "CAMPAIGN_DISBURSEMENT":
        return pair("5000", "1000", "Approved campaign disbursement");
      case "SALE_INVOICE":
        return pair("1100", "4000", "Agricultural sale invoiced");
      case "SALE_PAYMENT":
        return pair("1000", "1100", "Agricultural sale proceeds received");
      case "PROFIT_ALLOCATION":
        return pair("3000", "2030", "Investor profit distribution allocated");
      case "PAYOUT":
        return pair("2030", "1000", "Investor distribution paid");
    }
  })();
  assertBalancedJournal(entry);
  return entry;
}

export function calculateBudgetVariance(
  plannedMinor: MoneyMinor,
  committedMinor: MoneyMinor,
  spentMinor: MoneyMinor,
): {
  availableMinor: MoneyMinor;
  varianceMinor: MoneyMinor;
  utilisationBps: number;
} {
  if ([plannedMinor, committedMinor, spentMinor].some((amount) => amount < 0n)) {
    throw new RangeError("Budget amounts cannot be negative.");
  }
  const used = committedMinor + spentMinor;
  return {
    availableMinor: plannedMinor - used,
    varianceMinor: plannedMinor - spentMinor,
    utilisationBps: plannedMinor === 0n ? 0 : Number((spentMinor * 10_000n) / plannedMinor),
  };
}
