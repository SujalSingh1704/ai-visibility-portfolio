/**
 * BUILD GATE 1 — runs before `next build`.
 * Reads + validates the rulebook (fail-closed), regenerates RULEBOOK.md, and
 * checks source content against the content rules.
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { insights } from "../content/insights";
import { profile } from "../content/profile";
import { projects } from "../content/projects";
import { contentChecks } from "../governance/checks";
import { evaluate } from "../governance/engine";
import { loadRulebook } from "../governance/loader";
import { color, printVerdict } from "./lib/print";
import { renderRulebookMd } from "./lib/rulebook-md";

async function main() {
  console.log(color.bold("\n▶ Governance preflight: reading governance/rulebook.yaml"));
  const loaded = loadRulebook();
  if (!loaded.ok) {
    console.error(color.red("✕ Rulebook is INVALID — refusing to build (fail-closed):"));
    for (const e of loaded.errors) console.error(color.red(`  - ${e}`));
    process.exit(1);
  }
  console.log(`  Rulebook v${loaded.rulebook.meta.version} · sha256 ${loaded.sha256.slice(0, 16)}…`);
  if (!loaded.status.runnable) {
    for (const r of loaded.status.reasons) console.log(color.yellow(`  ! ${r}`));
    console.log(color.yellow("  ! The site will build, but Visibility Lab will refuse audits until this is fixed."));
  } else {
    console.log(color.green(`  ✓ Approved by ${loaded.status.approvedBy} on ${loaded.status.approvedOn}; review due ${loaded.status.reviewDue}`));
  }

  const md = renderRulebookMd(loaded);
  writeFileSync(path.join(process.cwd(), "governance", "RULEBOOK.md"), md, "utf8");
  console.log(color.dim("  Regenerated governance/RULEBOOK.md"));

  const verdict = await evaluate("content", loaded.rulebook.content_rules, contentChecks, { profile, projects, insights });
  printVerdict("Content rules", verdict);
  if (!verdict.passed) {
    console.error(color.red("\n✕ Content rules failed — fix the items above before building."));
    process.exit(1);
  }
  console.log(color.green("\n✓ Preflight passed\n"));
}

main().catch((e) => {
  console.error(color.red(`✕ Preflight crashed — failing closed: ${(e as Error).stack ?? e}`));
  process.exit(1);
});
