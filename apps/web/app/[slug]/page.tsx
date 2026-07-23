import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { publicPages } from "@/content/public-pages";

interface PageProperties {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProperties): Promise<Metadata> {
  const page = publicPages[(await params).slug];
  return page ? { title: page.eyebrow, description: page.summary } : { title: "Not found" };
}

export default async function PublicContentPage({ params }: PageProperties) {
  const page = publicPages[(await params).slug];
  if (!page) notFound();
  return (
    <>
      <section className="page-hero">
        <div className="container page-hero__inner">
          <p className="eyebrow">{page.eyebrow}</p>
          <h1>{page.title}</h1>
          <p>{page.summary}</p>
        </div>
      </section>
      <section className="section">
        <div className="container content-layout">
          <article className="prose">{page.body}</article>
          <aside className="card aside-card">
            <h2>Related</h2>
            <Link href="/campaigns">Explore campaigns</Link>
            <Link href="/risk-education">Investor education</Link>
            <Link href="/faq">Frequently asked questions</Link>
            <Link href="/verify">Verification centre</Link>
            <Link href="/complaints">Complaints procedure</Link>
          </aside>
        </div>
      </section>
    </>
  );
}
