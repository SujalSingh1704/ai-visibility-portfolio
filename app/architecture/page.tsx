import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { PageIntro, SectionHead } from "@/components/SiteChrome";
import { Legend, Pill, ScoreBars, StackedBar, StatCard } from "@/components/Viz";
import { loadRulebook } from "@/governance/loader";
import type { AgentName } from "@/governance/schema";
import { breadcrumbLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";
import { CHECKS } from "@/tools/heuristics";

export const metadata = pageMeta({
  title: "Multi-Agent Architecture of Visibility Lab",
  description:
    "How Visibility Lab works: a governance layer, deterministic tools and seven AI agents with typed contracts, shown step by step with diagrams.",
  path: "/architecture",
});

type Kind = "gov" | "tool" | "agent";

const LANES: { kind: Kind; name: string; text: string }[] = [
  { kind: "gov", name: "Governance", text: "Reads the rulebook and authorises every step" },
  { kind: "tool", name: "Tools", text: "Deterministic code; the only part that touches the network" },
  { kind: "agent", name: "Agents", text: "Seven LLM agents with typed JSON contracts and no tools" },
];

const PIPELINE: { label: string; kind: Kind; note: string; parallel?: string[] }[] = [
  { label: "Rulebook loader", kind: "gov", note: "Read, validate, hash, check approval and review date" },
  { label: "Pre-run gate", kind: "gov", note: "URL, SSRF guard, consent, blocklist, rate limit, robots.txt, budget" },
  { label: "Fetcher", kind: "tool", note: "SSRF-safe GET, redirect re-checks, size and time caps" },
  { label: "Extractor", kind: "tool", note: "HTML → typed PageFacts (60+ fields)" },
  { label: `${CHECKS.length} checks`, kind: "tool", note: "Deterministic base score per pillar" },
  { label: "Orchestrator", kind: "agent", note: "Page type, intent, target queries, focus per pillar" },
  { label: "Specialists", kind: "agent", note: "Run in parallel", parallel: ["SEO", "GEO", "ADO", "SCO"] },
  { label: "Review", kind: "agent", note: "Run in parallel", parallel: ["Optimiser", "Critic"] },
  { label: "Output gate", kind: "gov", note: "Evidence, spam policy, guarantees, PII, score bounds, JSON-LD" },
  { label: "Report + audit log", kind: "tool", note: "Logged with the rulebook version and hash" },
];

const NODE_STYLE: Record<Kind, string> = {
  gov: "bg-card ring-1 ring-fg",
  tool: "bg-card ring-1 ring-line",
  agent: "bg-accent/[0.07] ring-1 ring-accent/40",
};
const DOT: Record<Kind, string> = { gov: "bg-fg", tool: "bg-subtle", agent: "bg-accent" };
const COL: Record<Kind, string> = { gov: "md:col-start-2", tool: "md:col-start-3", agent: "md:col-start-4" };

const AGENTS: { key: AgentName; name: string; input: string; output: string }[] = [
  { key: "orchestrator", name: "Orchestrator", input: "Page summary", output: "AuditPlan: page type, intent, target queries, focus per pillar" },
  { key: "seo", name: "SEO agent", input: "PageFacts, plan, SEO checks", output: "Score 0–100, summary, ≤ 6 evidence-backed findings" },
  { key: "geo", name: "GEO agent", input: "PageFacts, plan, GEO checks", output: "Score 0–100, summary, ≤ 6 evidence-backed findings" },
  { key: "ado", name: "ADO agent", input: "PageFacts, plan, ADO checks", output: "Score 0–100, summary, ≤ 6 evidence-backed findings" },
  { key: "sco", name: "SCO agent", input: "PageFacts, plan, SCO checks", output: "Score 0–100, summary, ≤ 6 evidence-backed findings" },
  { key: "optimiser", name: "Content optimiser", input: "Top issues, PageFacts", output: "Title, meta description, answer block, 3 FAQs, JSON-LD" },
  { key: "critic", name: "Critic", input: "All findings, PageFacts", output: "Keep or drop with reasons and priorities; cannot drop measured checks" },
];

const PRINCIPLES = [
  ["Read before run, fail closed", "The rulebook is loaded on every request. Invalid, unapproved or expired stops everything; there is no “no rules” fallback."],
  ["Least privilege", "Agents have no tools. Only deterministic code fetches pages, so a prompt injection in an audited page has nothing to act with."],
  ["Evidence or it did not happen", "Every finding cites a measured PageFacts field. The critic and the output gate remove anything unsupported."],
  ["Typed contracts", "Each agent replies against a strict JSON Schema and is validated with Zod; one repair retry, then the step is skipped."],
  ["Parallelism", "Specialists run together, then the optimiser and critic, keeping a full audit inside a 60-second serverless limit."],
  ["Graceful degradation", "Without an API key, or once the daily budget is spent, the Lab runs the deterministic checks only and says so."],
] as const;

const CALIBRATION = [
  { what: "Title length", from: "30–60", to: "30–70 chars", why: "Google, HubSpot and Gainframe publish 65–106 character titles." },
  { what: "Description length", from: "70–160", to: "70–170 chars", why: "Walmart ships 179; longer text is only cut off in results." },
  { what: "Article checks", from: "every page", to: "content pages", why: "None of the five home pages use article patterns, by design." },
  { what: "Breadcrumbs", from: "every page", to: "not on home", why: "A home page has no trail to show." },
  { what: "llms.txt · potentialAction · sameAs", from: "medium–high", to: "low weight", why: "Only HubSpot has llms.txt; only Walmart declares an action." },
  { what: "Unnamed links", from: "zero", to: "≤ 2% of links", why: "Leaders carry one stray icon link; that is not a failure." },
];

const SCORES = [
  { label: "HubSpot", sub: "GEO article", value: 98 },
  { label: "This site", sub: "Home page", value: 98 },
  { label: "Walmart", sub: "Home page", value: 94 },
  { label: "HubSpot", sub: "Home page", value: 94 },
  { label: "Gainframe", sub: "Home page", value: 89 },
  { label: "Gainframe", sub: "Case study", value: 89 },
  { label: "Google", sub: "Home page, a search box", value: 46, dim: true },
  { label: "Amazon", sub: "Blocks AI crawlers, no JSON-LD", value: 39, dim: true },
];

const STACK = [
  ["Framework", "Next.js 16 · TypeScript · Vercel"],
  ["Models", "gpt-oss-20b · gpt-oss-120b · qwen3.8-27b on Groq"],
  ["Contracts", "Zod · strict JSON Schema"],
  ["Parsing", "Cheerio · RFC 9309 robots.txt parser"],
  ["Safety", "ipaddr.js SSRF guard · PII scrubber"],
  ["Tests", "Vitest"],
] as const;

const PILLAR_NAMES = ["SEO", "GEO", "ADO", "SCO"] as const;
const SEV = [
  { key: "high", label: "High severity", className: "bg-fg" },
  { key: "medium", label: "Medium", className: "bg-subtle" },
  { key: "low", label: "Low", className: "bg-subtle/40" },
] as const;

export default function ArchitecturePage() {
  const loaded = loadRulebook();
  const policy = loaded.ok ? loaded.rulebook.agent_policy : null;
  const modelOf = (k: AgentName) =>
    (policy?.agents[k]?.model ?? policy?.defaults.model ?? "—").replace(/^.*\//, "");
  const tokensOf = (k: AgentName) => policy?.agents[k]?.max_tokens ?? policy?.defaults.max_tokens;

  const pillarRows = PILLAR_NAMES.map((p) => {
    const cs = CHECKS.filter((c) => c.pillar === p);
    return {
      p,
      total: cs.length,
      content: cs.filter((c) => c.appliesTo).length,
      segments: SEV.map((s) => ({ label: s.label, value: cs.filter((c) => c.severity === s.key).length, className: s.className })),
    };
  });
  const maxChecks = Math.max(...pillarRows.map((r) => r.total));
  const scoped = CHECKS.filter((c) => c.appliesTo).length;

  return (
    <>
      <PageIntro eyebrow="Architecture" title="How the multi-agent system works" sub="Three layers, ten steps">
        <p>
          Visibility Lab audits a page for <strong>SEO</strong> (Search Engine Optimization), <strong>GEO</strong>{" "}
          (Generative Engine Optimization), <strong>ADO</strong> (Agent Discovery Optimization) and <strong>SCO</strong>{" "}
          (Semantic Content Optimization).
        </p>
        <p>Code measures, agents judge within bounds, and a rulebook decides what may run at each step.</p>
      </PageIntro>

      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="AI agents" value="7" note="1 orchestrator, 4 specialists, optimiser, critic" />
        <StatCard label="Deterministic checks" value={CHECKS.length} note={`${scoped} scoped to content or inner pages`} />
        <StatCard label="Governance gates" value="5" note="Pre-run, agent, output, content, site" />
        <StatCard
          label="Run budget"
          value={policy ? `${policy.run_time_budget_seconds}s` : "—"}
          note={policy ? `${policy.run_token_budget.toLocaleString("en")} tokens max per audit` : undefined}
        />
      </section>

      {/* ── Swimlane flow ─────────────────────────────────────────────── */}
      <section aria-labelledby="flow" className="mt-20">
        <SectionHead
          id="flow"
          title="What happens during one audit?"
          sub="Each step runs only if the one before passed"
          note="Read top to bottom. Each step sits in the lane of the layer that owns it, so you can see control pass between the rulebook, the code and the agents."
        />
        <div className="rounded-3xl bg-soft p-4 sm:p-6">
          <div className="hidden grid-cols-[2.5rem_1fr_1fr_1fr] gap-3 pb-4 md:grid">
            <span />
            {LANES.map((l) => (
              <div key={l.kind} className="px-1">
                <p className="flex items-center gap-2 text-sm font-medium">
                  <span className={`size-2.5 rounded-full ${DOT[l.kind]}`} aria-hidden="true" />
                  {l.name}
                </p>
                <p className="mt-0.5 text-xs text-muted">{l.text}</p>
              </div>
            ))}
          </div>
          <div className="mb-4 md:hidden">
            <Legend items={LANES.map((l) => ({ label: l.name, className: DOT[l.kind] }))} />
          </div>
          <ol className="relative grid gap-2">
            <span className="absolute bottom-4 left-[1.2rem] top-4 w-px bg-line" aria-hidden="true" />
            {PIPELINE.map((s, i) => (
              <li key={s.label} className="relative grid grid-cols-[2.5rem_1fr] items-center gap-3 md:grid-cols-[2.5rem_1fr_1fr_1fr]">
                <span className="relative z-10 flex size-[2.4rem] items-center justify-center rounded-full bg-card font-mono text-xs text-muted ring-1 ring-line">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className={`rounded-2xl px-4 py-3 ${NODE_STYLE[s.kind]} ${COL[s.kind]} md:row-start-1`}>
                  <p className="text-sm font-medium">{s.label}</p>
                  {s.parallel ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {s.parallel.map((p) => (
                        <span key={p} className="rounded-full bg-card px-2.5 py-0.5 text-xs ring-1 ring-accent/30">
                          {p}
                        </span>
                      ))}
                      <span className="self-center text-xs text-muted">∥ {s.note.toLowerCase()}</span>
                    </div>
                  ) : (
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">{s.note}</p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Agent roster ──────────────────────────────────────────────── */}
      <section aria-labelledby="roster" className="mt-20">
        <SectionHead
          id="roster"
          title="Which agents are there?"
          sub="Seven roles, one contract each"
          note="Models and output caps are read from the approved rulebook, so this list always matches what runs. Agents have no tools; they only see the facts the code measured."
        />
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {AGENTS.map((a, i) => (
            <li key={a.key} className={`flex flex-col rounded-3xl p-5 ${i === 0 ? "bg-ink text-ink-fg" : "bg-soft"}`}>
              <div className="flex items-start justify-between gap-3">
                <p className="text-lg font-normal tracking-tight">{a.name}</p>
                <span className={`rounded-full px-2 py-0.5 font-mono text-[0.7rem] ${i === 0 ? "bg-ink-fg/10 text-ink-fg" : "bg-card text-muted ring-1 ring-line"}`}>
                  {modelOf(a.key)}
                </span>
              </div>
              <dl className={`mt-4 grid gap-2 text-[0.8125rem] leading-relaxed ${i === 0 ? "text-ink-muted" : "text-muted"}`}>
                <div>
                  <dt className={`text-xs ${i === 0 ? "text-ink-fg" : "text-fg"}`}>Reads</dt>
                  <dd>{a.input}</dd>
                </div>
                <div>
                  <dt className={`text-xs ${i === 0 ? "text-ink-fg" : "text-fg"}`}>Returns</dt>
                  <dd>{a.output}</dd>
                </div>
              </dl>
              <p className={`mt-auto pt-4 text-xs ${i === 0 ? "text-ink-muted" : "text-subtle"}`}>
                Up to {tokensOf(a.key)?.toLocaleString("en")} output tokens · tools: none
              </p>
            </li>
          ))}
          <li className="flex flex-col justify-between rounded-3xl p-5 ring-1 ring-line">
            <p className="text-lg font-normal tracking-tight">Plus two code components</p>
            <p className="mt-3 text-[0.8125rem] leading-relaxed text-muted">
              The <strong className="font-medium text-fg">governance engine</strong> turns rulebook and stage context into a
              verdict. The <strong className="font-medium text-fg">fetcher and extractor</strong> turn a URL into PageFacts,
              plus robots.txt, llms.txt and sitemap.
            </p>
          </li>
        </ul>
      </section>

      {/* ── Scoring ───────────────────────────────────────────────────── */}
      <section aria-labelledby="scoring" className="mt-20">
        <SectionHead
          id="scoring"
          title="How is a score made?"
          sub="Code sets it, AI can only nudge it"
          note="Each pillar's base score comes from weighted deterministic checks. The specialist agent proposes its own score, but the final score is clamped to within 15 points of the base, so two runs on the same page land close together."
        />
        <div className="grid gap-3 lg:grid-cols-[1.25fr_1fr]">
          <div className="rounded-3xl bg-soft p-6">
            <p className="text-sm font-medium">Checks per pillar, by severity</p>
            <div className="mt-2">
              <Legend items={SEV.map((s) => ({ label: s.label, className: s.className }))} />
            </div>
            <ul className="mt-6 space-y-5">
              {pillarRows.map((r) => (
                <li key={r.p} className="grid grid-cols-[3rem_1fr_auto] items-center gap-4">
                  <span className="text-sm font-medium">{r.p}</span>
                  <StackedBar segments={r.segments} max={maxChecks} />
                  <span className="w-28 text-right text-xs tabular-nums text-muted">
                    <span className="text-sm text-fg">{r.total}</span> · {r.content} scoped
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl bg-soft p-6">
            <p className="text-sm font-medium">Example: the ±15 clamp</p>
            <p className="mt-1 text-xs text-muted">Base 72 from checks. The agent says 95. The report shows 87.</p>
            <div className="relative mt-10 h-2.5 rounded-full bg-line/70" role="img" aria-label="Scale 0 to 100: base 72, allowed band 57 to 87, AI proposal 95 clamped to 87">
              <span className="absolute inset-y-0 rounded-full bg-accent/25" style={{ left: "57%", width: "30%" }} />
              <span className="absolute inset-y-0 left-0 rounded-full bg-fg" style={{ width: "72%" }} />
              {[
                { at: 72, label: "base 72", top: true },
                { at: 87, label: "final 87", top: false },
                { at: 95, label: "AI 95", top: true, dashed: true },
              ].map((m) => (
                <span key={m.label} className="absolute -inset-y-2" style={{ left: `${m.at}%` }}>
                  <span className={`absolute inset-y-0 w-px ${m.dashed ? "border-l border-dashed border-subtle" : "bg-accent"}`} />
                  <span
                    className={`absolute -translate-x-1/2 whitespace-nowrap text-[0.7rem] tabular-nums ${m.top ? "-top-5 text-muted" : "top-[1.6rem] font-medium text-accent"}`}
                  >
                    {m.label}
                  </span>
                </span>
              ))}
            </div>
            <div className="mt-12 flex justify-between text-[0.7rem] text-subtle">
              <span>0</span>
              <span>allowed band 57–87</span>
              <span>100</span>
            </div>
            <p className="mt-6 rounded-2xl bg-card p-3 font-mono text-xs">final = base + clamp(AI − base, −15, +15)</p>
          </div>
        </div>
      </section>

      {/* ── Principles ────────────────────────────────────────────────── */}
      <section aria-labelledby="design" className="mt-20">
        <SectionHead id="design" title="Why is it designed this way?" sub="Six rules the code follows" />
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PRINCIPLES.map(([t, d], i) => (
            <li key={t} className="rounded-3xl bg-soft p-5">
              <p className="font-mono text-xs text-subtle">{String(i + 1).padStart(2, "0")}</p>
              <p className="mt-3 font-medium">{t}</p>
              <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted">{d}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Calibration ───────────────────────────────────────────────── */}
      <section aria-labelledby="calibration" className="mt-20">
        <SectionHead
          id="calibration"
          title="How are the checks calibrated?"
          sub="Tuned against sites that lead"
          note="Amazon, Walmart, Gainframe, HubSpot and Google were audited, home pages and GEO articles. Where all of them deliberately do something else, the rule was relaxed or scoped, so a strong site is not marked down for a sensible choice."
        />
        <div className="grid gap-3 lg:grid-cols-[1fr_1fr]">
          <ul className="grid gap-2">
            {CALIBRATION.map((c) => (
              <li key={c.what} className="rounded-2xl bg-soft p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="mr-auto text-sm font-medium">{c.what}</p>
                  <span className="text-xs text-subtle line-through">{c.from}</span>
                  <span className="text-xs text-subtle" aria-hidden="true">
                    →
                  </span>
                  <Pill tone="ink">{c.to}</Pill>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">{c.why}</p>
              </li>
            ))}
          </ul>
          <div className="rounded-3xl bg-soft p-6">
            <p className="text-sm font-medium">Overall score after calibration</p>
            <p className="mt-1 text-xs text-muted">Deterministic mode, so the numbers are reproducible.</p>
            <div className="mt-6">
              <ScoreBars rows={SCORES} reference={{ value: 80, label: "80: the level a well-built page should reach" }} />
            </div>
            <p className="mt-6 text-xs leading-relaxed text-muted">
              The two low scores are earned. Google&apos;s home page has almost no content, and Amazon blocks every AI
              crawler in robots.txt and ships no structured data. From some networks Amazon answers with an HTTP 202 bot
              check instead of the page; Visibility Lab refuses to score that and explains why.
            </p>
          </div>
        </div>
      </section>

      {/* ── Stack ─────────────────────────────────────────────────────── */}
      <section aria-labelledby="stack" className="mt-20">
        <SectionHead
          id="stack"
          title="Which technologies are used?"
          note={
            <>
              The rulebook that controls all of this is published on the{" "}
              <Link href="/governance" className="underline decoration-subtle hover:text-fg">
                governance page
              </Link>
              .
            </>
          }
        />
        <dl className="grid gap-px overflow-hidden rounded-3xl bg-line sm:grid-cols-2 lg:grid-cols-3">
          {STACK.map(([k, v]) => (
            <div key={k} className="bg-soft p-5">
              <dt className="text-xs text-muted">{k}</dt>
              <dd className="mt-1 text-sm">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Architecture", path: "/architecture" }])} />
    </>
  );
}
