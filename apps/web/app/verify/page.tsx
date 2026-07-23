import { VerificationForm } from "@/components/verification-form";

export const metadata = { title: "Campaign and document verification" };

export default async function VerificationPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; reference?: string }>;
}) {
  const query = await searchParams;
  const initialKind = query.type === "DOCUMENT" ? "DOCUMENT" : "CAMPAIGN";
  return (
    <>
      <section className="page-hero">
        <div className="container page-hero__inner">
          <p className="eyebrow">Public verification centre</p>
          <h1>Check a campaign or document reference safely.</h1>
          <p>
            Verification returns only reference, type, issue or campaign status and validity. It
            does not expose investor identity, amount, private farm location or signed content.
          </p>
        </div>
      </section>
      <section className="section">
        <div className="container" style={{ maxWidth: "760px" }}>
          <VerificationForm
            initialKind={initialKind}
            initialReference={query.reference?.trim() || "AGV-MAIZE-2026-001"}
          />
        </div>
      </section>
    </>
  );
}
