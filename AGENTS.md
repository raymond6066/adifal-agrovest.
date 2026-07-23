# ADIFAL AGROVEST repository guide

## Product invariants

- This repository implements fractional agricultural crowdfunding. NGN 1,000,000 is a configurable reference cultivation cost for one hectare, never an investor minimum.
- Money is stored and calculated as integer minor units (`bigint`). Never use binary floating point for money.
- The default return policy is `PROFIT_SHARE`: 30% of positive realised net profit is allocated proportionally to eligible investors and 70% to ADIFAL.
- Returns are projections or realised outcomes, never guarantees.
- The default platform mode is `DEMO`, with fictional data and mock payments only.
- Financial journals, signed documents, payments, audit events, and compliance evidence are immutable. Corrections use reversals or replacement versions.
- High-risk actions use maker-checker separation. The initiator cannot final-approve the same action.
- Deny access by default and enforce permissions on the server.

## Repository practices

- Keep domain and financial logic in `packages/`, not in React components.
- Keep route handlers thin: validate input, authorise, call a command, return the standard envelope.
- Use Zod for boundary validation.
- Use parameterised Drizzle queries or `sql` templates; never concatenate SQL.
- Keep public location precision safe and mask bank and identity data.
- Add or update tests for every domain transition and permission change.
- Use the provider interfaces in `packages/providers`, `packages/storage`, and `packages/notifications`.
- Do not add live credentials, personal data, real bank accounts, protected insignia, or fabricated impact claims.

## Quality gates

Run:

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm test:integration
pnpm test:security
pnpm test:e2e
pnpm build
pnpm db:migrate:test
pnpm db:seed:test
```

Docker checks require Docker Desktop or Docker Engine:

```bash
docker compose config --quiet
docker compose up -d --wait
pnpm db:migrate
pnpm db:seed
```
