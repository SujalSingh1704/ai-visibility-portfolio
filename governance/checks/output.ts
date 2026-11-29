import type { Finding, OptimiserOutput, Pillar, PillarScore } from "../../agents/schemas";
import { containsPII } from "../../lib/pii";
import type { CheckRegistry } from "../types";

export interface OutputCheckContext {
  findings: Finding[];
  scores: Record<Pillar, PillarScore>;
  suggestions: OptimiserOutput | null;
  summaries: string[];
  disclaimer: string;
  allowedFields: Set<string>;
}

const NEGATION = /\b(avoid|don['’]?t|do not|never|no|remove|stop|without|instead of|not)\b[^.]{0,40}$/i;

function textOfFinding(f: Finding): string {
  return `${f.title}. ${f.recommendation}`;
}

function allTexts(ctx: OutputCheckContext): { id: string; text: string }[] {
  const out = ctx.findings.map((f) => ({ id: f.id, text: textOfFinding(f) }));
  ctx.summaries.forEach((s, i) => out.push({ id: `summary-${i}`, text: s }));
  if (ctx.suggestions) {
    const s = ctx.suggestions;
    out.push({ id: "suggestions", text: [s.title, s.metaDescription, s.answerBlock, ...s.faqs.flatMap((f) => [f.q, f.a])].join(" ") });
  }
  return out;
}

export const outputChecks: CheckRegistry<OutputCheckContext> = {
  evidence_required(ctx) {
    const bad = ctx.findings.filter((f) => {
      const root = f.evidence.field.split(/[.[]/)[0];
      const known = ctx.allowedFields.has(f.evidence.field) || ctx.allowedFields.has(root);
      return !known || !f.evidence.observed.trim();
    });
    return bad.length
      ? { passed: false, message: `${bad.length} finding(s) cite no measurable page fact`, offending: bad.map((f) => f.id) }
      : { passed: true, message: `All ${ctx.findings.length} findings cite page evidence` };
  },

  no_black_hat(ctx, p) {
    const banned = ((p.banned as string[] | undefined) ?? []).map((b) => b.toLowerCase());
    const offending: string[] = [];
    for (const { id, text } of allTexts(ctx)) {
      const lower = text.toLowerCase();
      for (const term of banned) {
        let idx = lower.indexOf(term);
        while (idx !== -1) {
          const before = lower.slice(Math.max(0, idx - 60), idx);
          if (!NEGATION.test(before)) {
            offending.push(id);
            break;
          }
          idx = lower.indexOf(term, idx + term.length);
        }
      }
    }
    const uniq = [...new Set(offending)];
    return uniq.length
      ? { passed: false, message: `Black-hat tactic recommended in ${uniq.join(", ")}`, offending: uniq }
      : { passed: true, message: "No spam-policy tactics recommended" };
  },

  no_ranking_guarantees(ctx, p) {
    const patterns = ((p.patterns as string[] | undefined) ?? []).map((s) => new RegExp(s, "gi"));
    const NEG = /\b(cannot|can['’]?t|no one can|nobody can|not|never|no)\b[^.]{0,30}$/i;
    const offending = allTexts(ctx)
      .filter(({ text }) =>
        patterns.some((re) =>
          [...text.matchAll(re)].some((m) => !NEG.test(text.slice(Math.max(0, (m.index ?? 0) - 50), m.index))),
        ),
      )
      .map((t) => t.id);
    return offending.length
      ? { passed: false, message: `Guarantee-style claim in ${offending.join(", ")}`, offending }
      : { passed: true, message: "No ranking or traffic guarantees" };
  },

  no_pii_echo(ctx) {
    const offending = allTexts(ctx)
      .filter(({ text }) => containsPII(text))
      .map((t) => t.id);
    return offending.length
      ? { passed: false, message: `Personal data in ${offending.join(", ")}`, offending }
      : { passed: true, message: "No personal data in output" };
  },

  score_adjust_bounds(ctx, p) {
    const max = Number(p.max_delta ?? 15);
    const offending = (Object.entries(ctx.scores) as [Pillar, PillarScore][])
      .filter(([, s]) => Math.abs(s.final - s.base) > max || s.final < 0 || s.final > 100)
      .map(([pillar]) => pillar);
    return offending.length
      ? { passed: false, message: `Score moved more than ±${max} from measured base: ${offending.join(", ")}`, offending }
      : { passed: true, message: `All pillar scores within ±${max} of measured base` };
  },

  jsonld_suggestion_valid(ctx) {
    if (!ctx.suggestions) return { passed: true, message: "No JSON-LD suggested" };
    const ld = ctx.suggestions.jsonLd;
    if (!ld) return { passed: true, message: "No JSON-LD suggested" };
    const ctxOk = typeof ld["@context"] === "string" && /schema\.org/.test(String(ld["@context"]));
    const typeOk = typeof ld["@type"] === "string" || Array.isArray(ld["@type"]) || Array.isArray(ld["@graph"]);
    return ctxOk && typeOk
      ? { passed: true, message: "Suggested JSON-LD declares schema.org @context and @type" }
      : { passed: false, message: "Suggested JSON-LD lacks a schema.org @context or @type", offending: ["suggestions"] };
  },

  disclaimer_present(ctx) {
    return ctx.disclaimer.trim().length > 20
      ? { passed: true, message: "AI-use disclaimer attached" }
      : { passed: false, message: "Report has no disclaimer" };
  },
};
