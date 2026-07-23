# Product and workflow specification

## Purpose

ADIFAL AGROVEST joins investor onboarding, fractional agricultural crowdfunding, farm evidence, controlled operations, accounting and reporting in one auditable system. A campaign target is derived from its approved farm budget. Investors fund portions of that target; no campaign-wide budget is misrepresented as a per-investor minimum.

## Actors and outcomes

- Investors discover campaigns, complete KYC and education, reserve capacity, settle payments, follow verified evidence, obtain documents, view outcomes and raise support requests.
- Farm managers and field officers submit dated and optionally geotagged records, including while offline.
- Supervisors verify evidence independently.
- Operations creates campaigns, manages farms, publishes verified updates, records incidents, harvests and operational sales evidence.
- Finance verifies payments, reconciles sales and expenses, posts journals, calculates returns, prepares distributions and refunds.
- Compliance reviews KYC, campaign disclosure and distribution controls.
- Administrators govern users, roles, campaign approval, content and settings.
- Executives approve the final campaign stage and see portfolio summaries.
- Auditors inspect and export records but cannot mutate them.

## Funding

The default demonstration campaign is all-or-nothing:

- target: ₦1,000,000 for one hectare;
- minimum contribution: ₦5,000;
- unit size: ₦10,000;
- capacity reservations: 15 minutes;
- settlement: idempotent and capped at target;
- failed funding: full reconciled refund and archive.

Reservation and settlement occur under serialization/locking rules. An expired reservation releases capacity. A payment event and idempotency key cannot be processed twice.

## Return policy

The default is realised profit share. `net result = reconciled revenue - allowable costs`; only a positive result produces a profit pool. The example policy gives 30% of that positive profit to eligible investors pro rata and 70% to ADIFAL. Principal recovery is separately configured from the available campaign outcome. Target-return and product-return policies are feature-gated and require the controls in the financial documentation.

## Acceptance scenarios

1. Create a draft campaign, reject creator self-approval, collect operations/finance/risk/compliance/executive decisions and publish.
2. Onboard multiple investors, accept small contributions, settle idempotently, reach target exactly and reject overfunding.
3. Submit a field record offline, retain both timestamps, supervisor-verify it and publish it to eligible investors.
4. Reconcile outcome, calculate exact proportional returns, enforce separate prepare/approve/execute actors and issue payouts.
5. Fail an open campaign, refund every settled contribution, post balanced journals and archive it.
