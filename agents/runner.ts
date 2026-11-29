import type { z } from "zod";
import { agentChecks } from "../governance/checks";
import { evaluate } from "../governance/engine";
import { resolveAgentConfig, type AgentName, type Rulebook } from "../governance/schema";
import type { Verdict } from "../governance/types";
import { redactPII } from "../lib/pii";
import type { Emit } from "./events";
import type { NamedSchema } from "./json-schemas";
import type { LLMClient } from "./llm";

export interface RunUsage {
  calls: number;
  inputTokens: number;
  outputTokens: number;
  estCostUsd: number;
}

export function newUsage(): RunUsage {
  return { calls: 0, inputTokens: 0, outputTokens: 0, estCostUsd: 0 };
}

export type AgentResult<T> =
  | { ok: true; data: T; ms: number; verdict: Verdict }
  | {
      ok: false;
      reason: string;
      verdict: Verdict | null;
      /** True for provider errors no retry can fix (bad key, no balance, forbidden). */
      fatal?: boolean;
      /** True when the provider answered 429 (rate limited). */
      rateLimited?: boolean;
    };

/** HTTP statuses meaning "every further call will fail too". */
const FATAL_STATUSES = new Set([401, 402, 403]);

function parseJsonLoose(text: string): unknown {
  const t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try {
    return JSON.parse(t);
  } catch (e) {
    // Salvage a JSON object wrapped in stray text.
    const start = t.indexOf("{");
    const end = t.lastIndexOf("}");
    if (start !== -1 && end > start) return JSON.parse(t.slice(start, end + 1));
    throw e;
  }
}

/** Groq's JSON mode rejects invalid output server-side (400 json_validate_failed) and returns it. */
function failedJsonGeneration(e: unknown): { failed: boolean; generation: string | null } {
  const err = e as { status?: number; message?: string; error?: { code?: string; failed_generation?: string; error?: { code?: string; failed_generation?: string } } };
  const body = err.error?.error ?? err.error;
  const failed = err.status === 400 && (body?.code === "json_validate_failed" || /failed to generate json/i.test(err.message ?? ""));
  return { failed, generation: failed ? (body?.failed_generation ?? null) : null };
}

/**
 * Runs one agent under governance:
 *   1. resolve its config from the rulebook (model, fallbacks, thinking, output cap, tools)
 *   2. redact PII from the payload
 *   3. authorise the call: every agent rule must pass, including the provider rate-limit
 *      reservation (AGT-07); if only the model's per-minute capacity is short, try the next
 *      allow-listed fallback model
 *   4. call the model with a strict JSON Schema (or JSON mode), validate with Zod
 *   5. one repair retry — re-authorised like a new call
 *   6. release unused token reservations and account tokens and estimated cost
 */
export async function runAgent<T>(opts: {
  name: AgentName;
  rb: Rulebook;
  llm: LLMClient;
  system: string;
  user: string;
  schema: z.ZodType<T>;
  /** Strict JSON Schema for constrained decoding where the provider supports it. */
  jsonSchema?: NamedSchema;
  usage: RunUsage;
  emit: Emit;
  /** Absolute time (ms since epoch) by which the whole run must finish. */
  deadline: number;
  /** Reserves tokens against a model's per-minute provider limit (AGT-07). */
  reserveTokens: (model: string, tokens: number, agent: string) => Promise<{ ok: boolean; used: number; limit: number | null }>;
  /** After the agent finishes, releases its unused reservations, given the tokens actually used per model. */
  settleTokens: (agent: string, actualByModel: Record<string, number>) => Promise<void>;
}): Promise<AgentResult<T>> {
  const { name, rb, llm, schema, usage, emit } = opts;
  const primary = resolveAgentConfig(rb, name);
  const user = redactPII(opts.user);
  // Rules whose only complaint can be "this model is full right now" — those allow a fallback model.
  const capacityRuleIds = new Set(rb.agent_policy.rules.filter((r) => r.check === "within_provider_rate_limit").map((r) => r.id));
  const candidates = [primary.model, ...primary.fallback_models.filter((m) => m !== primary.model)];
  // Conservative estimate of what the provider counts: input (~3.5 chars/token) + the output cap.
  const estimateFor = (maxTokens: number) => Math.ceil((opts.system.length + user.length) / 3.5) + maxTokens;

  /**
   * Authorise ONE call: evaluate every agent rule for a candidate model (allow-list, budgets, PII,
   * time, rate-limit reservation). If only capacity is short, move to the next fallback model.
   * Runs before the first call and again before a retry.
   */
  const authorize = async (from: number, retryReason: string | null) => {
    let verdict!: Verdict;
    let config = { ...primary, model: candidates[from] };
    let index = from;
    for (let i = from; i < candidates.length; i++) {
      index = i;
      config = { ...primary, model: candidates[i] };
      // stopOnBlock: the rate-limit reservation (AGT-07, last) only happens if every earlier rule passed.
      verdict = await evaluate(
        "agent",
        rb.agent_policy.rules,
        agentChecks,
        {
          agent: name,
          config,
          allowedModels: rb.agent_policy.allowed_models,
          tokensUsed: usage.inputTokens + usage.outputTokens,
          runBudget: rb.agent_policy.run_token_budget,
          payload: user,
          msRemaining: opts.deadline - Date.now(),
          estimatedTokens: estimateFor(config.max_tokens),
          reserveTokens: opts.reserveTokens,
        },
        { stopOnBlock: true },
      );
      if (verdict.passed) break;
      const capacityOnly = verdict.blocking.every((b) => capacityRuleIds.has(b.id));
      if (!capacityOnly || i === candidates.length - 1) break;
      emit({ type: "governance", stage: "agent", agent: name, verdict, note: `${retryReason ? "Retry: " : ""}${config.model} is full — trying fallback ${candidates[i + 1]}` });
    }
    const notes: string[] = [];
    if (retryReason) notes.push(`retry re-authorised after: ${retryReason.slice(0, 140)}`);
    if (verdict.passed && config.model !== primary.model) notes.push(`fallback model ${config.model} (primary ${primary.model} was full)`);
    emit({ type: "governance", stage: "agent", agent: name, verdict, note: notes.length ? notes.join(" · ") : undefined });
    return { verdict, config, index };
  };

  let auth = await authorize(0, null);
  if (!auth.verdict.passed) {
    const reason = auth.verdict.blocking.map((b) => `${b.id}: ${b.message}`).join("; ");
    emit({ type: "agent", agent: name, status: "skipped", detail: reason });
    return { ok: false, reason, verdict: auth.verdict };
  }

  let config = auth.config;
  emit({ type: "agent", agent: name, status: "running", detail: `${config.model}${config.model !== primary.model ? " (fallback)" : ""}${config.thinking ? " · thinking" : ""}` });
  const started = Date.now();
  let message = user;
  let lastError = "no response";
  let fatal = false;
  let rateLimited = false;
  /** Tokens the provider counted, per model — used to release unused reservations. */
  const actual: Record<string, number> = {};
  const count = (model: string, n: number) => (actual[model] = (actual[model] ?? 0) + n);
  const tokensSoFar = () => Object.values(actual).reduce((a, b) => a + b, 0);
  const succeed = async (data: T, detail?: string): Promise<AgentResult<T>> => {
    const ms = Date.now() - started;
    await opts.settleTokens(name, actual);
    emit({ type: "agent", agent: name, status: "done", ms, tokens: tokensSoFar(), detail });
    return { ok: true, data, ms, verdict: auth.verdict };
  };

  for (let attempt = 1; attempt <= 2; attempt++) {
    const remaining = opts.deadline - Date.now() - 2_000;
    if (remaining < 5_000) {
      lastError = attempt === 1 ? "no time left in the run's budget" : `${lastError}; no time left to retry`;
      break;
    }
    if (attempt > 1) {
      // A retry is a new call: it must pass the agent rules again (and may move to a fallback model).
      auth = await authorize(auth.index, lastError);
      if (!auth.verdict.passed) {
        lastError = `${lastError}; retry not authorised (${auth.verdict.blocking.map((b) => b.id).join(", ")})`;
        break;
      }
      config = auth.config;
    }
    const price = rb.agent_policy.pricing_usd_per_mtok[config.model];
    let text: string;
    try {
      const res = await llm.complete({
        model: config.model,
        system: opts.system,
        user: message,
        maxTokens: config.max_tokens,
        thinking: config.thinking,
        effort: config.effort,
        timeoutMs: Math.min(25_000, remaining),
        jsonSchema: opts.jsonSchema,
      });
      usage.calls++;
      usage.inputTokens += res.usage.input;
      usage.outputTokens += res.usage.output;
      count(config.model, res.usage.input + res.usage.output);
      usage.estCostUsd += (res.usage.input * price.input + res.usage.output * price.output) / 1_000_000;
      text = res.text;
      if (!text.trim()) {
        lastError = res.finishReason === "length" ? "output hit max_tokens" : "empty JSON output";
        continue;
      }
    } catch (e) {
      lastError = (e as Error).message;
      const status = (e as { status?: number }).status;
      fatal = typeof status === "number" && FATAL_STATUSES.has(status);
      const bad = failedJsonGeneration(e);
      if (bad.failed) {
        usage.calls++;
        // The provider generated (and counted) a full reply even though it rejected it.
        count(config.model, estimateFor(config.max_tokens));
        if (bad.generation) {
          try {
            const salvaged = schema.safeParse(parseJsonLoose(bad.generation));
            if (salvaged.success) return succeed(salvaged.data, "recovered from provider JSON check");
          } catch {
            /* fall through to a retry */
          }
        }
        const g = bad.generation ?? "";
        lastError = `provider rejected the reply as invalid JSON (${g.length} chars generated${g ? `, ends "…${g.slice(-40).replace(/\s+/g, " ")}"` : ""})`;
        message = `${user}\n\nYOUR PREVIOUS REPLY WAS CUT OFF OR INVALID. Reply with one short json object only, matching the example.`;
        continue;
      }
      if (status === 429) {
        rateLimited = true;
        // Wait once if the provider asks for a short pause and the time budget allows it.
        const headers = (e as { headers?: { get?: (n: string) => string | null } }).headers;
        const retryAfter = Number(headers?.get?.("retry-after") ?? NaN);
        if (attempt === 1 && Number.isFinite(retryAfter) && retryAfter * 1000 + 8_000 < opts.deadline - Date.now()) {
          await new Promise((r) => setTimeout(r, retryAfter * 1000));
          continue;
        }
      }
      break; // other network/API errors are not retried here; the time budget decides
    }

    let candidate: unknown;
    try {
      candidate = parseJsonLoose(text);
    } catch {
      lastError = "response was not valid JSON";
      message = `${user}\n\nYOUR PREVIOUS REPLY WAS NOT VALID JSON. Reply with one json object only, matching the example.`;
      continue;
    }
    const parsed = schema.safeParse(candidate);
    if (parsed.success) return succeed(parsed.data);
    lastError = parsed.error.issues
      .slice(0, 5)
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    message = `${user}\n\nYOUR PREVIOUS JSON FAILED VALIDATION (${lastError}). Reply with corrected json only, matching the example.`;
  }

  // A rate-limited request may still have been counted by the provider; keep its reservation.
  if (!rateLimited) await opts.settleTokens(name, actual);
  emit({ type: "agent", agent: name, status: "failed", ms: Date.now() - started, detail: lastError });
  return { ok: false, reason: lastError, verdict: auth.verdict, fatal, rateLimited };
}
