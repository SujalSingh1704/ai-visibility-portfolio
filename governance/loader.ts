import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";
import { MANDATORY, REGISTRY } from "./checks";
import { RulebookSchema, type Rule, type Rulebook } from "./schema";
import type { Stage } from "./types";


export interface RulebookStatus {
  approved: boolean;
  approvedBy: string | null;
  approvedOn: string | null;
  reviewDue: string | null;
  expired: boolean;
  /** True only when approved AND not past review — the system may run. */
  runnable: boolean;
  reasons: string[];
}

export type LoadResult =
  | { ok: true; rulebook: Rulebook; sha256: string; status: RulebookStatus; loadedAt: string }
  | { ok: false; errors: string[]; sha256: string | null; loadedAt: string };

export function stageRules(rb: Rulebook): Record<Stage, Rule[]> {
  return {
    pre_run: rb.pre_run,
    agent: rb.agent_policy.rules,
    output: rb.output_rules,
    site: rb.site_rules,
    content: rb.content_rules,
  };
}

function addDays(isoDate: string, days: number): Date {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

/** Structural validation. Any error here means the rulebook cannot be trusted at all. */
function structuralErrors(rb: Rulebook): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const byStage = stageRules(rb);

  for (const [stage, rules] of Object.entries(byStage) as [Stage, Rule[]][]) {
    for (const r of rules) {
      if (ids.has(r.id)) errors.push(`Duplicate rule id ${r.id}`);
      ids.add(r.id);
      if (!(r.check in REGISTRY[stage])) errors.push(`${r.id}: unknown check "${r.check}" for stage ${stage}`);
    }
  }
  for (const m of MANDATORY) {
    const rule = byStage[m.stage].find((r) => r.check === m.check);
    if (!rule) errors.push(`Mandatory check "${m.check}" (${m.stage}) is missing — it cannot be removed`);
    else if (rule.severity !== "block") errors.push(`${rule.id}: mandatory check "${m.check}" must have severity block`);
  }
  const ap = rb.agent_policy;
  for (const model of ap.allowed_models) {
    if (!ap.pricing_usd_per_mtok[model]) errors.push(`No pricing for allowed model ${model}`);
  }
  if (!ap.allowed_models.includes(ap.defaults.model)) errors.push(`Default model ${ap.defaults.model} is not allow-listed`);
  for (const [name, cfg] of Object.entries(ap.agents)) {
    for (const m of [cfg.model, ...cfg.fallback_models].filter((x): x is string => !!x)) {
      if (!ap.allowed_models.includes(m)) errors.push(`Agent ${name} uses model ${m}, which is not allow-listed`);
    }
  }
  return errors;
}

export function approvalStatus(rb: Rulebook, now: Date): RulebookStatus {
  const a = rb.meta.approval;
  const reasons: string[] = [];
  const approved = a.status === "approved" && !!a.approved_by && !!a.approved_on;
  if (!approved) reasons.push("Rulebook is a draft — a human owner must approve it (meta.approval) before audits can run");
  let reviewDue: string | null = null;
  let expired = false;
  if (a.approved_on) {
    const due = addDays(a.approved_on, rb.meta.review_every_days);
    reviewDue = due.toISOString().slice(0, 10);
    expired = now > due;
    if (expired) reasons.push(`Rulebook review was due on ${reviewDue} — re-approve it to resume audits`);
    if (new Date(`${a.approved_on}T00:00:00Z`) > now) reasons.push("approved_on is in the future");
  }
  const runnable = approved && !expired && reasons.length === 0;
  return { approved, approvedBy: a.approved_by, approvedOn: a.approved_on, reviewDue, expired, runnable, reasons };
}

export function parseRulebook(raw: string, now = new Date()): LoadResult {
  const sha256 = createHash("sha256").update(raw).digest("hex");
  const loadedAt = now.toISOString();
  let data: unknown;
  try {
    data = parseYaml(raw);
  } catch (e) {
    return { ok: false, errors: [`YAML syntax error: ${(e as Error).message}`], sha256, loadedAt };
  }
  const parsed = RulebookSchema.safeParse(data);
  if (!parsed.success) {
    const errors = parsed.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`);
    return { ok: false, errors, sha256, loadedAt };
  }
  const errors = structuralErrors(parsed.data);
  if (errors.length) return { ok: false, errors, sha256, loadedAt };
  return { ok: true, rulebook: parsed.data, sha256, status: approvalStatus(parsed.data, now), loadedAt };
}

/** Reads the rulebook from disk. Called at the start of EVERY audit and build — never cached. */
export function loadRulebook(now = new Date()): LoadResult {
  let raw: string;
  try {
    // Statically scoped path so the bundler ships only this file with the server code.
    raw = readFileSync(path.join(process.cwd(), "governance", "rulebook.yaml"), "utf8");
  } catch {
    return { ok: false, errors: ["Rulebook not found at governance/rulebook.yaml"], sha256: null, loadedAt: now.toISOString() };
  }
  return parseRulebook(raw, now);
}
