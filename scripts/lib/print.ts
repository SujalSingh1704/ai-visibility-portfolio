import type { Verdict } from "../../governance/types";

const c = {
  red: (s: string) => `\x1b[31m${s}\x1b[0m`,
  green: (s: string) => `\x1b[32m${s}\x1b[0m`,
  yellow: (s: string) => `\x1b[33m${s}\x1b[0m`,
  dim: (s: string) => `\x1b[2m${s}\x1b[0m`,
  bold: (s: string) => `\x1b[1m${s}\x1b[0m`,
};
export { c as color };

export function printVerdict(title: string, v: Verdict): void {
  console.log(`\n${c.bold(title)}`);
  for (const r of v.results) {
    const mark = r.passed ? c.green("✓ pass") : r.severity === "block" ? c.red("✕ BLOCK") : c.yellow("! warn ");
    console.log(`  ${mark}  ${r.id.padEnd(10)} ${r.title}`);
    if (!r.passed || process.env.GOVERNANCE_VERBOSE) console.log(c.dim(`              ${r.message}`));
  }
  const summary = `${v.results.filter((r) => r.passed).length}/${v.results.length} passed, ${v.blocking.length} blocking, ${v.warnings.length} warning(s)`;
  console.log(`  ${v.passed ? c.green(summary) : c.red(summary)}`);
}
