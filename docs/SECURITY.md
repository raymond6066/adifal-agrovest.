# Security

## Implemented controls

- Validated environment and production rejection of fixture mode/default auth secret
- HTTP-only, signed session cookie with role and investor scope
- Same-origin mutation protection, structured validation and safe error responses
- Deny-by-default permissions and row/resource ownership checks
- Maker-checker across campaign, field evidence, distribution and payout workflows
- Serializable contribution capacity control and idempotency for repeated provider/offline events
- Private object storage and authorised/signed download handling
- Password hashing, MFA/backup-code workflow, session revocation audit and notification preferences
- Masked identity evidence; no real supporting-form bank account in configuration or seed
- Signed provider webhooks with timing-safe comparison
- Append-only hash-chained audit trail and immutable journal corrections
- Upload size/type policy and malware-scanner adapter
- Security headers, content policy, health/readiness separation and protected metrics

## Production requirements

Use a managed secret store, KMS-backed field encryption, TLS/HSTS at the edge, WAF/rate limiting/bot service, real MFA delivery and recovery, SIEM/alerting, managed malware scanning, dependency/container/SAST/DAST pipelines, quarterly access review and independent penetration test. Rotate any secret ever used outside a developer workstation.

Report vulnerabilities privately according to `SECURITY.md` at the repository root. Do not include PII, credentials or live provider payloads in an issue.
