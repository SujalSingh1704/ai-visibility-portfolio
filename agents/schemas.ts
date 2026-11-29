import { z } from "zod";

export const PILLARS = ["SEO", "GEO", "ADO", "SCO"] as const;
export type Pillar = (typeof PILLARS)[number];

export const SeveritySchema = z.enum(["critical", "high", "medium", "low"]);
export type FindingSeverity = z.infer<typeof SeveritySchema>;

/*
 * Lenient-but-safe parsing: models often return harmless variants ("High", a number where a
 * string was asked for, one item too many). Those are normalised instead of rejected, because a
 * rejection costs a retry — time and provider rate-limit capacity. Anything genuinely wrong
 * (missing fields, unknown severities, empty text) still fails validation.
 */
const lower = (v: unknown) => (typeof v === "string" ? v.trim().toLowerCase() : v);
const toText = (v: unknown) => (v === null || v === undefined ? v : typeof v === "string" ? v : JSON.stringify(v));
/** Turns a JSON-LD value (object, JSON string, fenced or double-encoded JSON) into an object, or null. */
function parseJsonLd(v: unknown): unknown {
  let cur: unknown = v;
  for (let i = 0; i < 2 && typeof cur === "string"; i++) {
    const t = cur.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
    try {
      cur = JSON.parse(t);
    } catch {
      const s = t.indexOf("{");
      const e = t.lastIndexOf("}");
      try {
        cur = s !== -1 && e > s ? JSON.parse(t.slice(s, e + 1)) : null;
      } catch {
        cur = null;
      }
    }
  }
  return cur && typeof cur === "object" && !Array.isArray(cur) ? cur : null;
}

/** Required text, coerced from numbers/objects, trimmed to a maximum length. */
const text = (min: number, max: number) => z.preprocess(toText, z.string().trim().min(min)).transform((s) => s.slice(0, max));

export const EvidenceSchema = z.object({
  field: text(1, 80),
  // An empty or null measured value is still evidence ("the meta description is empty").
  observed: z.preprocess((v) => (v === null || v === undefined || (typeof v === "string" && !v.trim()) ? "(empty)" : v), text(1, 300)),
});

/** What an LLM specialist returns for one finding (pillar and ids are assigned by code). */
export const AgentFindingSchema = z.object({
  id: z.preprocess(toText, z.string()).optional(),
  severity: z.preprocess(lower, SeveritySchema),
  title: text(3, 160),
  evidence: EvidenceSchema,
  recommendation: text(5, 700),
  effort: z.preprocess((v) => (typeof v === "string" ? v.trim().toUpperCase().slice(0, 1) : v), z.enum(["S", "M", "L"])).catch("M"),
});

export const SpecialistOutputSchema = z.object({
  score: z.coerce.number().min(0).max(100),
  summary: text(5, 800),
  // Each finding is validated on its own: an invalid one is discarded (never trusted) without
  // failing the whole reply — a retry would cost time and rate-limit capacity.
  findings: z.array(z.unknown()).transform((items) =>
    items
      .map((i) => AgentFindingSchema.safeParse(i))
      .filter((r) => r.success)
      .map((r) => r.data!)
      .slice(0, 8),
  ),
});
export type SpecialistOutput = z.infer<typeof SpecialistOutputSchema>;

const PAGE_TYPES = ["portfolio", "blog_article", "product", "landing", "documentation", "news", "homepage", "other"] as const;

export const OrchestratorOutputSchema = z.object({
  pageType: z.preprocess(lower, z.enum(PAGE_TYPES)).catch("other"),
  primaryIntent: text(3, 200),
  targetQueries: z.array(text(2, 120)).min(1).transform((q) => q.slice(0, 6)),
  priorityPillars: z
    .array(z.preprocess((v) => (typeof v === "string" ? v.trim().toUpperCase() : v), z.enum(PILLARS)))
    .min(1)
    .transform((p) => [...new Set(p)].slice(0, 4)),
  focus: z.object({
    SEO: text(0, 400),
    GEO: text(0, 400),
    ADO: text(0, 400),
    SCO: text(0, 400),
  }),
});
export type AuditPlan = z.infer<typeof OrchestratorOutputSchema>;

export const OptimiserOutputSchema = z.object({
  title: text(10, 80),
  metaDescription: text(50, 180),
  answerBlock: text(20, 600),
  faqs: z
    .array(z.object({ q: text(5, 160), a: text(10, 500) }))
    .min(1)
    .transform((f) => f.slice(0, 5)),
  // Strict-schema providers send JSON-LD as a string (free-form objects can't be strict); accept both.
  // If it can't be turned into an object, keep the other fixes and suggest no JSON-LD (null).
  jsonLd: z.preprocess(parseJsonLd, z.record(z.string(), z.unknown()).nullable()).catch(null),
});
export type OptimiserOutput = z.infer<typeof OptimiserOutputSchema>;

export const CriticOutputSchema = z.object({
  keep: z.array(z.object({ id: z.preprocess(toText, z.string()), priority: z.coerce.number().transform((n) => Math.min(99, Math.max(1, Math.round(n)))) })),
  drop: z.array(z.object({ id: z.preprocess(toText, z.string()), reason: text(0, 300) })),
  notes: z.preprocess((v) => toText(v) ?? "", z.string()).transform((s) => s.slice(0, 800)),
});
export type CriticOutput = z.infer<typeof CriticOutputSchema>;

export interface Finding {
  id: string;
  pillar: Pillar;
  severity: FindingSeverity;
  title: string;
  evidence: { field: string; observed: string };
  recommendation: string;
  effort: "S" | "M" | "L";
  source: "check" | "agent";
  agent?: string;
  priority?: number;
}

export interface PillarScore {
  base: number;
  ai: number | null;
  final: number;
  passed: number;
  total: number;
}
