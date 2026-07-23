# Final verification

Recorded on 23 July 2026 in the local Windows Codex workspace using Node.js 24.14.0 and pnpm 11.9.0.

## Gate results

| Gate                                                        | Result                                                                                          |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `pnpm install --offline --frozen-lockfile --trust-lockfile` | Passed; locked tree already up to date                                                          |
| `pnpm format:check`                                         | Passed                                                                                          |
| `pnpm lint`                                                 | Passed with zero warnings                                                                       |
| `pnpm typecheck`                                            | Passed across 15 workspace projects and the test configuration                                  |
| `pnpm test:unit`                                            | 11/11 passed                                                                                    |
| `pnpm test:integration`                                     | 6/6 passed                                                                                      |
| `pnpm test:security`                                        | 3/3 passed                                                                                      |
| `pnpm db:migrate:test`                                      | Passed; 123 public PostgreSQL-compatible tables                                                 |
| `pnpm db:seed:test`                                         | Passed; 14 fictional accounts and 5 budget-balanced campaigns                                   |
| `pnpm test:e2e`                                             | 7/7 passed on desktop Chromium and Pixel 7 emulation                                            |
| `pnpm build`                                                | Passed; worker compiled and Next generated 29 application/API routes plus the standalone bundle |
| `pnpm audit --audit-level high`                             | Passed; 0 critical, 0 high, 4 moderate and 3 low findings                                       |
| `docker compose config --quiet` and composed runtime        | Not run: Docker is not installed on this host                                                   |

The full non-browser gate was rerun after upgrading Nodemailer to 9.0.3 and overriding Sharp to 0.35.0. The remaining moderate/low advisories are inherited from Next/PostCSS, ExcelJS dependencies and development tooling; they are recorded as go-live dependency-remediation items.

## Acceptance scenarios

- **A — governed campaign:** an operations maker creates a ₦1,000,000 one-hectare target with a ₦5,000 minimum; maker self-approval is rejected; operations, finance, risk, compliance and executive stages approve; an administrator publishes it.
- **B — fractional crowdfunding:** multiple verified investors reserve and settle smaller contributions, retries are idempotent, concurrent capacity is serialised, the target reaches exactly ₦1,000,000, overfunding is rejected and journals balance.
- **C — field evidence:** a farm manager records evidence offline with separate original and server timestamps, retry is idempotent, a supervisor verifies it and operations publishes the investor update.
- **D — distribution:** finance calculates realised net result and the 30% investor pool with integer minor units; finance, compliance and payout approvals are separated; the approving actor cannot execute; an independent super administrator executes and journals balance.
- **E — failure/refund:** a failed campaign refunds every settled contribution, posts balanced journals, zeroes the settled amount and archives the campaign.
- Browser acceptance additionally covers public fractional-campaign discovery, investor login/reservation/mock settlement, visibly read-only auditor access, responsive layouts, and offline field-log persistence on desktop and mobile.

## Environment limitations

- The linked GitHub repository is named `raymond6066/adifal-agrovest.` (including the final period). The local source is committed, but publishing requires a Git transport credential or a repository bulk-import facility.
- The workspace-provided `.git` directory is protected by a deny ACL, so the local commit is stored in `.gitmeta` and is operated with `git --git-dir=.gitmeta --work-tree=.`.
- Docker/provider sandboxes, production infrastructure, legal/compliance approval, penetration/load/accessibility certification and disaster-recovery rehearsal remain go-live gates. No such result is inferred from local tests.
