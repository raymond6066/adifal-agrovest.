# Return calculations

## Realised profit share

For the default policy:

```text
realisedNetResult = reconciledRevenue - allowableCosts
positiveProfit = max(realisedNetResult, 0)
investorProfitPool = floor(positiveProfit × investorShareBps / 10,000)
adifalProfitShare = positiveProfit - investorProfitPool
investorWeight = eligibleContribution / totalEligibleContributions
cashPayout = principalRecovery + investorProfit - approvedDeductions
```

The demonstration split is 30% to investors and 70% to ADIFAL. It applies only to positive realised profit, never to contributions or gross revenue. A loss therefore produces zero profit and may reduce the separately determined principal-recovery pool.

Every pool is allocated with the deterministic largest-remainder method: floor each exact weighted share, rank fractional remainders, then assign remaining minor units in stable investor-reference order. The output must reconcile to the exact pool with a zero rounding residual.

## Worked example

Eligible contributions total ₦1,000,000. Reconciled revenue is ₦1,400,000 and allowable cost ₦1,000,000. Positive profit is ₦400,000. Investor pool is ₦120,000; ADIFAL share is ₦280,000. An investor holding 6% of eligible contributions receives 6% of approved principal recovery plus ₦7,200 of profit, less documented deductions.

## Target return

Disabled unless all are present: feature flag, compliance approval reference, approved agreement template version, effective date and at least two named authorisers. A target is disclosure, not a guaranteed result, and cannot bypass outcome reconciliation.

## Product return

Product units use an approved conversion price and cannot exceed an investor's allocation. Delivery/tax charges are explicit; undeliverable fractions remain cash. Inventory reservation, quality, dispatch, tax and acknowledgement evidence are required before activation.
