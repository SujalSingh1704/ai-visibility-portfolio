import type { Insight } from "./types";

/**
 * Articles are structured data, not free text: every section is a question with a
 * 30–90-word direct answer (GEO), and every article needs sources (GEO) and FAQs (SCO).
 * The build enforces this through rules CONTENT-01…04. Edit freely in your own voice.
 */
export const insights: Insight[] = [
  {
    slug: "seo-geo-ado-sco-differences",
    title: "SEO vs GEO vs ADO vs SCO: What's the Difference?",
    description:
      "SEO, GEO, ADO and SCO compared: what each one optimises for, which signals matter most, and how to apply all four to a single website.",
    datePublished: "2026-11-29",
    dateModified: "2026-11-29",
    tldr:
      "SEO earns rankings in search results, GEO earns citations inside AI-generated answers, ADO lets AI agents find and use the site, and SCO makes its meaning machine-readable. They overlap heavily: one well-structured, honest page can serve all four.",
    keywords: ["SEO", "GEO", "ADO", "SCO", "AI search", "AI agents", "structured data"],
    sections: [
      {
        question: "What is SEO?",
        answer:
          "Search Engine Optimization (SEO) is the practice of making pages easy for search engines to crawl, understand and rank for relevant queries. It covers technical health (indexability, speed, HTTPS, mobile layout, sitemaps), on-page signals (titles, headings, internal links) and off-page reputation such as links from trusted sites.",
        body: [
          "SEO is still the foundation of the other three disciplines. If a crawler cannot fetch and index a page, no generative engine or AI agent will ever see it either.",
          "Google's own starter guide stresses helpful, people-first content and clean technical basics over tricks, and its spam policies explicitly penalise tactics such as keyword stuffing, cloaking and link schemes.",
        ],
      },
      {
        question: "What is GEO (Generative Engine Optimization)?",
        answer:
          "Generative Engine Optimization (GEO) aims to make content visible and cited inside AI-generated answers from tools such as ChatGPT search, Perplexity, Gemini, Claude and Google's AI Overviews. It favours answer-first sections, quotable facts, cited sources, named authors and content that AI crawlers can read without running JavaScript.",
        body: [
          "The term comes from a 2023 research paper by Aggarwal and colleagues, later presented at KDD 2024. Testing nine content strategies on a benchmark of 10,000 queries, the authors found that adding citations, quotations and statistics increased a source's visibility in generative answers by up to about 40%, while keyword stuffing did not help.",
          "Practical GEO signals include allowing AI crawlers such as GPTBot, OAI-SearchBot, ClaudeBot and PerplexityBot in robots.txt, phrasing headings as questions, and following each one with a 40–60-word answer that an AI can quote whole.",
        ],
      },
      {
        question: "What is ADO (Agent Discovery Optimization)?",
        answer:
          "Agent Discovery Optimization (ADO) makes a website discoverable and usable by AI agents, not just readable by search crawlers. It covers an llms.txt map of key pages, robots.txt rules that let user-triggered agents in, machine-readable feeds, schema actions that say what can be done on the site, and forms and links that agents can operate.",
        body: [
          "Assistants increasingly browse on a person's behalf, using user agents such as ChatGPT-User, Claude-User and Perplexity-User. If robots.txt blocks them, or a form field has no label, the agent cannot complete the task it was asked to do.",
          "Useful ADO signals include a published /llms.txt, a Sitemap line in robots.txt, an RSS or JSON feed declared with rel=\"alternate\", potentialAction in schema.org markup, and <main> and <nav> landmarks that show where content and navigation live.",
        ],
      },
      {
        question: "What is SCO (Semantic Content Optimization)?",
        answer:
          "Semantic Content Optimization (SCO) makes the meaning of content explicit to machines. Instead of leaving engines to guess, it describes the page's entities, types and relationships with structured data: who wrote it, what kind of page it is, where it sits in the site, and which profiles elsewhere refer to the same person or organisation.",
        body: [
          "The main tool is schema.org vocabulary written as JSON-LD: a Person or Organization entity linked to its other profiles through sameAs, a typed page such as Article or ProfilePage, BreadcrumbList for hierarchy, and FAQPage where the page genuinely contains questions and answers.",
          "One nuance matters: since August 2023 Google only shows FAQ rich results for well-known, authoritative government and health websites. FAQPage markup is still useful because language models read structured Q&A, but it should not be added in the hope of a guaranteed visual enhancement.",
        ],
      },
      {
        question: "How do SEO, GEO, ADO and SCO fit together?",
        answer:
          "Think of them as layers. SEO gets the page discovered and indexed, SCO tells machines exactly what it means, GEO earns a citation when an AI writes the answer, and ADO lets an agent act on the site for a person. Most improvements help several pillars at once, which is why auditing all four together is efficient.",
        body: ["Here is how a single change can serve multiple pillars:"],
        list: [
          "A clear, descriptive title and H1 help SEO and tell generative engines what the page is about.",
          "Person schema with sameAs (SCO) helps engines attribute quotes to the right author (GEO).",
          "An llms.txt file and an RSS feed (ADO) give agents and AI crawlers a short path to your best content (GEO).",
          "Server-rendered, labelled, landmark-structured pages help crawlers (SEO), agents (ADO) and readers alike.",
        ],
      },
    ],
    faqs: [
      {
        q: "Is GEO replacing SEO?",
        a: "No. Generative engines still rely on crawled, indexable content, so SEO remains the foundation. GEO adds practices that make that content easier for AI systems to quote and attribute.",
      },
      {
        q: "Is llms.txt an official standard?",
        a: "Not yet. It is a proposed convention from llmstxt.org: a Markdown file at /llms.txt that lists a site's key pages for language models. It is cheap to publish and harmless if ignored.",
      },
      {
        q: "Which pillar should a new website focus on first?",
        a: "Technical SEO first — indexable, fast, mobile-friendly pages with clear titles. Then add SCO markup for the main entity, GEO structure and sources, and ADO files such as llms.txt and a feed.",
      },
    ],
    sources: [
      { label: "Google Search Central — SEO Starter Guide", url: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide" },
      { label: "Aggarwal et al. — GEO: Generative Engine Optimization (arXiv:2311.09735)", url: "https://arxiv.org/abs/2311.09735" },
      { label: "llmstxt.org — The /llms.txt file proposal", url: "https://llmstxt.org/" },
      { label: "Google Search Central — Introduction to structured data", url: "https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data" },
      { label: "Google Search Central — Changes to HowTo and FAQ rich results (Aug 2023)", url: "https://developers.google.com/search/blog/2023/08/howto-faq-changes" },
    ],
  },
  {
    slug: "what-is-generative-engine-optimization",
    title: "What Is Generative Engine Optimization (GEO)?",
    description:
      "A practical guide to Generative Engine Optimization: what GEO is, what the research found, and the concrete steps that help AI engines cite you.",
    datePublished: "2026-11-29",
    dateModified: "2026-11-29",
    tldr:
      "GEO is the practice of making content easy for AI answer engines to find, trust and cite. Research found that adding citations, quotations and statistics raised visibility in generative answers by up to about 40%. Start by letting AI crawlers in, publishing llms.txt, and writing quotable, sourced facts.",
    keywords: ["generative engine optimization", "GEO", "AI search", "llms.txt", "AI crawlers"],
    sections: [
      {
        question: "What is Generative Engine Optimization?",
        answer:
          "Generative Engine Optimization (GEO) is the practice of improving how often, and how prominently, a source is used and cited when an AI system writes an answer. Instead of ranking a list of links, generative engines synthesise one response from several sources, so GEO focuses on being retrievable, trustworthy and easy to quote.",
        body: [
          "Generative engines include ChatGPT search, Perplexity, Google AI Overviews and AI Mode, Microsoft Copilot, Gemini and Claude with web search. Each retrieves documents, then writes an answer that may cite some of them.",
        ],
      },
      {
        question: "What did the original GEO research find?",
        answer:
          "The 2023 paper that named GEO built GEO-bench, a set of 10,000 queries across many domains, and tested nine ways of rewriting source content. Adding citations, quotations from relevant sources and statistics produced the largest gains — up to about 40% more visibility in generated answers — while keyword stuffing performed poorly.",
        body: [
          "The study also found that effectiveness varied by domain, so the best approach depends on the topic. Its main lesson is that substance helps: verifiable facts and attributed claims give a model something worth quoting.",
        ],
      },
      {
        question: "How do you optimise a website for GEO?",
        answer:
          "Make sure AI crawlers may read the site, make the content machine-readable, and make the facts quotable. Concretely: allow the major AI user agents in robots.txt, server-render your text, add schema.org markup with sameAs links, publish an llms.txt file, cite sources, include specific statistics and keep dates current.",
        body: ["A practical checklist:"],
        list: [
          "robots.txt allows GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot and Google-Extended (if you want AI visibility).",
          "Main content is present in the HTML without JavaScript.",
          "Person or Organization JSON-LD with sameAs links to your profiles.",
          "An llms.txt file listing your most important pages in Markdown.",
          "Clear definitional sentences such as \"X is a …\" near the top of each page.",
          "Specific numbers with their sources, and visible publish and update dates.",
        ],
      },
      {
        question: "What is llms.txt and does it work?",
        answer:
          "llms.txt is a proposed convention: a Markdown file at the root of a site that gives language models a concise summary and a curated list of the most useful pages. It is cheap to publish and helps tools that read it, but adoption by the major AI engines is uneven, so treat it as a low-cost extra rather than a guaranteed signal.",
        body: [
          "This site publishes both /llms.txt (a map) and /llms-full.txt (the full text of every article) so that any tool which reads them gets clean, structured content.",
        ],
      },
      {
        question: "How can you measure GEO results?",
        answer:
          "Use a fixed panel of prompts that your audience would ask, run them in several AI assistants before and after your changes, and record whether your site is mentioned or cited. Combine that with analytics referrals from AI products and server logs showing visits from AI crawlers to build a fuller picture over time.",
        body: [
          "Results move slowly because engines must recrawl and re-index content, so plan measurements over weeks rather than days and keep the prompt panel unchanged between runs.",
        ],
      },
    ],
    faqs: [
      {
        q: "Should I block AI crawlers?",
        a: "It depends on your goals. Blocking them protects content from training or reuse but also removes you from AI answers. A portfolio or business that wants visibility usually allows the search-oriented AI crawlers.",
      },
      {
        q: "Is keyword stuffing useful for GEO?",
        a: "No. In the original GEO experiments keyword stuffing performed poorly, and it violates Google's spam policies. Specific facts, sources and clear writing work better.",
      },
      {
        q: "How long does GEO take to show results?",
        a: "Usually weeks. AI engines must recrawl and re-index pages, and many rely on traditional search indexes that update on their own schedules.",
      },
    ],
    sources: [
      { label: "Aggarwal et al. — GEO: Generative Engine Optimization (arXiv:2311.09735)", url: "https://arxiv.org/abs/2311.09735" },
      { label: "llmstxt.org — The /llms.txt file proposal", url: "https://llmstxt.org/" },
      { label: "OpenAI — Overview of OpenAI crawlers", url: "https://platform.openai.com/docs/bots" },
      { label: "Google — Google's common crawlers (Google-Extended)", url: "https://developers.google.com/search/docs/crawling-indexing/google-common-crawlers" },
    ],
  },
  {
    slug: "governed-multi-agent-seo-auditor",
    title: "How I Built a Governed Multi-Agent SEO Auditor",
    description:
      "Inside Visibility Lab: how seven AI agents audit a page for SEO, GEO, ADO and SCO, and how a rulebook governs every step before it runs.",
    datePublished: "2026-11-29",
    dateModified: "2026-11-29",
    tldr:
      "Visibility Lab pairs 37 deterministic checks with seven AI agents running on open-weight gpt-oss models served by Groq. A YAML rulebook is loaded and validated before every audit; pre-run, per-agent and output gates enforce it, and the system refuses to run if the rules are invalid, unapproved or overdue for review.",
    keywords: ["multi-agent AI", "AI governance", "SEO audit", "Groq", "rulebook"],
    sections: [
      {
        question: "What is Visibility Lab?",
        answer:
          "Visibility Lab is a public tool on this site that audits any web page for search visibility across four pillars: SEO, GEO, ADO and SCO. You paste a URL, a governance gate checks the request against a written rulebook, and then a team of AI agents analyses the page and returns scores, prioritised findings and ready-to-paste fixes.",
        body: [
          "Every audit streams a live trace: which rules were checked, which agents ran, how many tokens they used and what the critic removed. The trace can be downloaded as JSON.",
        ],
      },
      {
        question: "Why use several agents instead of one prompt?",
        answer:
          "Separate agents keep each job small and checkable. An orchestrator plans the audit, four specialists each own one pillar and run in parallel, an optimiser writes fixes, and a critic independently verifies the findings. Smaller, focused prompts are easier to test, cheaper to run and give the governance layer clear points to intervene.",
        body: ["The roster:"],
        list: [
          "Orchestrator — classifies the page and infers target queries.",
          "SEO, GEO, ADO and SCO specialists — score their pillar and add expert findings.",
          "Content optimiser — drafts a better title, description, answer block, FAQs and JSON-LD.",
          "Critic — drops findings whose evidence does not match the measured page facts and sets priorities.",
        ],
      },
      {
        question: "How does the rulebook govern the agents?",
        answer:
          "The rulebook is a YAML file that is read, schema-validated and hashed before every audit. If it is invalid, still a draft, or past its review date, nothing runs. Rules are then enforced at three gates: before fetching the page, before each agent is called, and on the final report before anyone sees it.",
        body: [
          "Some checks are core invariants that the rulebook cannot remove, such as the SSRF guard, consent, robots.txt compliance, the no-tools rule for agents and the evidence requirement. AI-drafted rules also need a human owner's approval before they take effect.",
          "The same rulebook gates deployment: the build crawls the generated site and fails if any page breaks a site rule, such as a missing meta description or invalid structured data.",
        ],
      },
      {
        question: "How do you stop the AI from inventing problems?",
        answer:
          "Three layers. First, 37 deterministic checks produce the base score, so scores are reproducible. Second, agents may only move a pillar score by 15 points and every finding must cite a real, measured page fact. Third, a critic agent and rule-based output checks remove unsupported, duplicated or non-compliant findings before the report is shown.",
        body: [
          "Agents also have no tools. Only deterministic code touches the network, so instructions hidden in an audited page cannot make an agent fetch, post or leak anything.",
        ],
      },
      {
        question: "How is the public tool protected from abuse?",
        answer:
          "Requests must pass pre-run rules: only public http(s) URLs on standard ports, with every DNS answer and redirect re-checked to block server-side request forgery; respect for the target's robots.txt; explicit consent; per-visitor and site-wide rate limits; and a daily AI budget that falls back to deterministic-only audits when reached.",
        body: [
          "Visitor IP addresses are stored only as salted hashes, emails and phone numbers are redacted before page text reaches the AI provider, and the public audit log shows hostnames rather than full URLs.",
        ],
      },
    ],
    faqs: [
      {
        q: "Which AI model does Visibility Lab use?",
        a: "OpenAI's open-weight gpt-oss-20b and gpt-oss-120b models, served by Groq's OpenAI-compatible API and assigned per agent in the rulebook so neither model exceeds its per-minute limit. Without an API key the Lab still works in deterministic mode.",
      },
      {
        q: "Can the rulebook be changed?",
        a: "Yes, by editing the YAML file, bumping its version and having the owner approve it. Core safety checks cannot be removed, and the system refuses to run an unapproved rulebook.",
      },
      {
        q: "Does the audit store the pages it reads?",
        a: "No page content is stored. Reports are cached in memory for up to 24 hours to avoid repeat AI spend, and the audit log keeps only hostnames, rule outcomes and usage numbers.",
      },
    ],
    sources: [
      { label: "NIST — AI Risk Management Framework", url: "https://www.nist.gov/itl/ai-risk-management-framework" },
      { label: "OWASP — Server Side Request Forgery", url: "https://owasp.org/www-community/attacks/Server_Side_Request_Forgery" },
      { label: "RFC 9309 — Robots Exclusion Protocol", url: "https://www.rfc-editor.org/rfc/rfc9309" },
      { label: "Groq API documentation", url: "https://console.groq.com/docs/overview" },
    ],
  },
];

export function getInsight(slug: string): Insight | undefined {
  return insights.find((i) => i.slug === slug);
}
