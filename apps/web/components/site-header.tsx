import Link from "next/link";
import { getSession } from "@/lib/auth";
import { roleHomeRoutes } from "@agrovest/permissions";

const links = [
  ["/campaigns", "Campaigns"],
  ["/how-it-works", "How it works"],
  ["/transparency", "Transparency"],
  ["/risk-education", "Risks"],
  ["/help", "Help"],
] as const;

export async function SiteHeader() {
  const session = await getSession();
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link href="/" className="brand" aria-label="ADIFAL AGROVEST home">
          <span className="brand__mark" aria-hidden="true">
            AG
          </span>
          <span className="brand__text">
            <strong>ADIFAL</strong>
            <span>AGROVEST</span>
          </span>
        </Link>
        <nav className="site-nav" aria-label="Primary navigation">
          {links.map(([href, label]) => (
            <Link key={href} href={href}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="site-nav__actions">
          {session ? (
            <Link href={roleHomeRoutes[session.role]} className="button button--primary">
              Open portal
            </Link>
          ) : (
            <>
              <Link href="/login" className="button button--ghost">
                Sign in
              </Link>
              <Link href="/register" className="button button--primary">
                Create account
              </Link>
            </>
          )}
          <details className="mobile-nav">
            <summary>Menu</summary>
            <nav aria-label="Mobile navigation">
              {links.map(([href, label]) => (
                <Link key={href} href={href}>
                  {label}
                </Link>
              ))}
              <Link href={session ? roleHomeRoutes[session.role] : "/login"}>
                {session ? "Open portal" : "Sign in"}
              </Link>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
