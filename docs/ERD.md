# Entity relationship overview

The complete executable definition is `packages/database/src/schema.ts`; migrations are the deployment authority.

```mermaid
erDiagram
  USERS ||--o| INVESTOR_PROFILES : has
  USERS ||--o{ USER_ROLES : assigned
  ROLES ||--o{ USER_ROLES : grants
  USERS ||--o{ KYC_CASES : submits
  FARMS ||--o{ PLOTS : contains
  CAMPAIGNS ||--o{ CAMPAIGN_VERSIONS : versions
  CAMPAIGNS ||--o{ BUDGET_LINES : budgets
  CAMPAIGNS ||--o{ CAMPAIGN_APPROVALS : requires
  CAMPAIGNS ||--o{ CONTRIBUTION_RESERVATIONS : reserves
  INVESTOR_PROFILES ||--o{ CONTRIBUTIONS : owns
  CONTRIBUTION_RESERVATIONS ||--o| CONTRIBUTIONS : settles
  CONTRIBUTIONS ||--o{ PAYMENTS : paid_by
  CONTRIBUTIONS ||--o{ REFUNDS : refunds
  CAMPAIGNS ||--o{ FARMING_CYCLES : operates
  FARMING_CYCLES ||--o{ FIELD_LOGS : records
  FIELD_LOGS ||--o{ PROGRESS_UPDATES : verifies
  CAMPAIGNS ||--o{ INCIDENTS : reports
  CAMPAIGNS ||--o{ JOURNAL_ENTRIES : accounts
  JOURNAL_ENTRIES ||--|{ JOURNAL_LINES : balances
  CAMPAIGNS ||--o{ RETURN_CALCULATIONS : calculates
  RETURN_CALCULATIONS ||--o{ DISTRIBUTION_BATCHES : authorises
  DISTRIBUTION_BATCHES ||--o{ PAYOUTS : executes
  USERS ||--o{ NOTIFICATIONS : receives
  USERS ||--o{ SUPPORT_TICKETS : opens
  USERS ||--o{ AUDIT_EVENTS : acts
```

Core relations use UUID primary keys, foreign keys, timestamps, unique external references and state checks. Financial columns are bigint minor units. Governed auxiliary envelope tables cover farm tenancy, insurance, procurement, inventory, harvest, sale, disputes, retention, consent, provider and operational entities described in the master requirements without weakening their audit ownership.
