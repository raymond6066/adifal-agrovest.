import type { Metadata, Viewport } from "next";
import { DemoBanner } from "@/components/demo-banner";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: {
    default: "ADIFAL AGROVEST | Transparent agricultural crowdfunding",
    template: "%s | ADIFAL AGROVEST",
  },
  description:
    "A role-governed platform for fractional agricultural crowdfunding, farm evidence, finance, compliance and investor reporting.",
  applicationName: "ADIFAL AGROVEST",
  manifest: "/manifest.webmanifest",
  robots: { index: false, follow: false },
  openGraph: {
    type: "website",
    title: "ADIFAL AGROVEST",
    description: "Transparent fractional agricultural crowdfunding and farm operations.",
    images: [
      {
        url: "/agrovest-social-card.png",
        width: 1536,
        height: 1024,
        alt: "Many contributors connected to one accountable cultivated farm plot",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ADIFAL AGROVEST",
    description: "Transparent fractional agricultural crowdfunding and farm operations.",
    images: ["/agrovest-social-card.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#09213b",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <DemoBanner />
        <SiteHeader />
        <main id="main-content">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
