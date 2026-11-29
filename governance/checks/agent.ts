import { containsPII } from "../../lib/pii";
import type { AgentName, ResolvedAgentConfig } from "../schema";
import type { CheckRegistry } from "../types";

export interface AgentCheckContext {
  agent: AgentName;
  config: ResolvedAgentConfig;
  allowedModels: string[];
  tokensUsed: number;
  runBudget: number;
  /** Exact text about to be sent to the AI provider. */
  payload: string;
  /** Milliseconds left before the run's time budget ends. */
  msRemaining: number;
  /** Estimated tokens this call will count against the provider (input + max output). */
  estimatedTokens: number;
  /** Reserves tokens against the model's per-minute limit for this agent; returns whether they fit. */
  reserveTokens: (model: string, tokens: number, agent: string) => Promise<{ ok: boolean; used: number; limit: number | null }>;
}

export const agentChecks: CheckRegistry<AgentCheckContext> = {
  agent_enabled(ctx) {
    return ctx.config.enabled
      ? { passed: true, message: `${ctx.agent} is enabled` }
      : { passed: false, message: `${ctx.agent} is disabled in the rulebook` };
  },
  model_allowlisted(ctx) {
    return ctx.allowedModels.includes(ctx.config.model)
      ? { passed: true, message: `${ctx.config.model} is allow-listed` }
      : { passed: false, message: `${ctx.config.model} is not in allowed_models` };
  },
  no_agent_tools(ctx) {
    return ctx.config.tools.length === 0
      ? { passed: true, message: "No tools granted (read-only reasoning)" }
      : { passed: false, message: `Agents may not hold tools; found: ${ctx.config.tools.join(", ")}` };
  },
  within_token_budget(ctx) {
    const projected = ctx.tokensUsed + Math.ceil(ctx.payload.length / 3) + ctx.config.max_tokens;
    return projected <= ctx.runBudget
      ? { passed: true, message: `Projected ${projected.toLocaleString()} of ${ctx.runBudget.toLocaleString()} tokens` }
      : { passed: false, message: `Would exceed run budget (${projected.toLocaleString()} > ${ctx.runBudget.toLocaleString()})` };
  },
  within_time_budget(ctx, p) {
    const min = Number(p.min_seconds ?? 8) * 1000;
    return ctx.msRemaining >= min
      ? { passed: true, message: `${Math.round(ctx.msRemaining / 1000)} s left in the run` }
      : { passed: false, message: `Only ${Math.max(0, Math.round(ctx.msRemaining / 1000))} s left — skipping to stay within the time limit` };
  },
  async within_provider_rate_limit(ctx) {
    const m = ctx.config.model;
    const r = await ctx.reserveTokens(m, ctx.estimatedTokens, ctx.agent);
    if (r.limit === null) return { passed: true, message: `No per-minute limit configured for ${m}` };
    return r.ok
      ? { passed: true, message: `Reserved ~${ctx.estimatedTokens.toLocaleString()} tokens on ${m} (${r.used.toLocaleString()}/${r.limit.toLocaleString()} this minute)` }
      : {
          passed: false,
          message: `${m} is at its ${r.limit.toLocaleString()} tokens/minute limit (${r.used.toLocaleString()} reserved) — skipped; try again in a minute`,
        };
  },
  pii_redacted(ctx) {
    return containsPII(ctx.payload)
      ? { passed: false, message: "Payload still contains an email address or phone number" }
      : { passed: true, message: "No emails or phone numbers in payload" };
  },
};
