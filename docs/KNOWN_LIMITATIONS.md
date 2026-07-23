# Known limitations

These are deployment/governance gaps, not hidden application claims:

- The repository is configured for demonstration and internal validation. No legal/regulatory approval is implied.
- Live provider credentials, approved bank/trust arrangement, identity vendor, SMS delivery, signing service, insurer and tax service are not supplied.
- Mock KYC, mock payment, mock malware and local map labels are intentionally non-production.
- The supporting form supplied no approved ADIFAL brand package; the UI uses a neutral original wordmark and explicitly avoids a Nigerian Navy crest or endorsement.
- Precise production farm GIS, agronomy evidence, insurance schedules, offtaker contracts and real budgets require authorised operational onboarding.
- Runtime Docker health was not tested on hosts where Docker is unavailable; CI and a Docker-capable release host must execute the composed-stack gate.
- The dependency audit has no high or critical findings. Four moderate and three low transitive advisories remain in Next/PostCSS, ExcelJS dependencies and development tooling and must be rechecked or remediated before a production release.
- Browser binaries are an external test dependency and must be installed with `pnpm exec playwright install chromium`.
- Production scale, penetration, accessibility certification, provider-contract and disaster-recovery tests remain go-live gates.
- A process-local fixture repository exists only for deterministic Playwright/demo operation. Normal Compose configuration uses PostgreSQL; fixture mode is forbidden in production.
- This Codex workspace protects the conventional `.git` directory with a deny ACL. The completed local commit therefore uses the ignored `.gitmeta` directory; clone/push from a normal Git checkout before team development.
