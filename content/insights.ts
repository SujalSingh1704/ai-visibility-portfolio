import type { Insight } from "./types";

/**
 * Articles are structured data, not free text: every section is a question with a
 * 30–90-word direct answer (AEO), and every article needs sources (GEO) and FAQs.
 * The build enforces this through rules CONTENT-01…04. Edit freely in your own voice.
 */
export const insights: Insight[] = [
  {
    slug: "seo-aeo-geo-sxo-differences",
    title: "SEO vs AEO vs GEO vs SXO: What's the Difference?",
    description:
      "SEO, AEO, GEO and SXO compared: what each one optimises for, which signals matter most, and how to apply all four to a single website.",
    datePublished: "2026-11-29",
    dateModified: "2026-11-29",
    tldr:
      "SEO earns rankings in search results, AEO earns the direct answer, GEO earns citations inside AI-generated answers, and SXO makes sure the visitor who arrives is satisfied. They overlap heavily: one well-structured, fast, honest page can serve all four.",
    keywords: ["SEO", "AEO", "GEO", "SXO", "AI search", "answer engines"],
    sections: [
      {
        question: "What is SEO?",
        answer:
          "Search Engine Optimisation (SEO) is the practice of making pages easy for search engines to crawl, understand and rank for relevant queries. It covers technical health (indexability, speed, HTTPS, sitemaps), on-page signals (titles, headings, internal links, structured data) and off-page reputation such as links from trusted sites.",
        body: [
          "SEO is still the foundation of the other three disciplines. If a crawler cannot fetch and index a page, no answer engine or generative engine will ever see it either.",
          "Google's own starter guide stresses helpful, people-first content and clean technical basics over tricks, and its spam policies explicitly penalise tactics such as keyword stuffing, cloaking and link schemes.",
        ],
      },
      {
        question: "What is AEO (Answer Engine Optimisation)?",
        answer:
          "Answer Engine Optimisation (AEO) shapes content so that search features and voice assistants can lift a direct answer from it. In practice that means question-style headings, a 40–60-word answer immediately after each question, lists and tables for steps and comparisons, and honest Q&A structured data where the page genuinely contains questions and answers.",
        body: [
          "AEO targets featured snippets, \"People also ask\" boxes and voice responses — places where the engine answers on the results page itself.",
          "One nuance matters: since August 2023 Google only shows FAQ rich results for well-known, authoritative government and health websites, and it removed HowTo rich results. FAQPage markup is still useful because answer engines and large language models read structured Q&A, but it should not be added in the hope of a guaranteed visual enhancement.",
        ],
      },
      {
        question: "What is GEO (Generative Engine Optimisation)?",
        answer:
          "Generative Engine Optimisation (GEO) aims to make content visible and cited inside AI-generated answers from tools such as ChatGPT search, Perplexity, Gemini, Claude and Google's AI Overviews. It favours quotable facts, cited sources, clear entity information and content that AI crawlers are allowed to read without running JavaScript.",
        body: [
          "The term comes from a 2023 research paper by Aggarwal and colleagues, later presented at KDD 2024. Testing nine content strategies on a benchmark of 10,000 queries, the authors found that adding citations, quotations and statistics increased a source's visibility in generative answers by up to about 40%, while keyword stuffing did not help.",
          "Practical GEO signals include allowing AI crawlers such as GPTBot, OAI-SearchBot, ClaudeBot and PerplexityBot in robots.txt, publishing an llms.txt file, and describing people and organisations with schema.org markup that links to their profiles through sameAs.",
        ],
      },
      {
        question: "What is SXO (Search Experience Optimisation)?",
        answer:
          "Search Experience Optimisation (SXO) joins SEO with user experience. It asks whether the visitor who clicks a result is actually satisfied: the page must load quickly, work on a phone, be readable and accessible, match the searcher's intent, and offer an obvious next step such as contacting the author or trying a tool.",
        body: [
          "Google's Core Web Vitals give SXO measurable targets: a Largest Contentful Paint of 2.5 seconds or less, an Interaction to Next Paint of 200 milliseconds or less, and a Cumulative Layout Shift of 0.1 or less, measured at the 75th percentile of page loads.",
          "SXO also covers intent match. A recruiter searching a person's name wants a summary, proof of work and a contact route — not a wall of text.",
        ],
      },
      {
        question: "How do SEO, AEO, GEO and SXO fit together?",
        answer:
          "Think of them as one funnel. SEO gets the page discovered and indexed, AEO wins the direct answer, GEO earns a citation when an AI writes the answer instead, and SXO converts the visitor who clicks through. Most improvements help several pillars at once, which is why auditing all four together is efficient.",
        body: ["Here is how a single change can serve multiple pillars:"],
        list: [
          "A clear, descriptive title and H1 help SEO and tell answer engines what the page is about.",
          "A 50-word definition near the top serves AEO snippets and gives LLMs a quotable sentence for GEO.",
          "Sourced statistics build trust with readers (SXO) and raise citation likelihood (GEO).",
          "Server-rendered, fast pages help crawlers (SEO, GEO) and visitors (SXO).",
        ],
      },
    ],
    faqs: [
      {
        q: "Is GEO replacing SEO?",
        a: "No. Generative engines still rely on crawled, indexable content, so SEO remains the foundation. GEO adds practices that make that content easier for AI systems to quote and attribute.",
      },
      {
        q: "Does FAQ schema still help in 2026?",
        a: "It rarely produces a Google rich result unless you are an authoritative government or health site, but answer engines and LLMs can still use well-formed Q&A markup to understand the page.",
      },
      {
        q: "Which pillar should a new website focus on first?",
        a: "Technical SEO and SXO basics first — indexable, fast, mobile-friendly pages with clear titles. Then add AEO structure and GEO signals such as sources, statistics and entity markup.",
      },
    ],
    sources: [
      { label: "Google Search Central — SEO Starter Guide", url: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide" },
      { label: "Google Search Central — Changes to HowTo and FAQ rich results (Aug 2023)", url: "https://developers.google.com/search/blog/2023/08/howto-faq-changes" },
      { label: "Aggarwal et al. — GEO: Generative Engine Optimization (arXiv:2311.09735)", url: "https://arxiv.org/abs/2311.09735" },
      { label: "web.dev — Web Vitals", url: "https://web.dev/articles/vitals" },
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
      "Inside Visibility Lab: how seven AI agents audit a page for SEO, GEO, AEO and SXO, and how a rulebook governs every step before it runs.",
    datePublished: "2026-11-29",
    dateModified: "2026-11-29",
    tldr:
      "Visibility Lab pairs 37 deterministic checks with seven AI agents running on open-weight gpt-oss models served by Groq. A YAML rulebook is loaded and validated before every audit; pre-run, per-agent and output gates enforce it, and the system refuses to run if the rules are invalid, unapproved or overdue for review.",
    keywords: ["multi-agent AI", "AI governance", "SEO audit", "Groq", "rulebook"],
    sections: [
      {
        question: "What is Visibility Lab?",
        answer:
          "Visibility Lab is a public tool on this site that audits any web page for search visibility across four pillars: SEO, GEO, AEO and SXO. You paste a URL, a governance gate checks the request against a written rulebook, and then a team of AI agents analyses the page and returns scores, prioritised findings and ready-to-paste fixes.",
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
          "SEO, GEO, AEO and SXO specialists — score their pillar and add expert findings.",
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
