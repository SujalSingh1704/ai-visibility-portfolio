import type { Finding, FindingSeverity, Pillar } from "../agents/schemas";
import { redactPII } from "../lib/pii";
import type { PageFacts } from "./extractor";

/**
 * Deterministic checks. They give every pillar a reproducible base score and
 * evidence-backed findings, and they are the whole audit in heuristic (non-AI) mode.
 */
export interface CheckDef {
  id: string;
  pillar: Pillar;
  weight: number;
  severity: FindingSeverity;
  title: string;
  field: string;
  pass: (f: PageFacts) => boolean;
  observed: (f: PageFacts) => string;
  fix: string;
  effort: "S" | "M" | "L";
  /**
   * Where the check applies. Calibrated against leading sites (Amazon, Walmart, Gainframe,
   * HubSpot, Google): they use article patterns on content pages, not on home pages.
   */
  appliesTo?: "content" | "not-home";
}

export function checkApplies(c: CheckDef, f: PageFacts): boolean {
  if (c.appliesTo === "content") return f.isContent;
  if (c.appliesTo === "not-home") return f.pageKind !== "home";
  return true;
}

const s = (v: unknown) => (v === null || v === undefined || v === "" ? "(missing)" : String(v));
const CORE_AI_BOTS = ["GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Google-Extended"];
const AGENT_BOTS = ["ChatGPT-User", "Claude-User", "Perplexity-User"];
const ENTITY_TYPES = ["Person", "Organization", "LocalBusiness", "Corporation", "EducationalOrganization", "NGO"];
const CONTENT_TYPES = [
  "WebPage", "Article", "BlogPosting", "NewsArticle", "TechArticle", "ProfilePage", "AboutPage", "ContactPage",
  "CollectionPage", "FAQPage", "QAPage", "Product", "WebApplication", "SoftwareApplication", "HowTo",
  "WebSite", "SearchResultsPage", "ItemPage", "Report", "ScholarlyArticle",
];

export const CHECKS: CheckDef[] = [
  // ── SEO ───────────────────────────────────────────────────────────────────
  { id: "SEO-01", pillar: "SEO", weight: 2, severity: "medium", title: "Title tag is 30–70 characters", field: "titleLength",
    pass: (f) => f.titleLength >= 30 && f.titleLength <= 70, observed: (f) => `${f.titleLength} chars: ${s(f.title)}`,
    fix: "Write a unique 30–70 character title that leads with the main topic; longer titles get cut off in results.", effort: "S" },
  { id: "SEO-02", pillar: "SEO", weight: 3, severity: "high", title: "Meta description is 70–170 characters", field: "metaDescriptionLength",
    pass: (f) => f.metaDescriptionLength >= 70 && f.metaDescriptionLength <= 170, observed: (f) => `${f.metaDescriptionLength} chars`,
    fix: "Add a 70–170 character description that summarises the page and invites the click.", effort: "S" },
  { id: "SEO-03", pillar: "SEO", weight: 3, severity: "high", title: "Exactly one H1", field: "h1",
    pass: (f) => f.h1.length === 1, observed: (f) => `${f.h1.length} H1: ${f.h1.slice(0, 2).join(" | ") || "(none)"}`,
    fix: "Use a single H1 that states the page topic; demote other H1s to H2.", effort: "S" },
  { id: "SEO-04", pillar: "SEO", weight: 2, severity: "medium", title: "Canonical URL declared", field: "canonical",
    pass: (f) => !!f.canonical, observed: (f) => s(f.canonical),
    fix: 'Add <link rel="canonical" href="…"> pointing at the preferred URL.', effort: "S" },
  { id: "SEO-05", pillar: "SEO", weight: 5, severity: "critical", title: "Page is indexable (no noindex)", field: "noindex",
    pass: (f) => !f.noindex, observed: (f) => `robots meta: ${s(f.robotsMeta)}`,
    fix: "Remove noindex from the robots meta tag if this page should appear in search.", effort: "S" },
  { id: "SEO-06", pillar: "SEO", weight: 1, severity: "low", title: "html lang attribute set", field: "lang",
    pass: (f) => !!f.lang, observed: (f) => s(f.lang),
    fix: 'Add lang="en" (or the right language) to the <html> element.', effort: "S" },
  { id: "SEO-07", pillar: "SEO", weight: 1, severity: "low", title: "Heading levels are not skipped", field: "headingSkips",
    pass: (f) => f.headingSkips === 0, observed: (f) => `${f.headingSkips} skipped level(s)`,
    fix: "Nest headings in order (H1 → H2 → H3) so the outline is clear to crawlers and screen readers.", effort: "S" },
  { id: "SEO-08", pillar: "SEO", weight: 2, severity: "medium", title: "All images have alt text", field: "images.missingAlt",
    pass: (f) => f.images.missingAlt === 0, observed: (f) => `${f.images.missingAlt} of ${f.images.total} images missing alt`,
    fix: "Describe each meaningful image in its alt attribute; use alt=\"\" for decorative ones.", effort: "S" },
  { id: "SEO-09", pillar: "SEO", weight: 2, severity: "medium", title: "Open Graph title, description and image", field: "og",
    pass: (f) => !!(f.og.title && f.og.description && f.og.image), observed: (f) => `title:${!!f.og.title} desc:${!!f.og.description} image:${!!f.og.image}`,
    fix: "Add og:title, og:description and og:image so shares and some AI surfaces render a rich preview.", effort: "S" },
  { id: "SEO-10", pillar: "SEO", weight: 3, severity: "high", title: "Served over HTTPS", field: "https",
    pass: (f) => f.https, observed: (f) => f.finalUrl,
    fix: "Serve the site over HTTPS and redirect HTTP to HTTPS.", effort: "M" },
  { id: "SEO-11", pillar: "SEO", weight: 2, severity: "medium", title: "XML sitemap discoverable", field: "sitemap.found",
    pass: (f) => f.sitemap.found, observed: (f) => s(f.sitemap.url),
    fix: "Publish /sitemap.xml and reference it from robots.txt with a Sitemap: line.", effort: "S" },
  { id: "SEO-12", pillar: "SEO", weight: 1, severity: "low", title: "At least 3 internal links", field: "links.internal",
    pass: (f) => f.links.internal >= 3, observed: (f) => `${f.links.internal} internal links`,
    fix: "Link to related pages with descriptive anchor text to spread authority and aid discovery.", effort: "S" },
  { id: "SEO-13", pillar: "SEO", weight: 2, severity: "medium", title: "Substantive content (≥ 300 words)", field: "wordCount",
    pass: (f) => f.wordCount >= 300, observed: (f) => `${f.wordCount} words`,
    fix: "Expand the main content so it fully answers the visitor's question.", effort: "M" },

  { id: "SEO-14", pillar: "SEO", weight: 4, severity: "critical", title: "Mobile viewport configured", field: "viewport",
    pass: (f) => !!f.viewport && /width=device-width/.test(f.viewport), observed: (f) => s(f.viewport),
    fix: 'Add <meta name="viewport" content="width=device-width, initial-scale=1"> (mobile-first indexing).', effort: "S" },
  { id: "SEO-15", pillar: "SEO", weight: 2, severity: "medium", title: "Fast server response (< 800 ms)", field: "responseMs",
    pass: (f) => f.responseMs < 800, observed: (f) => `${f.responseMs} ms`,
    fix: "Cache or statically generate the page and serve it from a CDN.", effort: "M" },
  { id: "SEO-16", pillar: "SEO", weight: 2, severity: "medium", title: "No mixed content", field: "mixedContent",
    pass: (f) => f.mixedContent === 0, observed: (f) => `${f.mixedContent} insecure resource(s)`,
    fix: "Load every image, script and stylesheet over HTTPS.", effort: "S" },

  // ── GEO: Generative Engine Optimization ───────────────────────────────────
  { id: "GEO-01", pillar: "GEO", weight: 4, severity: "high", title: "AI crawlers allowed in robots.txt", field: "robotsTxt.aiBots",
    pass: (f) => CORE_AI_BOTS.every((b) => f.robotsTxt.aiBots[b] !== false) && f.robotsTxt.status !== "unreachable",
    observed: (f) => CORE_AI_BOTS.map((b) => `${b}:${f.robotsTxt.aiBots[b] === false ? "blocked" : "allowed"}`).join(", "),
    fix: "If you want to be cited by AI search, allow GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot and Google-Extended in robots.txt.", effort: "S" },
  { id: "GEO-02", pillar: "GEO", weight: 3, severity: "high", title: "Content readable without JavaScript", field: "wordCount",
    pass: (f) => f.wordCount >= 150, observed: (f) => `${f.wordCount} words in server HTML`,
    fix: "Server-render the main content; many AI crawlers do not execute JavaScript.", effort: "L" },
  { id: "GEO-03", pillar: "GEO", weight: 2, severity: "medium", title: "Author identified", field: "author",
    pass: (f) => !!f.author || f.jsonLd.hasAuthor, observed: (f) => s(f.author),
    fix: "Name the author with a short bio and link to their profile (E-E-A-T signal).", effort: "S", appliesTo: "content" },
  { id: "GEO-04", pillar: "GEO", weight: 1, severity: "low", title: "Publish or update date shown", field: "dateModified",
    pass: (f) => !!(f.dateModified || f.datePublished), observed: (f) => `published ${s(f.datePublished)}, modified ${s(f.dateModified)}`,
    fix: "Expose datePublished/dateModified (visible and in JSON-LD) so engines can judge freshness.", effort: "S", appliesTo: "content" },
  { id: "GEO-05", pillar: "GEO", weight: 2, severity: "medium", title: "Contains concrete statistics", field: "statistics",
    pass: (f) => f.statistics >= 3, observed: (f) => `${f.statistics} figures`,
    fix: "Add specific, sourced numbers (percentages, timings, counts) — generative engines favour quotable facts.", effort: "M", appliesTo: "content" },
  { id: "GEO-06", pillar: "GEO", weight: 2, severity: "medium", title: "Cites external sources", field: "citations.externalInContent",
    pass: (f) => f.citations.externalInContent >= 2, observed: (f) => `${f.citations.externalInContent} in-content external links`,
    fix: "Cite authoritative sources inline; citations were among the most effective GEO methods in published experiments.", effort: "M", appliesTo: "content" },
  { id: "GEO-07", pillar: "GEO", weight: 3, severity: "high", title: "Question-style headings", field: "questionHeadings",
    pass: (f) => f.questionHeadings.length >= 2, observed: (f) => `${f.questionHeadings.length}: ${f.questionHeadings.slice(0, 2).join(" | ") || "none"}`,
    fix: "Phrase key H2/H3s as the questions people ask AI assistants (What/How/Why…).", effort: "S", appliesTo: "content" },
  { id: "GEO-08", pillar: "GEO", weight: 3, severity: "high", title: "Direct answers after questions", field: "answerBlocks",
    pass: (f) => f.answerBlocks >= 1, observed: (f) => `${f.answerBlocks} answer block(s) of 25–90 words`,
    fix: "Follow each question heading with a 40–60-word paragraph that answers it directly, so an AI can quote it whole.", effort: "M", appliesTo: "content" },
  { id: "GEO-09", pillar: "GEO", weight: 2, severity: "medium", title: "Concise opening summary", field: "firstParagraphWords",
    pass: (f) => f.firstParagraphWords >= 15 && f.firstParagraphWords <= 80, observed: (f) => `${f.firstParagraphWords} words`,
    fix: "Open with a 20–60-word summary that answers the page's main question.", effort: "S", appliesTo: "content" },

  // ── ADO: Agent Discovery Optimization ─────────────────────────────────────
  { id: "ADO-01", pillar: "ADO", weight: 1, severity: "low", title: "llms.txt published", field: "llmsTxt.found",
    pass: (f) => f.llmsTxt.found, observed: (f) => (f.llmsTxt.found ? `${f.llmsTxt.bytes} bytes` : "not found"),
    fix: "Optionally publish /llms.txt, a Markdown map of key pages for AI agents (llmstxt.org). Adoption is still low: of five leading sites checked, only HubSpot has one.", effort: "S" },
  { id: "ADO-02", pillar: "ADO", weight: 3, severity: "high", title: "User-triggered AI agents allowed", field: "robotsTxt.aiBots",
    pass: (f) => AGENT_BOTS.every((b) => f.robotsTxt.aiBots[b] !== false) && f.robotsTxt.status !== "unreachable",
    observed: (f) => AGENT_BOTS.map((b) => `${b}:${f.robotsTxt.aiBots[b] === false ? "blocked" : "allowed"}`).join(", "),
    fix: "Allow ChatGPT-User, Claude-User and Perplexity-User in robots.txt so assistants can open your pages when a person asks them to.", effort: "S" },
  { id: "ADO-03", pillar: "ADO", weight: 2, severity: "medium", title: "Sitemap declared in robots.txt", field: "robotsTxt.sitemaps",
    pass: (f) => f.robotsTxt.sitemaps.length > 0, observed: (f) => f.robotsTxt.sitemaps.join(", ") || "none",
    fix: "Add a Sitemap: line to robots.txt so agents can discover every page from one well-known file.", effort: "S" },
  { id: "ADO-04", pillar: "ADO", weight: 2, severity: "medium", title: "Machine-readable feed or alternate", field: "alternates",
    pass: (f) => f.alternates.length > 0, observed: (f) => f.alternates.join(", ") || "none",
    fix: 'Declare an RSS/Atom/JSON feed or a Markdown version with <link rel="alternate" type="…">.', effort: "S", appliesTo: "content" },
  { id: "ADO-05", pillar: "ADO", weight: 1, severity: "low", title: "Actions declared in schema (potentialAction)", field: "jsonLd.hasPotentialAction",
    pass: (f) => f.jsonLd.hasPotentialAction, observed: (f) => String(f.jsonLd.hasPotentialAction),
    fix: "Describe what an agent can do on the site (SearchAction, UseAction…) with potentialAction in JSON-LD.", effort: "M" },
  { id: "ADO-06", pillar: "ADO", weight: 2, severity: "medium", title: "Form fields have accessible names", field: "forms.unlabeled",
    pass: (f) => f.forms.unlabeled === 0, observed: (f) => `${f.forms.unlabeled} of ${f.forms.inputs} field(s) unlabeled`,
    fix: "Give every input a <label>, aria-label or aria-labelledby so browser agents know what to type where.", effort: "S" },
  { id: "ADO-07", pillar: "ADO", weight: 1, severity: "low", title: "Links have accessible names (≤ 2% unnamed)", field: "links.emptyAnchors",
    pass: (f) => f.links.emptyAnchors <= Math.max(1, Math.floor((f.links.internal + f.links.external) * 0.02)), observed: (f) => `${f.links.emptyAnchors} empty link(s)`,
    fix: "Give icon-only links an aria-label or visible text so agents can tell where they lead.", effort: "S" },
  { id: "ADO-08", pillar: "ADO", weight: 2, severity: "medium", title: "Main and navigation landmarks", field: "landmarks",
    pass: (f) => f.landmarks.main && f.landmarks.nav, observed: (f) => `main:${f.landmarks.main} nav:${f.landmarks.nav}`,
    fix: "Wrap the primary content in <main> and menus in <nav> so agents can find content and navigation reliably.", effort: "S" },

  // ── SCO: Semantic Content Optimization ────────────────────────────────────
  { id: "SCO-01", pillar: "SCO", weight: 4, severity: "high", title: "Structured data (JSON-LD) present and valid", field: "jsonLd.types",
    pass: (f) => f.jsonLd.blocks > 0 && f.jsonLd.parseErrors === 0, observed: (f) => `${f.jsonLd.blocks} block(s): ${f.jsonLd.types.join(", ") || "none"}; ${f.jsonLd.parseErrors} error(s)`,
    fix: "Add valid JSON-LD describing the entity (Person/Organization) and the page (WebPage/Article).", effort: "M" },
  { id: "SCO-02", pillar: "SCO", weight: 3, severity: "high", title: "Main entity typed (Person or Organization)", field: "jsonLd.types",
    pass: (f) => f.jsonLd.types.some((t) => ENTITY_TYPES.includes(t)), observed: (f) => f.jsonLd.types.join(", ") || "none",
    fix: "Declare who is behind the page as a Person or Organization entity with a stable @id.", effort: "S" },
  { id: "SCO-03", pillar: "SCO", weight: 2, severity: "medium", title: "Content type declared (WebPage, Article…)", field: "jsonLd.types",
    pass: (f) => f.jsonLd.types.some((t) => CONTENT_TYPES.includes(t)), observed: (f) => f.jsonLd.types.join(", ") || "none",
    fix: "Type the page itself (WebPage, Article, ProfilePage, Product…) so machines know what kind of content it is.", effort: "S" },
  { id: "SCO-04", pillar: "SCO", weight: 1, severity: "low", title: "Entity linked with sameAs", field: "jsonLd.hasSameAs",
    pass: (f) => f.jsonLd.hasSameAs, observed: (f) => String(f.jsonLd.hasSameAs),
    fix: "Add sameAs links (LinkedIn, GitHub, Wikipedia…) so engines can disambiguate the entity.", effort: "S" },
  { id: "SCO-05", pillar: "SCO", weight: 1, severity: "low", title: "Breadcrumb structure marked up", field: "jsonLd.types",
    pass: (f) => f.jsonLd.types.includes("BreadcrumbList"), observed: (f) => String(f.jsonLd.types.includes("BreadcrumbList")),
    fix: "Add BreadcrumbList schema so the page's place in the topic hierarchy is explicit.", effort: "S", appliesTo: "not-home" },
  { id: "SCO-06", pillar: "SCO", weight: 2, severity: "medium", title: "Q&A marked up (FAQPage / QAPage)", field: "jsonLd.hasFaq",
    pass: (f) => f.jsonLd.hasFaq, observed: (f) => String(f.jsonLd.hasFaq),
    fix: "Mark up genuine on-page Q&A with FAQPage schema so the question–answer pairs are machine-readable.", effort: "S", appliesTo: "content" },
  { id: "SCO-07", pillar: "SCO", weight: 1, severity: "low", title: "Defines its key term", field: "definitionSentences",
    pass: (f) => f.definitionSentences >= 1, observed: (f) => `${f.definitionSentences} definition sentence(s)`,
    fix: 'State the main concept plainly ("X is a …") so models can link the term to its meaning.', effort: "S", appliesTo: "content" },
  { id: "SCO-08", pillar: "SCO", weight: 1, severity: "low", title: "Lists or tables structure the content", field: "lists",
    pass: (f) => f.lists + f.tables >= 1, observed: (f) => `${f.lists} lists, ${f.tables} tables`,
    fix: "Present steps, attributes and comparisons as lists or tables, which carry their structure to machines.", effort: "S" },
];

export interface HeuristicResult {
  scores: Record<Pillar, { score: number; passed: number; total: number }>;
  findings: Finding[];
  passedIds: string[];
  /** Checks that do not apply to this kind of page (they count neither for nor against). */
  skippedIds: string[];
}

export function runHeuristics(facts: PageFacts): HeuristicResult {
  const acc: Record<Pillar, { got: number; max: number; passed: number; total: number }> = {
    SEO: { got: 0, max: 0, passed: 0, total: 0 },
    GEO: { got: 0, max: 0, passed: 0, total: 0 },
    ADO: { got: 0, max: 0, passed: 0, total: 0 },
    SCO: { got: 0, max: 0, passed: 0, total: 0 },
  };
  const findings: Finding[] = [];
  const passedIds: string[] = [];
  const skippedIds: string[] = [];
  for (const c of CHECKS) {
    if (!checkApplies(c, facts)) {
      skippedIds.push(c.id);
      continue;
    }
    const ok = c.pass(facts);
    const a = acc[c.pillar];
    a.max += c.weight;
    a.total++;
    if (ok) {
      a.got += c.weight;
      a.passed++;
      passedIds.push(c.id);
    } else {
      findings.push({
        id: c.id,
        pillar: c.pillar,
        severity: c.severity,
        title: c.title,
        evidence: { field: c.field, observed: redactPII(c.observed(facts)).slice(0, 300) },
        recommendation: c.fix,
        effort: c.effort,
        source: "check",
      });
    }
  }
  const scores = Object.fromEntries(
    Object.entries(acc).map(([p, a]) => [p, { score: Math.round((a.got / a.max) * 100), passed: a.passed, total: a.total }]),
  ) as HeuristicResult["scores"];
  return { scores, findings, passedIds, skippedIds };
}
