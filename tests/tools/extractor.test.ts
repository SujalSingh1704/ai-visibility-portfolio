import { describe, expect, it } from "vitest";
import { extractFacts } from "../../tools/extractor";
import type { RobotsInfo } from "../../tools/fetcher";
import { runHeuristics } from "../../tools/heuristics";
import { aiBotAccess, parseRobots } from "../../tools/robots";
import { GOOD_HTML, POOR_HTML, ROBOTS_OK } from "../fixtures";

const robots: RobotsInfo = {
  url: "https://jane.example.org/robots.txt",
  found: true,
  status: "ok",
  parsed: parseRobots(ROBOTS_OK),
  sitemaps: ["https://jane.example.org/sitemap.xml"],
  aiBots: aiBotAccess(parseRobots(ROBOTS_OK)),
};

function facts(html: string) {
  return extractFacts({
    url: "https://jane.example.org/",
    finalUrl: "https://jane.example.org/",
    status: 200,
    html,
    responseMs: 120,
    bytes: html.length,
    truncated: false,
    robots,
    llmsTxt: { found: true, bytes: 300 },
    sitemap: { found: true, url: "https://jane.example.org/sitemap.xml" },
  });
}

describe("extractor + deterministic checks", () => {
  it("extracts metadata, structure, schema and AEO signals", () => {
    const f = facts(GOOD_HTML);
    expect(f.title).toContain("Jane Doe");
    expect(f.h1).toEqual(["Jane Doe"]);
    expect(f.lang).toBe("en");
    expect(f.jsonLd.types).toEqual(expect.arrayContaining(["Person", "FAQPage"]));
    expect(f.jsonLd.hasSameAs).toBe(true);
    expect(f.questionHeadings.length).toBe(2);
    expect(f.answerBlocks).toBeGreaterThanOrEqual(1);
    expect(f.citations.externalInContent).toBe(2);
    expect(f.statistics).toBeGreaterThanOrEqual(3);
  });

  it("redacts emails from the text sent to agents", () => {
    const f = facts(GOOD_HTML);
    expect(f.textSample).not.toContain("jane@example.org");
    expect(f.textSample).toContain("[email redacted]");
  });

  it("scores a well-built page far above a poor one", () => {
    const good = runHeuristics(facts(GOOD_HTML));
    const poor = runHeuristics(facts(POOR_HTML));
    for (const p of ["SEO", "GEO", "AEO"] as const) {
      expect(good.scores[p].score).toBeGreaterThan(poor.scores[p].score);
    }
    expect(poor.findings.map((x) => x.id)).toEqual(expect.arrayContaining(["SEO-01", "SEO-03", "SEO-08", "SXO-01"]));
  });

  it("gives every finding a real evidence field", () => {
    const f = facts(POOR_HTML);
    for (const finding of runHeuristics(f).findings) {
      const root = finding.evidence.field.split(".")[0];
      expect(Object.keys(f)).toContain(root);
    }
  });
});
