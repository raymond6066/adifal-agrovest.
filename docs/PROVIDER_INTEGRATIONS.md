# External-service adapters

All provider choices are explicit configuration. Missing production credentials disable the adapter; source does not silently fall back to a live payment path.

| Capability       | Local/demo                | Production-ready adapter boundary                 | Required before activation                                                                                                       |
| ---------------- | ------------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Payments         | Signed mock payment       | Paystack, Flutterwave, configured manual transfer | Commercial account, secret/webhook keys, allowlisted callback, refund/payout design, sandbox contracts, reconciliation ownership |
| Identity/KYC     | Deterministic mock KYC    | External identity HTTP adapter                    | Approved vendor/DPA, endpoint/key, sanctions/PEP rules, evidence retention, manual review and failure mapping                    |
| Email            | SMTP to Mailpit or mock   | Any authenticated SMTP provider                   | Domain verification, SPF/DKIM/DMARC, templates, bounce/complaint webhook                                                         |
| SMS              | Mock                      | Termii/Twilio provider slot                       | Sender approval, keys, consent/opt-out and delivery receipts                                                                     |
| Storage          | Local or private MinIO    | S3-compatible private bucket                      | KMS, lifecycle/versioning, CORS, malware scanner, backup/restore and access logging                                              |
| Maps             | Safe local area label     | Mapbox/Google slot                                | Key restrictions, privacy approval, safe-coordinate policy                                                                       |
| Malware          | EICAR-aware mock scanner  | Managed scanner/ClamAV service                    | Quarantine, timeout/failure policy, signature update and alerting                                                                |
| Monitoring       | Structured console        | Sentry or OpenTelemetry slot                      | DSN/exporter, PII scrubbing, alerts, dashboards, retention                                                                       |
| Bot/rate control | Local IP-presence adapter | WAF/Turnstile/reCAPTCHA slot                      | Site/secret keys, accessibility/privacy review and server verification                                                           |

## Webhook contract

Read the raw body, verify provider signature with timing-safe comparison, persist a unique provider-event ID, return success on a previously processed event, and perform state transition plus ledger/outbox work transactionally. Re-query the provider when required; never trust browser redirect status.

## Manual transfer

No account from the supporting PDF is embedded. An authorised administrator must configure an approved account through a secret/configuration channel. The UI exposes only a masked number, unique reference and expiry. Finance independently verifies evidence and bank receipt before settlement.
