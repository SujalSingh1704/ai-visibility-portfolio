import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { LabClient } from "@/components/LabClient";
import { breadcrumbLd, webAppLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";
import { siteUrl } from "@/lib/site";

export const metadata = pageMeta({
  title: "Visibility Lab: Multi-Agent SEO & GEO Auditor",
  absoluteTitle: true,
  description:
    "Audit any web page for SEO, GEO, AEO and SXO with a governed team of AI agents. Every run is checked against a public rulebook first.",
  path: "/lab",
});

export default function LabPage() {
  return (
    <>
      <div className="mb-8">
        <div className="mb-2 text-sm font-medium uppercase tracking-wider text-accent">Visibility Lab</div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Audit any page for SEO, GEO, AEO and SXO</h1>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-muted">
          Visibility Lab is a governed multi-agent AI auditor. Before anything runs it reads the{" "}
          <Link href="/governance" className="underline">
            rulebook
          </Link>{" "}
          and checks your request against it. Then 37 deterministic checks and seven AI agents analyse the page. You can
          watch every rule and agent below, live.
        </p>
        <p className="mt-3 max-w-3xl text-sm text-muted">
          Assignment terms: ADO is covered by the AEO agent (Answer Engine Optimisation) and SCO by the SXO agent
          (Search Experience Optimisation).
        </p>
      </div>

      <LabClient siteUrl={siteUrl()} />

      <section className="prose-site mt-16 max-w-3xl border-t border-line pt-4" aria-labelledby="how">
        <h2 id="how">How does an audit work?</h2>
        <p>
          The rulebook is loaded and validated, then pre-run rules check the URL, consent, rate limits and the
          site&apos;s robots.txt. A safe fetcher reads the page and extracts measurable facts. Deterministic checks score
          each pillar, an orchestrator agent plans the audit, four specialist agents review it in parallel, and a critic
          verifies every finding before output rules approve the report.
        </p>
        <h2 id="bot">What is VisibilityLabBot?</h2>
        <p>
          VisibilityLabBot is the crawler that fetches pages for this tool, only when a visitor requests an audit. It
          reads one page plus robots.txt, llms.txt and the sitemap, obeys robots.txt, and identifies itself with the user
          agent <code>VisibilityLabBot/1.0</code>. Site owners can block it in robots.txt or ask to be added to the
          rulebook&apos;s blocklist.
        </p>
        <h2 id="data">What happens to the data?</h2>
        <p>
          Page text has emails and phone numbers redacted before it is sent to the AI provider (Groq). Reports are
          cached in memory for up to 24 hours. The public audit log keeps only the hostname, rule outcomes and usage —
          never full URLs, page content or your IP address, which is stored only as a salted hash for rate limiting.
        </p>
        <p>
          Read the full design on the <Link href="/architecture">architecture page</Link>.
        </p>
      </section>
      <JsonLd data={webAppLd()} />
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Visibility Lab", path: "/lab" }])} />
    </>
  );
}
