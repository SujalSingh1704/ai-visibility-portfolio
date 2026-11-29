import { describe, expect, it } from "vitest";
import type { Finding, PillarScore } from "../../agents/schemas";
import { outputChecks } from "../../governance/checks";
import type { OutputCheckContext } from "../../governance/checks/output";

const score = (base: number, final: number): PillarScore => ({ base, ai: final, final, passed: 1, total: 1 });

function ctx(findings: Partial<Finding>[], over: Partial<OutputCheckContext> = {}): OutputCheckContext {
  return {
    findings: findings.map((f, i) => ({
      id: `F-${i}`,
      pillar: "SEO",
      severity: "low",
      title: "Title",
      evidence: { field: "title", observed: "Home" },
      recommendation: "Improve the title.",
      effort: "S",
      source: "agent",
      ...f,
    })) as Finding[],
    scores: { SEO: score(50, 60), GEO: score(50, 50), ADO: score(50, 40), SCO: score(50, 55) },
    suggestions: null,
    summaries: [],
    disclaimer: "AI output can be wrong; review before acting.",
    allowedFields: new Set(["title", "images", "images.missingAlt"]),
    ...over,
  };
}

const banned = { banned: ["keyword stuffing", "buy backlinks", "cloaking"] };

describe("output rules", () => {
  it("OUT-01 flags findings citing facts that were never measured", async () => {
    const out = await outputChecks.evidence_required(ctx([{}, { evidence: { field: "pageRank", observed: "9" } }]), {});
    expect(out.passed).toBe(false);
    expect(out.offending).toEqual(["F-1"]);
  });

  it("OUT-02 flags black-hat advice but allows advice to avoid it", async () => {
    const bad = await outputChecks.no_black_hat(ctx([{ recommendation: "Buy backlinks from high-DA sites." }]), banned);
    expect(bad.passed).toBe(false);
    const ok = await outputChecks.no_black_hat(ctx([{ recommendation: "Avoid keyword stuffing; write naturally." }]), banned);
    expect(ok.passed).toBe(true);
  });

  it("OUT-03 flags ranking guarantees but not honest caveats", async () => {
    const p = { patterns: ["guarantee", "#1 on google"] };
    expect((await outputChecks.no_ranking_guarantees(ctx([{ recommendation: "This will guarantee #1 on Google." }]), p)).passed).toBe(false);
    expect((await outputChecks.no_ranking_guarantees(ctx([{ recommendation: "No one can guarantee rankings, but this helps." }]), p)).passed).toBe(true);
  });

  it("OUT-04 flags personal data in output", async () => {
    const out = await outputChecks.no_pii_echo(ctx([{ recommendation: "Email bob@example.com for help." }]), {});
    expect(out.passed).toBe(false);
  });

  it("OUT-05 enforces bounded score adjustment", async () => {
    const out = await outputChecks.score_adjust_bounds(ctx([], { scores: { SEO: score(40, 100), GEO: score(50, 50), ADO: score(50, 50), SCO: score(50, 50) } }), { max_delta: 15 });
    expect(out.passed).toBe(false);
    expect(out.offending).toEqual(["SEO"]);
  });

  it("OUT-06 requires schema.org context and type in suggested JSON-LD", async () => {
    const s = { title: "t".repeat(20), metaDescription: "m".repeat(60), answerBlock: "a".repeat(30), faqs: [{ q: "q?????", a: "a".repeat(10) }] };
    expect((await outputChecks.jsonld_suggestion_valid(ctx([], { suggestions: { ...s, jsonLd: { name: "x" } } }), {})).passed).toBe(false);
    expect((await outputChecks.jsonld_suggestion_valid(ctx([], { suggestions: { ...s, jsonLd: null } }), {})).passed).toBe(true);
    expect((await outputChecks.jsonld_suggestion_valid(ctx([], { suggestions: { ...s, jsonLd: { "@context": "https://schema.org", "@type": "Person" } } }), {})).passed).toBe(true);
  });
});
