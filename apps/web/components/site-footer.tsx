import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link href="/" className="brand">
              <span className="brand__mark" aria-hidden="true">
                AG
              </span>
              <span className="brand__text">
                <strong style={{ color: "white" }}>ADIFAL</strong>
                <span>AGROVEST</span>
              </span>
            </Link>
            <p style={{ marginTop: "1rem" }}>
              A governed platform for transparent agricultural crowdfunding, evidence-led farm
              operations and accountable financial settlement.
            </p>
          </div>
          <div>
            <h2>Explore</h2>
            <Link href="/campaigns">Farm campaigns</Link>
            <Link href="/completed-campaigns">Completed campaigns</Link>
            <Link href="/how-it-works">How it works</Link>
            <Link href="/transparency">Transparency</Link>
          </div>
          <div>
            <h2>Investor care</h2>
            <Link href="/risk-education">Risk education</Link>
            <Link href="/faq">Frequently asked questions</Link>
            <Link href="/help">Help centre</Link>
            <Link href="/complaints">Complaints procedure</Link>
          </div>
          <div>
            <h2>Legal</h2>
            <Link href="/privacy">Privacy notice</Link>
            <Link href="/terms">Terms of use</Link>
            <Link href="/risk-disclosure">Risk disclosure</Link>
            <Link href="/accessibility">Accessibility</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <p>
            Original demonstration wordmark only. No Nigerian Navy crest, insignia or official
            endorsement is represented. Assumptions require legal, compliance and accounting
            approval before go-live.
          </p>
        </div>
      </div>
    </footer>
  );
}
