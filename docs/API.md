# API

The runtime OpenAPI description is at `/api/openapi`.

## Public reads

- `GET /api/health` — process liveness
- `GET /api/readiness` — dependency/config readiness
- `GET /api/campaigns` — safe campaign catalogue
- `GET /api/verify?code=...` — privacy-preserving document verification
- `GET /api/openapi` — machine-readable route description

## Authentication

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`

Sessions use an HTTP-only cookie. Mutations reject cross-origin browser requests.

## Commands

`POST /api/commands/{command}` accepts JSON and returns `{ data }` or `{ error: { code, message, requestId } }`.

Commands include campaign creation/approval/publication/production start, KYC submission/review, contribution reservation/settlement, field-log submission/verification/publication, incident and harvest recording, sale reconciliation, return calculation, distribution approval, payout execution, failed-campaign refund, support, announcements and security preferences.

Repeated reservation, payment and offline-field requests carry idempotency identifiers. Provider webhooks are authenticated separately:

- `POST /api/webhooks/mock-payment`

## Files, reports and documents

- `GET /api/documents/{contributionId}?type=RECEIPT|CERTIFICATE|AGREEMENT|STATEMENT|PAYOUT_ADVICE`
- `GET /api/reports/{report}?format=csv|xlsx|pdf`
- `GET /api/files/{key}` — authenticated private object delivery

Authorisation is evaluated server-side for each resource. Verification responses do not expose identity numbers, bank details, email addresses or private storage keys.
