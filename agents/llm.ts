import OpenAI from "openai";
import type { NamedSchema } from "./json-schemas";

export type Provider = "groq" | "deepseek";

/** Environment variable holding each provider's API key. */
export const PROVIDER_KEY_ENV: Record<Provider, string> = {
  groq: "GROQ_API_KEY",
  deepseek: "DEEPSEEK_API_KEY",
};

export const PROVIDER_LABEL: Record<Provider, string> = {
  groq: "Groq",
  deepseek: "DeepSeek",
};

export interface LLMRequest {
  model: string;
  system: string;
  user: string;
  maxTokens: number;
  thinking: boolean;
  effort: "low" | "high" | "max";
  /** Per-request timeout, derived from the run's remaining time budget. */
  timeoutMs?: number;
  /** Strict JSON Schema for providers/models with constrained decoding; others fall back to JSON mode. */
  jsonSchema?: NamedSchema;
}

export interface LLMUsage {
  input: number;
  output: number;
  cacheHit: number;
}

export interface LLMResponse {
  text: string;
  finishReason: string | null;
  usage: LLMUsage;
}

/** Provider-agnostic interface so the pipeline can be tested with a fake model. */
export interface LLMClient {
  readonly provider: string;
  complete(req: LLMRequest): Promise<LLMResponse>;
}

/**
 * Provider-specific request fields on top of the shared OpenAI-compatible body.
 * - Groq gpt-oss models always reason: set the effort and do not return the reasoning text.
 * - DeepSeek toggles its thinking mode explicitly.
 */
function providerFields(provider: Provider, req: LLMRequest): Record<string, unknown> {
  if (provider === "groq") {
    if (/gpt-oss/i.test(req.model)) {
      return { reasoning_effort: req.effort === "max" ? "high" : req.effort, include_reasoning: false };
    }
    return {};
  }
  return {
    thinking: { type: req.thinking ? "enabled" : "disabled" },
    ...(req.thinking ? { reasoning_effort: req.effort } : {}),
  };
}

/** Groq models with strict structured outputs (constrained decoding), per console.groq.com/docs/structured-outputs. */
export function supportsStrictSchema(provider: Provider, model: string): boolean {
  return provider === "groq" && /gpt-oss-(20b|120b)$|qwen3\.8|muse-spark/i.test(model);
}

function responseFormat(provider: Provider, req: LLMRequest): Record<string, unknown> {
  if (req.jsonSchema && supportsStrictSchema(provider, req.model)) {
    return { type: "json_schema", json_schema: { name: req.jsonSchema.name, schema: req.jsonSchema.schema, strict: true } };
  }
  return { type: "json_object" };
}

/**
 * Any OpenAI-compatible Chat Completions provider (Groq, DeepSeek): strict JSON Schema where the
 * model supports constrained decoding, JSON Output mode otherwise. Retries are decided by the
 * runner, which knows the time budget and the rate-limit budget.
 */
export function createLLMClient(opts: {
  provider: Provider;
  apiKey: string;
  baseURL: string;
  timeoutMs?: number;
}): LLMClient {
  const client = new OpenAI({
    apiKey: opts.apiKey,
    baseURL: opts.baseURL,
    timeout: opts.timeoutMs ?? 25_000,
    maxRetries: 0,
  });

  return {
    provider: opts.provider,
    async complete(req) {
      const body = {
        model: req.model,
        messages: [
          { role: "system" as const, content: req.system },
          { role: "user" as const, content: req.user },
        ],
        response_format: responseFormat(opts.provider, req),
        max_tokens: req.maxTokens,
        stream: false as const,
        ...providerFields(opts.provider, req),
      };
      const res = await client.chat.completions.create(
        body as unknown as OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming,
        req.timeoutMs ? { timeout: req.timeoutMs } : undefined,
      );
      const choice = res.choices[0];
      const usage = res.usage as
        | (OpenAI.CompletionUsage & { prompt_cache_hit_tokens?: number; prompt_tokens_details?: { cached_tokens?: number } })
        | undefined;
      return {
        text: choice?.message?.content ?? "",
        finishReason: choice?.finish_reason ?? null,
        usage: {
          input: usage?.prompt_tokens ?? 0,
          output: usage?.completion_tokens ?? 0,
          cacheHit: usage?.prompt_cache_hit_tokens ?? usage?.prompt_tokens_details?.cached_tokens ?? 0,
        },
      };
    },
  };
}

/** Builds the client for the rulebook's provider from its API-key env var, or null (deterministic mode). */
export function llmFromEnv(provider: Provider, baseURL: string): LLMClient | null {
  const key = process.env[PROVIDER_KEY_ENV[provider]]?.trim();
  if (!key) return null;
  return createLLMClient({ provider, apiKey: key, baseURL });
}
