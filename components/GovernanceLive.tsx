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
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-line bg-card p-4 text-sm">
          <p className="text-muted">Audits right now</p>
          <p className={`mt-1 font-semibold ${rb.ok && rb.status.runnable ? "text-ok" : "text-bad"}`}>
            {rb.ok ? (rb.status.runnable ? "Allowed — rulebook approved" : "Refused — rulebook not runnable") : "Refused — rulebook invalid"}
          </p>
          {rb.ok && !rb.status.runnable ? <p className="mt-1 text-xs text-muted">{rb.status.reasons.join(" ")}</p> : null}
        </div>
        <div className="rounded-xl border border-line bg-card p-4 text-sm">
          <p className="text-muted">AI provider</p>
          <p className="mt-1 font-semibold">
            {data.ai.provider} · {data.ai.configured ? "key configured" : "no key — deterministic mode"}
          </p>
        </div>
        <div className="rounded-xl border border-line bg-card p-4 text-sm">
          <p className="text-muted">Audit log store</p>
          <p className="mt-1 font-semibold">{data.store === "upstash" ? "Upstash Redis (persistent)" : "In-memory (resets on deploy)"}</p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Recent audit runs</caption>
          <thead className="bg-soft text-xs uppercase tracking-wider text-muted">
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
