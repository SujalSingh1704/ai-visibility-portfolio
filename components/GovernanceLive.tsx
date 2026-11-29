"use client";

import { useEffect, useState } from "react";
import type { AuditLogEntry } from "@/lib/audit-log";

interface Live {
  rulebook:
    | { ok: true; version: string; sha256: string; status: { runnable: boolean; approved: boolean; reasons: string[]; reviewDue: string | null } }
    | { ok: false; errors: string[]; sha256: string | null };
  ai: { provider: string; configured: boolean };
  store: "upstash" | "memory";
  runs: AuditLogEntry[];
}

export function GovernanceLive() {
  const [data, setData] = useState<Live | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/governance", { cache: "no-store" })
      .then((r) => r.json())
      .then(setData)
      .catch(() => setErr("Could not load live status."));
  }, []);

  if (err) return <p className="text-sm text-warn">{err}</p>;
  if (!data) return <p className="text-sm text-muted">Loading live status…</p>;

  const rb = data.rulebook;
  const runnable = rb.ok && rb.status.runnable;
  const runs = data.runs;
  const n = (o: AuditLogEntry["outcome"]) => runs.filter((r) => r.outcome === o).length;
  const outcomes = [
    { label: "Completed", value: n("completed"), bar: "bg-ok", text: "text-ok" },
    { label: "Blocked by a rule", value: n("blocked"), bar: "bg-bad", text: "text-bad" },
    { label: "Error", value: n("error"), bar: "bg-warn", text: "text-warn" },
  ];
  const ruleHits = new Map<string, number>();
  for (const r of runs) for (const id of r.blockingRules) ruleHits.set(id, (ruleHits.get(id) ?? 0) + 1);
  const topRules = [...ruleHits.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const aiRuns = runs.filter((r) => r.mode === "ai").length;
  const cost = runs.reduce((s, r) => s + r.estCostUsd, 0);

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className={`rounded-3xl p-5 ${runnable ? "bg-ok/[0.07]" : "bg-bad/[0.07]"}`}>
          <p className="text-xs text-muted">Audits right now</p>
          <p className={`mt-2 flex items-center gap-2 text-xl tracking-tight ${runnable ? "text-ok" : "text-bad"}`}>
            <span className="relative flex size-2.5" aria-hidden="true">
              {runnable ? <span className="absolute inline-flex size-full animate-ping rounded-full bg-ok opacity-50" /> : null}
              <span className={`relative inline-flex size-2.5 rounded-full ${runnable ? "bg-ok" : "bg-bad"}`} />
            </span>
            {rb.ok ? (runnable ? "Allowed" : "Refused") : "Refused"}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            {rb.ok ? (runnable ? "Rulebook approved and within its review window." : rb.status.reasons.join(" ")) : "Rulebook invalid."}
          </p>
        </div>
        <div className="rounded-3xl bg-soft p-5">
          <p className="text-xs text-muted">AI provider</p>
          <p className="mt-2 text-xl capitalize tracking-tight">{data.ai.provider}</p>
          <p className="mt-1.5 text-xs text-muted">{data.ai.configured ? "Key configured: full multi-agent mode" : "No key: deterministic mode only"}</p>
        </div>
        <div className="rounded-3xl bg-soft p-5">
          <p className="text-xs text-muted">Audit log store</p>
          <p className="mt-2 text-xl tracking-tight">{data.store === "upstash" ? "Upstash Redis" : "In memory"}</p>
          <p className="mt-1.5 text-xs text-muted">{data.store === "upstash" ? "Persistent across deploys" : "Resets when the server restarts"}</p>
        </div>
      </div>

      {runs.length > 0 ? (
        <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
          <div className="rounded-3xl bg-soft p-5">
            <div className="flex items-baseline justify-between">
              <p className="text-sm font-medium">Outcome of the last {runs.length} audits</p>
              <p className="text-xs text-muted">
                {aiRuns} with AI · ${cost.toFixed(4)} total
              </p>
            </div>
            <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-line/70" role="img" aria-label={outcomes.map((o) => `${o.label}: ${o.value}`).join(", ")}>
              {outcomes.map((o) => (o.value ? <div key={o.label} className={o.bar} style={{ width: `${(o.value / runs.length) * 100}%` }} /> : null))}
            </div>
            <ul className="mt-4 grid grid-cols-3 gap-2">
              {outcomes.map((o) => (
                <li key={o.label}>
                  <p className={`text-2xl tabular-nums ${o.text}`}>{o.value}</p>
                  <p className="text-xs text-muted">{o.label}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl bg-soft p-5">
            <p className="text-sm font-medium">Rules that stopped runs</p>
            {topRules.length === 0 ? (
              <p className="mt-3 text-xs text-muted">No rule has blocked a recent run.</p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {topRules.map(([id, c]) => (
                  <li key={id} className="grid grid-cols-[4.5rem_1fr_1.5rem] items-center gap-3 text-xs">
                    <span className="font-mono">{id}</span>
                    <span className="h-2 rounded-full bg-line/70">
                      <span className="block h-full rounded-full bg-bad/80" style={{ width: `${(c / topRules[0][1]) * 100}%` }} />
                    </span>
                    <span className="text-right tabular-nums text-muted">{c}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-2xl bg-soft px-2">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Recent audit runs</caption>
          <thead className="text-xs text-muted">
            <tr>
              <th className="px-3 py-2">When (UTC)</th>
              <th className="px-3 py-2">Host</th>
              <th className="px-3 py-2">Outcome</th>
              <th className="px-3 py-2">Rules that blocked</th>
              <th className="px-3 py-2">Mode</th>
              <th className="px-3 py-2">Rulebook</th>
              <th className="px-3 py-2">Cost</th>
            </tr>
          </thead>
          <tbody>
            {data.runs.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-4 text-muted">
                  No audits recorded on this server instance yet.
                </td>
              </tr>
            ) : (
              data.runs.map((r) => (
                <tr key={r.runId} className="border-t border-line">
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">{r.at.replace("T", " ").slice(0, 19)}</td>
                  <td className="px-3 py-2">{r.host ?? "—"}</td>
                  <td className={`px-3 py-2 font-medium ${r.outcome === "completed" ? "text-ok" : r.outcome === "blocked" ? "text-bad" : "text-warn"}`}>
                    {r.outcome}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">{r.blockingRules.join(", ") || "—"}</td>
                  <td className="px-3 py-2">{r.mode ?? "—"}</td>
                  <td className="px-3 py-2 font-mono text-xs">
                    {r.rulebookVersion ? `v${r.rulebookVersion} ${r.rulebookSha256?.slice(0, 8)}` : "—"}
                  </td>
                  <td className="px-3 py-2">${r.estCostUsd.toFixed(4)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
