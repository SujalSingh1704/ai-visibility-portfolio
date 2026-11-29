import { z } from "zod";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "must be YYYY-MM-DD");

export const RuleSchema = z
  .object({
    id: z.string().regex(/^[A-Z]+-\d{2}$/, "rule ids look like PRE-01"),
    title: z.string().min(5),
    why: z.string().min(10),
    check: z.string().min(1),
    params: z.record(z.string(), z.unknown()).optional(),
    severity: z.enum(["block", "warn"]),
  })
  .strict();

export const AgentConfigSchema = z
  .object({
    enabled: z.boolean(),
    model: z.string().optional(),
    thinking: z.boolean().optional(),
    effort: z.enum(["low", "high", "max"]).optional(),
    max_tokens: z.number().int().positive().max(64000).optional(),
    tools: z.array(z.string()).default([]),
    /** Allow-listed models to use, in order, when the primary model has no rate-limit capacity left. */
    fallback_models: z.array(z.string()).default([]),
  })
  .strict();

export const AGENT_NAMES = [
  "orchestrator",
  "seo",
  "geo",
  "ado",
  "sco",
  "optimiser",
  "critic",
] as const;
export type AgentName = (typeof AGENT_NAMES)[number];

export const RulebookSchema = z
  .object({
    meta: z
      .object({
        id: z.string().min(1),
        version: z.string().regex(/^\d+\.\d+\.\d+$/, "semver like 1.0.0"),
        owner: z.string().min(1),
        drafted_by: z.string().optional(),
        approval: z
          .object({
            status: z.enum(["draft", "approved"]),
            approved_by: z.string().min(1).nullable(),
            approved_on: isoDate.nullable(),
          })
          .strict(),
        review_every_days: z.number().int().positive().max(365),
      })
      .strict(),
    pre_run: z.array(RuleSchema).min(1),
    agent_policy: z
      .object({
        provider: z.enum(["groq", "deepseek"]),
        base_url: z.string().url(),
        allowed_models: z.array(z.string()).min(1),
        pricing_usd_per_mtok: z.record(
          z.string(),
          z.object({ input: z.number().nonnegative(), output: z.number().nonnegative() }).strict(),
        ),
        tokens_per_minute: z.record(z.string(), z.number().int().positive()).optional(),
        defaults: z
          .object({
            model: z.string(),
            thinking: z.boolean(),
            effort: z.enum(["low", "high", "max"]),
            max_tokens: z.number().int().positive().max(64000),
          })
          .strict(),
        run_token_budget: z.number().int().positive(),
        run_time_budget_seconds: z.number().int().positive().max(300),
        agents: z.record(z.enum(AGENT_NAMES), AgentConfigSchema),
        rules: z.array(RuleSchema).min(1),
      })
      .strict(),
    output_rules: z.array(RuleSchema).min(1),
    site_rules: z.array(RuleSchema).min(1),
    content_rules: z.array(RuleSchema),
  })
  .strict();

export type Rule = z.infer<typeof RuleSchema>;
export type AgentConfig = z.infer<typeof AgentConfigSchema>;
export type Rulebook = z.infer<typeof RulebookSchema>;

export interface ResolvedAgentConfig {
  enabled: boolean;
  model: string;
  thinking: boolean;
  effort: "low" | "high" | "max";
  max_tokens: number;
  tools: string[];
  fallback_models: string[];
}

export function resolveAgentConfig(rb: Rulebook, name: AgentName): ResolvedAgentConfig {
  const d = rb.agent_policy.defaults;
  const a = rb.agent_policy.agents[name];
  return {
    enabled: a?.enabled ?? false,
    model: a?.model ?? d.model,
    thinking: a?.thinking ?? d.thinking,
    effort: a?.effort ?? d.effort,
    max_tokens: a?.max_tokens ?? d.max_tokens,
    tools: a?.tools ?? [],
    fallback_models: a?.fallback_models ?? [],
  };
}
