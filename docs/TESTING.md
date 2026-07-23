# Testing

## Test layers

- Unit: exact money, deterministic allocation, profit/loss, target/product gates, balanced journals, lifecycle, inventory, audit chain and verifiable PDFs.
- Security: complete role matrix, auditor immutability, own-record scoping and finance/payout separation.
- Integration: five acceptance workflows—campaign governance, concurrent fractional funding, offline evidence, reconciliation/distribution and failed-campaign refunds.
- Database: migrations against ephemeral PGlite and seed integrity/fictional-account assertions.
- Browser: public catalogue, investor contribution, auditor read-only, mobile overflow and offline IndexedDB queue.
- Build: TypeScript packages and Next.js production compilation.

## Commands

```powershell
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm test:integration
pnpm test:security
pnpm db:migrate:test
pnpm db:seed:test
pnpm test:e2e
pnpm build
```

Tests deliberately use `DEMO_FIXTURE_MODE=true` for browser isolation. Database tests use an ephemeral in-process PostgreSQL-compatible engine and do not change a developer database. The integration suite instantiates a fresh workflow store for every scenario.

For release, also run dependency audit, container build/scan, smoke against the composed stack, backup-restore rehearsal, provider sandbox contract tests, accessibility scan, load/concurrency test and penetration test.
