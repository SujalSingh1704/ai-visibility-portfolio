"use client";

import { useMemo, useRef, useState } from "react";
import type { AuditEvent, FinalReport, StepId } from "@/agents/events";
import type { Finding, Pillar } from "@/agents/schemas";
import type { Verdict } from "@/governance/types";

type RunStatus = "idle" | "running" | "done" | "blocked" | "error";
type StepState = { status: "pending" | "running" | "done" | "skipped" | "failed"; detail?: string };
type AgentState = { status: "pending" | "running" | "done" | "skipped" | "failed"; ms?: number; detail?: string };

const STEPS: { id: StepId; label: string }[] = [
  { id: "rulebook", label: "Read and validate the rulebook" },
  { id: "pre_run", label: "Pre-run governance checks" },
  { id: "fetch", label: "Fetch page (SSRF-safe, robots-aware)" },
  { id: "extract", label: "Extract measurable page facts" },
  { id: "checks", label: "Run 37 deterministic checks" },
  { id: "orchestrator", label: "Orchestrator agent plans the audit" },
  { id: "specialists", label: "SEO · GEO · AEO (ADO) · SXO (SCO) agents (parallel)" },
  { id: "review", label: "Content optimiser + critic agents" },
  { id: "output", label: "Output governance checks" },
  { id: "report", label: "Final report" },
];

const AGENTS = [
  { id: "orchestrator", label: "Orchestrator" },
  { id: "seo", label: "SEO" },
  { id: "geo", label: "GEO" },
  { id: "aeo", label: "AEO (ADO)" },
  { id: "sxo", label: "SXO (SCO)" },
  { id: "optimiser", label: "Optimiser" },
  { id: "critic", label: "Critic" },
] as const;

const PILLARS: Pillar[] = ["SEO", "GEO", "AEO", "SXO"];

function initialSteps(): Record<StepId, StepState> {
  return Object.fromEntries(STEPS.map((s) => [s.id, { status: "pending" }])) as Record<StepId, StepState>;
}
function initialAgents(): Record<string, AgentState> {
  return Object.fromEntries(AGENTS.map((a) => [a.id, { status: "pending" }]));
}

function tone(score: number) {
  return score >= 80 ? "text-ok" : score >= 50 ? "text-warn" : "text-bad";
}

const ICON: Record<StepState["status"], string> = { pending: "○", running: "◐", done: "✓", skipped: "–", failed: "✕" };
const ICON_TONE: Record<StepState["status"], string> = {
  pending: "text-muted",
  running: "text-accent pulse-dot",
  done: "text-ok",
  skipped: "text-muted",
  failed: "text-bad",
};

function toMarkdown(r: FinalReport): string {
  const lines = [
    `# Visibility Lab report — ${r.finalUrl}`,
    "",
    `- Audited: ${r.auditedAt}  `,
    `- Mode: ${r.mode === "ai" ? "AI agents + deterministic checks" : "deterministic checks only"}  `,
    `- Rulebook: v${r.rulebook.version} (sha256 ${r.rulebook.sha256.slice(0, 12)}…)  `,
    `- Overall: **${r.overall}/100**`,
    "",
    "| Pillar | Final | Measured base | AI view | Checks passed |",
    "|---|---|---|---|---|",
    ...PILLARS.map((p) => {
      const s = r.scores[p];
      return `| ${p} | ${s.final} | ${s.base} | ${s.ai ?? "—"} | ${s.passed}/${s.total} |`;
    }),
    "",
    "## Prioritised findings",
    "",
    ...r.findings.map(
      (f, i) =>
        `${i + 1}. **[${f.pillar} · ${f.severity}] ${f.title}** (${f.id}, ${f.source === "agent" ? "AI" : "check"})\n   - Evidence: \`${f.evidence.field}\` = ${f.evidence.observed}\n   - Fix: ${f.recommendation}`,
    ),
  ];
  if (r.suggestions) {
    lines.push(
      "",
      "## Suggested fixes (AI-drafted — review before use)",
      "",
      `- **Title:** ${r.suggestions.title}`,
      `- **Meta description:** ${r.suggestions.metaDescription}`,
      `- **Answer block:** ${r.suggestions.answerBlock}`,
      "",
      ...r.suggestions.faqs.map((f) => `- **Q:** ${f.q}\n  **A:** ${f.a}`),
      ...(r.suggestions.jsonLd ? ["", "```json", JSON.stringify(r.suggestions.jsonLd, null, 2), "```"] : []),
    );
  }
  lines.push("", "---", r.disclaimer);
  return lines.join("\n");
}

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="rounded-md border border-line px-2 py-1 text-xs hover:bg-soft"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          setDone(false);
        }
      }}
    >
      {done ? "Copied" : "Copy"}
    </button>
  );
}

function VerdictTable({ title, verdict, note }: { title: string; verdict: Verdict; note?: string }) {
  return (
    <details className="rounded-lg border border-line bg-card p-3" open={!verdict.passed}>
      <summary className="cursor-pointer text-sm font-medium">
        <span className={verdict.passed ? "text-ok" : "text-bad"}>{verdict.passed ? "✓" : "✕"}</span> {title}
        {note ? <span className="text-muted"> — {note}</span> : null}
        <span className="text-muted">
          {" "}
          ({verdict.results.filter((r) => r.passed).length}/{verdict.results.length} passed)
        </span>
      </summary>
      <ul className="mt-2 space-y-1 text-sm">
        {verdict.results.map((r) => (
          <li key={r.id} className="flex gap-2">
            <span className={r.passed ? "text-ok" : r.severity === "block" ? "text-bad" : "text-warn"}>
              {r.passed ? "✓" : r.severity === "block" ? "✕" : "!"}
            </span>
            <span>
              <span className="font-mono text-xs">{r.id}</span> {r.title}
              <span className="block text-muted">{r.message}</span>
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}

function FindingCard({ f }: { f: Finding }) {
  const sev = { critical: "bg-bad text-bg", high: "bg-warn text-bg", medium: "bg-soft", low: "bg-soft" }[f.severity];
  return (
    <li className="rounded-xl border border-line bg-card p-4">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded px-2 py-0.5 font-medium ${sev}`}>{f.severity}</span>
        <span className="rounded bg-soft px-2 py-0.5">{f.pillar}</span>
        <span className="font-mono text-muted">{f.id}</span>
        <span className="text-muted">
          {f.source === "agent" ? "AI agent" : "measured check"} · effort {f.effort}
        </span>
      </div>
      <p className="mt-2 font-semibold">{f.title}</p>
      <p className="mt-1 text-sm text-muted">
        Evidence: <code className="font-mono">{f.evidence.field}</code> = {f.evidence.observed}
      </p>
      <p className="mt-2 text-sm leading-relaxed">{f.recommendation}</p>
    </li>
  );
}

export function LabClient({ siteUrl }: { siteUrl: string }) {
  const [url, setUrl] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<RunStatus>("idle");
  const [steps, setSteps] = useState(initialSteps);
  const [agents, setAgents] = useState(initialAgents);
  const [gov, setGov] = useState<{ key: string; title: string; verdict: Verdict; note?: string }[]>([]);
  const [rulebook, setRulebook] = useState<Extract<AuditEvent, { type: "rulebook" }> | null>(null);
  const [report, setReport] = useState<FinalReport | null>(null);
  const [blocked, setBlocked] = useState<{ stage: string; reasons: string[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Pillar | "ALL">("ALL");
  const events = useRef<AuditEvent[]>([]);
  const terminal = useRef(false);

  const shownFindings = useMemo(
    () => (report ? report.findings.filter((f) => filter === "ALL" || f.pillar === filter) : []),
    [report, filter],
  );

  function handle(e: AuditEvent) {
    events.current.push(e);
    if (e.type === "blocked" || e.type === "result" || e.type === "error") {
      terminal.current = true;
      // Anything that never started did not run — show it as skipped, not pending.
      setAgents((a) =>
        Object.fromEntries(Object.entries(a).map(([k, v]) => [k, v.status === "pending" ? { ...v, status: "skipped" } : v])),
      );
      setSteps((s) =>
        Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v.status === "pending" ? { ...v, status: "skipped" } : v])) as Record<StepId, StepState>,
      );
    }
    switch (e.type) {
      case "rulebook":
        setRulebook(e);
        break;
      case "step":
        setSteps((s) => ({ ...s, [e.step]: { status: e.status, detail: e.detail } }));
        break;
      case "agent":
        setAgents((a) => ({ ...a, [e.agent]: { status: e.status, ms: e.ms, detail: e.detail } }));
        break;
      case "governance": {
        const title =
          e.stage === "pre_run" ? "Pre-run rules" : e.stage === "output" ? "Output rules" : `Agent rules — ${e.agent}`;
        setGov((g) => [...g, { key: `${e.stage}-${e.agent ?? ""}-${g.length}`, title, verdict: e.verdict, note: e.note }]);
        break;
      }
      case "blocked":
        setBlocked({ stage: e.stage, reasons: e.reasons });
        setStatus("blocked");
        break;
      case "result":
        setReport(e.report);
        setStatus("done");
        break;
      case "error":
        setError(e.message);
        setStatus("error");
        break;
    }
  }

  async function run(target = url) {
    setStatus("running");
    setSteps(initialSteps());
    setAgents(initialAgents());
    setGov([]);
    setRulebook(null);
    setReport(null);
    setBlocked(null);
    setError(null);
    events.current = [];
    terminal.current = false;
    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: target, consent }),
      });
      if (!res.ok || !res.body) {
        const j = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error ?? `Request failed (HTTP ${res.status})`);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let idx: number;
        while ((idx = buf.indexOf("\n\n")) !== -1) {
          const chunk = buf.slice(0, idx);
          buf = buf.slice(idx + 2);
          const line = chunk.split("\n").find((l) => l.startsWith("data: "));
          if (line) handle(JSON.parse(line.slice(6)) as AuditEvent);
        }
      }
      if (!terminal.current) {
        setError("The connection closed before the audit finished (it may have timed out). Please try again.");
        setStatus("error");
      }
    } catch (e) {
      setError((e as Error).message);
      setStatus("error");
    }
  }

  const running = status === "running";
  const started = status !== "idle";

  return (
    <div>
      <form
        className="rounded-2xl border border-line bg-card p-5"
        onSubmit={(ev) => {
          ev.preventDefault();
          if (url.trim()) void run(url.trim());
        }}
      >
        <label htmlFor="audit-url" className="text-sm font-medium">
          Page URL to audit
        </label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <input
            id="audit-url"
            type="url"
            inputMode="url"
            required
            placeholder="https://example.com/page"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 py-2.5 font-mono text-sm"
          />
          <button
            type="submit"
            disabled={running}
            className="rounded-lg bg-accent px-5 py-2.5 font-medium text-accent-fg hover:opacity-90 disabled:opacity-50"
          >
            {running ? "Auditing…" : "Run audit"}
          </button>
        </div>
        <label className="mt-4 flex items-start gap-2 text-sm text-muted">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1" />
          <span>
            I may audit this URL, and I agree that its public text (with emails and phone numbers removed) is sent to an
            AI provider for analysis. <span className="font-mono text-xs">(rule PRE-03)</span>
          </span>
        </label>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <span className="py-1 text-muted">Try:</span>
          <button type="button" className="rounded-md border border-line px-2 py-1 hover:bg-soft" onClick={() => setUrl(siteUrl)}>
            This site
          </button>
          <button type="button" className="rounded-md border border-line px-2 py-1 hover:bg-soft" onClick={() => setUrl("https://example.com/")}>
            example.com
          </button>
          <button
            type="button"
            className="rounded-md border border-line px-2 py-1 hover:bg-soft"
            onClick={() => setUrl("http://169.254.169.254/latest/meta-data/")}
            title="A cloud-metadata address — the SSRF guard (PRE-02) should block it"
          >
            Blocked demo (SSRF)
          </button>
        </div>
      </form>

      {started ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <section aria-labelledby="timeline" className="rounded-2xl border border-line bg-card p-5">
            <h2 id="timeline" className="font-semibold">
              Live pipeline
            </h2>
            <ol className="mt-3 space-y-2 text-sm">
              {STEPS.map((s) => {
                const st = steps[s.id];
                return (
                  <li key={s.id} className="flex gap-3">
                    <span aria-hidden className={`w-4 text-center ${ICON_TONE[st.status]}`}>
                      {ICON[st.status]}
                    </span>
                    <span>
                      {s.label}
                      {st.detail ? <span className="block text-xs text-muted">{st.detail}</span> : null}
                    </span>
                  </li>
                );
              })}
            </ol>
            <h3 className="mt-5 text-sm font-semibold">Agents</h3>
            <ul className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              {AGENTS.map((a) => {
                const st = agents[a.id];
                return (
                  <li key={a.id} className="rounded-lg border border-line p-2" title={st.detail}>
                    <span className={ICON_TONE[st.status]}>{ICON[st.status]}</span> {a.label}
                    <span className="block text-muted">{st.ms ? `${(st.ms / 1000).toFixed(1)} s` : st.status}</span>
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="gov" className="rounded-2xl border border-line bg-card p-5">
            <h2 id="gov" className="font-semibold">
              Governance trace
            </h2>
            {rulebook ? (
              <p className="mt-2 text-sm text-muted">
                Rulebook {rulebook.ok ? `v${rulebook.version}` : "INVALID"}
                {rulebook.sha256 ? <> · sha256 <span className="font-mono">{rulebook.sha256.slice(0, 12)}…</span></> : null}
                {rulebook.status ? (
                  <> · {rulebook.status.approved ? `approved by ${rulebook.status.approvedBy}` : "draft (not approved)"}</>
                ) : null}
              </p>
            ) : null}
            <div className="mt-3 space-y-2">
              {gov.map((g) => (
                <VerdictTable key={g.key} title={g.title} verdict={g.verdict} note={g.note} />
              ))}
            </div>
          </section>
        </div>
      ) : null}

      {blocked ? (
        <div role="alert" className="mt-6 rounded-2xl border border-bad p-5">
          <p className="font-semibold text-bad">⛔ Blocked by governance ({blocked.stage})</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {blocked.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-muted">Nothing after this point ran. This is the rulebook doing its job.</p>
        </div>
      ) : null}

      {error ? (
        <div role="alert" className="mt-6 rounded-2xl border border-warn p-5 text-sm">
          <p className="font-semibold text-warn">The audit could not finish</p>
          <p className="mt-1">{error}</p>
        </div>
      ) : null}

      {report ? (
        <section aria-labelledby="results" className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="results" className="text-2xl font-semibold tracking-tight">
                Results for <span className="break-all">{report.finalUrl}</span>
              </h2>
              <p className="mt-1 text-sm text-muted">
                {report.mode === "ai" ? "AI agents + deterministic checks" : `Deterministic checks only (${report.modeReason})`}
                {report.cached ? " · cached" : ""} · {(report.timings.total / 1000).toFixed(1)} s
                {report.usage.calls ? ` · ${report.usage.calls} AI calls · ≈ $${report.usage.estCostUsd.toFixed(4)}` : ""}
              </p>
            </div>
            <div className="flex gap-2 text-sm">
              <button
                type="button"
                className="rounded-lg border border-line px-3 py-2 hover:bg-soft"
                onClick={() => download(`visibility-lab-${report.runId}.md`, toMarkdown(report), "text/markdown")}
              >
                Download report (.md)
              </button>
              <button
                type="button"
                className="rounded-lg border border-line px-3 py-2 hover:bg-soft"
                onClick={() =>
                  download(`visibility-lab-trace-${report.runId}.json`, JSON.stringify({ report, events: events.current }, null, 2), "application/json")
                }
              >
                Download trace (.json)
              </button>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-5">
            <div className="rounded-2xl border border-line bg-card p-5 sm:col-span-1">
              <p className="text-sm text-muted">Overall</p>
              <p className={`text-4xl font-semibold ${tone(report.overall)}`}>{report.overall}</p>
            </div>
            {PILLARS.map((p) => {
              const s = report.scores[p];
              return (
                <div key={p} className="rounded-2xl border border-line bg-card p-5">
                  <p className="text-sm text-muted">{p}</p>
                  <p className={`text-3xl font-semibold ${tone(s.final)}`}>{s.final}</p>
                  <p className="mt-1 text-xs text-muted">
                    measured {s.base}
                    {s.ai !== null ? ` · AI ${s.ai}` : ""} · {s.passed}/{s.total} checks
                  </p>
                </div>
              );
            })}
          </div>

          {report.plan ? (
            <div className="mt-6 rounded-2xl border border-line bg-card p-5 text-sm">
              <p className="font-semibold">Orchestrator plan</p>
              <p className="mt-1 text-muted">
                Page type <strong>{report.plan.pageType}</strong> · intent: {report.plan.primaryIntent}
              </p>
              <p className="mt-1 text-muted">Target queries: {report.plan.targetQueries.join(" · ")}</p>
            </div>
          ) : null}

          {Object.keys(report.summaries).length ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {PILLARS.filter((p) => report.summaries[p]).map((p) => (
                <div key={p} className="rounded-xl border border-line bg-card p-4 text-sm">
                  <p className="font-semibold">{p} agent</p>
                  <p className="mt-1 text-muted">{report.summaries[p]}</p>
                </div>
              ))}
            </div>
          ) : null}

          <div className="mt-8 flex flex-wrap items-center gap-2">
            <h3 className="mr-2 text-lg font-semibold">Findings ({report.findings.length})</h3>
            {(["ALL", ...PILLARS] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setFilter(p)}
                aria-pressed={filter === p}
                className={`rounded-md border px-2.5 py-1 text-xs ${filter === p ? "border-accent text-accent" : "border-line"}`}
              >
                {p}
              </button>
            ))}
          </div>
          <ul className="mt-4 grid gap-3">
            {shownFindings.map((f) => (
              <FindingCard key={f.id} f={f} />
            ))}
            {shownFindings.length === 0 ? <li className="text-sm text-muted">No findings here — nice.</li> : null}
          </ul>

          {report.suggestions ? (
            <div className="mt-10">
              <h3 className="text-lg font-semibold">Ready-to-paste fixes (Content optimiser agent)</h3>
              <p className="text-sm text-muted">AI-drafted from the page&apos;s own facts. Review before publishing.</p>
              <dl className="mt-4 grid gap-3">
                {(
                  [
                    ["Title", report.suggestions.title],
                    ["Meta description", report.suggestions.metaDescription],
                    ["Answer block", report.suggestions.answerBlock],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k} className="rounded-xl border border-line bg-card p-4">
                    <dt className="flex items-center justify-between text-sm font-semibold">
                      {k} <CopyButton text={v} />
                    </dt>
                    <dd className="mt-1 text-sm">{v}</dd>
                  </div>
                ))}
                <div className="rounded-xl border border-line bg-card p-4">
                  <dt className="text-sm font-semibold">FAQs</dt>
                  <dd className="mt-1 space-y-2 text-sm">
                    {report.suggestions.faqs.map((f) => (
                      <p key={f.q}>
                        <strong>{f.q}</strong> {f.a}
                      </p>
                    ))}
                  </dd>
                </div>
                {report.suggestions.jsonLd ? (
                  <div className="rounded-xl border border-line bg-card p-4">
                    <dt className="flex items-center justify-between text-sm font-semibold">
                      JSON-LD <CopyButton text={JSON.stringify(report.suggestions.jsonLd, null, 2)} />
                    </dt>
                    <dd>
                      <pre className="mt-2 overflow-x-auto rounded-lg bg-soft p-3 text-xs">
                        {JSON.stringify(report.suggestions.jsonLd, null, 2)}
                      </pre>
                    </dd>
                  </div>
                ) : null}
              </dl>
            </div>
          ) : null}

          {report.dropped.length ? (
            <div className="mt-8 rounded-2xl border border-line bg-card p-5 text-sm">
              <p className="font-semibold">Removed by the critic agent ({report.dropped.length})</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
                {report.dropped.map((d) => (
                  <li key={d.id}>
                    <span className="font-mono text-xs">{d.id}</span> — {d.reason}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <p className="mt-8 text-xs leading-relaxed text-muted">{report.disclaimer}</p>
        </section>
      ) : null}
    </div>
  );
}
