# Financial model

## Monetary representation

Money is a signed TypeScript `bigint` and PostgreSQL `bigint` in minor units. Inputs accept at most two decimals. Floating-point arithmetic is prohibited for financial posting and allocation.

## Funding controls

`available = target - committed`. Reservation runs under a serializable database transaction with the campaign row locked. Expired reservations release committed capacity. Settlement is idempotent on reservation, provider event and payment reference and rejects `settled + payment > target`.

The campaign target is the approved budget total. For the seeded maize case, ₦1,000,000 is the cost envelope for a hectare. It is not a per-investor requirement.

## Ledger

Each significant financial event creates an immutable balanced journal:

| Event                  | Debit                         | Credit                        |
| ---------------------- | ----------------------------- | ----------------------------- |
| Payment settled        | Trust cash                    | Investor funds pending        |
| Contribution accepted  | Investor funds pending        | Investor principal liability  |
| Campaign disbursement  | Production expense            | Trust cash                    |
| Sale invoice           | Sales receivable              | Agricultural sales revenue    |
| Sale receipt           | Trust cash                    | Sales receivable              |
| Profit allocation      | ADIFAL campaign interest      | Investor distribution payable |
| Payout                 | Investor distribution payable | Trust cash                    |
| Failed-campaign refund | Refunds payable               | Trust cash                    |

Every line has exactly one positive debit or credit. Postings carry source reference, effective date, campaign and optional investor dimensions. Corrections use reversing entries.

## Reconciliation

Finance reconciles provider evidence, contribution, bank/clearing position, expenses, inventory/harvest, sale invoice and cash receipt before calculating an outcome. Suspense is visible and cannot silently enter a distribution. Distribution batches persist calculation inputs and versions so later policy edits cannot rewrite history.
