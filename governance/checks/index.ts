import type { Stage } from "../types";
import { agentChecks } from "./agent";
import { contentChecks } from "./content";
import { outputChecks } from "./output";
import { preRunChecks } from "./pre-run";
import { siteChecks } from "./site";

/** Every check a rule may name, per stage. A rule naming anything else makes the rulebook invalid. */
export const REGISTRY: Record<Stage, Record<string, unknown>> = {
  pre_run: preRunChecks,
  agent: agentChecks,
  output: outputChecks,
  site: siteChecks,
  content: contentChecks,
};

/**
 * Core invariants: these checks must be present with severity "block".
 * The rulebook can tighten them but can never remove them.
 */
export const MANDATORY: { stage: Stage; check: string }[] = [
  { stage: "pre_run", check: "url_scheme" },
  { stage: "pre_run", check: "public_ip_only" },
  { stage: "pre_run", check: "consent_given" },
  { stage: "pre_run", check: "robots_allows" },
  { stage: "agent", check: "no_agent_tools" },
  { stage: "agent", check: "pii_redacted" },
  { stage: "output", check: "evidence_required" },
  { stage: "output", check: "no_black_hat" },
  { stage: "output", check: "score_adjust_bounds" },
];

export { agentChecks, contentChecks, outputChecks, preRunChecks, siteChecks };
