# Contributing

Create a focused branch and keep unrelated work out of the change. Do not commit secrets, PII, live bank details or production provider payloads.

Before review:

```powershell
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm db:migrate:test
pnpm db:seed:test
pnpm build
```

Changes to money, ledger, permissions, campaign states, KYC, documents, schema or providers require tests and the corresponding documentation update. Migrations are forward-only and must have an operational rollback/restore plan. UI actions must be connected, authorised on the server, accessible by keyboard and honest about demonstration state.

Pull requests explain user impact, risks, test evidence, migration/provider/config changes and go-live implications.
