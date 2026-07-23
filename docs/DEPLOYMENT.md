# Deployment

## Local Compose

```powershell
Copy-Item .env.example .env
docker compose up -d postgres redis minio minio-init mailpit
pnpm db:migrate
pnpm db:seed
docker compose up --build web worker
```

The web container runs as a non-root user using the Next.js standalone output. The worker is separately deployable. Database migration is an explicit release step and must complete before traffic is shifted.

## Production topology

Use managed PostgreSQL with PITR, managed Redis, private S3-compatible storage with KMS encryption/versioning, an ingress/load balancer with TLS/WAF, at least two web replicas, separately scaled workers, managed mail/SMS/payment/KYC services, secret manager, central logs/metrics/traces and an immutable artifact registry.

Release order:

1. Approve change, schema compatibility and rollback.
2. Snapshot/verify backup; run expand-only migration.
3. Deploy worker compatible with old/new schema.
4. Deploy web canary; run health/readiness and smoke.
5. Shift traffic while monitoring errors, latency, queue depth and reconciliation.
6. Complete any contract migration only after rollback window.
7. Record artifact digest, migration and approvers.

Never seed demonstration users in production. Set unique credentials, disable fixture mode, configure an authorised platform mode and execute the compliance gate.
