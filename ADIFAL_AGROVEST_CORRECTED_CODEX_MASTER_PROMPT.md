# ADIFAL AGROVEST - PRODUCTION WEB APPLICATION MASTER BUILD PROMPT FOR CODEX

## 0. YOUR ROLE AND NON-NEGOTIABLE OUTCOME

Act as a principal product architect, senior full-stack engineer, security engineer, database architect, DevOps engineer, QA lead, and UI/UX designer.

Build a complete, production-grade, immediately runnable web application named **ADIFAL AGROVEST** for **Admiralty Integrated Farms Limited (ADIFAL)**.

ADIFAL is associated with the Nigerian Navy and is developing a transparent agricultural crowdfunding programme. The platform must allow many people to jointly fund real farms, allow field personnel to manage and report farm operations, and allow authorised ADIFAL personnel to administer investors, campaigns, farms, finances, documents, compliance, payments, returns, reports, and audit records.

This is not a landing-page prototype, a UI mock-up, an admin-dashboard template, or a partially wired demonstration. Build the working application end to end.

The final repository must:

1. Install successfully from a clean clone.
2. Start locally with one documented command after environment setup.
3. Include a complete Docker Compose development environment.
4. Include database migrations and realistic seed data.
5. Include working authentication and role-based authorisation.
6. Include working investor, farm-manager, supervisor, finance, compliance, administrator, executive, and auditor workflows.
7. Include real database persistence.
8. Include a double-entry financial ledger.
9. Include working file uploads, notifications, document generation, reports, and audit logs.
10. Include automated unit, integration, security, and end-to-end tests.
11. Pass formatting, linting, type checking, tests, build, migration, and smoke tests.
12. Contain no fake buttons, disconnected pages, dead navigation items, empty charts, or critical TODO placeholders.
13. Be responsive, accessible, secure, professional, and suitable for a formal Nigerian institutional agricultural platform.
14. Use adapters and local mocks for external services so the full application works locally without paid third-party accounts.
15. Include clear instructions for enabling real payment, KYC, email, SMS, mapping, storage, and monitoring providers later.

Do not stop after planning or scaffolding. Continue implementing, testing, fixing, and verifying until the complete acceptance suite passes.

---

# 1. CORRECT BUSINESS MODEL

The attached AGROVEST investor form is a source of supporting fields and terminology only. It must not define the crowdfunding mechanics or impose its old minimum investment values.

The application must implement **fractional agricultural crowdfunding**.

## 1.1 Campaign funding model

- A farm campaign can cover one hectare or multiple hectares.
- The initial reference cultivation cost is **NGN 1,000,000 per hectare**.
- The cost per hectare must be configurable per crop, location, season, farm, and campaign.
- The campaign target is calculated from approved budget lines, not blindly hardcoded:
  - land preparation;
  - seed or stock;
  - fertiliser;
  - crop protection;
  - feed;
  - veterinary care;
  - irrigation;
  - labour;
  - equipment;
  - logistics;
  - insurance;
  - storage;
  - monitoring;
  - contingency;
  - platform or intermediary fees where legally permitted.
- The default initial campaign can use NGN 1,000,000 for one hectare.
- Many investors can jointly fund a campaign.
- An investor does not need to fund an entire hectare.
- An authorised admin can configure a practical minimum contribution, for example NGN 5,000 or NGN 10,000.
- Contributions may be any valid amount from the campaign minimum up to the campaign’s remaining available amount and any regulatory or investor-specific limit.
- The platform must prevent accidental overfunding and race-condition oversubscription.
- A campaign progress bar must show:
  - target amount;
  - amount committed;
  - amount paid and verified;
  - percentage funded;
  - amount remaining;
  - investor count;
  - days remaining;
  - hectares funded;
  - funding status.

## 1.2 Investor economic entitlement

Do not confuse campaign cost, investor contribution, revenue, gross profit, net profit, target return, and payout.

Implement versioned return policies.

### Policy A - PROFIT_SHARE, default

For a completed campaign:

- `eligible_contribution_i` = the investor’s settled and non-refunded contribution.
- `total_eligible_contributions` = all settled and non-refunded investor contributions in the campaign.
- `investor_fraction_i` = `eligible_contribution_i / total_eligible_contributions`.
- `realised_revenue` = approved proceeds from product sales plus approved insurance recoveries and other campaign income.
- `allowable_costs` = approved, reconciled campaign expenses under the campaign’s versioned policy.
- `realised_net_profit` = `realised_revenue - allowable_costs`.
- `investor_profit_pool` = positive realised net profit multiplied by the configured investor share, initially 30%.
- `ADIFAL_profit_share` = positive realised net profit multiplied by the configured ADIFAL share, initially 70%.
- `investor_profit_i` = `investor_profit_pool * investor_fraction_i`.
- `principal_return_i` = the amount of principal recoverable under the signed campaign agreement and actual campaign outcome.
- `cash_payout_i` = `principal_return_i + investor_profit_i - approved deductions or withholding`.
- In a loss scenario, do not fabricate profit. Apply the campaign’s signed loss-allocation rule and show a transparent reconciliation.
- Use high-precision decimal arithmetic. Never use JavaScript floating-point arithmetic for money.

This interpretation means each investor receives a proportional share of the 30% investor profit pool based on how much they contributed.

### Policy B - TARGET_RETURN, optional and disabled by default

Support a configurable target-return model only behind a compliance-controlled feature flag.

- Example target: contribution plus a target 30% return.
- The user interface must call it “target return,” “projected return,” or another legally approved term, never “guaranteed return,” unless ADIFAL has explicit legal authority and risk cover to guarantee it.
- This policy cannot be activated without a recorded compliance approval, an approved agreement template, effective dates, and named authorisers.

### Policy C - PRODUCT_RETURN

The old form includes a cash-or-product choice. Implement product settlement as an optional campaign feature.

- The investor may request an approved quantity or value of produce instead of some or all cash payout.
- Product allocation must use an approved conversion price, grade, unit of measure, collection or delivery charge, tax treatment, and fulfilment status.
- The system must prevent double settlement in cash and product.
- Product settlement must remain disabled unless configured for the campaign.

## 1.3 Funding mode

Each campaign must support one of these versioned funding modes:

### ALL_OR_NOTHING

- Funds remain pending or in an approved trust/escrow arrangement.
- The campaign becomes funded only when the threshold is reached before the deadline.
- If it fails, the system initiates refunds or releases authorisations according to the payment-provider model.
- No farm disbursement occurs before the funding and compliance conditions are satisfied.

### FLEXIBLE_FUNDING

- ADIFAL may proceed when an approved minimum threshold is met.
- The system recalculates funded hectares, budget, operational scope, and investor documents.
- This mode requires explicit approval and investor disclosure.

Default to ALL_OR_NOTHING in seed data.

## 1.4 Campaign units

Support both direct amount entry and optional investment units.

- Example: one unit = NGN 10,000.
- A NGN 1,000,000 hectare therefore contains 100 units.
- Unit size is configurable.
- Investors can buy one or more units or enter a custom amount when allowed.
- Do not suggest that a unit is a tradeable security or transferable asset unless the legal structure expressly permits this.
- Secondary trading is out of scope and must not be implemented.

---

# 2. PRODUCT SURFACES

Build one coherent web platform with role-aware navigation and these surfaces:

1. Public marketing and transparency website.
2. Investor portal.
3. Farm manager and field officer progressive web application.
4. Farm supervisor and operations portal.
5. Finance and reconciliation portal.
6. Compliance and KYC portal.
7. Administrator portal.
8. Executive dashboard.
9. Read-only internal auditor portal.
10. Public campaign verification and document verification pages.
11. Help centre, support ticketing, and complaints portal.

Use the same design system, authentication system, API, database, storage, audit framework, and notification framework across all surfaces.

---

# 3. RECOMMENDED TECHNICAL ARCHITECTURE

Use a TypeScript monorepo. Prefer a structure similar to:

```text
adifal-agrovest/
  apps/
    web/
    worker/
  packages/
    database/
    auth/
    permissions/
    domain/
    finance/
    documents/
    notifications/
    storage/
    validation/
    ui/
    config/
    testing/
  docs/
  infra/
  scripts/
  .github/
  AGENTS.md
  README.md
  docker-compose.yml
```

## 3.1 Core stack

Use current stable, mutually compatible versions available in the environment:

- Next.js with App Router and TypeScript for the web application.
- React Server Components where appropriate.
- PostgreSQL as the source-of-truth database.
- Prisma ORM or an equally mature strongly typed ORM.
- PostgreSQL/PostGIS when geographic farm and plot data is enabled.
- Redis for queues, idempotency, distributed locks, short-lived sessions, and caching.
- BullMQ or an equivalent mature queue for background jobs.
- S3-compatible object storage.
- MinIO in local development.
- A production-compatible S3 storage adapter.
- Auth.js or another mature authentication library integrated with database sessions.
- Zod for shared validation.
- React Hook Form for complex forms.
- Tailwind CSS and a well-maintained accessible component system.
- Recharts or another accessible charting library.
- Playwright for browser end-to-end tests.
- Vitest or Jest for unit and integration tests.
- Docker and Docker Compose.
- pnpm workspaces.
- ESLint, Prettier, strict TypeScript, and dependency auditing.
- PWA support for the farm-manager experience.
- IndexedDB for offline field records and pending media metadata.
- A transactional outbox pattern for important notifications and integration events.

Do not use an immature library for critical financial calculations, authentication, permissions, or migrations.

## 3.2 Architecture rules

- Use modular domain boundaries.
- Keep business logic outside React components.
- Keep financial calculations in a dedicated tested package.
- Keep provider integrations behind interfaces.
- Use database transactions for financial and inventory operations.
- Use row-level scoping in application queries.
- Use idempotency keys for payment, webhook, refund, payout, and critical form-submission endpoints.
- Use optimistic concurrency or record versions for frequently updated aggregate records.
- Use immutable entries and reversals rather than destructive edits for financial records.
- Use UTC in the database and display Africa/Lagos time in the interface.
- Use NGN as the default currency but store ISO currency codes.
- Store money in integer minor units or exact decimal columns.
- Use UUIDs or UUIDv7 identifiers.
- Generate separate human-readable reference numbers.
- Implement soft deletion only where appropriate; never silently delete ledger, audit, payment, signed-document, or compliance evidence.
- Encrypt sensitive fields.
- Never expose sequential database IDs in public URLs.
- Never store secrets in the repository.

---

# 4. VISUAL DESIGN AND BRAND EXPERIENCE

Create a polished institutional-agriculture visual identity.

## 4.1 Style

Use:

- deep navy for institutional trust;
- agricultural green for growth;
- restrained gold as an accent;
- white and warm neutral backgrounds;
- clear typography;
- generous spacing;
- professional data visualisation;
- high-quality empty, loading, success, warning, and error states.

Do not:

- use the Nigerian Navy crest, insignia, or any protected mark unless a real approved asset is supplied;
- invent official endorsements;
- imitate Farmcrowdy’s proprietary design;
- use generic “crypto investment” visual language;
- make the interface look like a betting or get-rich-quick platform;
- show guaranteed-return language;
- use stock photos as proof of real campaign progress.

Provide a logo placeholder and documented asset-replacement instructions.

## 4.2 Accessibility

Meet WCAG 2.2 AA principles:

- keyboard navigation;
- visible focus states;
- semantic landmarks;
- correct labels and descriptions;
- colour contrast;
- screen-reader-friendly forms and tables;
- accessible charts with text summaries;
- reduced-motion support;
- descriptive validation errors;
- accessible modals and drawers;
- no information conveyed by colour alone.

## 4.3 Responsiveness

- Mobile-first investor experience.
- Farm-manager PWA optimised for low-cost Android browsers and weak networks.
- Tablet-friendly field forms.
- Desktop-optimised administration and finance tables.
- Support modern Chromium, Firefox, Safari, and Edge.

---

# 5. USER TYPES, ROLES, AND PERMISSIONS

Implement role-based access control plus context-sensitive permission checks.

## 5.1 Roles

### Public

- GUEST

### Investor-side

- INVESTOR
- INVESTOR_ORGANISATION_REPRESENTATIVE

### Farm-side

- FARM_MANAGER
- FIELD_OFFICER
- FARM_SUPERVISOR
- OPERATIONS_OFFICER
- OPERATIONS_MANAGER

### Finance-side

- FINANCE_OFFICER
- FINANCE_MANAGER
- PAYOUT_APPROVER

### Compliance-side

- KYC_OFFICER
- COMPLIANCE_OFFICER
- COMPLIANCE_MANAGER

### Governance

- CUSTOMER_SUPPORT
- CONTENT_MANAGER
- INTERNAL_AUDITOR
- EXECUTIVE_VIEWER
- ADMIN
- SUPER_ADMIN

## 5.2 Permission principles

- Deny by default.
- Apply least privilege.
- Separate maker and checker responsibilities.
- An initiator cannot be the final approver of the same high-risk transaction.
- Finance users cannot alter farm-progress evidence.
- Farm managers cannot verify investor payments.
- Content managers cannot approve campaigns.
- Customer support cannot view full sensitive identity values.
- Auditors are read-only and can export approved audit reports.
- Super-admin actions require MFA and enhanced audit logging.
- Impersonation, if implemented for support, must be read-only by default, require a reason, display a persistent banner, and create a complete audit record.
- Production role assignments require approval.
- Permission changes take effect immediately and revoke active privileged sessions where necessary.

Create a permission matrix in `docs/PERMISSIONS.md` and enforce the same matrix in tests.

---

# 6. PUBLIC WEBSITE

Build the following public pages:

1. Home.
2. About ADIFAL.
3. How AGROVEST Works.
4. Explore Farm Campaigns.
5. Campaign Detail.
6. Completed Campaigns.
7. Transparency and Impact.
8. Risk and Investor Education.
9. Frequently Asked Questions.
10. News and Farm Stories.
11. Contact.
12. Help Centre.
13. Privacy Notice.
14. Terms of Use.
15. Risk Disclosure.
16. Complaints Procedure.
17. Accessibility Statement.
18. Public campaign reference verification.
19. Public receipt, certificate, and document verification using safe limited data.

## 6.1 Home page

Include:

- a strong but restrained hero;
- current campaign summaries;
- total hectares funded;
- total farms active;
- verified progress updates;
- completed campaign outcomes;
- how crowdfunding works;
- ADIFAL agricultural sectors;
- risk education;
- calls to create an account and explore campaigns.

Do not publish fabricated impact numbers. Seed data must be clearly marked as demonstration data outside production.

## 6.2 Campaign catalogue

Provide:

- search;
- filter by crop or livestock;
- state;
- geopolitical zone;
- duration;
- risk category;
- funding status;
- campaign status;
- expected harvest period;
- minimum contribution;
- sort by closing soon, recently added, percentage funded, duration, and alphabetical order.

Cards must display:

- crop and campaign name;
- verified farm location at a safe public precision;
- campaign image;
- target;
- amount funded;
- progress percentage;
- investor count;
- hectares;
- minimum contribution;
- funding deadline;
- estimated production and harvest dates;
- risk level;
- return model label;
- status.

## 6.3 Campaign detail

Include:

- title;
- campaign code;
- farm and safe location;
- crop or livestock category;
- hectares;
- cost per hectare;
- campaign funding target;
- amount raised;
- verified amount;
- remaining amount;
- investor count;
- days remaining;
- funding mode;
- minimum contribution;
- campaign timeline;
- use-of-funds budget;
- agronomic plan;
- farm-manager profile;
- risk factors;
- insurance details when applicable;
- documents;
- updates;
- FAQ;
- projected scenarios;
- return policy explanation;
- campaign agreement preview;
- complaint and contact route;
- contribution call to action.

Show projected scenarios as transparent assumptions, not promises.

---

# 7. INVESTOR ONBOARDING AND ACCOUNT

## 7.1 Registration

Support:

- email registration;
- Nigerian telephone number;
- secure password;
- email verification;
- telephone verification through a mock provider locally;
- acceptance of privacy notice and platform terms;
- optional invite or referral code;
- bot protection adapter;
- rate limiting.

## 7.2 Investor profile

Capture the supporting fields from the paper form but modernise them:

- investor type: individual or organisation;
- full legal name or company name;
- date of birth for individuals;
- incorporation number for organisations;
- address;
- city;
- state;
- country of residence;
- nationality or country of incorporation;
- telephone;
- email;
- preferred communication channel;
- means of identification;
- masked identification number;
- tax identification number where applicable;
- occupation or business sector;
- politically exposed person declaration;
- source-of-funds declaration;
- next of kin or authorised contact;
- bank settlement account;
- passport photograph or organisation logo;
- proof of address;
- authorised representative details for organisations.

Do not expose or log full sensitive identifiers.

## 7.3 KYC workflow

Statuses:

- NOT_STARTED
- IN_PROGRESS
- SUBMITTED
- NEEDS_INFORMATION
- UNDER_REVIEW
- VERIFIED
- REJECTED
- EXPIRED
- SUSPENDED

Features:

- local mock identity provider;
- provider adapter for future NIN/BVN or identity verification;
- liveness and document-check adapter;
- manual review queue;
- duplicate detection;
- sanctions and PEP screening adapter;
- reviewer notes;
- request for additional information;
- expiry and reverification;
- complete audit trail;
- secure document access;
- reason codes;
- appeal or support process.

## 7.4 Investor suitability and risk acknowledgement

Before the first contribution and when disclosures materially change:

- present an investor education module;
- ask suitability questions;
- record annual income band or another legally approved measure if required;
- calculate configurable limits;
- display campaign-specific risks;
- require explicit risk acknowledgement;
- record the disclosure version, timestamp, IP, user agent, and evidence;
- prevent investment when required checks fail;
- allow compliance override only with recorded authority and reason.

## 7.5 Security settings

Provide:

- password change;
- MFA using authenticator app;
- backup codes;
- active sessions;
- revoke session;
- login history;
- trusted device management;
- transaction confirmation;
- notification preferences;
- data export request;
- account closure request.

---

# 8. INVESTOR CROWDFUNDING EXPERIENCE

## 8.1 Contribution flow

Build a clear multi-step flow:

1. Select campaign.
2. Enter an amount or number of units.
3. Show the portion of campaign or hectare represented by the contribution.
4. Validate minimum, maximum, campaign balance, investor limit, KYC, suitability, and campaign status.
5. Show a contribution summary.
6. Show campaign agreement, risk disclosure, fees, and return policy.
7. Require checkboxes and electronic consent.
8. Select payment method.
9. Create a pending contribution reservation with a short expiry.
10. Initiate payment or provide a unique bank-transfer reference.
11. Process provider webhook or manual evidence.
12. Reconcile payment.
13. Convert the reservation to a settled contribution.
14. Generate a receipt, contribution certificate, and signed agreement.
15. Update campaign progress atomically.
16. Notify investor and appropriate staff.

## 8.2 Payment methods

Create a provider abstraction with:

- MOCK_PAYMENT provider for local and automated testing;
- MANUAL_BANK_TRANSFER;
- PAYSTACK adapter placeholder;
- FLUTTERWAVE adapter placeholder;
- optional payroll-deduction adapter disabled by default.

The application must run fully with MOCK_PAYMENT.

Manual bank transfer must support:

- unique payment reference;
- configurable destination account shown only to authorised and eligible users;
- amount;
- expiry;
- receipt upload;
- payer name;
- originating bank;
- transaction date;
- bank transaction reference;
- finance review;
- duplicate evidence detection;
- approval, rejection, or request for information;
- reconciliation notes;
- immutable evidence history.

Do not hardcode a real bank account in the repository or seed data.

## 8.3 Payment statuses

- CREATED
- PENDING
- PROCESSING
- AWAITING_EVIDENCE
- EVIDENCE_SUBMITTED
- UNDER_REVIEW
- SETTLED
- FAILED
- EXPIRED
- CANCELLED
- REVERSED
- PARTIALLY_REFUNDED
- REFUNDED
- DISPUTED

## 8.4 Reservation and oversubscription protection

- Reserve the contribution amount for a short configurable period.
- Use a database transaction and row lock or another reliable concurrency control.
- Expire abandoned reservations automatically.
- Never show an amount as verified until payment is settled.
- Campaign funding must be calculated from settled contributions, with separate committed and pending figures.
- Write concurrency tests proving the campaign cannot be oversubscribed.

## 8.5 Portfolio

Investor dashboard must show:

- total contributed;
- active principal;
- pending contributions;
- funded campaigns;
- active farms;
- completed campaigns;
- returned principal;
- realised profit;
- pending payout;
- product returns;
- upcoming milestones;
- unread updates;
- support cases;
- downloadable statement.

## 8.6 Investment detail

For each contribution show:

- campaign;
- contribution reference;
- amount;
- units;
- percentage of total investor contributions after funding closes;
- payment details;
- agreement;
- receipt;
- certificate;
- campaign timeline;
- approved farm updates;
- financial summary;
- harvest outcome;
- return calculation;
- payout or product fulfilment;
- complaints and support.

## 8.7 Investor statements

Generate:

- monthly account statement;
- annual statement;
- campaign statement;
- tax or withholding statement when configured;
- payout advice;
- product-allocation note;
- transaction CSV;
- branded PDF.

Statements must be reproducible from immutable ledger entries.

---

# 9. FARM CAMPAIGN CREATION AND APPROVAL

## 9.1 Campaign creation wizard

Operations staff must create a campaign through a structured wizard:

1. Basic details.
2. Farm and plots.
3. Crop or livestock enterprise.
4. Season and production schedule.
5. Hectares or production capacity.
6. Agronomic assumptions.
7. Cost-per-hectare budget.
8. Full campaign budget.
9. Funding target and threshold.
10. Minimum contribution or unit size.
11. Funding mode.
12. Funding dates.
13. Return policy.
14. Risk assessment.
15. Insurance.
16. Farm manager and team.
17. Milestones and update schedule.
18. Media and documents.
19. Agreement and disclosure templates.
20. Internal review.
21. Approval.
22. Publication scheduling.

## 9.2 Campaign lifecycle

Implement:

- DRAFT
- FEASIBILITY_REVIEW
- BUDGET_REVIEW
- RISK_REVIEW
- COMPLIANCE_REVIEW
- AWAITING_APPROVAL
- APPROVED
- SCHEDULED
- OPEN
- FUNDING_PAUSED
- FULLY_FUNDED
- FUNDING_FAILED
- REFUNDING
- FUNDED
- MOBILISING
- PRODUCTION_ACTIVE
- HARVESTING
- STORAGE
- SELLING
- RECONCILING
- DISTRIBUTION_PENDING
- DISTRIBUTING
- COMPLETED
- DELAYED
- SUSPENDED
- RESTRUCTURED
- CANCELLED
- LOSS_REVIEW
- INSURANCE_CLAIM
- ARCHIVED

Define legal transitions. Enforce them in domain logic and tests.

## 9.3 Approval workflow

Use a configurable maker-checker workflow.

At minimum require:

- operations approval;
- finance budget approval;
- risk or agronomy approval;
- compliance approval;
- executive or delegated final approval.

Store:

- approver;
- role;
- decision;
- timestamp;
- comments;
- record version;
- conditions;
- attached evidence.

A rejected stage returns the campaign for revision without erasing the history.

## 9.4 Campaign versioning

After an investor commits:

- material fields cannot be silently edited;
- create a new campaign version;
- identify material changes;
- route the change for approval;
- notify affected investors;
- require renewed consent where configured;
- preserve old documents and calculations.

---

# 10. FARM, LAND, AND PRODUCTION MANAGEMENT

## 10.1 Farm registry

Store:

- farm code;
- name;
- ownership or lease status;
- address;
- state;
- LGA;
- geopolitical zone;
- GPS centre;
- boundary polygon;
- total hectares;
- usable hectares;
- soil information;
- water source;
- irrigation;
- access roads;
- storage;
- security;
- responsible manager;
- documents;
- photographs;
- status.

## 10.2 Plot management

- Divide farms into plots or production units.
- Store polygon boundaries.
- Link plots to campaigns and seasons.
- Prevent the same plot from being assigned incompatibly.
- Track crop rotation and historical use.
- Store area and measurement evidence.
- Provide map and list views.
- Use a local map fallback so the app remains usable without a commercial maps key.

## 10.3 Production cycle

For each campaign create a production cycle containing:

- planned start;
- actual start;
- expected harvest;
- actual harvest;
- crop variety or livestock breed;
- planting density;
- stocking quantity;
- agronomy plan;
- farm calendar;
- task templates;
- input plan;
- labour plan;
- equipment plan;
- yield target;
- quality target;
- risk register;
- monitoring schedule.

## 10.4 Work plans and tasks

Support:

- task templates;
- recurring tasks;
- dependencies;
- assignee;
- supervisor;
- planned date;
- actual date;
- priority;
- instructions;
- required inputs;
- required equipment;
- estimated cost;
- completion evidence;
- approval;
- overdue escalation.

Examples:

- survey;
- land clearing;
- ploughing;
- harrowing;
- ridging;
- seed treatment;
- planting;
- fertiliser application;
- irrigation;
- weeding;
- spraying;
- scouting;
- feeding;
- vaccination;
- mortality checks;
- water-quality checks;
- harvesting;
- drying;
- threshing;
- grading;
- storage;
- transportation;
- sale.

## 10.5 Daily field log

Farm managers and field officers must record:

- date;
- farm;
- campaign;
- plots;
- weather observation;
- activity;
- labour;
- equipment;
- inputs used;
- area covered;
- crop or livestock condition;
- completion percentage;
- challenge;
- corrective action;
- next action;
- geotag;
- timestamp;
- photographs;
- video;
- voice note attachment;
- offline-created time;
- server-synchronised time.

## 10.6 Offline-first PWA

The field experience must:

- be installable as a PWA;
- cache required app shell and assigned farm data;
- allow drafting logs and tasks offline;
- queue uploads;
- show sync status;
- retry safely;
- prevent duplicate submissions;
- handle conflict resolution;
- preserve the original offline timestamp;
- compress images before upload;
- warn before large mobile-data uploads;
- expose a diagnostics screen;
- pass a Playwright offline workflow test where technically possible.

Do not place secrets or excessive sensitive data in offline storage.

## 10.7 Progress updates to investors

Field logs are internal by default.

Create a publication workflow:

1. Field officer or manager submits evidence.
2. Supervisor verifies it.
3. Operations selects or writes an investor-facing update.
4. Compliance or content review occurs when required.
5. Approved update is published.
6. Investors are notified.

Investor update fields:

- milestone;
- concise narrative;
- reporting period;
- approved photographs or video;
- progress percentage;
- farm status;
- issues and mitigations;
- next milestone;
- verified-by indicator;
- publication date.

Preserve source evidence and editorial history.

## 10.8 Incidents and risks

Categories:

- drought;
- flooding;
- fire;
- pest;
- disease;
- mortality;
- theft;
- security;
- equipment failure;
- input shortage;
- labour issue;
- delayed planting;
- delayed harvest;
- crop failure;
- market-price shock;
- transport failure;
- storage loss;
- quality rejection;
- regulatory issue;
- other.

Include:

- severity;
- probability;
- financial exposure;
- plots affected;
- evidence;
- actions;
- owner;
- deadline;
- escalation;
- insurance notification;
- resolution;
- post-incident review.

Critical incidents must trigger urgent notifications.

---

# 11. INPUTS, INVENTORY, EQUIPMENT, AND PROCUREMENT

## 11.1 Item catalogue

Manage:

- seed;
- seedlings;
- fertiliser;
- crop protection;
- feed;
- medication;
- fuel;
- packaging;
- spare parts;
- harvested produce;
- other consumables.

Fields:

- item code;
- name;
- category;
- brand;
- unit of measure;
- batch or lot;
- expiry;
- storage requirements;
- reorder level;
- approved supplier;
- cost.

## 11.2 Warehouses and stores

- Multiple warehouses.
- Farm stores.
- Bin or location.
- Stock on hand.
- Reserved stock.
- Damaged stock.
- Quarantined stock.
- Stock valuation.
- Batch and expiry tracking.
- Cycle counts.
- Reconciliation.

## 11.3 Inventory transactions

- purchase receipt;
- transfer;
- issue to campaign;
- return;
- adjustment;
- consumption;
- harvest receipt;
- sale dispatch;
- damage;
- expiry;
- write-off.

Every movement must have:

- immutable transaction;
- reference;
- source and destination;
- quantity;
- unit;
- batch;
- cost;
- campaign;
- actor;
- approval when required;
- evidence;
- reversal mechanism.

Prevent negative stock except through an explicitly approved correction policy.

## 11.4 Equipment

Track:

- tractors;
- implements;
- pumps;
- vehicles;
- generators;
- processing equipment;
- tools.

Include:

- identification;
- location;
- availability;
- assignment;
- service interval;
- maintenance;
- fuel usage;
- breakdown;
- downtime;
- operator;
- documents.

## 11.5 Procurement

Workflow:

- purchase request;
- approval;
- request for quotation;
- supplier quotations;
- comparison;
- purchase order;
- goods received;
- quality inspection;
- invoice;
- payment request;
- payment;
- reconciliation.

Support emergency procurement with stricter post-event review.

---

# 12. HARVEST, STORAGE, SALES, AND OFFTAKERS

## 12.1 Harvest

Record:

- crop or product;
- plot;
- date;
- gross quantity;
- net quantity;
- unit;
- moisture;
- grade;
- rejected quantity;
- damage;
- harvest batch;
- labour;
- equipment;
- evidence;
- receiving warehouse.

Compare actual yield with:

- area;
- expected yield;
- budget;
- previous forecast;
- agronomist estimate.

## 12.2 Storage and processing

Track:

- drying;
- cleaning;
- sorting;
- shelling;
- smoking;
- packaging;
- cold storage;
- processing losses;
- storage losses;
- quality inspection;
- inventory transformation.

## 12.3 Buyers and offtakers

Store:

- buyer profile;
- KYC/business details;
- contract;
- commodity;
- agreed quantity;
- grade;
- price basis;
- delivery terms;
- payment terms;
- history;
- risk rating.

## 12.4 Sales

Workflow:

- sale proposal;
- approval;
- sales contract;
- allocation;
- dispatch;
- weighbridge or quantity evidence;
- delivery note;
- buyer acceptance;
- invoice;
- payment;
- reconciliation.

No campaign profit distribution can begin until finance reconciles the applicable revenue, inventory, expenses, and outstanding liabilities.

---

# 13. FINANCIAL ACCOUNTING AND LEDGER

## 13.1 Double-entry ledger

Implement a proper double-entry subledger with:

- accounts;
- journal entries;
- journal lines;
- debit and credit balancing;
- transaction references;
- campaign dimensions;
- investor dimensions where appropriate;
- immutable posting;
- reversals;
- posting date;
- effective date;
- source event;
- approval;
- audit linkage.

Create an initial chart of accounts suitable for the platform, including:

- cash or trust cash;
- unsettled payments;
- investor funds pending;
- campaign funds;
- refunds payable;
- investor principal liability;
- investor distribution payable;
- ADIFAL share payable or income;
- campaign expenses;
- inventory;
- sales receivable;
- sales revenue;
- insurance receivable;
- fees;
- taxes or withholding;
- payment-provider clearing;
- suspense account.

Have a qualified accountant review before real deployment, but make the application internally consistent and fully tested.

## 13.2 Financial events

Post tested journal entries for:

- payment initiated;
- payment settled;
- payment reversed;
- contribution accepted;
- failed-campaign refund;
- campaign disbursement;
- approved expense;
- supplier payment;
- harvest inventory;
- sale invoice;
- sale payment;
- insurance recovery;
- product settlement;
- profit allocation;
- payout;
- withholding;
- correction and reversal.

## 13.3 Campaign budget

- Budget versions.
- Budget lines.
- Planned versus committed versus spent.
- Purchase commitments.
- Variance.
- Forecast-at-completion.
- Approval thresholds.
- Supporting documents.
- Budget transfer request.
- Contingency use.

## 13.4 Expense management

Farm or operations staff can:

- request advance;
- request direct payment;
- submit expense;
- attach evidence;
- allocate to campaign and budget line;
- account for advance;
- return balance.

Approval depends on amount, budget availability, risk, and role.

## 13.5 Reconciliation

Provide:

- bank statement import CSV;
- payment-provider settlement import;
- suggested matches;
- manual match;
- split match;
- unmatched queue;
- duplicate detection;
- reconciliation lock;
- reviewer approval;
- reconciliation report.

## 13.6 Profit and return calculation

Create a versioned calculation engine.

Inputs:

- contribution register;
- sales revenue;
- insurance recovery;
- allowable costs;
- taxes;
- fees;
- losses;
- reserve;
- principal recovery;
- investor share;
- ADIFAL share;
- rounding policy;
- product-return conversion;
- withholding policy.

Outputs:

- campaign reconciliation;
- realised net result;
- investor pool;
- ADIFAL pool;
- investor allocation schedule;
- principal allocation;
- profit allocation;
- deductions;
- cash payout;
- product payout;
- residual rounding line;
- approval evidence.

Requirements:

- deterministic;
- reproducible;
- previewable;
- versioned;
- fully tested;
- immutable after final approval except by reversal and replacement;
- exportable to CSV and PDF.

Use a largest-remainder or similarly fair deterministic method for distributing rounding differences.

## 13.7 Payout approval

Use maker-checker:

1. Finance officer prepares reconciliation.
2. Finance manager reviews.
3. Compliance confirms required conditions.
4. Payout approver authorises.
5. Payment file or provider instruction is generated.
6. Settlement response is reconciled.
7. Investor receives advice.

The same user cannot prepare and final-approve.

## 13.8 Loss scenarios

The platform must support honest outcomes:

- partial principal recovery;
- no profit;
- insured loss;
- uninsured loss;
- delayed sale;
- restructuring;
- additional cost;
- partial product settlement.

Display a clear investor reconciliation and preserve agreement-specific rules.

---

# 14. DOCUMENTS AND ELECTRONIC AGREEMENTS

## 14.1 Document types

Generate and manage:

- campaign information memorandum;
- risk disclosure;
- contribution agreement or MoU;
- payment instruction;
- receipt;
- contribution certificate;
- KYC request;
- campaign update report;
- budget report;
- harvest report;
- sales report;
- reconciliation statement;
- payout advice;
- account statement;
- product allocation note;
- complaint acknowledgement;
- audit report.

## 14.2 Template system

- Versioned templates.
- Effective dates.
- Approval status.
- Variables.
- Preview.
- Test rendering.
- Locked published version.
- Campaign-specific template assignment.
- No retroactive alteration of signed documents.

## 14.3 Electronic consent and signatures

Record:

- signer;
- role;
- document hash;
- template version;
- rendered document hash;
- timestamp;
- IP;
- user agent;
- consent text;
- signature method;
- verification status.

Support typed-name consent locally. Add an adapter for a future e-signature provider.

For ADIFAL countersignature:

- authorised signatory;
- role;
- approval;
- signature record;
- signed copy;
- QR or public verification code containing only safe verification information.

## 14.4 PDF generation

Generate professional PDFs with:

- ADIFAL branding placeholder;
- document reference;
- page numbers;
- issue date;
- campaign and investor references;
- safe QR verification;
- integrity hash;
- clear tables;
- no clipped content.

Add automated document smoke tests.

---

# 15. ADMINISTRATION PORTAL

## 15.1 Main dashboard

Show role-appropriate metrics:

- registered investors;
- verified investors;
- KYC queue;
- campaigns by status;
- total funding target;
- committed amount;
- settled amount;
- refunds;
- active hectares;
- farm progress;
- overdue updates;
- budget spent;
- incidents;
- expected harvest;
- harvested quantity;
- sales;
- pending reconciliation;
- pending payout;
- support tickets;
- security alerts.

## 15.2 User management

- Search and filter.
- View safe profile.
- Role assignment.
- Account state.
- KYC state.
- MFA state.
- session revocation;
- suspend and reinstate;
- reason and approval;
- notes with visibility levels;
- data correction workflow;
- merge duplicate records safely;
- export permitted data;
- view audit history.

## 15.3 Campaign management

- Create;
- clone draft;
- review;
- approve;
- publish;
- pause;
- resume;
- extend where legally allowed;
- restructure;
- cancel;
- archive;
- export;
- view investors;
- view funding;
- view farm operations;
- view finances;
- view documents;
- view risks;
- view incidents.

## 15.4 Farm management

- farms;
- plots;
- managers;
- assignments;
- production cycles;
- tasks;
- updates;
- inventories;
- equipment;
- incidents;
- harvest;
- sales.

## 15.5 Content management

Manage:

- pages;
- FAQ;
- help articles;
- announcements;
- news;
- approved media;
- homepage sections;
- legal documents;
- version and publish dates.

Include draft, review, schedule, publish, and archive.

## 15.6 Configuration

Use encrypted or protected settings for:

- organisation details;
- support contacts;
- contribution minimum;
- unit defaults;
- cost-per-hectare defaults;
- return policies;
- payment providers;
- bank accounts;
- email provider;
- SMS provider;
- maps;
- storage;
- document signatories;
- approval thresholds;
- compliance flags;
- maintenance mode;
- feature flags.

Sensitive settings must be visible only to permitted roles and masked in UI and logs.

---

# 16. EXECUTIVE DASHBOARD

Read-only executive views:

- national map of farms;
- campaigns by zone and state;
- hectares funded and cultivated;
- funding funnel;
- investor demographics using privacy-safe aggregates;
- crops;
- crop-cycle status;
- planned versus actual expenditure;
- projected versus actual yield;
- revenue;
- realised return;
- delays;
- incidents;
- cash exposure;
- payout liability;
- performance by manager;
- investor complaints;
- audit exceptions.

Allow date, state, crop, farm, campaign, and season filters.

Provide exportable board-style reports.

Do not display misleading aggregated “return” metrics without clear definitions.

---

# 17. AUDIT, GOVERNANCE, AND SECURITY

## 17.1 Audit log

Create a tamper-evident append-only audit system for:

- login;
- failed login;
- MFA;
- role change;
- KYC decision;
- campaign change;
- approval;
- bank setting change;
- payment;
- refund;
- expense;
- ledger posting;
- reconciliation;
- return calculation;
- payout;
- document signing;
- data export;
- support impersonation;
- security configuration;
- deletion or archival.

Record:

- actor;
- role;
- action;
- object type;
- object identifier;
- before and after safe diff;
- reason;
- timestamp;
- request ID;
- IP;
- user agent;
- outcome;
- related approval.

Chain audit records with hashes or provide another tamper-evidence mechanism. Do not include secrets or full sensitive values in diffs.

## 17.2 Security controls

Implement:

- secure password hashing;
- MFA for privileged users;
- optional mandatory MFA for investors before payout-account changes;
- secure HTTP-only cookies;
- CSRF protection where applicable;
- content security policy;
- security headers;
- server-side authorisation on every protected operation;
- input validation;
- output encoding;
- SQL-injection protection;
- XSS protection;
- file-type verification;
- malware-scanning adapter;
- file-size limits;
- private object storage;
- signed short-lived download URLs;
- rate limits;
- login throttling;
- password reset controls;
- account enumeration resistance;
- webhook signature verification;
- idempotency;
- secret rotation documentation;
- encryption at rest guidance;
- database backup;
- restore drill documentation;
- dependency and container scanning;
- structured security logs;
- redaction of sensitive values.

## 17.3 High-risk changes

Require reauthentication, MFA, notification, and/or approval for:

- payout bank-account change;
- privileged role assignment;
- bank destination setting;
- return policy;
- campaign target after publication;
- agreement template;
- payout;
- refund above threshold;
- KYC override;
- disabling MFA;
- deleting media evidence;
- export of sensitive data.

## 17.4 Privacy

Implement:

- privacy notices with versions;
- consent records;
- purpose tags;
- retention rules;
- access request;
- correction request;
- restriction request;
- export request;
- account closure request;
- anonymisation workflow where legally possible;
- legal hold;
- breach record;
- processor register placeholder.

---

# 18. COMPLIANCE GATE

The product must not assume that ADIFAL has permission to operate an investment crowdfunding portal.

Create a production compliance gate.

## 18.1 Platform operating modes

- DEMO
- INTERNAL_PILOT
- APPLICATION_ONLY
- REGULATED_CROWDFUNDING
- PAUSED

### DEMO

- Uses demonstration data.
- Mock payments only.
- Prominent non-production banner.

### INTERNAL_PILOT

- Restricted invited users.
- Configurable payment restrictions.
- Explicit pilot disclosure.

### APPLICATION_ONLY

- Users can register interest and submit applications.
- No money acceptance.
- Admin can process records manually outside the platform.

### REGULATED_CROWDFUNDING

Can be activated only when authorised staff record:

- regulatory basis;
- approval or registration reference;
- authorised intermediary if applicable;
- custodian or trust-account arrangement;
- payment provider;
- effective date;
- expiry or renewal date;
- approved legal documents;
- approving officers;
- evidence files.

### PAUSED

- No new contributions.
- Existing investors retain access.
- Admin can manage refunds, updates, and obligations.

Seed local development in DEMO mode.

## 18.2 Investor-protection controls

Support configurable:

- retail contribution limits;
- suitability;
- cooling-off or cancellation period;
- campaign funding threshold;
- disclosure period;
- material-change consent;
- complaint deadlines;
- trust-account handling;
- reports;
- record retention;
- risk warnings.

Do not invent final legal values. Make them explicit configuration with safe defaults and approval history.

---

# 19. NOTIFICATIONS AND COMMUNICATION

## 19.1 Channels

- in-app;
- email;
- SMS adapter;
- optional WhatsApp adapter;
- push notification adapter.

Use local Mailpit and mock SMS in development.

## 19.2 Events

Notify appropriately for:

- account verification;
- KYC status;
- campaign opening;
- contribution pending;
- payment settled;
- payment evidence issue;
- campaign funded;
- campaign failed;
- refund;
- milestone update;
- delay;
- incident disclosure;
- agreement change;
- harvest;
- reconciliation;
- payout;
- product collection;
- support reply;
- security event;
- bank-account change.

## 19.3 Notification centre

- read and unread;
- filters;
- deep links;
- preferences;
- mandatory-message rules;
- resend;
- delivery status;
- provider response;
- no secret leakage.

---

# 20. SUPPORT, COMPLAINTS, AND DISPUTES

Build:

- help centre;
- support tickets;
- complaints;
- payment disputes;
- payout disputes;
- campaign complaints;
- KYC appeal;
- product-fulfilment complaint;
- attachment upload;
- assignment;
- priority;
- SLA;
- internal notes;
- customer-visible replies;
- escalation;
- resolution;
- satisfaction rating;
- audit history.

Sensitive finance or compliance tickets must be access-restricted.

---

# 21. REPORTING AND EXPORTS

Provide role-controlled reports:

## Investor

- portfolio;
- transactions;
- statement;
- campaign allocation;
- payout;
- product allocation.

## Farm operations

- farm register;
- plot register;
- task completion;
- field logs;
- input use;
- labour;
- equipment;
- incidents;
- progress;
- yield;
- harvest;
- inventory;
- variance.

## Crowdfunding

- campaign funding;
- contribution register;
- pending payments;
- investor concentration;
- failed campaigns;
- refunds;
- funding velocity.

## Finance

- ledger;
- trial balance;
- campaign account;
- budget variance;
- expenses;
- bank reconciliation;
- sales;
- distribution schedule;
- payout status;
- suspense items.

## Compliance

- KYC status;
- suitability;
- disclosure acknowledgements;
- investor limits;
- overrides;
- complaints;
- regulatory evidence;
- suspicious activity case placeholder.

## Governance

- approvals;
- role changes;
- audit events;
- security events;
- exceptions;
- data exports.

Exports:

- CSV;
- XLSX where practical;
- professional PDF;
- asynchronous generation for large reports;
- expiry-controlled secure download;
- audit log.

---

# 22. SEARCH, FILTERING, AND TABLE QUALITY

Create reusable server-side data table components with:

- search;
- filter;
- sort;
- pagination;
- column visibility;
- saved views;
- date range;
- status chips;
- CSV export;
- bulk action only where safe;
- accessible row actions;
- loading and empty states.

Never load an unbounded dataset into the browser.

---

# 23. DATA MODEL

Design a normalised schema containing at least these aggregates and entities.

## Identity and access

- User
- UserProfile
- Organisation
- OrganisationRepresentative
- Role
- Permission
- UserRole
- Session
- MfaMethod
- BackupCode
- LoginEvent
- TrustedDevice
- Invitation

## Investor and compliance

- Investor
- InvestorBankAccount
- NextOfKin
- IdentityDocument
- KycCase
- KycCheck
- ScreeningCase
- SuitabilityAssessment
- RiskAcknowledgement
- PrivacyConsent
- InvestorLimit
- ComplianceOverride
- DataSubjectRequest

## Farms and operations

- Farm
- Plot
- FarmBoundary
- FarmDocument
- StaffAssignment
- ProductionCycle
- AgronomyPlan
- Milestone
- Task
- TaskDependency
- FieldLog
- FieldMedia
- ProgressUpdate
- Incident
- RiskRegisterItem
- WeatherObservation

## Campaigns

- Campaign
- CampaignVersion
- CampaignBudget
- CampaignBudgetLine
- CampaignApproval
- CampaignDocument
- CampaignMedia
- CampaignFAQ
- CampaignReturnPolicy
- CampaignDisclosure
- CampaignUpdateSubscription

## Contributions and payments

- ContributionReservation
- Contribution
- ContributionUnit
- PaymentIntent
- PaymentTransaction
- PaymentEvidence
- PaymentWebhookEvent
- Refund
- ChargebackOrDispute
- IdempotencyRecord

## Documents

- DocumentTemplate
- DocumentTemplateVersion
- GeneratedDocument
- SignatureRequest
- Signature
- VerificationCode

## Inputs and procurement

- Item
- Supplier
- Warehouse
- StockLot
- StockBalance
- InventoryTransaction
- Equipment
- EquipmentAssignment
- MaintenanceRecord
- PurchaseRequest
- Quotation
- PurchaseOrder
- GoodsReceipt
- SupplierInvoice

## Harvest and sales

- HarvestBatch
- QualityInspection
- ProcessingBatch
- Buyer
- OfftakeContract
- Sale
- SaleLine
- Dispatch
- DeliveryEvidence
- CustomerInvoice
- CustomerPayment

## Finance

- LedgerAccount
- JournalEntry
- JournalLine
- BudgetCommitment
- ExpenseRequest
- Expense
- Advance
- BankStatementImport
- BankStatementLine
- ReconciliationMatch
- ReturnCalculation
- ReturnCalculationLine
- DistributionBatch
- DistributionLine
- Payout
- ProductSettlement

## Communications and governance

- Notification
- NotificationDelivery
- SupportTicket
- SupportMessage
- Complaint
- AuditEvent
- ApprovalRequest
- ApprovalDecision
- FeatureFlag
- SystemSetting
- RegulatoryApproval
- OutboxEvent
- BackgroundJobRecord

Create indexes, unique constraints, foreign keys, check constraints, and retention policies deliberately.

Create an ERD in Mermaid in `docs/ERD.md`.

---

# 24. API AND DOMAIN CONTRACTS

Use a documented API approach.

Requirements:

- typed request and response validation;
- OpenAPI documentation if using REST;
- consistent error envelope;
- request IDs;
- pagination;
- idempotency;
- authentication;
- authorisation;
- audit hooks;
- transaction boundaries;
- rate limits;
- file-upload initiation and completion;
- webhook endpoints;
- health endpoints;
- readiness endpoints;
- metrics endpoint protected in production.

Create `docs/API.md`.

Critical domain actions must be explicit commands rather than generic CRUD, for example:

- submitKycCase;
- verifyKycCase;
- createCampaignDraft;
- submitCampaignForReview;
- approveCampaignStage;
- publishCampaign;
- reserveContribution;
- initiatePayment;
- verifyManualPayment;
- settleContribution;
- failCampaign;
- initiateRefunds;
- startProduction;
- submitFieldLog;
- approveProgressUpdate;
- postInventoryMovement;
- recordHarvest;
- reconcileSale;
- calculateReturns;
- approveDistribution;
- executePayoutBatch;
- reverseJournalEntry.

---

# 25. SEED DATA AND DEMONSTRATION ACCOUNTS

Create safe realistic seed data.

## 25.1 Demonstration campaigns

At least:

1. One-hectare maize campaign:
   - target NGN 1,000,000;
   - cost per hectare NGN 1,000,000;
   - minimum contribution NGN 5,000;
   - unit size NGN 10,000;
   - ALL_OR_NOTHING;
   - PROFIT_SHARE 70:30;
   - partly funded.

2. Five-hectare soybean campaign:
   - target derived from budget;
   - open campaign;
   - multiple contributors.

3. Broiler poultry campaign:
   - production-capacity model rather than hectares;
   - fully funded;
   - production active;
   - approved updates.

4. Completed groundnut campaign:
   - realistic harvest;
   - sale;
   - costs;
   - return calculation;
   - distributions;
   - clear demonstration label.

5. Delayed fish campaign:
   - incident;
   - investor communication;
   - revised milestone.

Use only fictional investors, farms, accounts, transaction references, photographs/placeholders, and financial data.

## 25.2 Demo accounts

Create documented local-only accounts for:

- investor;
- farm manager;
- field officer;
- supervisor;
- operations;
- finance;
- compliance;
- support;
- auditor;
- executive;
- admin;
- super admin.

Never create known demo passwords in production. Seed only in development and test.

---

# 26. TESTING REQUIREMENTS

## 26.1 Unit tests

Test:

- money arithmetic;
- 70:30 profit allocation;
- proportional investor allocation;
- rounding;
- loss scenarios;
- target-return feature flag;
- product settlement;
- campaign state transitions;
- contribution limits;
- reservation expiry;
- permissions;
- inventory;
- budget variance;
- ledger balancing;
- document hashes;
- audit chaining.

## 26.2 Integration tests

Test:

- registration;
- KYC;
- campaign approval;
- campaign publication;
- contribution reservation;
- mock payment webhook;
- manual payment verification;
- contribution settlement;
- campaign funding;
- failed-campaign refund;
- field log;
- update approval;
- inventory movement;
- expense approval;
- harvest;
- sale;
- reconciliation;
- return calculation;
- payout approval;
- ledger postings;
- report generation.

## 26.3 End-to-end tests

Create Playwright scenarios.

### Scenario A - successful crowdfunding

1. Admin creates a one-hectare maize campaign with a NGN 1,000,000 target.
2. Required reviewers approve it.
3. Campaign is published.
4. Investor A completes KYC and contributes NGN 100,000.
5. Investor B contributes NGN 250,000.
6. Additional seeded investors complete the target.
7. Mock payments settle.
8. Campaign becomes funded without oversubscription.
9. Documents are generated.
10. Production starts.
11. Farm manager submits offline-capable updates.
12. Supervisor approves an update.
13. Investors see the update.
14. Operations records harvest.
15. Finance records and reconciles sale.
16. Finance calculates realised profit.
17. The 30% investor profit pool is allocated proportionally.
18. Maker-checker approves distribution.
19. Payouts settle.
20. Investor statements match the ledger.

### Scenario B - failed campaign

1. Campaign misses threshold.
2. It closes as funding failed.
3. Refund batch is generated.
4. Refunds settle.
5. Investor sees status and refund document.
6. Ledger balances.

### Scenario C - delayed campaign

1. Farm manager reports a severe incident.
2. Operations marks the campaign delayed through approval.
3. Investors are notified.
4. Timeline and risk record update.
5. Existing evidence remains unchanged.

### Scenario D - security and permissions

- Farm manager cannot verify payments.
- Finance officer cannot publish a farm update.
- Customer support cannot see full identity numbers.
- Auditor cannot modify data.
- Initiator cannot final-approve own payout.
- Unauthenticated user cannot access private files.
- Cross-investor access is denied.

### Scenario E - concurrency

- Simulate many users funding the final remaining campaign amount.
- Prove settled plus active reservations cannot exceed the target.
- Prove duplicate webhooks do not duplicate contributions or ledger entries.

## 26.4 Quality gates

The following commands must pass:

- install;
- format check;
- lint;
- typecheck;
- unit tests;
- integration tests;
- end-to-end tests;
- production build;
- migration test;
- seed test;
- dependency audit according to documented threshold;
- Docker health check.

---

# 27. LOCAL DEVELOPMENT AND DEPLOYMENT

## 27.1 Docker Compose

Provide services for:

- PostgreSQL;
- Redis;
- MinIO;
- Mailpit;
- web;
- worker.

Include health checks and persistent volumes.

## 27.2 Environment

Provide:

- `.env.example`;
- validation at startup;
- safe development defaults;
- no real secrets;
- separate variables for public and server-only values;
- clear provider-selection variables;
- demo-mode flag.

## 27.3 One-command workflow

Document commands such as:

```bash
pnpm install
docker compose up -d
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Also provide a convenience script such as:

```bash
pnpm setup:local
```

It must:

- verify prerequisites;
- create local env from example if absent;
- start dependencies;
- wait for health;
- migrate;
- seed;
- display local URLs and demo accounts.

## 27.4 Production deployment

Provide:

- production Dockerfile;
- worker Dockerfile;
- reverse-proxy guidance;
- TLS requirement;
- managed PostgreSQL guidance;
- Redis guidance;
- object-storage guidance;
- migration procedure;
- backup;
- restore;
- rollback;
- secrets;
- logging;
- monitoring;
- health checks;
- horizontal-scaling notes;
- scheduled-job strategy;
- incident-response runbook.

Do not claim deployment is production-authorised merely because it builds.

---

# 28. CI/CD

Create GitHub Actions for:

- install;
- cache;
- lint;
- typecheck;
- tests;
- production build;
- migration verification;
- Playwright;
- dependency audit;
- secret scanning;
- container build.

Protect production deployment with environment approval.

Create:

- pull-request template;
- issue templates;
- code owners placeholder;
- security policy;
- contribution guide;
- release checklist.

---

# 29. OBSERVABILITY

Implement:

- structured JSON logs in production;
- request IDs;
- user-safe error pages;
- error-reporting adapter;
- metrics for web, worker, queue, payment, KYC, documents, and database;
- health and readiness endpoints;
- background-job dashboard protected by strong permissions;
- audit trail for job retries;
- alerting guidance.

Never log passwords, tokens, full bank account numbers, full identity numbers, private documents, or payment-provider secrets.

---

# 30. DOCUMENTATION

Create:

- `README.md`;
- `AGENTS.md`;
- `docs/PRODUCT.md`;
- `docs/ARCHITECTURE.md`;
- `docs/ERD.md`;
- `docs/API.md`;
- `docs/PERMISSIONS.md`;
- `docs/FINANCIAL_MODEL.md`;
- `docs/RETURN_CALCULATIONS.md`;
- `docs/CAMPAIGN_LIFECYCLE.md`;
- `docs/FARM_OPERATIONS.md`;
- `docs/SECURITY.md`;
- `docs/PRIVACY.md`;
- `docs/COMPLIANCE_GATE.md`;
- `docs/TESTING.md`;
- `docs/DEPLOYMENT.md`;
- `docs/BACKUP_AND_RESTORE.md`;
- `docs/INCIDENT_RESPONSE.md`;
- `docs/ADMIN_GUIDE.md`;
- `docs/FARM_MANAGER_GUIDE.md`;
- `docs/INVESTOR_GUIDE.md`;
- `docs/PROVIDER_INTEGRATIONS.md`;
- `docs/GO_LIVE_CHECKLIST.md`;
- `docs/KNOWN_LIMITATIONS.md`;
- `CHANGELOG.md`.

The README must contain exact local start instructions, URLs, demo users, test commands, screenshots or screenshot-generation instructions, and troubleshooting.

---

# 31. CODE QUALITY RULES

- Strict TypeScript.
- No `any` without a documented exceptional reason.
- No business logic in page components.
- No money calculations in the client.
- No permission logic only in the client.
- No raw SQL string concatenation.
- No silent catches.
- No generic “Something went wrong” without a traceable request ID.
- No unbounded database queries.
- No N+1 query patterns in main dashboards.
- No destructive mutation of immutable records.
- No hardcoded bank account.
- No hardcoded production credentials.
- No real personal data in seed data.
- No fake success toast before server confirmation.
- No critical route without tests.
- No placeholder charts.
- No “coming soon” for required scope.
- No duplicate implementations of the return formula.
- No use of binary floating point for financial values.
- No hidden change to signed campaign terms.
- No investor access to another investor’s data.
- No admin bypass without recorded audit and reason.

---

# 32. IMPLEMENTATION SEQUENCE FOR CODEX

Follow this sequence, but continue autonomously and repair failures.

## Phase 1 - Repository and environment

- Inspect existing files.
- Create a concise implementation plan.
- Create or update `AGENTS.md`.
- Configure pnpm workspace.
- Configure apps and packages.
- Configure Docker Compose.
- Configure lint, format, typecheck, test, and CI.
- Validate the empty skeleton builds.

## Phase 2 - Database and identity

- Implement schema.
- Migrations.
- Seed data.
- Authentication.
- MFA.
- Roles and permissions.
- Audit framework.
- Tests.

## Phase 3 - Campaign crowdfunding vertical slice

- Public campaign catalogue.
- Campaign detail.
- Investor onboarding.
- KYC mock.
- Suitability.
- Contribution reservation.
- Mock payment.
- Settlement.
- Progress.
- Documents.
- Portfolio.
- Ledger.
- E2E test.

Do not proceed while this vertical slice is broken.

## Phase 4 - Campaign administration

- Campaign wizard.
- Budgets.
- approvals;
- publication;
- versioning;
- compliance gate.

## Phase 5 - Farm operations

- Farms;
- plots;
- cycles;
- tasks;
- field logs;
- offline PWA;
- updates;
- incidents;
- inventory;
- equipment;
- procurement.

## Phase 6 - Harvest and finance

- harvest;
- storage;
- sales;
- reconciliation;
- expenses;
- ledger;
- return calculation;
- distributions;
- payouts;
- reports.

## Phase 7 - Support, CMS, dashboards, reports

- support;
- complaints;
- content;
- executive;
- audit;
- exports;
- notifications.

## Phase 8 - Hardening

- security review;
- accessibility;
- performance;
- concurrency;
- file security;
- backup and restore;
- observability;
- CI;
- deployment docs;
- acceptance tests.

---

# 33. FINAL VERIFICATION

Before claiming completion:

1. Start from a clean environment.
2. Run local setup.
3. Run migrations.
4. Run seed.
5. Open every required role.
6. Execute the complete crowdfunding scenario.
7. Execute failed-campaign refunds.
8. Execute a farm update.
9. Execute harvest, sale, return, and payout.
10. Confirm all ledger entries balance.
11. Confirm statements reconcile.
12. Confirm permission tests.
13. Confirm private file access.
14. Confirm responsive layouts.
15. Confirm offline farm-manager workflow.
16. Run accessibility checks.
17. Run all tests.
18. Run the production build.
19. Start production containers.
20. Fix every blocker.

Create `docs/FINAL_VERIFICATION.md` containing:

- commands run;
- results;
- local URLs;
- demo credentials;
- passed scenarios;
- known non-blocking limitations;
- external services still using adapters;
- explicit go-live blockers.

---

# 34. DEFINITION OF DONE

The project is done only when:

- an investor can register, verify identity, browse a live campaign, contribute a fractional amount, pay through the mock or manual flow, receive documents, track farm progress, and receive a reconciled payout;
- many investors can jointly fund the NGN 1,000,000 cost of a hectare;
- campaign overfunding is impossible under concurrent attempts;
- a farm manager can manage and update a crowdfunded farm, including offline records;
- a supervisor can verify field evidence;
- administrators can manage users, campaigns, farms, investors, staff, documents, settings, and approvals;
- finance can reconcile money, expenses, sales, investor returns, and payouts through a balanced ledger;
- compliance can control KYC, disclosures, limits, operating mode, and approvals;
- executives can view reliable summaries;
- auditors can trace every significant action without modifying data;
- the entire platform works locally using only the included development services;
- all required tests and builds pass;
- documentation is sufficient for another engineer to run and operate the system.

Do not return only a plan. Build the repository, run it, test it, and report exact results.

---

# 35. IMPORTANT BUSINESS ASSUMPTIONS TO DISPLAY IN THE APP

Until ADIFAL replaces them with approved values, use these clearly labelled configurable assumptions in demonstration mode:

- reference cultivation cost: NGN 1,000,000 per hectare;
- campaign minimum contribution: NGN 5,000;
- optional unit size: NGN 10,000;
- investor share of positive realised net profit: 30%;
- ADIFAL share of positive realised net profit: 70%;
- funding mode: all-or-nothing;
- return type: profit share;
- currency: NGN;
- timezone: Africa/Lagos;
- no guaranteed return;
- no live public-money acceptance;
- mock payments;
- fictional farms and investors.

Make every assumption configurable, versioned, approval-controlled, and visible in campaign documents.

---

# 36. SOURCE FORM FIELDS TO RETAIN WITHOUT LETTING THEM DEFINE THE PLATFORM

Use the attached AGROVEST form only to ensure that the application supports:

- investor or company name;
- address;
- city, state, and country;
- nationality;
- telephone;
- email;
- identification type and number;
- tax ID;
- next of kin;
- agricultural sector selection;
- short-term and long-term classifications;
- maize;
- sorghum;
- soybean;
- beans;
- groundnut;
- broilers;
- fish, including fresh or smoked where relevant;
- avocado;
- grass or fodder;
- dates;
- palm trees;
- coconut;
- grapes, subject to ADIFAL confirmation of the source wording;
- strawberry;
- layer poultry;
- greenhouse;
- return choice of cash or product;
- payment evidence;
- declaration;
- investor consent;
- authorised ADIFAL countersignature.

Do not carry forward the form’s NGN 1,000,000 or NGN 10,000,000 investor minimums. In the new system, NGN 1,000,000 is the reference cost of cultivating one hectare, not the amount every investor must personally contribute.

---

# 37. RESPONSE REQUIRED FROM CODEX

At the end of the implementation, report:

1. What was built.
2. Repository structure.
3. Exact startup commands.
4. Local URLs.
5. Demo accounts.
6. External-service adapters.
7. Test results.
8. Build result.
9. Database migration result.
10. Acceptance scenarios completed.
11. Security controls.
12. Remaining go-live approvals or integrations.
13. Any honest limitations.

Do not claim a test passed unless it was actually run. Do not claim a service integration works live when it is using a mock.
