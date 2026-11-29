import { isAllowed, parseRobots } from "../../tools/robots";
import type { CheckRegistry } from "../types";

export interface CrawledPage {
  path: string;
  status: number;
  title: string | null;
  metaDescription: string | null;
  h1Count: number;
  canonical: string | null;
  lang: string | null;
  imagesMissingAlt: number;
  jsonLd: { blocks: number; errors: string[] };
  internalLinks: string[];
}

export interface SiteCheckContext {
  pages: CrawledPage[];
  sitemapPaths: string[];
  robotsTxt: string | null;
  llmsTxt: { status: number; body: string };
  brokenLinks: { from: string; to: string; status: number }[];
}

function eachPage(
  ctx: SiteCheckContext,
  bad: (p: CrawledPage) => string | null,
  okMsg: string,
): { passed: boolean; message: string; offending?: string[] } {
  const offending = ctx.pages.map((p) => {
    const why = bad(p);
    return why ? `${p.path} (${why})` : null;
  }).filter((x): x is string => !!x);
  return offending.length
    ? { passed: false, message: offending.slice(0, 8).join("; "), offending }
    : { passed: true, message: `${okMsg} — ${ctx.pages.length} pages` };
}

export const siteChecks: CheckRegistry<SiteCheckContext> = {
  title_length(ctx, p) {
    const min = Number(p.min ?? 30);
    const max = Number(p.max ?? 60);
    return eachPage(ctx, (pg) => {
      const n = pg.title?.length ?? 0;
      return n < min || n > max ? `${n} chars` : null;
    }, `Titles ${min}–${max} chars`);
  },
  meta_description(ctx, p) {
    const min = Number(p.min ?? 70);
    const max = Number(p.max ?? 160);
    return eachPage(ctx, (pg) => {
      const n = pg.metaDescription?.length ?? 0;
      return n < min || n > max ? `${n} chars` : null;
    }, `Descriptions ${min}–${max} chars`);
  },
  single_h1(ctx) {
    return eachPage(ctx, (pg) => (pg.h1Count === 1 ? null : `${pg.h1Count} H1`), "One H1 each");
  },
  canonical_present(ctx) {
    return eachPage(ctx, (pg) => (pg.canonical ? null : "no canonical"), "Canonical on every page");
  },
  img_alt_present(ctx) {
    return eachPage(ctx, (pg) => (pg.imagesMissingAlt ? `${pg.imagesMissingAlt} img without alt` : null), "All images have alt");
  },
  jsonld_valid(ctx) {
    return eachPage(ctx, (pg) => (pg.jsonLd.errors.length ? pg.jsonLd.errors[0] : pg.jsonLd.blocks === 0 ? "no JSON-LD" : null), "Valid JSON-LD");
  },
  unique_titles(ctx) {
    const seen = new Map<string, string>();
    const dupes: string[] = [];
    for (const pg of ctx.pages) {
      if (!pg.title) continue;
      const prev = seen.get(pg.title);
      if (prev) dupes.push(`${pg.path} = ${prev}`);
      else seen.set(pg.title, pg.path);
    }
    return dupes.length
      ? { passed: false, message: `Duplicate titles: ${dupes.join("; ")}`, offending: dupes }
      : { passed: true, message: `${seen.size} unique titles` };
  },
  lang_attribute(ctx) {
    return eachPage(ctx, (pg) => (pg.lang ? null : "no lang"), "lang set");
  },
  llms_txt_present(ctx) {
    const ok = ctx.llmsTxt.status === 200 && /^#\s+\S/m.test(ctx.llmsTxt.body);
    return ok
      ? { passed: true, message: `llms.txt served (${ctx.llmsTxt.body.length} chars)` }
      : { passed: false, message: `llms.txt missing or not Markdown (HTTP ${ctx.llmsTxt.status})` };
  },
  ai_bots_policy(ctx, p) {
    if (!ctx.robotsTxt) return { passed: false, message: "robots.txt not served" };
    const parsed = parseRobots(ctx.robotsTxt);
    const bots = (p.allow as string[] | undefined) ?? [];
    const blocked = bots.filter((b) => !isAllowed(parsed, b, "/"));
    return blocked.length
      ? { passed: false, message: `Blocked AI crawlers: ${blocked.join(", ")}`, offending: blocked }
      : { passed: true, message: `Allows ${bots.join(", ")}` };
  },
  sitemap_covers_routes(ctx) {
    const inSitemap = new Set(ctx.sitemapPaths);
    const missing = ctx.pages.filter((pg) => pg.status === 200 && !inSitemap.has(pg.path)).map((pg) => pg.path);
    return missing.length
      ? { passed: false, message: `Not in sitemap: ${missing.join(", ")}`, offending: missing }
      : { passed: true, message: `Sitemap lists all ${ctx.pages.length} crawled pages` };
  },
  no_broken_internal_links(ctx) {
    return ctx.brokenLinks.length
      ? {
          passed: false,
          message: ctx.brokenLinks.slice(0, 8).map((b) => `${b.from} → ${b.to} (${b.status})`).join("; "),
          offending: ctx.brokenLinks.map((b) => b.to),
        }
      : { passed: true, message: "All internal links resolve" };
  },
};
