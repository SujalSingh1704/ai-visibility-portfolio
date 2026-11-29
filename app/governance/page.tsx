import Link from "next/link";
import { GovernanceLive } from "@/components/GovernanceLive";
import { JsonLd } from "@/components/JsonLd";
import { PageIntro, SectionHead } from "@/components/SiteChrome";
import { Donut, Legend, Pill, StackedBar, StatCard } from "@/components/Viz";
import { MANDATORY } from "@/governance/checks";
import { loadRulebook, stageRules } from "@/governance/loader";
import type { Rule } from "@/governance/schema";
import type { Stage } from "@/governance/types";
import { breadcrumbLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";

// Read the rulebook on every request, so this page always shows the rules actually in force.
export const dynamic = "force-dynamic";

export const metadata = pageMeta({
  title: "Governance Rulebook and Compliance Status",
  description:
    "The rulebook that governs Visibility Lab and this website: every rule, when it is enforced, its approval status and recent audit outcomes.",
  path: "/governance",
});

const STAGES: { stage: Stage; title: string; short: string; when: string }[] = [
  { stage: "pre_run", title: "Pre-run rules", short: "Pre-run", when: "Before any page is fetched or any AI model is called." },
  { stage: "agent", title: "Agent rules", short: "Agent", when: "Before each individual AI agent is allowed to run." },
  { stage: "output", title: "Output rules", short: "Output", when: "On the finished report before anyone sees it; one repair pass, then fail-closed." },
  { stage: "content", title: "Content rules", short: "Content", when: "On the source content before the site is compiled." },
  { stage: "site", title: "Site rules", short: "Site", when: "At build time, by crawling the generated site. A failure stops the deploy." },
];

const TRACKS: { name: string; steps: { label: string; stage?: Stage }[] }[] = [
  {
    name: "Every audit",
    steps: [{ label: "Load rulebook" }, { label: "Pre-run", stage: "pre_run" }, { label: "Agent", stage: "agent" }, { label: "Output", stage: "output" }, { label: "Report" }],
  },
  {
    name: "Every build",
    steps: [{ label: "Load rulebook" }, { label: "Content", stage: "content" }, { label: "Compile" }, { label: "Site crawl", stage: "site" }, { label: "Deploy" }],
  },
];

const CHANGE_STEPS = [
  ["Edit", "Change governance/rulebook.yaml and bump its version."],
  ["Validate", "The loader parses it against a strict schema; core rules cannot be removed or downgraded."],
  ["Approve", "The owner sets the approval fields. Until then it is a draft and every audit is refused."],
  ["Record", "Each audit logs the rulebook version and SHA-256 hash, so anyone can verify which rules applied."],
] as const;

const DAY = 86_400_000;

export default function GovernancePage() {
  const loaded = loadRulebook();
  const mandatory = new Set(MANDATORY.map((m) => `${m.stage}:${m.check}`));

  const byStage = loaded.ok ? stageRules(loaded.rulebook) : null;
  const stats = byStage
    ? STAGES.map((s) => {
        const rules: Rule[] = byStage[s.stage];
        return {
          ...s,
          rules,
          block: rules.filter((r) => r.severity === "block").length,
          warn: rules.filter((r) => r.severity === "warn").length,
          core: rules.filter((r) => mandatory.has(`${s.stage}:${r.check}`)).length,
        };
      })
    : [];
  const total = stats.reduce((n, s) => n + s.rules.length, 0);
  const totalBlock = stats.reduce((n, s) => n + s.block, 0);
  const totalCore = stats.reduce((n, s) => n + s.core, 0);
  const maxStage = Math.max(1, ...stats.map((s) => s.rules.length));
  const countOf = (st?: Stage) => stats.find((s) => s.stage === st)?.rules.length;

  // Review window: how far through the approval period we are today.
  let review: { pct: number; daysLeft: number; from: string; to: string } | null = null;
  if (loaded.ok && loaded.status.approvedOn && loaded.status.reviewDue) {
    const from = Date.parse(`${loaded.status.approvedOn}T00:00:00Z`);
    const to = Date.parse(`${loaded.status.reviewDue}T00:00:00Z`);
    const now = Date.now();
    review = {
      pct: Math.min(100, Math.max(0, ((now - from) / (to - from)) * 100)),
      daysLeft: Math.max(0, Math.ceil((to - now) / DAY)),
      from: loaded.status.approvedOn,
      to: loaded.status.reviewDue,
    };
  }

  return (
    <>
      <PageIntro eyebrow="Governance" title="Rulebook and compliance" sub="Read before every run">
        <p>
          One machine-readable rulebook governs both this website and the{" "}
          <Link href="/lab" className="underline">
            Visibility Lab
          </Link>{" "}
          agents. It is read and validated before every audit and every build.
        </p>
        <p>If it is invalid, not approved by its owner, or overdue for review, the system refuses to run.</p>
      </PageIntro>

      {loaded.ok ? (
        <section aria-labelledby="meta">
          <h2 id="meta" className="sr-only">
            Rulebook status
          </h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Version" value={`v${loaded.rulebook.meta.version}`} note={`Owner: ${loaded.rulebook.meta.owner}`} />
            <StatCard
              label="Approval"
              value={loaded.status.approved ? "Approved" : "Draft"}
              tone={loaded.status.approved ? "ok" : "bad"}
              note={loaded.status.approved ? `by ${loaded.status.approvedBy} on ${loaded.status.approvedOn}` : "Awaiting owner approval"}
            />
            <StatCard label="Rules in force" value={total} note={`${totalBlock} blocking · ${totalCore} core invariants`} />
            <StatCard label="SHA-256" value={<span className="font-mono text-base">{loaded.sha256.slice(0, 12)}…</span>} note="Logged with every audit" />
          </div>

          {review ? (
            <div className="mt-3 rounded-3xl bg-soft p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-medium">Review window</p>
                <p className={`text-sm tabular-nums ${review.daysLeft < 14 ? "text-warn" : "text-muted"}`}>
                  {loaded.status.expired ? "Overdue — audits refused" : `${review.daysLeft} days until re-approval is due`}
                </p>
              </div>
              <div
                className="relative mt-4 h-2.5 rounded-full bg-line/70"
                role="img"
                aria-label={`Approved ${review.from}, review due ${review.to}, ${Math.round(review.pct)}% elapsed`}
              >
                <div className="h-full rounded-full bg-fg" style={{ width: `${review.pct}%` }} />
                <span className="absolute -inset-y-1.5 w-0.5 rounded bg-accent" style={{ left: `${review.pct}%` }} aria-hidden="true" />
              </div>
              <div className="mt-2 flex justify-between text-xs text-muted">
                <span>Approved {review.from}</span>
                <span>Review due {review.to}</span>
              </div>
            </div>
          ) : null}
        </section>
      ) : (
        <div role="alert" className="rounded-3xl bg-bad/5 p-5 text-sm ring-1 ring-bad/40">
          <p className="font-medium text-bad">Rulebook invalid — all audits are refused</p>
          <ul className="mt-2 list-disc pl-5">
            {loaded.errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      {/* ── Where rules apply ─────────────────────────────────────────── */}
      {loaded.ok ? (
        <section aria-labelledby="where" className="mt-20">
          <SectionHead
            id="where"
            title="Where does each rule apply?"
            sub="Two paths, five gates"
            note="Audits and builds each pass through their own gates. Every path starts by loading the rulebook, and a blocking failure at any gate stops everything after it."
          />
          <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
            <div className="space-y-3">
              {TRACKS.map((t) => (
                <div key={t.name} className="rounded-3xl bg-soft p-5">
                  <p className="text-sm font-medium">{t.name}</p>
                  <ol className="mt-4 flex flex-wrap items-center gap-y-3">
                    {t.steps.map((s, i) => (
                      <li key={s.label} className="flex items-center">
                        {i > 0 ? (
                          <span className="mx-1.5 text-subtle" aria-hidden="true">
                            →
                          </span>
                        ) : null}
                        <span
                          className={`rounded-2xl px-3.5 py-2 text-sm ${
                            s.stage ? "bg-card ring-1 ring-fg" : "border border-dashed border-subtle/60 text-muted"
                          }`}
                        >
                          {s.label}
                          {s.stage ? <span className="ml-2 text-xs tabular-nums text-muted">{countOf(s.stage)}</span> : null}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>

            <div className="flex flex-col rounded-3xl bg-soft p-5">
              <p className="text-sm font-medium">Rules by gate</p>
              <div className="mt-3">
                <Legend
                  items={[
                    { label: "Block", className: "bg-fg" },
                    { label: "Warn", className: "bg-warn" },
                  ]}
                />
              </div>
              <ul className="mt-5 space-y-3.5">
                {stats.map((s) => (
                  <li key={s.stage} className="grid grid-cols-[4.5rem_1fr_1.5rem] items-center gap-3 text-sm">
                    <span>{s.short}</span>
                    <StackedBar
                      max={maxStage}
                      segments={[
                        { label: "Block", value: s.block, className: "bg-fg" },
                        { label: "Warn", value: s.warn, className: "bg-warn" },
                      ]}
                    />
                    <span className="text-right tabular-nums text-muted">{s.rules.length}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex items-center gap-5 pt-6">
                <Donut
                  size={96}
                  segments={[
                    { label: "Core invariants", value: totalCore, color: "var(--accent)" },
                    { label: "Configurable", value: total - totalCore, color: "var(--subtle)" },
                  ]}
                  center={<span className="text-lg tabular-nums">{total}</span>}
                  caption={`${totalCore} of ${total} rules are core invariants`}
                />
                <p className="text-xs leading-relaxed text-muted">
                  <span className="font-medium text-accent">{totalCore} core</span> rules are invariants written into the
                  code: the rulebook cannot remove or downgrade them.
                </p>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* ── Live ──────────────────────────────────────────────────────── */}
      <section aria-labelledby="live" className="mt-20">
        <SectionHead
          id="live"
          title="What is the live status?"
          sub="Read from the server right now"
          note="Hostnames only. Full URLs, page content and visitor IPs are never shown."
        />
        <GovernanceLive />
      </section>

      {/* ── Site compliance ───────────────────────────────────────────── */}
      <section aria-labelledby="site" className="mt-20">
        <div className="grid items-center gap-8 rounded-3xl bg-ink p-7 text-ink-fg sm:p-10 md:grid-cols-[1.2fr_1fr]">
          <div>
            <h2 id="site" className="text-[1.65rem] font-normal leading-tight sm:text-3xl">
              Is this website compliant?
              <span className="block text-ink-muted">Yes, by construction.</span>
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-ink-muted">
              The build checks the content rules, compiles the site, then starts it and crawls every page against the site
              rules. Any blocking failure stops the deployment, so a live page is a page that passed.
            </p>
          </div>
          <ul className="grid grid-cols-2 gap-2 text-sm">
            {[
              [countOf("content"), "content rules before compiling"],
              [countOf("site"), "site rules on every crawled page"],
              ["0", "blocking failures allowed"],
              ["1", "rulebook shared with the Lab"],
            ].map(([n, t]) => (
              <li key={t} className="rounded-2xl bg-ink-fg/[0.06] p-4">
                <p className="text-2xl tabular-nums">{n}</p>
                <p className="mt-1 text-xs text-ink-muted">{t}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Every rule ────────────────────────────────────────────────── */}
      {loaded.ok ? (
        <section aria-labelledby="rules" className="mt-20">
          <SectionHead
            id="rules"
            title="Which rules are enforced, and when?"
            sub={`All ${total}, grouped by gate`}
            note={
              <>
                <strong className="font-medium text-fg">Block</strong> stops the run; <strong className="font-medium text-fg">warn</strong>{" "}
                is recorded and shown. <strong className="font-medium text-fg">Core</strong> rules cannot be removed from the rulebook.
              </>
            }
          />
          <nav aria-label="Rule groups" className="no-scrollbar -mx-1 mb-8 flex gap-2 overflow-x-auto px-1">
            {stats.map((s) => (
              <a key={s.stage} href={`#rules-${s.stage}`} className="btn btn-secondary shrink-0 !py-1.5 !text-[0.8125rem]">
                {s.short} <span className="tabular-nums text-muted">{s.rules.length}</span>
              </a>
            ))}
          </nav>
          <div className="space-y-12">
            {stats.map((s) => (
              <div key={s.stage}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3">
                  <h3 id={`rules-${s.stage}`} className="text-lg font-medium">
                    {s.title}
                  </h3>
                  <p className="text-sm text-muted">{s.when}</p>
                </div>
                <ul className="mt-4 grid gap-2 md:grid-cols-2">
                  {s.rules.map((r) => (
                    <li key={r.id} className="flex flex-col rounded-2xl bg-soft p-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="mr-auto font-mono text-xs text-muted">{r.id}</span>
                        {mandatory.has(`${s.stage}:${r.check}`) ? <Pill tone="accent">core</Pill> : null}
                        <Pill tone={r.severity === "block" ? "ink" : "warn"}>{r.severity}</Pill>
                      </div>
                      <p className="mt-2 text-sm font-medium">{r.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted">{r.why}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* ── Change process ────────────────────────────────────────────── */}
      <section aria-labelledby="change" className="mt-20">
        <SectionHead id="change" title="How is the rulebook changed?" sub="Four steps, one human approval" />
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {CHANGE_STEPS.map(([t, d], i) => (
            <li key={t} className="relative rounded-3xl bg-soft p-5">
              <span className="flex size-8 items-center justify-center rounded-full bg-card font-mono text-xs ring-1 ring-line">{i + 1}</span>
              <p className="mt-4 font-medium">{t}</p>
              <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted">{d}</p>
            </li>
          ))}
        </ol>
      </section>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Governance", path: "/governance" }])} />
    </>
  );
}
