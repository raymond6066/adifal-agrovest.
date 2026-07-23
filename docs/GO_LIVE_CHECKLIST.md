# Go-live checklist

All items require named evidence and approval; code completion alone is insufficient.

## Legal, compliance and governance

- [ ] Written Nigerian legal/regulatory opinion and required licences/registered intermediary structure
- [ ] Client-money safeguarding/trust/escrow and reconciliation model
- [ ] Approved investor agreements, risk disclosures, advertising rules, cancellation/refund, complaints/ADR and tax treatment
- [ ] KYC/AML/sanctions/PEP rules, investor categories/limits and suspicious-activity process
- [ ] DPIA, privacy notice, consent/lawful basis, processor agreements, transfer and retention schedule
- [ ] Approved insurance wording and prohibition on unsupported guarantees/endorsement
- [ ] Named product, compliance, finance, security, operations and incident owners

## Providers and finance

- [ ] Production payment/KYC/email/SMS/storage/monitoring contracts and credentials in secret manager
- [ ] Webhook allowlisting, replay/idempotency and sandbox failure/refund/payout tests
- [ ] Bank/provider/trust cash reconciliation, suspense, settlement calendar and maker-checker procedures
- [ ] Accounting policy, chart, allowable-cost rules, tax/withholding and independent sample review
- [ ] Production agreement/document templates, signing authority and verification domain

## Security and reliability

- [ ] Independent threat model, penetration test and remediation
- [ ] MFA/recovery, least-privilege review, emergency access and quarterly access certification
- [ ] TLS/WAF/rate/bot protection, secret rotation, KMS field/storage encryption and managed malware scanning
- [ ] SAST/dependency/container/DAST gates and signed immutable artifacts
- [ ] Central logs/metrics/traces/SIEM with PII scrubbing and alert exercises
- [ ] Capacity/concurrency/load tests and provider outage/queue-replay exercises
- [ ] PostgreSQL PITR, object versioning and successful restore rehearsal meeting approved RPO/RTO
- [ ] Incident, privacy breach, financial discrepancy and disaster-recovery tabletop

## Release

- [ ] No demonstration users/data in production and `DEMO_FIXTURE_MODE=false`
- [ ] Unique production secrets and explicit authorised `PLATFORM_MODE`
- [ ] Migration/rollback reviewed against production-sized copy
- [ ] Accessibility, mobile/offline, browser and Nigerian network-condition checks
- [ ] Canary smoke, financial reconciliation sample and signed go/no-go record
- [ ] Support staffing, escalation, status communication and post-launch monitoring window
