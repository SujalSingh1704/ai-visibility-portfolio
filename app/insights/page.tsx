import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { PageIntro } from "@/components/SiteChrome";
import { insights } from "@/content/insights";
import { breadcrumbLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta({
  title: "Insights on SEO, GEO, AEO and SXO",
  description:
    "Short, sourced articles on search engine, generative engine, answer engine and search experience optimisation, and on governed AI agents.",
  path: "/insights",
});

export default function InsightsPage() {
  return (
    <>
      <PageIntro eyebrow="Insights" title="Insights on search and AI">
        <p>Answer-first articles with sources — written in the same format they recommend.</p>
      </PageIntro>
      <ul className="grid gap-4">
        {insights.map((a) => (
          <li key={a.slug} className="rounded-xl border border-line bg-card p-6">
            <h2 className="text-xl font-semibold">
              <Link href={`/insights/${a.slug}`} className="hover:text-accent">
                {a.title}
              </Link>
            </h2>
            <p className="mt-2 text-muted">{a.description}</p>
            <p className="mt-3 text-sm text-muted">
              <time dateTime={a.dateModified}>Updated {a.dateModified}</time>
            </p>
          </li>
        ))}
      </ul>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Insights", path: "/insights" }])} />
    </>
  );
}
