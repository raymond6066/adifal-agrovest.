# Campaign lifecycle

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> FEASIBILITY_REVIEW
  FEASIBILITY_REVIEW --> BUDGET_REVIEW
  BUDGET_REVIEW --> RISK_REVIEW
  RISK_REVIEW --> COMPLIANCE_REVIEW
  COMPLIANCE_REVIEW --> AWAITING_APPROVAL
  AWAITING_APPROVAL --> APPROVED
  APPROVED --> OPEN
  OPEN --> FULLY_FUNDED
  OPEN --> FUNDING_FAILED
  FULLY_FUNDED --> FUNDED
  FUNDED --> MOBILISING
  MOBILISING --> PRODUCTION_ACTIVE
  PRODUCTION_ACTIVE --> HARVESTING
  HARVESTING --> STORAGE
  HARVESTING --> SELLING
  STORAGE --> SELLING
  SELLING --> RECONCILING
  RECONCILING --> DISTRIBUTION_PENDING
  DISTRIBUTION_PENDING --> DISTRIBUTING
  DISTRIBUTING --> COMPLETED
  FUNDING_FAILED --> REFUNDING
  REFUNDING --> ARCHIVED
```

Delayed, suspended, restructured, loss-review and insurance-claim branches preserve the original timeline, approval reason and evidence. Transitions are enumerated; invalid jumps fail. Aggregates carry optimistic versions.

Draft publication requires operations, finance, risk, compliance and executive approvals against the same record version. The creator cannot approve. Rejection returns the record to draft and increments the version, invalidating prior approval assumptions.

An all-or-nothing campaign that misses its threshold cannot enter farm production. Settled contributions become a refund batch, reconciled journals are posted, documents and notifications are issued and the campaign is archived after settlement.
