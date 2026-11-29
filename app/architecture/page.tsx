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
  { label: "37 checks", kind: "tool", note: "Deterministic base score per pillar" },
  { label: "Orchestrator", kind: "agent", note: "Page type, intent, target queries, focus per pillar" },
  { label: "SEO · GEO · AEO (ADO) · SXO (SCO)", kind: "agent", note: "Four specialists in parallel" },
  { label: "Optimiser ∥ Critic", kind: "agent", note: "Fixes drafted while findings are verified" },
  { label: "Output gate", kind: "gov", note: "Evidence, spam policy, guarantees, PII, score bounds, JSON-LD" },
  { label: "Report + audit log", kind: "tool", note: "Scores, findings, fixes, trace; logged with rulebook hash" },
];

const KIND_STYLE = {
  gov: "border-bad/50 bg-bad/5",
  tool: "border-line bg-card",
  agent: "border-accent/60 bg-accent/5",
} as const;

const ROSTER = [
  ["Orchestrator", "LLM", "Page summary", "AuditPlan: page type, intent, target queries, focus per pillar"],
  ["SEO agent", "LLM", "PageFacts + plan + SEO checks", "Score 0–100, summary, ≤ 6 evidence-backed findings"],
  ["GEO agent", "LLM", "PageFacts + plan + GEO checks", "Score 0–100, summary, ≤ 6 evidence-backed findings"],
  ["AEO agent (ADO)", "LLM", "PageFacts + plan + AEO checks", "Score 0–100, summary, ≤ 6 evidence-backed findings"],
  ["SXO agent (SCO)", "LLM", "PageFacts + plan + SXO checks", "Score 0–100, summary, ≤ 6 evidence-backed findings"],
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
          The four pillars map to the assignment brief as follows: SEO and GEO as named, <strong>ADO</strong> through the
          AEO agent (Answer Engine Optimisation) and <strong>SCO</strong> through the SXO agent (Search Experience
          Optimisation).
        </p>
      </PageIntro>

      <section aria-labelledby="flow">
        <h2 id="flow" className="text-2xl font-semibold tracking-tight">
          What happens during one audit?
        </h2>
        <p className="mt-2 max-w-3xl text-muted">
          Each step runs only if the previous one passed. Red boxes are governance gates, blue boxes are AI agents, plain
          boxes are deterministic code.
        </p>
        <ol className="mt-6 grid gap-2">
          {PIPELINE.map((p, i) => (
            <li key={p.label} className={`flex items-start gap-4 rounded-xl border p-4 ${KIND_STYLE[p.kind]}`}>
              <span className="font-mono text-sm text-muted">{String(i + 1).padStart(2, "0")}</span>
              <span>
                <span className="font-semibold">{p.label}</span>
                <span className="block text-sm text-muted">{p.note}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="roster" className="mt-14">
        <h2 id="roster" className="text-2xl font-semibold tracking-tight">
          Which agents are there, and what does each one do?
        </h2>
        <div className="mt-4 overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Agent roster</caption>
            <thead className="bg-soft text-xs uppercase tracking-wider text-muted">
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
            <strong>Bounded AI influence.</strong> Scores start from 37 deterministic checks; AI opinion can move a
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
