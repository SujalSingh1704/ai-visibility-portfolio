import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { PageIntro } from "@/components/SiteChrome";
import { breadcrumbLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta({
  title: "Multi-Agent Architecture of Visibility Lab",
  description:
    "How Visibility Lab works: a governance layer, deterministic tools and seven AI agents with typed contracts, shown step by step with diagrams.",
  path: "/architecture",
});

const PIPELINE: { label: string; kind: "gov" | "tool" | "agent"; note: string }[] = [
  { label: "Rulebook loader", kind: "gov", note: "Read, validate, hash, check approval and review date" },
  { label: "Pre-run gate", kind: "gov", note: "URL scheme, SSRF guard, consent, blocklist, rate limit, robots.txt, budget" },
  { label: "Fetcher", kind: "tool", note: "SSRF-safe GET, redirect re-checks, size and time caps" },
  { label: "Extractor", kind: "tool", note: "HTML → typed PageFacts (60+ fields)" },
  { label: "41 checks", kind: "tool", note: "Deterministic base score per pillar" },
  { label: "Orchestrator", kind: "agent", note: "Page type, intent, target queries, focus per pillar" },
  { label: "SEO · GEO · ADO · SCO", kind: "agent", note: "Four specialists in parallel" },
  { label: "Optimiser ∥ Critic", kind: "agent", note: "Fixes drafted while findings are verified" },
  { label: "Output gate", kind: "gov", note: "Evidence, spam policy, guarantees, PII, score bounds, JSON-LD" },
  { label: "Report + audit log", kind: "tool", note: "Scores, findings, fixes, trace; logged with rulebook hash" },
];

const KIND_STYLE = {
  gov: "border-fg bg-card",
  tool: "border-transparent bg-soft",
  agent: "border-accent/50 bg-accent/[0.06]",
} as const;

const ROSTER = [
  ["Orchestrator", "LLM", "Page summary", "AuditPlan: page type, intent, target queries, focus per pillar"],
  ["SEO agent", "LLM", "PageFacts + plan + SEO checks", "Score 0–100, summary, ≤ 6 evidence-backed findings"],
  ["GEO agent", "LLM", "PageFacts + plan + GEO checks", "Score 0–100, summary, ≤ 6 evidence-backed findings"],
  ["ADO agent", "LLM", "PageFacts + plan + ADO checks", "Score 0–100, summary, ≤ 6 evidence-backed findings"],
  ["SCO agent", "LLM", "PageFacts + plan + SCO checks", "Score 0–100, summary, ≤ 6 evidence-backed findings"],
  ["Content optimiser", "LLM", "Top issues + PageFacts", "Title, meta description, answer block, 3 FAQs, JSON-LD"],
  ["Critic", "LLM", "All findings + PageFacts", "Keep/drop with reasons, priorities (cannot drop measured checks)"],
  ["Governance engine", "Code", "Rulebook + stage context", "Verdict: passed, blocking and warning rules"],
  ["Fetcher / Extractor", "Code", "URL / HTML", "Fetched page, robots.txt, llms.txt, sitemap → PageFacts"],
] as const;

export default function ArchitecturePage() {
  return (
    <>
      <PageIntro eyebrow="Architecture" title="How the multi-agent system works">
        <p>
          Visibility Lab has three layers: a <strong>governance layer</strong> that reads the rulebook and authorises
          every step, a <strong>tool layer</strong> of deterministic code that is the only part allowed to touch the
          network, and an <strong>agent layer</strong> of seven AI agents (open-weight gpt-oss models served by Groq) with typed inputs and outputs.
        </p>
        <p>
          The four specialists cover <strong>SEO</strong> (Search Engine Optimization), <strong>GEO</strong>
          (Generative Engine Optimization), <strong>ADO</strong> (Agent Discovery Optimization) and{" "}
          <strong>SCO</strong> (Semantic Content Optimization).
        </p>
      </PageIntro>

      <section aria-labelledby="flow">
        <h2 id="flow" className="text-[1.65rem] font-normal leading-tight sm:text-3xl">
          What happens during one audit?
        </h2>
        <p className="mt-2 max-w-3xl text-muted">
          Each step runs only if the previous one passed. Outlined boxes are governance gates, orange boxes are AI agents, grey
          boxes are deterministic code.
        </p>
        <ol className="mt-6 grid gap-2">
          {PIPELINE.map((p, i) => (
            <li key={p.label} className={`flex items-start gap-4 rounded-2xl border p-4 ${KIND_STYLE[p.kind]}`}>
              <span className="font-mono text-sm text-muted">{String(i + 1).padStart(2, "0")}</span>
              <span>
                <span className="font-medium">{p.label}</span>
                <span className="block text-sm text-muted">{p.note}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="roster" className="mt-14">
        <h2 id="roster" className="text-[1.65rem] font-normal leading-tight sm:text-3xl">
          Which agents are there, and what does each one do?
        </h2>
        <div className="mt-4 overflow-x-auto rounded-2xl bg-soft px-2">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Agent roster</caption>
            <thead className="text-xs text-muted">
              <tr>
                <th className="px-3 py-2">Component</th>
                <th className="px-3 py-2">Kind</th>
                <th className="px-3 py-2">Input</th>
                <th className="px-3 py-2">Output</th>
              </tr>
            </thead>
            <tbody>
              {ROSTER.map(([name, kind, input, output]) => (
                <tr key={name} className="border-t border-line align-top">
                  <td className="px-3 py-2 font-medium">{name}</td>
                  <td className="px-3 py-2">{kind}</td>
                  <td className="px-3 py-2 text-muted">{input}</td>
                  <td className="px-3 py-2 text-muted">{output}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="prose-site mt-14 max-w-3xl" aria-labelledby="design">
        <h2 id="design">Why is it designed this way?</h2>
        <ul>
          <li>
            <strong>Read before run, fail closed.</strong> The rulebook is loaded from disk on every request. An invalid,
            unapproved or expired rulebook stops everything — there is no &quot;no rules&quot; fallback.
          </li>
          <li>
            <strong>Least privilege.</strong> Agents have no tools. Only deterministic code fetches pages, so a prompt
            injection hidden in an audited page has nothing to act with.
          </li>
          <li>
            <strong>Evidence or it did not happen.</strong> Every finding cites a measured PageFacts field. The critic
            and the output gate remove anything unsupported.
          </li>
          <li>
            <strong>Bounded AI influence.</strong> Scores start from 41 deterministic checks; AI opinion can move a
            pillar by at most 15 points, so results stay reproducible.
          </li>
          <li>
            <strong>Typed contracts.</strong> Each agent replies in JSON mode and is validated with a Zod schema; one
            repair retry, then the step is skipped rather than trusted.
          </li>
          <li>
            <strong>Parallelism.</strong> The four specialists run concurrently, then the optimiser and critic run
            concurrently, keeping a full audit within a serverless time limit.
          </li>
          <li>
            <strong>Graceful degradation.</strong> Without an API key, or once the daily budget is spent, the Lab runs
            the deterministic checks only and says so.
          </li>
        </ul>

        <h2 id="calibration">How are the checks calibrated?</h2>
        <p>
          The 41 checks are tuned against sites that lead in search and AI visibility: Amazon, Walmart, Gainframe, HubSpot
          and Google. Their home pages and their GEO articles were audited, and a rule was relaxed or scoped wherever all of
          them deliberately do something else, so a strong site is not marked down for a sensible choice.
        </p>
        <ul>
          <li>
            <strong>Article checks apply to content pages only.</strong> Question headings, direct answers, author, dates,
            statistics, citations, FAQ markup, definitions and feeds are checked on articles and long pages, not on home
            pages. HubSpot&apos;s and Gainframe&apos;s GEO articles use these patterns; none of the five home pages do.
          </li>
          <li>
            <strong>Breadcrumbs are not expected on a home page.</strong>
          </li>
          <li>
            <strong>Titles up to 70 characters, descriptions up to 170.</strong> Google, HubSpot and Gainframe publish
            titles of 65–106 characters and Walmart a 179-character description; longer text is only cut off in results.
          </li>
          <li>
            <strong>Emerging signals carry less weight.</strong> Only HubSpot publishes llms.txt and only Walmart declares a
            schema action, so llms.txt, potentialAction and sameAs are low-weight checks.
          </li>
          <li>
            <strong>WebSite counts as a page type</strong>, as on Walmart&apos;s and Google&apos;s pages, and one unnamed
            link in fifty is tolerated.
          </li>
          <li>
            <strong>Bot checks are refused, not scored.</strong> From some networks Amazon answers automated requests with
            HTTP 202 and a 2 KB challenge page. Visibility Lab now stops with an explanation instead of scoring that page.
          </li>
        </ul>
        <p>
          With these rules the leaders&apos; pages score 89–98 overall (HubSpot&apos;s GEO article 98, Walmart&apos;s
          and HubSpot&apos;s home pages 94, Gainframe&apos;s 89). Two stay low for real reasons: Google&apos;s home page (46)
          is a search box with almost no content, and Amazon&apos;s (39) blocks every AI crawler in robots.txt and has no
          structured data — a deliberate choice that costs GEO, ADO and SCO points.
        </p>

        <h2>Which technologies are used?</h2>
        <p>
          Next.js and TypeScript on Vercel, OpenAI&apos;s open-weight gpt-oss-20b and gpt-oss-120b models served by Groq&apos;s OpenAI-compatible API, Zod for
          schemas, Cheerio for HTML parsing, a custom RFC 9309 robots.txt parser, ipaddr.js for address classification,
          and Vitest for tests. See the <Link href="/governance">governance page</Link> for the live rulebook.
        </p>
      </section>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Architecture", path: "/architecture" }])} />
    </>
  );
}
