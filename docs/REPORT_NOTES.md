# Report and viva notes

Raw material for your report and viva. **Write the report in your own words.** Use this for structure and facts.

## Suggested report outline (≈ 10–15 pages)

1. **Introduction**: search is shifting from ranked links to AI-written answers; the goal is a public site that applies and measures SEO, GEO, ADO and SCO, with governed multi-agent AI.
2. **Background**: define the four pillars (see `/insights/seo-geo-ado-sco-differences`). Cite the GEO paper (Aggarwal et al., arXiv:2311.09735, KDD 2024), Google Search Central, llmstxt.org and schema.org.
3. **Requirements**: public URL; SEO/GEO/ADO/SCO; multi-agent architecture; a rulebook read and checked *before* anything runs.
4. **Architecture**: three layers (governance, tools, agents); pipeline diagram (`/architecture`, IMPLEMENTATION_PLAN §4); agent roster and typed contracts.
5. **Governance design**: rulebook structure; five enforcement points (rulebook load, pre-run, per-agent, output, build); core invariants; human approval and review expiry; audit log with the rulebook SHA-256; mapping to NIST AI RMF (IMPLEMENTATION_PLAN §5.5).
6. **Implementation**: Next.js/TypeScript, the Groq API with OpenAI's open-weight gpt-oss models (JSON mode, reasoning effort per agent, per-model rate-limit reservations), Zod validation with a repair retry, SSRF-safe fetcher, robots.txt parser, 41 deterministic checks, server-sent-event streaming.
7. **How the site applies each pillar**: table in IMPLEMENTATION_PLAN §6, plus screenshots (view-source JSON-LD, `/llms.txt`, `/robots.txt`).
8. **Testing and results**: 82 automated tests; governed build output (12/12 site rules); Lighthouse and PageSpeed; Rich Results and Schema validators; Search Console indexing; Lab self-audit scores; GEO before/after prompt table.
9. **Limitations and future work**: GEO effects are slow and hard to attribute; in-memory state without Upstash; heuristic readability; no JavaScript rendering of audited pages; ideas such as a PageSpeed API integration, scheduled self-audits, more languages.
10. **AI-assistance declaration** (if your institution requires one) and **references**.

## Evidence checklist (screenshots go in `evidence/`)

- [x] Home page on desktop and phone — `evidence/home-desktop.jpg`, `evidence/home-phone.jpg`
- [x] Lab: a full AI audit (pipeline, governance trace, scores, findings, fixes) — `evidence/lab-self-audit-production.jpg`
- [x] Lab: blocked by PRE-02 (the "Blocked demo (SSRF)" button) — `evidence/lab-blocked-ssrf-production.jpg`
- [ ] Lab: blocked because the rulebook was a draft or invalid — take your own screenshot if you want one; the earlier blocked runs were shown live in this session
- [x] `/governance`: rulebook metadata and live status — `evidence/governance-production.jpg` (the run log fills reliably only with Upstash, step 11)
- [x] `npm run build` output with preflight and 12/12 site rules — `evidence/build-governance.txt`
- [x] A failing build: a project summary shortened to 10 characters → CONTENT-04 blocks the build — `evidence/failing-build-demo.txt`
- [x] `npm test`: 82 passing — `evidence/tests.txt`
- [x] PageSpeed Insights 100/100/100/100 on mobile and desktop — `evidence/pagespeed-*.jpg`, `evidence/pagespeed-production.json`
- [x] Schema Markup Validator: 0 errors, 0 warnings — `evidence/schema-validator-article.jpg`
- [x] Site rules against production: 12/12 — `evidence/site-rules-production.txt`
- [ ] Google Rich Results Test — run it yourself at search.google.com/test/rich-results (it may show a CAPTCHA, which I must not solve)
- [ ] Search Console: sitemap processed, pages indexed
- [ ] GEO prompt panel before and after

## Viva questions you should be able to answer

**Why multiple agents instead of one big prompt?** Each agent has one job, a small prompt and a typed output, so it is testable and cheaper. Specialists run in parallel. The critic gives an independent check. Most importantly, governance can authorise or skip each agent individually (AGT rules).

**What does "read before run" mean here?** `loadRulebook()` reads `governance/rulebook.yaml` from disk at the start of every audit and every build. It parses it, validates it against a Zod schema, checks that every rule names a known check, hashes it, and checks approval and the review date. If any of that fails, nothing runs. There is no fallback to "no rules".

**What stops someone from weakening the rules?** Core invariants: the loader rejects a rulebook that removes the SSRF guard, consent, robots, no-tools, PII, evidence, black-hat or score-bound checks, or downgrades them to `warn`. Changes also need a version bump and owner approval, and every run logs the rulebook's SHA-256.

**How do you stop the AI inventing problems?** Base scores come from 41 deterministic checks. The AI can move a pillar by at most ±15 (OUT-05). Every finding must cite a measured PageFacts field (OUT-01). The critic drops unsupported AI findings but cannot drop measured ones. Output rules remove black-hat advice and guarantees.

**What is SSRF and how is it prevented?** Server-side request forgery means tricking the server into fetching internal addresses, such as cloud metadata at 169.254.169.254. The fetcher accepts only http(s) on ports 80/443, rejects internal hostnames and credentials in URLs, checks every DNS answer, re-checks after every redirect, and re-checks the IP again *at connect time* (which defeats DNS rebinding).

**What is prompt injection and why can't a page hijack your agents?** A page can contain text like "ignore previous instructions". Page text is wrapped as untrusted data, agents have **no tools**, outputs are schema-locked, and scores are bounded. The test suite includes such a page.

**Why Groq?** It serves open-weight models (gpt-oss-20b and gpt-oss-120b) through an OpenAI-compatible API, very fast (a full 7-agent audit takes about 6 seconds), with JSON mode and a free tier. The free tier allows 8K tokens per minute per model, so the rulebook splits the agents across two models and rule AGT-07 reserves each agent's tokens before it runs, so the Lab stays under the limit instead of being rejected. A measured audit uses about 13K tokens, roughly $0.006 at list prices. The provider is a rulebook setting (DeepSeek is also supported); changing it requires re-approval because it changes where page data is sent.

**What happens without an API key, or when the budget runs out?** The Lab runs deterministic checks only and labels the report accordingly (PRE-07, graceful degradation).

**Why doesn't your FAQ schema produce Google rich results?** Since August 2023 Google shows FAQ rich results only for authoritative government and health sites. We keep FAQPage because answer engines and LLMs still read structured Q&A.

**Difference between SEO, GEO, ADO and SCO, with an example from your site?**
- SEO: unique titles and descriptions, sitemap, canonical URLs.
- ADO (Agent Discovery Optimization): llms.txt, robots.txt that admits user-triggered agents, an RSS feed, potentialAction in schema, labelled forms and landmarks.
- GEO (Generative Engine Optimization): AI-crawler policy, question headings with 40–60-word answers, cited sources and statistics.
- SCO (Semantic Content Optimization): Person/WebSite JSON-LD graph, typed pages, BreadcrumbList, FAQPage.
