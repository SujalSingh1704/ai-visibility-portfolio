import { describe, expect, it } from "vitest";
import { OptimiserOutputSchema, SpecialistOutputSchema } from "../../agents/schemas";

const finding = (over: Record<string, unknown> = {}) => ({
  severity: "high",
  title: "Title omits the main topic",
  evidence: { field: "title", observed: "Home" },
  recommendation: "Rename the title to describe the page.",
  effort: "S",
  ...over,
});

describe("agent reply parsing (lenient but safe)", () => {
  it("normalises harmless variants instead of forcing a retry", () => {
    const r = SpecialistOutputSchema.parse({
      score: "72",
      summary: "Fine.",
      findings: [finding({ severity: "High", effort: "medium", evidence: { field: "answerBlocks", observed: 0 } })],
    });
    expect(r.score).toBe(72);
    expect(r.findings[0].severity).toBe("high");
    expect(r.findings[0].effort).toBe("M");
    expect(r.findings[0].evidence.observed).toBe("0");
  });

  it("records an empty measured value explicitly", () => {
    const r = SpecialistOutputSchema.parse({ score: 50, summary: "Fine.", findings: [finding({ evidence: { field: "metaDescription", observed: "" } })] });
    expect(r.findings[0].evidence.observed).toBe("(empty)");
  });

  it("discards an invalid finding but keeps the valid ones", () => {
    const r = SpecialistOutputSchema.parse({
      score: 50,
      summary: "Fine.",
      findings: [finding(), { severity: "catastrophic", title: "?" }, finding({ title: "Second valid finding" })],
    });
    expect(r.findings.map((f) => f.title)).toEqual(["Title omits the main topic", "Second valid finding"]);
  });

  it("parses JSON-LD sent as a string, and drops it (not the other fixes) when unusable", () => {
    const base = {
      title: "A good descriptive page title",
      metaDescription: "A meta description that is long enough to pass the minimum length check here.",
      answerBlock: "X is a thing that does useful work.",
      faqs: [{ q: "What is X?", a: "X is a useful thing." }],
    };
    const ok = OptimiserOutputSchema.parse({ ...base, jsonLd: '```json\n{"@context":"https://schema.org","@type":"Person"}\n```' });
    expect(ok.jsonLd?.["@type"]).toBe("Person");
    const bad = OptimiserOutputSchema.parse({ ...base, jsonLd: "not json at all" });
    expect(bad.jsonLd).toBeNull();
    expect(bad.title).toBe(base.title);
  });
});
