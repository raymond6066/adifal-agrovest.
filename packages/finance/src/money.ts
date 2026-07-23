export type MoneyMinor = bigint;

const POWERS_OF_TEN = [1n, 10n, 100n, 1000n, 10_000n, 100_000n] as const;

export function parseMoney(value: string, decimals = 2): MoneyMinor {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 5) {
    throw new RangeError("Money decimal precision must be between zero and five.");
  }
  const trimmed = value.trim();
  const match = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(trimmed);
  if (!match) throw new Error(`Invalid money value: ${value}`);
  const sign = match[1] === "-" ? -1n : 1n;
  const whole = BigInt(match[2] ?? "0");
  const fractionText = match[3] ?? "";
  if (fractionText.length > decimals) {
    throw new Error(`Money value has more than ${decimals} decimal places.`);
  }
  const scale = POWERS_OF_TEN[decimals];
  if (scale === undefined) throw new RangeError("Unsupported decimal precision.");
  const fraction = BigInt(fractionText.padEnd(decimals, "0") || "0");
  return sign * (whole * scale + fraction);
}

export function formatMoney(amountMinor: MoneyMinor, currency = "NGN", locale = "en-NG"): string {
  const sign = amountMinor < 0n ? "-" : "";
  const absolute = amountMinor < 0n ? -amountMinor : amountMinor;
  const whole = absolute / 100n;
  const fraction = absolute % 100n;
  const formattedWhole = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
  }).format(whole);
  const symbol = currency === "NGN" ? "₦" : `${currency} `;
  return `${sign}${symbol}${formattedWhole}.${fraction.toString().padStart(2, "0")}`;
}

export function sumMoney(values: readonly MoneyMinor[]): MoneyMinor {
  return values.reduce((total, value) => total + value, 0n);
}

export function multiplyRatio(
  amount: MoneyMinor,
  numerator: bigint,
  denominator: bigint,
  rounding: "FLOOR" | "HALF_UP" = "FLOOR",
): MoneyMinor {
  if (denominator <= 0n) throw new RangeError("Ratio denominator must be positive.");
  if (numerator < 0n) throw new RangeError("Ratio numerator cannot be negative.");
  const product = amount * numerator;
  if (rounding === "HALF_UP") {
    const adjustment = product >= 0n ? denominator / 2n : -(denominator / 2n);
    return (product + adjustment) / denominator;
  }
  return product / denominator;
}

export interface WeightedAllocation {
  id: string;
  weight: bigint;
}

export interface AllocatedAmount extends WeightedAllocation {
  amountMinor: MoneyMinor;
  remainderNumerator: bigint;
}

export function allocateLargestRemainder(
  totalMinor: MoneyMinor,
  weights: readonly WeightedAllocation[],
): AllocatedAmount[] {
  if (totalMinor < 0n) throw new RangeError("Allocation total cannot be negative.");
  if (weights.length === 0) {
    if (totalMinor !== 0n) throw new Error("Cannot allocate a non-zero amount without recipients.");
    return [];
  }
  if (weights.some((entry) => entry.weight < 0n)) {
    throw new RangeError("Allocation weights cannot be negative.");
  }
  const totalWeight = sumMoney(weights.map((entry) => entry.weight));
  if (totalWeight <= 0n) {
    if (totalMinor === 0n) {
      return weights.map((entry) => ({ ...entry, amountMinor: 0n, remainderNumerator: 0n }));
    }
    throw new Error("Cannot allocate a non-zero amount with zero total weight.");
  }

  const result = weights.map((entry) => {
    const product = totalMinor * entry.weight;
    return {
      ...entry,
      amountMinor: product / totalWeight,
      remainderNumerator: product % totalWeight,
    };
  });
  let residual = totalMinor - sumMoney(result.map((entry) => entry.amountMinor));
  const ranked = [...result].sort((left, right) => {
    if (left.remainderNumerator === right.remainderNumerator) {
      return left.id.localeCompare(right.id);
    }
    return left.remainderNumerator > right.remainderNumerator ? -1 : 1;
  });

  let index = 0;
  while (residual > 0n) {
    const recipient = ranked[index % ranked.length];
    if (!recipient) throw new Error("Allocation ranking unexpectedly empty.");
    recipient.amountMinor += 1n;
    residual -= 1n;
    index += 1;
  }
  return result;
}

export function basisPoints(amount: MoneyMinor, bps: number): MoneyMinor {
  if (!Number.isInteger(bps) || bps < 0 || bps > 10_000) {
    throw new RangeError("Basis points must be an integer from zero through 10,000.");
  }
  return multiplyRatio(amount, BigInt(bps), 10_000n);
}
