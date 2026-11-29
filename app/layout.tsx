import type { Metadata, Viewport } from "next";
import { JsonLd } from "@/components/JsonLd";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { profile } from "@/content/profile";
import { siteGraphLd } from "@/lib/jsonld";
import { siteUrl } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: `${profile.name} — ${profile.jobTitle} Portfolio`,
    template: `%s | ${profile.name}`,
  },
  description: `${profile.name}: ${profile.headline}. Projects, insights on SEO, GEO, AEO and SXO, and Visibility Lab — a governed multi-agent AI auditor.`.slice(0, 160),
  applicationName: `${profile.name} — Portfolio`,
  authors: [{ name: profile.name, url: siteUrl() }],
  creator: profile.name,
  alternates: { canonical: "/", types: { "application/rss+xml": "/feed.xml" } },
  openGraph: { type: "website", siteName: `${profile.name} — Portfolio`, locale: "en_US", url: "/" },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large" },
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfaf8" },
    { media: "(prefers-color-scheme: dark)", color: "#121214" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded focus:bg-card focus:px-3 focus:py-2">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="mx-auto max-w-5xl px-4 pt-10">
          {children}
        </main>
        <SiteFooter />
        <JsonLd data={siteGraphLd()} />
      </body>
    </html>
  );
}
