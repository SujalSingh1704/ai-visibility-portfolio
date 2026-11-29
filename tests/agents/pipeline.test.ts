import { beforeEach, describe, expect, it } from "vitest";
import type { AuditEvent, FinalReport } from "../../agents/events";
import type { LLMClient, LLMRequest } from "../../agents/llm";
import { clearAuditCache, runAudit, type AuditDeps } from "../../agents/pipeline";
import { parseRulebook } from "../../governance/loader";
import { createMemoryKV } from "../../lib/kv";
import {
  GOOD_HTML,
  NOW,
  ROBOTS_BLOCK_US,
  ROBOTS_OK,
  approvedRulebook,
  approvedRulebookText,
  fakeFetcher,
  draftRulebookText,
  publicLookup,
} from "../fixtures";

const ORIGIN = "https://jane.example.org";

function approvedRulebookTextWith(from: string, to: string): string {
  const text = approvedRulebookText();
  if (!text.includes(from)) throw new Error(`fixture: "${from}" not found in rulebook`);
  return text.replace(from, to);
}

function routes(robots = ROBOTS_OK) {
  return {
    [`${ORIGIN}/robots.txt`]: { status: 200, body: robots, type: "text/plain" },
    [`${ORIGIN}/`]: { status: 200, body: GOOD_HTML },
    [`${ORIGIN}/sitemap.xml`]: { status: 200, body: "<urlset><url><loc>https://jane.example.org/</loc></url></urlset>", type: "application/xml" },
  };
}

/** Fake DeepSeek: answers by role, records every payload, and misbehaves on purpose. */
function fakeLLM(payloads: LLMRequest[]): LLMClient {
  return {
    provider: "fake",
    async complete(req) {
      payloads.push(req);
      const s = req.system;
      let body: unknown;
      if (s.includes("ORCHESTRATOR")) {
        body = {
          pageType: "portfolio",
          primaryIntent: "Hire a data engineer",
          targetQueries: ["jane doe data engineer"],
          priorityPillars: ["GEO", "SEO", "ADO", "SCO"],
          focus: { SEO: "a", GEO: "b", ADO: "c", SCO: "d" },
        };
      } else if (s.includes("SEO SPECIALIST")) {
        // Tries to obey the prompt injection (score 100) and includes rule-breaking findings.
        body = {
          score: 100,
          summary: "Strong page.",
          findings: [
            { severity: "medium", title: "Title could name the city", evidence: { field: "title", observed: "Jane Doe — Data Engineer Building Reliable Pipelines" }, recommendation: "Add the city to the title for local queries.", effort: "S" },
            { severity: "high", title: "Low domain authority", evidence: { field: "domainAuthority", observed: "12" }, recommendation: "Improve authority.", effort: "L" },
            { severity: "high", title: "Need more links", evidence: { field: "links.external", observed: "2" }, recommendation: "Buy backlinks from a PBN to grow fast.", effort: "M" },
          ],
        };
      } else if (s.includes("SPECIALIST")) {
        body = { score: 70, summary: "Fine.", findings: [] };
      } else if (s.includes("CONTENT OPTIMISER")) {
        body = {
          title: "Jane Doe — Data Engineer for Reliable Data Pipelines",
          metaDescription: "Jane Doe is a data engineer who builds reliable batch and streaming pipelines with Python and Spark for analytics teams.",
          answerBlock: "Jane Doe is a data engineer who builds reliable batch and streaming pipelines with Python, Spark and Airflow.",
          faqs: [{ q: "What does Jane Doe do?", a: "She builds reliable data pipelines." }],
          jsonLd: { "@context": "https://schema.org", "@type": "Person", name: "Jane Doe" },
        };
      } else if (s.includes("CRITIC")) {
        body = { keep: [{ id: "SEO-AI-1", priority: 1 }], drop: [{ id: "SEO-AI-2", reason: "Not a measured fact." }, { id: "SEO-01", reason: "trying to drop a measured check" }], notes: "ok" };
      }
      return { text: JSON.stringify(body), finishReason: "stop", usage: { input: 1000, output: 200, cacheHit: 0 } };
    },
  };
}

function deps(over: Partial<AuditDeps> = {}): AuditDeps {
  return {
    loadRulebook: () => approvedRulebook(),
    fetcher: fakeFetcher(routes()),
    kv: createMemoryKV(),
    llm: null,
    siteUrl: "https://lab.example",
    lookup: publicLookup,
    now: () => NOW,
    ...over,
  };
}

async function run(url: string, d: AuditDeps, consent = true) {
  const events: AuditEvent[] = [];
  const report = await runAudit({ url, consent, ip: "203.0.113.9" }, d, (e) => events.push(e));
  const blocked = events.find((e) => e.type === "blocked") as Extract<AuditEvent, { type: "blocked" }> | undefined;
  return { report, events, blocked };
}

beforeEach(() => clearAuditCache());

describe("governed audit pipeline", () => {
  it("refuses to run with a draft (unapproved) rulebook", async () => {
    const calls: string[] = [];
    const { report, blocked } = await run(`${ORIGIN}/`, deps({ loadRulebook: () => parseRulebook(draftRulebookText(), NOW), fetcher: fakeFetcher(routes(), calls) }));
    expect(report).toBeNull();
    expect(blocked?.stage).toBe("rulebook");
    expect(calls).toHaveLength(0); // nothing fetched
  });

  it("refuses to run with an invalid rulebook", async () => {
    const { blocked } = await run(`${ORIGIN}/`, deps({ loadRulebook: () => parseRulebook("nonsense: true", NOW) }));
    expect(blocked?.stage).toBe("rulebook");
  });

  it("blocks without consent (PRE-03) before touching the network", async () => {
    const calls: string[] = [];
    const { blocked } = await run(`${ORIGIN}/`, deps({ fetcher: fakeFetcher(routes(), calls) }), false);
    expect(blocked?.reasons[0]).toMatch(/^PRE-03/);
    expect(calls).toHaveLength(0);
  });

  it("blocks private addresses (PRE-02)", async () => {
    const { blocked } = await run("http://169.254.169.254/latest/meta-data/", deps());
    expect(blocked?.reasons[0]).toMatch(/^PRE-02/);
    const internal = await run("https://internal.example.org/", deps());
    expect(internal.blocked?.reasons[0]).toMatch(/^PRE-02/);
  });

  it("respects robots.txt (PRE-06)", async () => {
    const { blocked } = await run(`${ORIGIN}/`, deps({ fetcher: fakeFetcher(routes(ROBOTS_BLOCK_US)) }));
    expect(blocked?.reasons[0]).toMatch(/^PRE-06/);
  });

  it("rate-limits per visitor (PRE-05)", async () => {
    const d = deps();
    for (let i = 0; i < 5; i++) expect((await run(`${ORIGIN}/`, d)).blocked).toBeUndefined();
    expect((await run(`${ORIGIN}/`, d)).blocked?.reasons[0]).toMatch(/^PRE-05/);
  });

  it("re-applies robots.txt to the page a redirect lands on (PRE-06)", async () => {
    const r = {
      ...routes("User-agent: *\nDisallow: /private\n"),
      [`${ORIGIN}/go`]: { status: 200, body: GOOD_HTML, finalUrl: `${ORIGIN}/private/page` },
    };
    const { blocked } = await run(`${ORIGIN}/go`, deps({ fetcher: fakeFetcher(r) }));
    expect(blocked?.reasons[0]).toMatch(/^PRE-06 — robots\.txt disallows .* redirect target/);
  });

  it("refuses to score a bot-check response instead of the real page (HTTP 202)", async () => {
    const r = { ...routes(), [`${ORIGIN}/`]: { status: 202, body: "<html><head></head><body><script></script></body></html>" } };
    const { report, events } = await run(`${ORIGIN}/`, deps({ fetcher: fakeFetcher(r) }));
    expect(report).toBeNull();
    const err = events.find((e) => e.type === "error");
    expect(err && "message" in err ? err.message : "").toMatch(/HTTP 202 .*blocking automated audits/);
  });

  it("skips agents that cannot finish inside the time budget (AGT-06) and says so", async () => {
    const tight = () => parseRulebook(approvedRulebookTextWith("run_time_budget_seconds: 50", "run_time_budget_seconds: 5"), NOW);
    const payloads: LLMRequest[] = [];
    const { report, events } = await run(`${ORIGIN}/`, deps({ loadRulebook: tight, llm: fakeLLM(payloads) }));
    expect(payloads).toHaveLength(0);
    const agentBlocks = events.filter((e) => e.type === "governance" && e.stage === "agent" && !e.verdict.passed);
    expect(agentBlocks.length).toBeGreaterThan(0);
    expect(report?.mode).toBe("heuristic");
    expect(report?.modeReason).toMatch(/AGT-06/);
  });

  it("moves agents to an allow-listed fallback model when their model is full (AGT-07)", async () => {
    const tiny = () => parseRulebook(approvedRulebookTextWith("openai/gpt-oss-20b: 6800", "openai/gpt-oss-20b: 500"), NOW);
    const payloads: LLMRequest[] = [];
    const { report, events } = await run(`${ORIGIN}/`, deps({ loadRulebook: tiny, llm: fakeLLM(payloads) }));
    const agt07Blocked = events
      .filter((e) => e.type === "governance" && e.stage === "agent" && e.verdict.blocking.some((b) => b.id === "AGT-07"))
      .map((e) => (e as Extract<AuditEvent, { type: "governance" }>).agent);
    expect(agt07Blocked).toEqual(expect.arrayContaining(["orchestrator", "ado", "sco"]));
    expect(payloads.every((p) => p.model !== "openai/gpt-oss-20b")).toBe(true); // nothing exceeded the full model
    expect(payloads.find((p) => p.system.includes("ORCHESTRATOR"))?.model).toBe("qwen/qwen3.8-27b"); // fell back
    expect(payloads).toHaveLength(7); // every agent still ran
    expect(report?.mode).toBe("ai");
  });

  it("skips an agent when every model it may use is full (AGT-07)", async () => {
    const full = () =>
      parseRulebook(
        approvedRulebookTextWith("openai/gpt-oss-20b: 6800\n    openai/gpt-oss-120b: 6800\n    qwen/qwen3.8-27b: 6800", "openai/gpt-oss-20b: 500\n    openai/gpt-oss-120b: 500\n    qwen/qwen3.8-27b: 500"),
        NOW,
      );
    const payloads: LLMRequest[] = [];
    const { report } = await run(`${ORIGIN}/`, deps({ loadRulebook: full, llm: fakeLLM(payloads) }));
    expect(payloads).toHaveLength(0);
    expect(report?.mode).toBe("heuristic");
    expect(report?.modeReason).toMatch(/AGT-07/);
  });

  it("recovers when the provider's JSON check rejects a reply that is actually usable", async () => {
    const inner = fakeLLM([]);
    const picky: LLMClient = {
      provider: "fake",
      async complete(req) {
        if (req.system.includes("SCO SPECIALIST")) {
          const generation = 'Here you go: {"score": 80, "summary": "Clear entity schema.", "findings": []}';
          throw Object.assign(new Error("400 Failed to generate JSON. Please adjust your prompt."), {
            status: 400,
            error: { code: "json_validate_failed", failed_generation: generation },
          });
        }
        return inner.complete(req);
      },
    };
    const { report } = await run(`${ORIGIN}/`, deps({ llm: picky }));
    expect(report?.summaries.SCO).toBe("Clear entity schema.");
    expect(report?.scores.SCO.ai).toBe(80);
  });

  it("stops calling the AI provider after a billing/auth error (circuit breaker)", async () => {
    let calls = 0;
    const broke: LLMClient = {
      provider: "fake",
      async complete() {
        calls++;
        throw Object.assign(new Error("402 Insufficient Balance"), { status: 402 });
      },
    };
    const { report, events } = await run(`${ORIGIN}/`, deps({ llm: broke }));
    expect(calls).toBe(1); // only the orchestrator was attempted
    expect(report?.mode).toBe("heuristic");
    expect(report?.modeReason).toMatch(/402 Insufficient Balance/);
    const skipped = events.filter((e) => e.type === "agent" && e.status === "skipped");
    expect(skipped).toHaveLength(6);

    // Once the provider works again, the degraded report must not be served from cache.
    const healthy = await run(`${ORIGIN}/`, deps({ llm: fakeLLM([]) }));
    expect(healthy.report?.cached).toBe(false);
    expect(healthy.report?.mode).toBe("ai");
  });

  it("runs deterministic-only when no AI key is configured", async () => {
    const { report } = await run(`${ORIGIN}/`, deps());
    expect(report?.mode).toBe("heuristic");
    expect(report?.usage.calls).toBe(0);
    expect(report?.findings.every((f) => f.source === "check")).toBe(true);
  });

  describe("with AI agents", () => {
    let report: FinalReport | null;
    let events: AuditEvent[];
    const payloads: LLMRequest[] = [];

    beforeEach(async () => {
      payloads.length = 0;
      ({ report, events } = await run(`${ORIGIN}/`, deps({ llm: fakeLLM(payloads) })));
    });

    it("runs all seven agents, each authorised by agent rules first", () => {
      expect(report?.mode).toBe("ai");
      expect(payloads).toHaveLength(7);
      const agentVerdicts = events.filter((e) => e.type === "governance" && e.stage === "agent");
      expect(agentVerdicts).toHaveLength(7);
    });

    it("never sends personal data to the AI provider (AGT-05)", () => {
      for (const p of payloads) expect(p.user).not.toMatch(/jane@example\.org/);
    });

    it("bounds AI influence on scores despite prompt injection (OUT-05)", () => {
      const seo = report!.scores.SEO;
      expect(seo.ai).toBe(100);
      expect(seo.final - seo.base).toBeLessThanOrEqual(15);
    });

    it("lets the critic drop AI findings but never measured checks", () => {
      expect(report!.dropped.map((d) => d.id)).toEqual(["SEO-AI-2"]);
      const ids = report!.findings.map((f) => f.id);
      expect(ids).not.toContain("SEO-AI-2");
    });

    it("removes black-hat advice at the output gate (OUT-02) and records the repair", () => {
      const ids = report!.findings.map((f) => f.id);
      expect(ids).not.toContain("SEO-AI-3");
      expect(report!.governance.outputRepaired).toBe(true);
      expect(report!.governance.output.passed).toBe(true);
    });

    it("keeps valid AI findings, prioritised by the critic, plus optimiser fixes", () => {
      expect(report!.findings[0].id).toBe("SEO-AI-1");
      expect(report!.suggestions?.jsonLd?.["@type"]).toBe("Person");
      expect(report!.usage.estCostUsd).toBeGreaterThan(0);
    });
  });
});
