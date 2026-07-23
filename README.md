# ADIFAL AGROVEST

ADIFAL AGROVEST is a full-stack agricultural crowdfunding and farm-operations platform. It lets many verified investors fund a campaign in small fractions, follows the resulting farm cycle through evidence and approvals, and reconciles contributions, allowable costs, sales, investor returns, refunds, and payouts through balanced journals.

The demonstration uses **₦1,000,000 as the reference cost of cultivating one hectare**, never as an investor minimum. The seeded maize campaign accepts contributions from ₦5,000 with ₦10,000 units.

## Included

- Public campaign catalogue, search, risk education, completed outcomes, disclosures, document verification, support and legal content
- Investor registration, KYC, suitability gating, fractional reservation, mock settlement, portfolio, notifications and downloadable PDF documents
- Farm-manager and field-officer offline field logs with IndexedDB queueing, idempotent synchronisation and original/server timestamps
- Supervisor verification; operations publication, incident, harvest and sale workflows
- Finance reconciliation, exact minor-unit arithmetic, immutable double-entry journals, proportional profit/loss calculations, distribution and refund batches
- Compliance queues, campaign approvals, maker-checker controls, audit chain, executive reporting and read-only auditor access
- Administrator campaign creation, multi-stage approval, publication, platform controls and announcements
- PostgreSQL/Drizzle schema and migrations, Redis/BullMQ worker, MinIO private storage, Mailpit, Docker Compose and health checks
- Unit, integration, security, migration, seed and Playwright tests

## Local startup

Requirements: Node.js 22+, pnpm 10+, and Docker Desktop with Compose.

```powershell
Copy-Item .env.example .env
pnpm install --frozen-lockfile
docker compose up -d postgres redis minio minio-init mailpit
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Run the worker separately:

```powershell
pnpm dev:worker
```

Or run the entire stack:

```powershell
Copy-Item .env.example .env
docker compose up --build
```

Local services:

- Application: <http://localhost:3000>
- Health: <http://localhost:3000/api/health>
- Readiness: <http://localhost:3000/api/readiness>
- OpenAPI: <http://localhost:3000/api/openapi>
- Mailpit: <http://localhost:8025>
- MinIO console: <http://localhost:9001>
- PostgreSQL: `localhost:5432`
- Redis: `localhost:6379`

## Demonstration accounts

Every account uses `AgrovestDemo!2026`.

| Workflow                                          | Email                            |
| ------------------------------------------------- | -------------------------------- |
| Investor                                          | `investor@agrovest.local`        |
| Farm manager                                      | `farm.manager@agrovest.local`    |
| Field officer                                     | `field.officer@agrovest.local`   |
| Farm supervisor                                   | `supervisor@agrovest.local`      |
| Operations manager                                | `operations@agrovest.local`      |
| Finance manager                                   | `finance@agrovest.local`         |
| Finance officer                                   | `finance.officer@agrovest.local` |
| Payout approver                                   | `payout.approver@agrovest.local` |
| Compliance manager                                | `compliance@agrovest.local`      |
| Customer support                                  | `support@agrovest.local`         |
| Internal auditor                                  | `auditor@agrovest.local`         |
| Executive viewer                                  | `executive@agrovest.local`       |
| Administrator                                     | `admin@agrovest.local`           |
| Super administrator / independent payout executor | `superadmin@agrovest.local`      |

All seeded people, organisations, farms, transactions and provider results are fictional.

## Verification

```powershell
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm db:migrate:test
pnpm db:seed:test
pnpm exec playwright install chromium
pnpm test:e2e
pnpm build
pnpm audit:dependencies
```

`pnpm verify` runs every non-browser gate plus the production build. See [docs/TESTING.md](docs/TESTING.md) for scope and [docs/FINAL_VERIFICATION.md](docs/FINAL_VERIFICATION.md) for the latest recorded result.

## Safety and operating modes

The default platform mode is `DEMO`; payments and identity checks are local adapters and every financial document is visibly marked as demonstration. `DEMO_FIXTURE_MODE=true` is only for isolated browser tests and is rejected in production. Moving to a money-accepting mode is an operational and compliance decision, not an environment-variable-only deployment: follow [docs/COMPLIANCE_GATE.md](docs/COMPLIANCE_GATE.md) and [docs/GO_LIVE_CHECKLIST.md](docs/GO_LIVE_CHECKLIST.md).

No live bank account from the supporting AGROVEST form is embedded in source or seed data.

## Documentation

- [Product and workflows](docs/PRODUCT.md)
- [Architecture](docs/ARCHITECTURE.md) and [ERD](docs/ERD.md)
- [API](docs/API.md), [permissions](docs/PERMISSIONS.md), [campaign lifecycle](docs/CAMPAIGN_LIFECYCLE.md)
- [Financial model](docs/FINANCIAL_MODEL.md) and [return calculations](docs/RETURN_CALCULATIONS.md)
- [Security](docs/SECURITY.md), [privacy](docs/PRIVACY.md), [incident response](docs/INCIDENT_RESPONSE.md)
- [Deployment](docs/DEPLOYMENT.md), [backup/restore](docs/BACKUP_AND_RESTORE.md), [provider adapters](docs/PROVIDER_INTEGRATIONS.md)
- [Operator guides](docs/ADMIN_GUIDE.md), [farm guide](docs/FARM_MANAGER_GUIDE.md), [investor guide](docs/INVESTOR_GUIDE.md)
- [Known limitations](docs/KNOWN_LIMITATIONS.md) and [go-live checklist](docs/GO_LIVE_CHECKLIST.md)

## License

Private, unlicensed project. Do not deploy, market, or accept public funds without ADIFAL authorisation and the documented legal, regulatory, security, infrastructure and provider approvals.
