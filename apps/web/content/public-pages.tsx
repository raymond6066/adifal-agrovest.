import Link from "next/link";
import type { ReactNode } from "react";

export interface PublicPageContent {
  title: string;
  eyebrow: string;
  summary: string;
  body: ReactNode;
}

export const publicPages: Record<string, PublicPageContent> = {
  about: {
    title: "A governed bridge between people and agricultural production.",
    eyebrow: "About ADIFAL AGROVEST",
    summary:
      "The platform is designed for transparent agricultural crowdfunding, disciplined farm execution and auditable investor settlement.",
    body: (
      <>
        <h2>Purpose</h2>
        <p>
          ADIFAL AGROVEST connects many contributors to approved farm campaigns while giving field,
          operations, finance and compliance teams one accountable operating record. The application
          does not represent regulatory authorisation by itself.
        </p>
        <h2>Institutional safeguards</h2>
        <ul>
          <li>Campaign budgets are approved before publication.</li>
          <li>Payment settlement is separate from a pending commitment.</li>
          <li>Farm evidence is internally verified before investor publication.</li>
          <li>Financial results are posted through a double-entry ledger.</li>
          <li>High-risk decisions require a different maker and checker.</li>
        </ul>
        <h2>Brand and association</h2>
        <p>
          The application uses an original neutral demonstration wordmark. It does not use a
          Nigerian Navy crest, insignia or protected mark, and it does not invent an official
          endorsement.
        </p>
      </>
    ),
  },
  "how-it-works": {
    title: "How fractional farm crowdfunding works.",
    eyebrow: "The AGROVEST model",
    summary:
      "A campaign target is funded by many smaller eligible contributions, then operated, evidenced and financially reconciled.",
    body: (
      <>
        <h2>1. A real production budget sets the target</h2>
        <p>
          The ₦1 million figure is the initial reference cultivation cost for one hectare. It is not
          the minimum each investor must pay. Campaign targets come from approved land, inputs,
          labour, equipment, insurance, logistics, storage, monitoring and contingency lines.
        </p>
        <h2>2. Eligible investors contribute in fractions</h2>
        <p>
          Investors may enter a custom amount or buy optional campaign units. Every reservation is
          checked against the campaign balance, contribution minimum, KYC status, suitability and
          investor limit. Atomic reservations prevent overfunding.
        </p>
        <h2>3. Funding conditions control mobilisation</h2>
        <p>
          All-or-nothing campaigns do not release farm funds until the approved threshold and
          compliance conditions are met. Failed campaigns enter a controlled refund process.
        </p>
        <h2>4. Farm work creates evidence</h2>
        <p>
          Managers and field officers record tasks, inputs, conditions, incidents and media. A
          supervisor verifies source evidence before operations publishes an investor update.
        </p>
        <h2>5. Actual outcomes determine settlement</h2>
        <p>
          Finance reconciles sales, insurance recovery, allowable costs and liabilities. Under the
          default policy, 30% of positive realised net profit is allocated among eligible investors
          in proportion to their contributions. Principal recovery follows the signed agreement and
          actual outcome.
        </p>
      </>
    ),
  },
  transparency: {
    title: "Transparency means showing the records behind the number.",
    eyebrow: "Transparency and impact",
    summary:
      "Funding, farm progress, harvest, sales, costs and payouts remain distinct so every outcome can be explained.",
    body: (
      <>
        <h2>What the platform measures</h2>
        <ul>
          <li>Committed, pending and verified funding separately.</li>
          <li>Hectares or production capacity backed by an approved budget.</li>
          <li>Tasks, field logs, inventory movements, incidents and verified updates.</li>
          <li>Harvest quantity, grade, storage movement, sale and cash reconciliation.</li>
          <li>Investor principal, realised profit, deductions and final settlement.</li>
        </ul>
        <h2>What the platform will not claim</h2>
        <p>
          Demonstration numbers are explicitly labelled. Stock photography is never presented as
          campaign proof. A projected scenario is not presented as a realised result, and no return
          is described as guaranteed without a lawful, approved basis.
        </p>
        <h2>Public verification</h2>
        <p>
          Campaign references and issued document codes can be checked without exposing private
          investor or farm data. Try the <Link href="/verify">verification centre</Link>.
        </p>
      </>
    ),
  },
  "risk-education": {
    title: "Understand agricultural and financial risk before contributing.",
    eyebrow: "Investor education",
    summary:
      "Agriculture can lose money. Weather, biology, input cost, operations, market price and regulation can all affect principal and profit.",
    body: (
      <>
        <h2>Contribution is not a guaranteed deposit</h2>
        <p>
          A campaign contribution supports a production plan under a signed agreement. It is not a
          promise of a fixed gain. Investors should review their liquidity needs and ability to
          tolerate delay or loss.
        </p>
        <h2>Common campaign risks</h2>
        <ul>
          <li>Weather, drought, flood and water-quality variance.</li>
          <li>Pest, disease, mortality and quality rejection.</li>
          <li>Input shortage, equipment failure, theft and security disruption.</li>
          <li>Harvest, storage, transport and buyer payment delays.</li>
          <li>Market prices below forecast or costs above budget.</li>
          <li>Legal, regulatory, insurance and counterparty limitations.</li>
        </ul>
        <h2>Suitability and limits</h2>
        <p>
          KYC, education, risk acknowledgement and configurable investor limits are checked before
          contribution. Compliance overrides require recorded authority and a reason.
        </p>
      </>
    ),
  },
  "risk-disclosure": {
    title: "Campaign contributions involve risk of delay and loss.",
    eyebrow: "Risk disclosure",
    summary:
      "Read this summary together with the versioned campaign agreement and campaign-specific disclosure.",
    body: (
      <>
        <h2>No guaranteed return</h2>
        <p>
          Projections depend on assumptions and are not promises. Positive profit exists only when
          approved realised revenue exceeds allowable costs. A campaign may return reduced
          principal, no profit, product, delayed cash, or no principal depending on the signed loss
          allocation and actual outcome.
        </p>
        <h2>Liquidity</h2>
        <p>
          Campaign units are not tradeable on this platform. Secondary trading is not provided.
          Investors may need to wait through production, sale, reconciliation and payout.
        </p>
        <h2>Insurance limitations</h2>
        <p>
          Cover, exclusions, deductibles, claim evidence, limits and settlement timing vary. The
          presence of insurance does not eliminate loss.
        </p>
      </>
    ),
  },
  faq: {
    title: "Frequently asked questions.",
    eyebrow: "Plain-language answers",
    summary: "Key answers about amounts, returns, evidence, refunds and support.",
    body: (
      <>
        <details open>
          <summary>Must I contribute ₦1 million?</summary>
          <p>
            No. ₦1 million is the initial reference cultivation cost for one hectare. Campaigns set
            a much smaller approved minimum, such as ₦5,000, so multiple investors can jointly fund
            the target.
          </p>
        </details>
        <details>
          <summary>Is the 30% return guaranteed?</summary>
          <p>
            No. The default model gives investors 30% of positive realised net profit as a pool,
            allocated proportionally. It is not 30% of every contribution and it is not guaranteed.
          </p>
        </details>
        <details>
          <summary>What if an all-or-nothing campaign fails?</summary>
          <p>
            The campaign enters refunding. Refund instructions, provider settlement and balancing
            ledger entries are recorded and visible to affected investors.
          </p>
        </details>
        <details>
          <summary>Can I receive farm produce?</summary>
          <p>
            Only if product settlement is approved for that campaign. Conversion price, grade,
            quantity, delivery charge, tax and fulfilment status must be recorded so cash and
            product are not both paid for the same allocation.
          </p>
        </details>
      </>
    ),
  },
  news: {
    title: "Farm stories with an evidence trail.",
    eyebrow: "News and farm stories",
    summary:
      "Demonstration updates below illustrate the publication workflow; they are not claims about a live farm.",
    body: (
      <>
        <h2>Week-six broiler milestone verified</h2>
        <p>
          The fictional Gwagwalada unit completed its scheduled veterinary review. The field log,
          feed records and supervisor decision remain linked to the published update.
        </p>
        <h2>Catfish timeline revised after water-quality variance</h2>
        <p>
          The fictional Epe cycle recorded an incident, mitigation, investor notice and revised
          harvest milestone without overwriting the original evidence.
        </p>
      </>
    ),
  },
  contact: {
    title: "Contact the right team with a traceable request.",
    eyebrow: "Contact",
    summary:
      "Use the authenticated support portal for account-specific questions and the complaints route for formal complaints.",
    body: (
      <>
        <h2>Account and transaction support</h2>
        <p>
          Sign in to open a ticket. Sensitive finance and compliance tickets are restricted to the
          appropriate team.
        </p>
        <h2>General information</h2>
        <p>
          In local demonstration mode, outbound email is captured by Mailpit at{" "}
          <a href="http://localhost:8025">http://localhost:8025</a>.
        </p>
      </>
    ),
  },
  help: {
    title: "Find help without exposing private information.",
    eyebrow: "Help centre",
    summary: "Start with the guides below, then create a tracked support request from your portal.",
    body: (
      <>
        <h2>Popular guides</h2>
        <ul>
          <li>
            <Link href="/how-it-works">How fractional contributions work</Link>
          </li>
          <li>
            <Link href="/risk-education">Investor education and suitability</Link>
          </li>
          <li>
            <Link href="/verify">Verify a campaign or document</Link>
          </li>
          <li>
            <Link href="/complaints">Make a formal complaint</Link>
          </li>
        </ul>
        <h2>Security reminder</h2>
        <p>
          Support staff will not ask for your password, MFA code, full identity number or payment
          provider secret.
        </p>
      </>
    ),
  },
  privacy: {
    title: "Privacy notice.",
    eyebrow: "Version DEMO-2026-01",
    summary:
      "This demonstration shows how identity, finance and farm evidence are separated, restricted and retained.",
    body: (
      <>
        <h2>Information and purposes</h2>
        <p>
          Account, identity, suitability, contribution, bank, support and security information is
          collected only for stated platform purposes. Full identifiers and bank accounts are
          encrypted and masked in ordinary views.
        </p>
        <h2>Your requests</h2>
        <p>
          The platform records access, correction, restriction, export and closure requests.
          Retention, legal hold and anonymisation depend on applicable obligations.
        </p>
        <h2>Processors</h2>
        <p>
          Local development uses PostgreSQL, Redis, MinIO and Mailpit. Production processors must be
          approved and added to the processor register before go-live.
        </p>
      </>
    ),
  },
  terms: {
    title: "Terms of use.",
    eyebrow: "Demonstration terms",
    summary:
      "These local demonstration terms are not a substitute for approved platform and campaign legal documents.",
    body: (
      <>
        <h2>Demonstration only</h2>
        <p>
          The local application accepts no live public money. Campaigns, users, transactions and
          outcomes are fictional.
        </p>
        <h2>Account security</h2>
        <p>
          Users must protect credentials, enable required MFA and report suspected compromise.
          Privileged activity is logged and may require reauthentication.
        </p>
      </>
    ),
  },
  complaints: {
    title: "A formal route for complaints and disputes.",
    eyebrow: "Complaints procedure",
    summary:
      "Payment, payout, campaign, KYC and product-fulfilment complaints receive a reference, owner, SLA and audit history.",
    body: (
      <>
        <h2>How to complain</h2>
        <ol>
          <li>Sign in and create a support request marked as a complaint.</li>
          <li>Select the affected payment, contribution, campaign or payout where applicable.</li>
          <li>Attach safe evidence and explain the outcome you seek.</li>
          <li>Keep the complaint reference for follow-up.</li>
        </ol>
        <h2>Escalation</h2>
        <p>
          Unresolved or high-severity complaints are escalated. Applicable external escalation
          routes and legal deadlines must be approved during the production compliance gate.
        </p>
      </>
    ),
  },
  accessibility: {
    title: "Accessibility statement.",
    eyebrow: "Inclusive by default",
    summary:
      "The application targets WCAG 2.2 AA principles across public, investor and staff workflows.",
    body: (
      <>
        <h2>Supported interaction</h2>
        <p>
          Pages use semantic landmarks, visible keyboard focus, labelled controls, text summaries
          for charts, colour-independent statuses, reduced-motion support and responsive layouts.
        </p>
        <h2>Report a barrier</h2>
        <p>
          Create an accessibility support ticket and include the page, device, browser and assistive
          technology used. The issue will receive a tracked reference.
        </p>
      </>
    ),
  },
};
