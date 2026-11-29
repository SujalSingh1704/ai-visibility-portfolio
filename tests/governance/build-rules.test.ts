import { describe, expect, it } from "vitest";
import { insights } from "../../content/insights";
import { profile } from "../../content/profile";
import { projects } from "../../content/projects";
import { contentChecks, siteChecks } from "../../governance/checks";
import type { CrawledPage, SiteCheckContext } from "../../governance/checks/site";

describe("content rules (build preflight)", () => {
  const ctx = { profile, projects, insights };

  it("the shipped articles pass every blocking content rule", async () => {
    expect((await contentChecks.articles_have_sources(ctx, { min: 2 })).passed).toBe(true);
    expect((await contentChecks.articles_answer_first(ctx, { min_words: 30, max_words: 90 })).passed).toBe(true);
    expect((await contentChecks.articles_have_faq(ctx, { min: 3 })).passed).toBe(true);
    expect((await contentChecks.content_descriptions(ctx, { min: 70, max: 160 })).passed).toBe(true);
  });

  it("fails a project whose summary is too short (the failing-build demo)", async () => {
    const broken = { ...ctx, projects: [{ ...projects[0], summary: "Too short." }] };
    const out = await contentChecks.content_descriptions(broken, { min: 70, max: 160 });
    expect(out.passed).toBe(false);
    expect(out.message).toMatch(/project:visibility-lab/);
  });

  it("warns while the profile has placeholders, and passes once it is filled in", async () => {
    const placeholder = { ...ctx, profile: { ...profile, name: "Your Name" } };
    expect((await contentChecks.profile_complete(placeholder, {})).passed).toBe(false);
    expect((await contentChecks.profile_complete(ctx, {})).passed).toBe(true);
  });
});

describe("site rules (build post-crawl)", () => {
  const page = (over: Partial<CrawledPage> = {}): CrawledPage => ({
    path: "/",
    status: 200,
    title: "A perfectly reasonable page title for tests",
    metaDescription: "A meta description that is comfortably longer than seventy characters for the test.",
    h1Count: 1,
    canonical: "https://x.example/",
    lang: "en",
    imagesMissingAlt: 0,
    jsonLd: { blocks: 1, errors: [] },
    internalLinks: [],
    ...over,
  });
  const site = (over: Partial<SiteCheckContext> = {}): SiteCheckContext => ({
    pages: [page()],
    sitemapPaths: ["/"],
    robotsTxt: "User-agent: *\nAllow: /\n",
    llmsTxt: { status: 200, body: "# Site\n> summary" },
    brokenLinks: [],
    ...over,
  });

  it("catches pages with two H1s, missing canonicals and missing alt text", async () => {
    const ctx = site({ pages: [page({ path: "/a", h1Count: 2, canonical: null, imagesMissingAlt: 1 })], sitemapPaths: ["/a"] });
    expect((await siteChecks.single_h1(ctx, {})).passed).toBe(false);
    expect((await siteChecks.canonical_present(ctx, {})).passed).toBe(false);
    expect((await siteChecks.img_alt_present(ctx, {})).passed).toBe(false);
  });

  it("fails when an AI crawler is blocked or a page is missing from the sitemap", async () => {
    const blocked = site({ robotsTxt: "User-agent: GPTBot\nDisallow: /\n" });
    expect((await siteChecks.ai_bots_policy(blocked, { allow: ["GPTBot", "ClaudeBot"] })).offending).toEqual(["GPTBot"]);
    const missing = site({ pages: [page(), page({ path: "/hidden" })] });
    expect((await siteChecks.sitemap_covers_routes(missing, {})).offending).toEqual(["/hidden"]);
  });

  it("fails on broken internal links and duplicate titles", async () => {
    expect((await siteChecks.no_broken_internal_links(site({ brokenLinks: [{ from: "/", to: "/gone", status: 404 }] }), {})).passed).toBe(false);
    expect((await siteChecks.unique_titles(site({ pages: [page(), page({ path: "/b" })] }), {})).passed).toBe(false);
  });
});
