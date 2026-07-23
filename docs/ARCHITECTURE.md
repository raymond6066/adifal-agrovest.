# Architecture

The repository is a pnpm/TypeScript monorepo.

```mermaid
flowchart LR
  Browser["Next.js web / PWA"] --> API["Route handlers and command boundary"]
  API --> Domain["Domain workflows and permission checks"]
  API --> DB["PostgreSQL via Drizzle"]
  Domain --> Finance["Exact finance + ledger"]
  API --> Storage["Private MinIO / S3"]
  API --> Outbox["Transactional outbox"]
  Worker["BullMQ worker"] --> Redis["Redis"]
  Worker --> Outbox
  Worker --> Email["SMTP / Mailpit"]
  Worker --> Providers["Payment, KYC, SMS, malware, maps, monitoring"]
  DB --> Audit["Append-only hash-chained audit events"]
```

## Boundaries

- `apps/web`: Next.js App Router user interfaces, authenticated route handlers, health and PWA assets.
- `apps/worker`: Redis/BullMQ jobs for reservation expiry, notifications and asynchronous provider work.
- `packages/domain`: campaign states, workflow invariants, audit chaining and inventory controls.
- `packages/database`: Drizzle schema, repository, migrations and fictional seed.
- `packages/finance`: bigint minor-unit arithmetic, largest-remainder allocation, budget variance and journals.
- `packages/permissions`: deny-by-default role/permission matrix.
- `packages/providers`: replaceable external-service adapters.
- `packages/storage`, `notifications`, `documents`, `reports`: private objects, delivery, PDFs and exports.
- `packages/validation`, `config`, `ui`: shared input contracts, environment validation and accessible components.

## Request controls

Authentication is held in an HTTP-only signed session cookie. Mutating commands require authentication, same-origin requests, schema validation, server-side permission checks and idempotency where repeated delivery is possible. Significant actions append safe, hash-linked audit events with actor role, object, request ID, IP, user agent and timestamp.

## Data consistency

PostgreSQL is the source of truth in normal local/container operation. Contribution reservation uses a serializable transaction and row lock. Money is stored as bigint minor units. Journal posting rejects unbalanced entries. Mutable aggregate rows carry versions. Documents retain content hashes and verification codes; private objects are delivered through authorised handlers or time-limited signed URLs.

`DEMO_FIXTURE_MODE` supplies a process-local deterministic workflow store only to Playwright and isolated UI demonstrations; production configuration rejects it.
