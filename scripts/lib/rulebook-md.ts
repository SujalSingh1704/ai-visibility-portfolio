import { MANDATORY } from "../../governance/checks";
import { stageRules, type LoadResult } from "../../governance/loader";
import type { Stage } from "../../governance/types";

const STAGE_TITLES: Record<Stage, string> = {
  pre_run: "Pre-run rules — before any fetch or AI call",
  agent: "Agent rules — before each AI agent runs",
  output: "Output rules — before the report is shown",
  site: "Site rules — at build time; failure stops the deploy",
  content: "Content rules — on source content before compiling",
};

/** Renders governance/RULEBOOK.md from the YAML so the human-readable copy can never drift. */
export function renderRulebookMd(loaded: Extract<LoadResult, { ok: true }>): string {
  const rb = loaded.rulebook;
  const core = new Set(MANDATORY.map((m) => `${m.stage}:${m.check}`));
  const a = rb.meta.approval;
  const lines = [
    "<!-- GENERATED from governance/rulebook.yaml by scripts/governance-preflight.ts — do not edit by hand. -->",
    "",
    `# Visibility Lab Rulebook v${rb.meta.version}`,
    "",
    `- **Owner:** ${rb.meta.owner}`,
    `- **Drafted by:** ${rb.meta.drafted_by ?? "—"}`,
    `- **Approval:** ${a.status === "approved" ? `approved by ${a.approved_by} on ${a.approved_on}` : "DRAFT — not yet approved (audits are refused until it is)"}`,
    `- **Review every:** ${rb.meta.review_every_days} days${loaded.status.reviewDue ? ` (next due ${loaded.status.reviewDue})` : ""}`,
    `- **SHA-256:** \`${loaded.sha256}\``,
    "",
    "**Core** rules are invariants enforced in code: the rulebook cannot remove them or downgrade them from `block`.",
    "",
    "## How the rulebook is enforced",
    "",
    "1. It is read from disk, parsed and schema-validated at the start of every audit and every build.",
    "2. Every rule must name a known check; unknown checks, duplicate IDs or missing core rules make it invalid.",
    "3. An invalid, unapproved or overdue rulebook means **no audit runs** (fail-closed).",
    "",
    "## AI agent policy",
    "",
    `- Provider: **${rb.agent_policy.provider}** (${rb.agent_policy.base_url})`,
    `- Allowed models: ${rb.agent_policy.allowed_models.map((m) => `\`${m}\``).join(", ")}`,
    `- Defaults: model \`${rb.agent_policy.defaults.model}\`, thinking ${rb.agent_policy.defaults.thinking ? "on" : "off"}, max ${rb.agent_policy.defaults.max_tokens} output tokens`,
    `- Token budget per audit: ${rb.agent_policy.run_token_budget.toLocaleString("en-US")}`,
    "",
    "| Agent | Enabled | Model | Thinking | Max tokens | Tools |",
    "|---|---|---|---|---|---|",
    ...Object.entries(rb.agent_policy.agents).map(([name, cfg]) => {
      const d = rb.agent_policy.defaults;
      return `| ${name} | ${cfg.enabled ? "yes" : "no"} | ${cfg.model ?? d.model} | ${(cfg.thinking ?? d.thinking) ? `on (${cfg.effort ?? d.effort})` : "off"} | ${cfg.max_tokens ?? d.max_tokens} | ${cfg.tools.length ? cfg.tools.join(", ") : "none"} |`;
    }),
  ];
  for (const [stage, rules] of Object.entries(stageRules(rb)) as [Stage, typeof rb.pre_run][]) {
    lines.push("", `## ${STAGE_TITLES[stage]}`, "", "| ID | Rule | Why | Check | Severity |", "|---|---|---|---|---|");
    for (const r of rules) {
      const tag = core.has(`${stage}:${r.check}`) ? " **(core)**" : "";
      const params = r.params ? ` \`${JSON.stringify(r.params)}\`` : "";
      lines.push(`| ${r.id} | ${r.title}${tag} | ${r.why} | \`${r.check}\`${params} | ${r.severity} |`);
    }
  }
  lines.push("");
  return lines.join("\n");
}
