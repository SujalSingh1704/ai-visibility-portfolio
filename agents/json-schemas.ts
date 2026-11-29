/**
 * Strict JSON Schemas for each agent's reply. Providers that support constrained decoding
 * (Groq `json_schema` + `strict: true` on gpt-oss models) can then only emit schema-valid JSON,
 * so no reply is ever rejected as malformed — no retries, no wasted rate-limit capacity.
 * Strict mode needs every property required and `additionalProperties: false` on every object.
 * The Zod schemas in ./schemas.ts remain the final validator for every provider.
 */
type JsonSchema = Record<string, unknown>;

const str: JsonSchema = { type: "string" };
const obj = (properties: Record<string, JsonSchema>): JsonSchema => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const arr = (items: JsonSchema): JsonSchema => ({ type: "array", items });
const enumOf = (values: string[]): JsonSchema => ({ type: "string", enum: values });

export interface NamedSchema {
  name: string;
  schema: JsonSchema;
}

export const ORCHESTRATOR_JSON: NamedSchema = {
  name: "audit_plan",
  schema: obj({
    pageType: enumOf(["portfolio", "blog_article", "product", "landing", "documentation", "news", "homepage", "other"]),
    primaryIntent: str,
    targetQueries: arr(str),
    priorityPillars: arr(enumOf(["SEO", "GEO", "ADO", "SCO"])),
    focus: obj({ SEO: str, GEO: str, ADO: str, SCO: str }),
  }),
};

export const SPECIALIST_JSON: NamedSchema = {
  name: "pillar_report",
  schema: obj({
    score: { type: "integer" },
    summary: str,
    findings: arr(
      obj({
        severity: enumOf(["critical", "high", "medium", "low"]),
        title: str,
        evidence: obj({ field: str, observed: str }),
        recommendation: str,
        effort: enumOf(["S", "M", "L"]),
      }),
    ),
  }),
};

export const OPTIMISER_JSON: NamedSchema = {
  name: "content_fixes",
  schema: obj({
    title: str,
    metaDescription: str,
    answerBlock: str,
    faqs: arr(obj({ q: str, a: str })),
    // Free-form JSON-LD cannot be expressed in strict mode, so it travels as a JSON string.
    jsonLd: { type: "string", description: "One schema.org JSON-LD object, serialised as a JSON string." },
  }),
};

export const CRITIC_JSON: NamedSchema = {
  name: "critic_verdict",
  schema: obj({
    keep: arr(obj({ id: str, priority: { type: "integer" } })),
    drop: arr(obj({ id: str, reason: str })),
    notes: str,
  }),
};
