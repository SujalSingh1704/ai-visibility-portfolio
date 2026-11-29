import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { SectionHead } from "@/components/SiteChrome";
import { insights } from "@/content/insights";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { faqLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";
import { CHECKS } from "@/tools/heuristics";

export const metadata = pageMeta({
  title: `${profile.name} — ${profile.jobTitle} Portfolio`,
  absoluteTitle: true,
  description: `${profile.name} (${profile.jobTitle}): data pipelines, machine learning projects and Visibility Lab, a governed multi-agent AI auditor.`,
  path: "/",
  type: "profile",
});

const PILLARS = [
  { name: "SEO", full: "Search Engine Optimization", text: "Crawlable, indexable, fast, mobile-first pages with clean metadata." },
  { name: "GEO", full: "Generative Engine Optimization", text: "Answer-first content that AI engines can trust and cite, with sources and statistics." },
  { name: "ADO", full: "Agent Discovery Optimization", text: "llms.txt, feeds, agent-friendly robots.txt, schema actions and labelled controls, so AI agents can find and use the site." },
  { name: "SCO", full: "Semantic Content Optimization", text: "JSON-LD entities, typed pages, breadcrumbs and FAQ markup that make meaning machine-readable." },
] as const;

const GATES = [
  { title: "Read the rulebook first", text: "Every audit and every build parses, validates and hashes the rulebook. Invalid, unapproved or overdue means nothing runs." },
  { title: "Gate each step", text: "Pre-run rules check the URL, consent, robots.txt and budgets. Each agent is authorised on its own before it is called." },
  { title: "Measure, then let AI nudge", text: `${CHECKS.length} deterministic checks set the base score. Agents can move a pillar by at most 15 points.` },
  { title: "Check the output", text: "Findings must cite measured evidence. Black-hat advice, guarantees and personal data are removed before you see the report." },
];

export default function Home() {
  const featured = projects.filter((p) => p.featured);
  const others = projects.filter((p) => !p.featured);
  const counts = PILLARS.map((p) => ({ ...p, n: CHECKS.filter((c) => c.pillar === p.name).length }));
  const max = Math.max(...counts.map((c) => c.n));

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="grid items-center gap-12 pb-20 pt-6 md:grid-cols-[1.1fr_1fr] md:pt-14">
        <div>
          <p className="eyebrow mb-5">{profile.jobTitle}</p>
          <h1 className="text-[2.4rem] font-normal leading-[1.06] sm:text-5xl lg:text-[3.5rem]">
            {profile.name}
            <span className="mt-1 block text-subtle">{profile.headline}</span>
          </h1>
          <p className="mt-7 max-w-lg text-[0.95rem] leading-relaxed text-muted">{profile.shortAnswer}</p>
          <div className="mt-8 flex flex-wrap gap-2.5">
            <Link href="/lab" className="btn btn-primary">
              Try Visibility Lab
            </Link>
            <Link href="/projects" className="btn btn-secondary">
              See projects
            </Link>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[17rem] sm:max-w-[22rem] md:max-w-[26rem]" aria-hidden="true">
          <div className="orb w-full" />
          <span
            className="absolute bottom-[14%] left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-card px-4 py-2 text-sm font-medium shadow-[0_8px_30px_rgba(0,0,0,0.12)]"
          >
            <span className="grid h-5 w-5 place-items-center rounded-full bg-fg text-[0.6rem] text-bg">▶</span>
            Run a live audit
          </span>
        </div>
      </section>

      {/* ── Visibility Lab ───────────────────────────────────────────────── */}
      <section aria-labelledby="lab" className="border-t border-line pt-16">
        <SectionHead
          id="lab"
          title="Visibility Lab"
          sub="a governed multi-agent auditor"
          note="Paste any URL and seven AI agents audit it for search and AI visibility, but only after a written rulebook has been read, validated and checked. Every rule and every agent appears in a live trace."
        />
        <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
          <div className="rounded-3xl bg-soft p-6 sm:p-8">
            <p className="text-center text-xs text-muted">Deterministic checks per pillar</p>
            <ul className="mt-8 space-y-6">
              {counts.map((c, i) => (
                <li key={c.name} className="grid grid-cols-[1fr_auto] items-end gap-4">
                  <div>
                    <p className="text-xs text-muted">
                      {c.name} · {c.full}
                    </p>
                    <div className="mt-2 h-[3px] rounded-full bg-line">
                      <div
                        className={`h-full rounded-full ${i === 0 ? "bg-accent" : "bg-subtle/60"}`}
                        style={{ width: `${Math.round((c.n / max) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <p className={`text-xl tabular-nums ${i === 0 ? "" : "text-muted"}`}>{c.n}</p>
                </li>
              ))}
            </ul>
            <p className="mt-10 text-sm font-medium">Scores you can reproduce</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {CHECKS.length} rule-based checks set every base score; AI agents add judgement within fixed bounds.
            </p>
          </div>
          <div className="flex flex-col items-center justify-between rounded-3xl bg-soft p-6 text-center sm:p-8">
            <div className="orb orb-calm mt-4 w-40" aria-hidden="true" />
            <div className="mt-8">
              <p className="text-sm font-medium">Watch an audit run</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Rulebook, gates, four specialists, an optimiser and a critic, streamed step by step.
              </p>
              <Link href="/lab" className="btn btn-primary mt-5">
                Open the Lab
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-14 grid gap-x-10 gap-y-10 md:grid-cols-[1fr_1fr_1fr]">
          <p className="text-sm font-medium">Governed before it runs</p>
          {GATES.map((g) => (
            <div key={g.title} className="md:[&:nth-child(4)]:col-start-2">
              <p className="text-sm font-medium">{g.title}</p>
              <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted">{g.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Pillars ──────────────────────────────────────────────────────── */}
      <section aria-labelledby="pillars" className="mt-24 border-t border-line pt-16">
        <SectionHead
          id="pillars"
          title="What does this site demonstrate?"
          sub="Four pillars, applied and audited"
          note="This portfolio is a working example of modern search optimisation. Every page is checked against a published rulebook at build time, and the same four pillars are what Visibility Lab audits on any other site."
        />
        <ul className="grid gap-3 sm:grid-cols-2">
          {PILLARS.map((p) => (
            <li key={p.name} className="rounded-3xl bg-soft p-6">
              <p className="text-2xl font-normal tracking-tight">{p.name}</p>
              <p className="mt-0.5 text-sm text-muted">{p.full}</p>
              <p className="mt-6 text-[0.8125rem] leading-relaxed text-muted">{p.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Projects (dark band) ─────────────────────────────────────────── */}
      <section aria-labelledby="featured" className="relative left-1/2 mt-24 w-screen -translate-x-1/2 bg-ink text-ink-fg">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 sm:px-8 md:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="text-xs text-ink-muted">Selected work</p>
            <h2 id="featured" className="mt-4 text-[1.65rem] font-normal leading-tight sm:text-3xl">
              Featured projects
              <span className="block text-ink-muted">data, AI and governance</span>
            </h2>
            <div className="orb mt-10 hidden w-44 md:block" aria-hidden="true" />
          </div>
          <div>
            <ul className="divide-y divide-white/10 border-y border-white/10">
              {featured.map((p) => (
                <li key={p.slug} className="py-7">
                  <h3 className="text-xl font-normal">
                    <Link href={`/projects/${p.slug}`} className="hover:underline">
                      {p.title}
                    </Link>
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">{p.summary}</p>
                  <p className="mt-3 text-xs text-ink-muted">{p.stack.join(" · ")}</p>
                </li>
              ))}
            </ul>
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-muted">
              {others.map((p) => (
                <li key={p.slug}>
                  <Link href={`/projects/${p.slug}`} className="hover:text-ink-fg">
                    {p.title}
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/projects" className="btn mt-8 bg-ink-fg text-ink hover:opacity-85">
              All projects
            </Link>
          </div>
        </div>
      </section>

      {/* ── Principle ────────────────────────────────────────────────────── */}
      <section aria-label="Governance principle" className="mx-auto max-w-2xl py-24 text-center">
        <p className="text-xl font-normal leading-snug tracking-tight sm:text-2xl">
          “Every audit reads the rulebook first. If it is invalid, unapproved or overdue for review, nothing runs.”
        </p>
        <p className="mt-5 text-xs text-muted">
          Read-before-run, the first principle of the{" "}
          <Link href="/governance" className="underline decoration-subtle hover:text-fg">
            Visibility Lab rulebook
          </Link>
        </p>
      </section>

      {/* ── Insights ─────────────────────────────────────────────────────── */}
      <section aria-labelledby="latest" className="border-t border-line pt-16">
        <SectionHead
          id="latest"
          title="Latest insights"
          sub="on search in the age of AI"
          note={
            <Link href="/insights" className="underline decoration-subtle hover:text-fg">
              All articles
            </Link>
          }
        />
        <ul className="grid gap-3 md:grid-cols-3">
          {insights.map((a) => (
            <li key={a.slug} className="flex flex-col rounded-3xl bg-soft p-6">
              <h3 className="text-[1.05rem] font-medium leading-snug">
                <Link href={`/insights/${a.slug}`} className="hover:underline">
                  {a.title}
                </Link>
              </h3>
              <p className="mt-3 text-[0.8125rem] leading-relaxed text-muted">{a.description}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────────────── */}
      <section aria-labelledby="faq" className="mt-24 grid gap-10 border-t border-line pt-16 md:grid-cols-[1fr_2fr]">
        <h2 id="faq" className="text-[1.65rem] font-normal leading-tight sm:text-3xl">
          Frequently asked questions
        </h2>
        <dl className="divide-y divide-line border-y border-line">
          {profile.faqs.map((f) => (
            <div key={f.q} className="py-6">
              <dt className="font-medium">{f.q}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>
      <JsonLd data={faqLd(profile.faqs)} />
    </>
  );
}
