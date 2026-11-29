import * as cheerio from "cheerio";
import type { CrawledPage, SiteCheckContext } from "../../governance/checks/site";

const NON_PAGE = /\.(txt|xml|json|png|jpe?g|webp|svg|ico|pdf|css|js)$/i;
const SKIP = /^\/(api|_next)\//;

function normalise(href: string, base: URL): string | null {
  let u: URL;
  try {
    u = new URL(href, base);
  } catch {
    return null;
  }
  if (u.origin !== base.origin) return null;
  return u.pathname.replace(/\/+$/, "") || "/";
}

async function get(url: string): Promise<{ status: number; type: string; body: string }> {
  const res = await fetch(url, { redirect: "manual", headers: { "user-agent": "VisibilityLabBot/1.0 (site-audit)" } });
  const type = res.headers.get("content-type") ?? "";
  const body = /text|xml|json|markdown/.test(type) ? await res.text() : "";
  return { status: res.status, type, body };
}

function parsePage(path: string, status: number, html: string, base: URL): CrawledPage {
  const $ = cheerio.load(html);
  const errors: string[] = [];
  let blocks = 0;
  $('script[type="application/ld+json"]').each((_, el) => {
    blocks++;
    try {
      const data = JSON.parse($(el).text());
      const ctx = data["@context"];
      if (typeof ctx !== "string" || !/schema\.org/.test(ctx)) errors.push("JSON-LD without schema.org @context");
      if (!data["@type"] && !Array.isArray(data["@graph"])) errors.push("JSON-LD without @type or @graph");
    } catch {
      errors.push("JSON-LD does not parse");
    }
  });
  const internalLinks = new Set<string>();
  $("a[href]").each((_, el) => {
    const p = normalise($(el).attr("href") ?? "", base);
    if (p && !SKIP.test(p)) internalLinks.add(p);
  });
  return {
    path,
    status,
    title: $("head > title").first().text().trim() || null,
    metaDescription: $('meta[name="description"]').attr("content")?.trim() || null,
    h1Count: $("h1").length,
    canonical: $('link[rel="canonical"]').attr("href") ?? null,
    lang: $("html").attr("lang") ?? null,
    imagesMissingAlt: $("img").filter((_, el) => $(el).attr("alt") === undefined).length,
    jsonLd: { blocks, errors },
    internalLinks: [...internalLinks],
  };
}

/** Crawls a running site (local `next start` or production) and builds the site-rule context. */
export async function crawlSite(baseUrl: string, maxPages = 200): Promise<SiteCheckContext> {
  const base = new URL(baseUrl);
  const origin = base.origin;

  const robots = await get(`${origin}/robots.txt`);
  const llms = await get(`${origin}/llms.txt`);
  const sitemap = await get(`${origin}/sitemap.xml`);
  const sitemapPaths = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => {
    const p = new URL(m[1].trim()).pathname.replace(/\/+$/, "");
    return p || "/";
  });

  const status = new Map<string, number>();
  const pages: CrawledPage[] = [];
  const queue = ["/", ...sitemapPaths];
  const linkedFrom = new Map<string, string>();

  while (queue.length && status.size < maxPages) {
    const p = queue.shift()!;
    if (status.has(p)) continue;
    const res = await get(`${origin}${p}`);
    status.set(p, res.status);
    if (res.status !== 200 || !res.type.includes("text/html")) continue;
    const page = parsePage(p, res.status, res.body, base);
    pages.push(page);
    for (const link of page.internalLinks) {
      if (!linkedFrom.has(link)) linkedFrom.set(link, p);
      if (!status.has(link) && !NON_PAGE.test(link)) queue.push(link);
    }
  }

  // Non-page internal links (llms.txt, feed.xml, images…) still have to resolve.
  for (const link of linkedFrom.keys()) {
    if (!status.has(link)) status.set(link, (await get(`${origin}${link}`)).status);
  }
  const brokenLinks = [...linkedFrom.entries()]
    .filter(([to]) => {
      const s = status.get(to) ?? 0;
      return s >= 400 || s === 0;
    })
    .map(([to, from]) => ({ from, to, status: status.get(to) ?? 0 }));

  return {
    pages,
    sitemapPaths,
    robotsTxt: robots.status === 200 ? robots.body : null,
    llmsTxt: { status: llms.status, body: llms.body },
    brokenLinks,
  };
}
