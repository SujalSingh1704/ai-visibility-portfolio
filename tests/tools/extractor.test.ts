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
  it("extracts metadata, structure, schema and answer-first signals", () => {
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
    for (const p of ["SEO", "GEO", "SCO"] as const) {
      expect(good.scores[p].score).toBeGreaterThan(poor.scores[p].score);
    }
    expect(poor.findings.map((x) => x.id)).toEqual(expect.arrayContaining(["SEO-01", "SEO-03", "SEO-08", "SEO-14"]));
  });

  it("skips short labels when finding the opening summary, and scores readability on prose only", () => {
    const html = `<html lang="en"><head><title>t</title></head><body><main>
      <p>DATA ANALYST &amp; AI ENGINEER</p>
      <h1>Jane Doe</h1>
      <p>Jane Doe is a data engineer who builds reliable pipelines. She works with Python and Spark. Her dashboards help teams decide quickly.</p>
      <ul><li>Projects</li><li>Insights</li><li>Lab</li></ul>
      <div>See projects Contact me Featured project What does this site demonstrate</div>
    </main></body></html>`;
    const f = facts(html);
    expect(f.firstParagraphWords).toBeGreaterThanOrEqual(20);
    expect(f.readability).toBeGreaterThan(40);
    expect(f.avgSentenceWords).toBeLessThan(15);
  });

  it("gives every finding a real evidence field", () => {
    const f = facts(POOR_HTML);
    for (const finding of runHeuristics(f).findings) {
      const root = finding.evidence.field.split(".")[0];
      expect(Object.keys(f)).toContain(root);
    }
  });
  it("extracts agent-discovery signals (ADO)", () => {
    const html = `<!doctype html><html lang="en"><head><title>Agent test page for discovery checks</title>
      <link rel="alternate" type="application/rss+xml" href="/feed.xml">
      <script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"x","potentialAction":{"@type":"SearchAction","target":"https://jane.example.org/?q={q}","query-input":"required name=q"}}</script>
      </head><body><nav><a href="/">Home</a></nav><main>
      <form><label for="q">Search</label><input id="q" name="q"><input name="email" placeholder="Email"><input type="hidden" name="t"><button>Go</button></form>
      </main></body></html>`;
    const f = facts(html);
    expect(f.alternates).toEqual(["application/rss+xml"]);
    expect(f.jsonLd.hasPotentialAction).toBe(true);
    expect(f.forms).toEqual({ inputs: 2, unlabeled: 1 });
    expect(f.landmarks).toEqual({ main: true, nav: true });
    const ids = runHeuristics(f).findings.map((x) => x.id);
    expect(ids).toContain("ADO-06");
    expect(ids).not.toContain("ADO-04");
    expect(ids).not.toContain("ADO-05");
    expect(ids).not.toContain("ADO-08");
  });
  it("applies article checks only to content pages, as leading sites do", () => {
    const home = facts(POOR_HTML);
    expect(home.pageKind).toBe("home");
    const homeRun = runHeuristics(home);
    expect(homeRun.skippedIds).toEqual(expect.arrayContaining(["GEO-07", "GEO-08", "GEO-03", "SCO-05", "ADO-04"]));
    expect(homeRun.findings.map((x) => x.id)).not.toContain("GEO-07");

    const article = extractFacts({
      url: "https://jane.example.org/blog/post",
      finalUrl: "https://jane.example.org/blog/post",
      status: 200,
      html: `<html lang="en"><head><title>A post about pipelines and data quality</title>
        <script type="application/ld+json">{"@context":"https://schema.org","@type":"BlogPosting","headline":"x"}</script>
        </head><body><main><h1>Post</h1><p>Short.</p></main></body></html>`,
      responseMs: 100,
      bytes: 500,
      truncated: false,
      robots,
      llmsTxt: { found: false, bytes: 0 },
      sitemap: { found: true, url: "https://jane.example.org/sitemap.xml" },
    });
    expect(article.pageKind).toBe("article");
    expect(article.isContent).toBe(true);
    const articleRun = runHeuristics(article);
    expect(articleRun.skippedIds).toEqual([]);
    expect(articleRun.findings.map((x) => x.id)).toEqual(expect.arrayContaining(["GEO-07", "GEO-08", "SCO-05"]));
  });
});
