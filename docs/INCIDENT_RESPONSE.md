# Incident response

Severity:

- SEV-1: suspected fund loss/incorrect payout, confirmed sensitive-data exposure, total outage or account compromise with privileged access.
- SEV-2: material workflow failure, delayed reconciliation, partial outage or credible attempted breach.
- SEV-3: limited degradation with workaround.

For SEV-1, pause new reservations/payment initiation, page incident commander/security/finance/compliance, preserve logs and audit evidence, rotate exposed credentials, isolate affected services and reconcile financial state before restoration. Do not delete suspicious records or rewrite journals.

Response phases: detect and open incident reference; triage scope/timeline; contain; eradicate; recover via controlled release; notify leadership, processors, customers or regulators according to approved legal timelines; complete blameless review and track actions.

Financial incident checks include provider event uniqueness, bank/clearing totals, reservation capacity, contribution status, journal balance, distribution approvals and payout files. Privacy incidents include data classes, people/records affected, access path, encryption state and processor involvement.

Emergency super-admin use requires a named reason, MFA, a second approver when practicable and next-business-day audit review.
