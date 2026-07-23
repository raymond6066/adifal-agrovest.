# Backup and restore

Production objectives must be approved from business-impact analysis. Initial proposed objectives: PostgreSQL RPO 15 minutes/RTO 2 hours; private documents RPO 24 hours/RTO 4 hours; Redis is reconstructable and not authoritative.

Back up PostgreSQL with encrypted daily snapshots and continuous WAL/PITR in a separate account/region. Enable versioning and lifecycle on private object storage. Store migration artifacts, environment-independent configuration, document hashes and restore runbooks outside the primary environment.

Quarterly restore rehearsal:

1. Create an isolated recovery network and new credentials.
2. Restore database to a stated timestamp.
3. Restore/version-map private objects without public access.
4. Run migrations only if the restored application version requires them.
5. Validate row counts, foreign keys, audit chains, journal balance, contribution totals and sampled document hashes.
6. Start web/worker with outbound providers disabled; run smoke and acceptance reads.
7. Record achieved RPO/RTO, evidence and corrective actions; destroy recovery data securely.

Do not treat Redis, application logs or a storage bucket alone as a backup.
