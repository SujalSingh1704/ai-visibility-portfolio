import type { Rule } from "./schema";
import type { CheckRegistry, RuleResult, Stage, Verdict } from "./types";

/**
 * Evaluates every rule of a stage, in rulebook order. Fail-closed: a check that
 * throws, or that does not exist, counts as failed.
 */
export async function evaluate<C>(
  stage: Stage,
  rules: Rule[],
  registry: CheckRegistry<C>,
  ctx: C,
  opts: { stopOnBlock?: boolean } = {},
): Promise<Verdict> {
  const results: RuleResult[] = [];
  for (const rule of rules) {
    const fn = registry[rule.check];
    let passed = false;
    let message: string;
    let offending: string[] | undefined;
    if (!fn) {
      message = `Unknown check "${rule.check}" — failing closed`;
    } else {
      try {
        const out = await fn(ctx, rule.params ?? {});
        passed = out.passed;
        message = out.message;
        offending = out.offending;
      } catch (e) {
        message = `Check errored — failing closed: ${(e as Error).message}`;
      }
    }
    results.push({ id: rule.id, title: rule.title, stage, severity: rule.severity, passed, message, offending });
    if (opts.stopOnBlock && !passed && rule.severity === "block") break;
  }
  const blocking = results.filter((r) => !r.passed && r.severity === "block");
  const warnings = results.filter((r) => !r.passed && r.severity === "warn");
  return { stage, passed: blocking.length === 0, results, blocking, warnings };
}
