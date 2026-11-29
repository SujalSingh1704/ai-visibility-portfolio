export type Severity = "block" | "warn";
export type Stage = "pre_run" | "agent" | "output" | "site" | "content";

export interface RuleResult {
  id: string;
  title: string;
  stage: Stage;
  severity: Severity;
  passed: boolean;
  message: string;
  /** IDs of items (findings, pages…) that broke the rule, when applicable. */
  offending?: string[];
}

/** Outcome of evaluating every rule of one stage. `passed` = no blocking rule failed. */
export interface Verdict {
  stage: Stage;
  passed: boolean;
  results: RuleResult[];
  blocking: RuleResult[];
  warnings: RuleResult[];
}

export interface CheckOutcome {
  passed: boolean;
  message: string;
  offending?: string[];
}

export type CheckFn<C> = (
  ctx: C,
  params: Record<string, unknown>,
) => CheckOutcome | Promise<CheckOutcome>;

export type CheckRegistry<C> = Record<string, CheckFn<C>>;
