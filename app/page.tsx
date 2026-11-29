import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { insights } from "@/content/insights";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { faqLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta({
  title: `${profile.name} — ${profile.jobTitle} Portfolio`,
  absoluteTitle: true,
  description: `${profile.name} (${profile.jobTitle}): data pipelines, machine learning projects and Visibility Lab, a governed multi-agent AI auditor.`,
  path: "/",
  type: "profile",
});

const PILLARS = [
  { name: "SEO", text: "Crawlable, indexable, fast, mobile-first pages with clean metadata." },
  { name: "GEO", text: "Generative Engine Optimization: answer-first content AI engines can trust and cite, with sources and statistics." },
  { name: "ADO", text: "Agent Discovery Optimization: llms.txt, feeds, agent-friendly robots.txt, schema actions and labelled controls so AI agents can find and use the site." },
  { name: "SCO", text: "Semantic Content Optimization: JSON-LD entities, typed pages, breadcrumbs and FAQ markup that make meaning machine-readable." },
];

export default function Home() {
  const featured = projects.filter((p) => p.featured);
  return (
    <>
      <section className="pb-12">
        <div className="mb-3 text-sm font-medium uppercase tracking-wider text-accent">{profile.jobTitle}</div>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">
          {profile.name} — {profile.headline}
        </h1>
        <p className="mt-6 max-w-3xl text-lg leading-relaxed text-muted">{profile.shortAnswer}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/lab" className="rounded-lg bg-accent px-5 py-2.5 font-medium text-accent-fg hover:opacity-90">
            Try Visibility Lab
          </Link>
          <Link href="/projects" className="rounded-lg border border-line px-5 py-2.5 font-medium hover:bg-soft">
            See projects
          </Link>
          <Link href="/contact" className="rounded-lg border border-line px-5 py-2.5 font-medium hover:bg-soft">
            Contact me
          </Link>
        </div>
      </section>

      <section aria-labelledby="pillars" className="border-t border-line py-12">
        <h2 id="pillars" className="text-2xl font-semibold tracking-tight">
          What does this site demonstrate?
        </h2>
        <p className="mt-3 max-w-3xl text-muted">
          This portfolio is built as a working example of modern search optimisation. Every page is checked against a
          published rulebook at build time, and the same four pillars are what Visibility Lab audits on any other site.
        </p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {PILLARS.map((p) => (
            <li key={p.name} className="rounded-xl border border-line bg-card p-5">
<p className="font-semibold">{p.name}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{p.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="featured" className="border-t border-line py-12">
        <h2 id="featured" className="text-2xl font-semibold tracking-tight">
          Featured projects
        </h2>
        <ul className="mt-6 grid gap-4">
          {featured.map((p) => (
            <li key={p.slug} className="rounded-xl border border-line bg-card p-6">
              <h3 className="text-lg font-semibold">
                <Link href={`/projects/${p.slug}`} className="hover:text-accent">
                  {p.title}
                </Link>
              </h3>
              <p className="mt-2 text-muted">{p.summary}</p>
              <p className="mt-3 text-sm text-muted">{p.stack.join(" · ")}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="latest" className="border-t border-line py-12">
        <h2 id="latest" className="text-2xl font-semibold tracking-tight">
          Latest insights
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-3">
          {insights.map((a) => (
            <li key={a.slug} className="rounded-xl border border-line bg-card p-5">
              <h3 className="font-semibold leading-snug">
                <Link href={`/insights/${a.slug}`} className="hover:text-accent">
                  {a.title}
                </Link>
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{a.description}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="faq" className="border-t border-line py-12">
        <h2 id="faq" className="text-2xl font-semibold tracking-tight">
          Frequently asked questions
        </h2>
        <dl className="mt-6 space-y-6">
          {profile.faqs.map((f) => (
            <div key={f.q}>
              <dt className="font-semibold">{f.q}</dt>
              <dd className="mt-1 max-w-3xl leading-relaxed text-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>
      <JsonLd data={faqLd(profile.faqs)} />
    </>
  );
}
