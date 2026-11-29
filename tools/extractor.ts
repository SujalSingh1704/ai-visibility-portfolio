import * as cheerio from "cheerio";
import { redactPII } from "../lib/pii";
import type { RobotsInfo } from "./fetcher";

/** Everything the agents are allowed to know about a page. Evidence must point at these fields. */
export interface PageFacts {
  url: string;
  finalUrl: string;
  status: number;
  https: boolean;
  responseMs: number;
  htmlBytes: number;
  truncated: boolean;
  lang: string | null;
  title: string | null;
  titleLength: number;
  metaDescription: string | null;
  metaDescriptionLength: number;
  canonical: string | null;
  robotsMeta: string | null;
  noindex: boolean;
  viewport: string | null;
  og: { title: string | null; description: string | null; image: string | null; type: string | null };
  twitterCard: string | null;
  h1: string[];
  headings: { level: number; text: string }[];
  headingSkips: number;
  wordCount: number;
  paragraphCount: number;
  firstParagraphWords: number;
  avgSentenceWords: number;
  readability: number;
  questionHeadings: string[];
  answerBlocks: number;
  definitionSentences: number;
  statistics: number;
  lists: number;
  tables: number;
  images: { total: number; missingAlt: number; examplesMissingAlt: string[] };
  links: { internal: number; external: number; emptyAnchors: number; nofollow: number };
  citations: { externalInContent: number; blockquotes: number; cite: number };
  jsonLd: {
    blocks: number;
    parseErrors: number;
    types: string[];
    hasSameAs: boolean;
    hasAuthor: boolean;
    hasDateModified: boolean;
    hasFaq: boolean;
    hasPotentialAction: boolean;
  };
  author: string | null;
  datePublished: string | null;
  dateModified: string | null;
  ctas: number;
  scripts: number;
  stylesheets: number;
  mixedContent: number;
  robotsTxt: { status: RobotsInfo["status"]; aiBots: Record<string, boolean>; sitemaps: string[] };
  llmsTxt: { found: boolean; bytes: number };
  sitemap: { found: boolean; url: string | null };
  /** PII-redacted visible text (first ~1,200 words), passed to agents as untrusted data. */
  /** Machine-readable alternates declared with <link rel="alternate"> (RSS, Atom, JSON, Markdown). */
  alternates: string[];
  /** Form controls, and how many lack an accessible name (label, aria-label, aria-labelledby or title). */
  forms: { inputs: number; unlabeled: number };
  /** Page landmarks that help browser agents find the main content and navigation. */
  landmarks: { main: boolean; nav: boolean };
  /**
   * What kind of page this is. Leading sites only use article patterns (question headings,
   * bylines, dates, citations) on content pages, so some checks apply to "content" pages only.
   * home = the site root; article = typed as an article; content = article or a long non-home page.
   */
  pageKind: "home" | "article" | "page";
  isContent: boolean;
  textSample: string;
}

/** Field paths agents may cite as evidence (top-level keys + one level of nesting). */
export function evidenceFieldPaths(facts: PageFacts): Set<string> {
  const paths = new Set<string>();
  for (const [k, v] of Object.entries(facts)) {
    paths.add(k);
    if (v && typeof v === "object" && !Array.isArray(v)) {
      for (const sub of Object.keys(v)) paths.add(`${k}.${sub}`);
    }
  }
  paths.delete("textSample");
  paths.add("textSample"); // allowed, but the critic weighs it lower
  return paths;
}

const QUESTION_START = /^(who|what|when|where|why|how|which|can|does|do|is|are|should|will|could)\b/i;
const CTA = /\b(contact|get started|sign up|subscribe|book|buy|download|try|hire|start|join|request|demo|apply|shop|learn more)\b/i;
const STAT = /\b\d+(?:[.,]\d+)?\s?(?:%|percent|x\b|times\b|million|billion|thousand|k\b|ms\b|seconds?\b|minutes?\b|hours?\b|days?\b|users\b|people\b)/gi;
const DEFINITION = /\b[A-Z][\w() -]{1,50}\s(?:is|are|refers to|means)\s(?:a|an|the)\b/g;

function words(text: string): string[] {
  return text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
}

function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const groups = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "").match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups?.length ?? 1);
}

function fleschReadingEase(text: string): number {
  const sentences = text.split(/[.!?]+\s/).filter((s) => words(s).length > 0);
  const ws = words(text);
  if (!ws.length || !sentences.length) return 0;
  const syl = ws.reduce((n, w) => n + syllables(w), 0);
  const score = 206.835 - 1.015 * (ws.length / sentences.length) - 84.6 * (syl / ws.length);
  return Math.round(Math.max(0, Math.min(100, score)));
}

const ARTICLE_TYPES = ["Article", "BlogPosting", "NewsArticle", "TechArticle", "Report", "ScholarlyArticle"];

function collectTypes(
  node: unknown,
  out: Set<string>,
  flags: { sameAs: boolean; author: boolean; dateModified: boolean; potentialAction: boolean },
) {
  if (Array.isArray(node)) {
    node.forEach((n) => collectTypes(n, out, flags));
    return;
  }
  if (!node || typeof node !== "object") return;
  const obj = node as Record<string, unknown>;
  const t = obj["@type"];
  if (typeof t === "string") out.add(t);
  if (Array.isArray(t)) t.forEach((x) => typeof x === "string" && out.add(x));
  if ("sameAs" in obj) flags.sameAs = true;
  if ("author" in obj) flags.author = true;
  if ("dateModified" in obj) flags.dateModified = true;
  if ("potentialAction" in obj) flags.potentialAction = true;
  for (const [k, v] of Object.entries(obj)) {
    if (k !== "@context" && v && typeof v === "object") collectTypes(v, out, flags);
  }
}

export function extractFacts(input: {
  url: string;
  finalUrl: string;
  status: number;
  html: string;
  responseMs: number;
  bytes: number;
  truncated: boolean;
  robots: RobotsInfo;
  llmsTxt: { found: boolean; bytes: number };
  sitemap: { found: boolean; url: string | null };
}): PageFacts {
  const $ = cheerio.load(input.html);
  const pageUrl = new URL(input.finalUrl);
  const attr = (sel: string, name: string) => $(sel).first().attr(name)?.trim() || null;

  // ── JSON-LD (read before scripts are stripped) ───────────────────────────
  const types = new Set<string>();
  const flags = { sameAs: false, author: false, dateModified: false, potentialAction: false };
  let ldBlocks = 0;
  let ldErrors = 0;
  let ldAuthor: string | null = null;
  let ldPublished: string | null = null;
  let ldModified: string | null = null;
  $('script[type="application/ld+json"]').each((_, el) => {
    ldBlocks++;
    try {
      const data = JSON.parse($(el).text());
      collectTypes(data, types, flags);
      const items = Array.isArray(data) ? data : data["@graph"] ?? [data];
      for (const item of items as Record<string, unknown>[]) {
        const a = item?.author as { name?: string } | { name?: string }[] | string | undefined;
        if (!ldAuthor && a) ldAuthor = typeof a === "string" ? a : Array.isArray(a) ? a[0]?.name ?? null : a.name ?? null;
        if (!ldPublished && typeof item?.datePublished === "string") ldPublished = item.datePublished;
        if (!ldModified && typeof item?.dateModified === "string") ldModified = item.dateModified;
      }
    } catch {
      ldErrors++;
    }
  });

  const alternates = $('link[rel~="alternate"][type]')
    .toArray()
    .map((el) => ($(el).attr("type") ?? "").toLowerCase())
    .filter((t) => /rss|atom|json|markdown|text\/plain/.test(t));

  const controls = $("input, select, textarea").filter((_, el) => {
    const type = ($(el).attr("type") ?? "").toLowerCase();
    return !["hidden", "submit", "button", "reset", "image"].includes(type);
  });
  const unlabeled = controls.filter((_, el) => {
    const $el = $(el);
    const id = $el.attr("id");
    if ($el.attr("aria-label")?.trim() || $el.attr("aria-labelledby") || $el.attr("title")?.trim()) return false;
    if ($el.closest("label").length) return false;
    if (id && $(`label[for="${id.replace(/"/g, '\\"')}"]`).length) return false;
    return true;
  }).length;
  const landmarks = {
    main: $('main, [role="main"]').length > 0,
    nav: $('nav, [role="navigation"]').length > 0,
  };

  const scripts = $("script[src]").length;
  const stylesheets = $('link[rel="stylesheet"]').length;
  const mixedContent =
    pageUrl.protocol === "https:"
      ? $('img[src^="http:"], script[src^="http:"], link[href^="http:"][rel="stylesheet"], iframe[src^="http:"]').length
      : 0;

  // ── Head metadata ────────────────────────────────────────────────────────
  const title = $("head > title").first().text().trim() || $("title").first().text().trim() || null;
  const metaDescription = attr('meta[name="description" i]', "content");
  const robotsMeta = attr('meta[name="robots" i]', "content");
  const lang = $("html").attr("lang")?.trim() || null;

  // ── Visible content ──────────────────────────────────────────────────────
  $("script, style, noscript, template, svg, iframe").remove();
  const root = $("main").length ? $("main").first() : $("article").length ? $("article").first() : $("body");
  const text = root.text().replace(/\s+/g, " ").trim();
  const ws = words(text);

  const headings: { level: number; text: string }[] = [];
  $("h1, h2, h3, h4, h5, h6").each((_, el) => {
    const level = Number(el.tagName.slice(1));
    const t = $(el).text().replace(/\s+/g, " ").trim();
    if (t) headings.push({ level, text: t.slice(0, 160) });
  });
  let headingSkips = 0;
  for (let i = 1; i < headings.length; i++) {
    if (headings[i].level - headings[i - 1].level > 1) headingSkips++;
  }

  const questionHeadings: string[] = [];
  let answerBlocks = 0;
  $("h2, h3").each((_, el) => {
    const t = $(el).text().replace(/\s+/g, " ").trim();
    if (!(t.endsWith("?") || QUESTION_START.test(t))) return;
    questionHeadings.push(t.slice(0, 160));
    let next = $(el).next();
    if (next.length && !next.is("p")) next = next.find("p").first();
    const n = words(next.text()).length;
    if (n >= 25 && n <= 90) answerBlocks++;
  });

  const paragraphs = root.find("p").toArray().map((p) => $(p).text().replace(/\s+/g, " ").trim()).filter(Boolean);
  // The opening summary is the first real paragraph, not a short label, byline or caption.
  const firstParagraph = paragraphs.find((p) => words(p).length >= 8) ?? paragraphs[0] ?? "";
  // Readability is measured on prose only (paragraphs and list items). Navigation, buttons and
  // card titles have no full stops and would otherwise read as one enormous sentence.
  const proseBlocks = root
    .find("p, li")
    .toArray()
    .map((el) => $(el).text().replace(/\s+/g, " ").trim())
    .filter((t) => words(t).length >= 5)
    .map((t) => (/[.!?:]$/.test(t) ? t : `${t}.`));
  const prose = proseBlocks.length ? proseBlocks.join(" ") : text;
  const sentences = prose.split(/[.!?]+\s/).filter((s) => words(s).length > 2);

  let internal = 0;
  let external = 0;
  let emptyAnchors = 0;
  let nofollow = 0;
  let externalInContent = 0;
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href") ?? "";
    if (/^(mailto:|tel:|javascript:|#)/i.test(href)) return;
    let target: URL;
    try {
      target = new URL(href, pageUrl);
    } catch {
      return;
    }
    const isInternal = target.hostname === pageUrl.hostname;
    if (isInternal) internal++;
    else {
      external++;
      if ($(el).closest("p, li, blockquote, td, figcaption").length) externalInContent++;
    }
    if (($(el).attr("rel") ?? "").includes("nofollow")) nofollow++;
    if (!$(el).text().trim() && !$(el).attr("aria-label") && !$(el).find("img[alt]").length) emptyAnchors++;
  });

  const images = $("img");
  const missingAltEls = images.filter((_, el) => $(el).attr("alt") === undefined);
  const ctas = $("a, button")
    .toArray()
    .filter((el) => CTA.test($(el).text()))
    .length;

  const ogType = attr('meta[property="og:type"]', "content");
  const finalPath = (() => {
    try {
      return new URL(input.finalUrl).pathname;
    } catch {
      return "/";
    }
  })();
  const pageKind: PageFacts["pageKind"] =
    finalPath === "/" || finalPath === ""
      ? "home"
      : ARTICLE_TYPES.some((t) => types.has(t)) || ogType === "article"
        ? "article"
        : "page";

  const author =
    attr('meta[name="author" i]', "content") ?? ldAuthor ?? ($('[rel="author"]').first().text().trim() || null);
  const datePublished =
    attr('meta[property="article:published_time"]', "content") ?? ldPublished ?? ($("time[datetime]").first().attr("datetime") || null);
  const dateModified = attr('meta[property="article:modified_time"]', "content") ?? ldModified;

  return {
    url: input.url,
    finalUrl: input.finalUrl,
    status: input.status,
    https: pageUrl.protocol === "https:",
    responseMs: input.responseMs,
    htmlBytes: input.bytes,
    truncated: input.truncated,
    lang,
    title,
    titleLength: title?.length ?? 0,
    metaDescription,
    metaDescriptionLength: metaDescription?.length ?? 0,
    canonical: attr('link[rel="canonical"]', "href"),
    robotsMeta,
    noindex: /noindex/i.test(robotsMeta ?? ""),
    viewport: attr('meta[name="viewport" i]', "content"),
    og: {
      title: attr('meta[property="og:title"]', "content"),
      description: attr('meta[property="og:description"]', "content"),
      image: attr('meta[property="og:image"]', "content"),
      type: attr('meta[property="og:type"]', "content"),
    },
    twitterCard: attr('meta[name="twitter:card" i]', "content"),
    h1: headings.filter((h) => h.level === 1).map((h) => h.text),
    headings: headings.slice(0, 60),
    headingSkips,
    wordCount: ws.length,
    paragraphCount: paragraphs.length,
    firstParagraphWords: words(firstParagraph).length,
    avgSentenceWords: sentences.length ? Math.round(words(prose).length / sentences.length) : 0,
    readability: fleschReadingEase(prose),
    questionHeadings: questionHeadings.slice(0, 30),
    answerBlocks,
    definitionSentences: (text.match(DEFINITION) ?? []).length,
    statistics: (text.match(STAT) ?? []).length,
    lists: root.find("ul, ol").length,
    tables: root.find("table").length,
    images: {
      total: images.length,
      missingAlt: missingAltEls.length,
      examplesMissingAlt: missingAltEls
        .toArray()
        .slice(0, 5)
        .map((el) => ($(el).attr("src") ?? "").slice(0, 120)),
    },
    links: { internal, external, emptyAnchors, nofollow },
    citations: { externalInContent, blockquotes: root.find("blockquote").length, cite: root.find("cite").length },
    jsonLd: {
      blocks: ldBlocks,
      parseErrors: ldErrors,
      types: [...types].slice(0, 30),
      hasSameAs: flags.sameAs,
      hasAuthor: flags.author,
      hasDateModified: flags.dateModified,
      hasFaq: types.has("FAQPage") || types.has("QAPage"),
      hasPotentialAction: flags.potentialAction,
    },
    author,
    datePublished,
    dateModified,
    ctas,
    scripts,
    stylesheets,
    mixedContent,
    robotsTxt: { status: input.robots.status, aiBots: input.robots.aiBots, sitemaps: input.robots.sitemaps.slice(0, 5) },
    llmsTxt: input.llmsTxt,
    sitemap: input.sitemap,
    pageKind,
    isContent: pageKind === "article" || (pageKind === "page" && ws.length >= 600),
    alternates: [...new Set(alternates)],
    forms: { inputs: controls.length, unlabeled },
    landmarks,
    textSample: redactPII(ws.slice(0, 1200).join(" ")),
  };
}
