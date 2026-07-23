# Roles and permissions

Permissions are enforced in `packages/permissions/src/index.ts`; navigation visibility is not treated as authorisation.

| Role group                             | Principal capabilities                                                            | Explicit separation                               |
| -------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------- |
| Guest                                  | Public campaign and education reads                                               | No authenticated records or mutations             |
| Investor / organisation representative | Own KYC, suitability, contributions, reports and support                          | Cannot read other investors or operate finance    |
| Field officer                          | Field logs, own incident evidence                                                 | Cannot verify own evidence or publish             |
| Farm manager                           | Field plus farm, inventory, procurement and harvest                               | Cannot publish investor updates                   |
| Farm supervisor                        | Verify field logs and manage incidents                                            | Cannot verify own submission                      |
| Operations                             | Campaign draft/review, farm operations, evidence publication and sales operations | Campaign creator cannot approve it                |
| Finance officer                        | Payment, ledger, reconciliation, calculation and distribution preparation         | Cannot approve a prepared distribution            |
| Finance manager                        | Finance approval and distribution approval                                        | Cannot execute a batch they approved              |
| Payout approver                        | Final distribution approval or payout execution                                   | Same actor cannot approve and execute a batch     |
| KYC/compliance                         | Identity, campaign disclosure and compliance review                               | No payment execution                              |
| Support/content                        | Tickets or approved content only                                                  | No KYC, ledger or payout authority                |
| Administrator                          | Users, roles, settings, campaigns and platform content                            | Payout authority remains separately controlled    |
| Executive viewer                       | Read portfolio and final campaign approval                                        | No operational, financial or user mutation        |
| Internal auditor                       | Read and approved exports across registers                                        | No mutation permissions                           |
| Super administrator                    | Emergency/system authority                                                        | Use requires named approval, MFA and audit review |

The matrix is deny-by-default. Security tests prove auditor write denial, investor own-record scoping and finance/payout separation. Row-level resource checks supplement permission checks for investor and campaign ownership.
