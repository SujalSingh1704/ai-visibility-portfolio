# Implementation Plan: AI Search Visibility Portfolio + "Visibility Lab"

> Companion files: [README.md](README.md) · [governance/RULEBOOK.md](governance/RULEBOOK.md)

## Status

| Phase | State |
|---|---|
| 0. Setup (Node.js, Git, project scaffold) | Done |
| 1. Portfolio + SEO foundation | Done |
| 2. Governance core + build gates | Done; rulebook v1.2.0 approved by the owner |
| 3. Tools layer (SSRF-safe fetcher, robots, extractor, 41 checks) | Done |
| 4. Multi-agent pipeline on Groq | Done (7 agents, about 5 s per audit) |
| 5. Lab UI with live trace | Done |
| 6. Content, architecture and governance pages | Done |
| 7. Deploy and measure | Live at https://sujal-kumar-singh.vercel.app |

Verification: `npm run typecheck` clean · `npm test` 85/85 · `npm run build` passes preflight and **12/12 site rules** ·
live smoke test (example.com audited; `169.254.169.254` blocked by PRE-02; missing consent blocked by PRE-03).

---

## 0. TL;DR

One public website (https://sujal-kumar-singh.vercel.app) with two halves:

1. **A personal portfolio**, built as a showcase of SEO, GEO, ADO and SCO. The techniques are *implemented* on it and *checked* on every build.
2. **Visibility Lab** (`/lab`), a **governed multi-agent AI auditor**. Paste a URL and seven AI agents (gpt-oss and Qwen models on Groq) audit it (Orchestrator → SEO, GEO, ADO and SCO specialists → Content Optimiser ∥ Critic). Before anything runs, the **rulebook is read, validated and checked**. Every run streams a live trace of rules and agents.

The same rulebook guards **deployment**. The build crawls the generated site, and a page that breaks a rule stops the deploy.

---

## 1. Reading the brief

| Term | Meaning used | Where |
|---|---|---|
| SEO | Search Engine Optimisation | Site + SEO agent |
| AI | AI-driven system, and optimisation for AI search | Lab + Content Optimiser |
| GEO | Generative Engine Optimisation (being cited in AI answers) | Site + GEO agent |
| ADO | **Agent Discovery Optimization**: AI agents can find, read and act on the site | Site + ADO agent |
| SCO | **Semantic Content Optimization**: meaning made machine-readable (schema, entities, structure) | Site + SCO agent |
| Multi-agent + architecture | 7 agents with typed contracts, orchestrator, critic | `/lab`, `/architecture` |
| Rulebook + governance, checked before running | YAML rulebook, read before every audit and build; fail-closed | `/governance`, build gates |

---

## 2. Why this design (options considered)

| Option | Verdict |
|---|---|
| A. Portfolio only | ✗ Little AI, nothing to govern |
| B. Standalone AI auditor | ✗ Nothing of yours that demonstrates the techniques |
| **C. Portfolio + governed multi-agent Lab** | ✓ Covers every requirement, audits itself, and stays useful after grading |

---

## 3. What is live at the public URL

| Route | Purpose | Pillars shown |
|---|---|---|
| `/` | Hero, 50-word "who I am" answer, featured project, latest insights, FAQ | SEO, GEO, SCO |
| `/about` | Bio, skills, education, links; `ProfilePage` + `Person` JSON-LD with `sameAs` | GEO |
| `/projects`, `/projects/[slug]` | Case studies (question-led sections) | SEO, SCO |
| `/insights`, `/insights/[slug]` | 3 answer-first articles with sources and FAQs | GEO, SCO |
| `/lab` | Visibility Lab with the live pipeline and governance trace | AI, all four pillars |
| `/architecture` | How the system works | Documentation |
| `/governance` | Rulebook (version, owner, approval, hash), all rules, live status, run log | Documentation |
| `/contact` | Contact links | ADO |
| `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`, `/feed.xml`, `/opengraph-image` | Machine-readable surface | SEO, GEO |

---

## 4. System architecture

### 4.1 Three layers

```mermaid
flowchart TB
  subgraph SITE["① Site layer (Next.js, static pages)"]
    P[Portfolio pages] --- L[/lab UI/]
    P --- A[/architecture/] --- G[/governance/]
  end

  subgraph GOV["③ Governance layer (deterministic, fail-closed)"]
    RB[(rulebook.yaml)] --> LD[Loader: parse, schema-validate, known checks, core invariants, SHA-256, approval, review date]
    LD --> ENG[Rule engine: evaluate stage → verdict]
    ENG --> LOG[(Audit log)]
  end

  subgraph AG["② Agent layer (/api/audit, streamed over SSE)"]
    PRE{{Pre-run gate}} --> F[Fetcher tool] --> X[Extractor → PageFacts] --> H[41 deterministic checks]
    H --> O[Orchestrator]
    O --> S1[SEO] & S2[GEO] & S3[ADO] & S4[SCO]
    S1 & S2 & S3 & S4 --> CO[Content Optimiser] & CR[Critic]
    CO & CR --> POST{{Output gate}} --> R[Report]
  end

  L -->|URL + consent| PRE
  ENG -.->|authorises every step| PRE & O & S1 & S2 & S3 & S4 & CO & CR & POST
  R -->|events, scores, findings, trace| L
  BUILD[[npm run build: preflight → next build → crawl]] -->|content + site rules| ENG
```

### 4.2 One audit, step by step

```mermaid
sequenceDiagram
  participant U as Visitor (/lab)
  participant API as /api/audit
  participant GOV as Governance
  participant T as Tools
  participant AG as Agents on Groq
  U->>API: POST {url, consent}
  API->>GOV: loadRulebook() — parse, validate, hash, approval, review date
  alt invalid / draft / overdue
    GOV-->>U: ⛔ refuse (fail-closed)
  end
  API->>GOV: evaluate(pre_run) — stops at first blocking rule
  alt blocked
    GOV-->>U: ⛔ rule IDs + reasons
  end
  API->>T: safeFetch + robots + llms.txt + sitemap → PageFacts → 41 checks
  API->>GOV: authorise orchestrator (AGT-01…06)
  API->>AG: Orchestrator → plan
  par 4 specialists
    API->>AG: SEO
  and
    API->>AG: GEO
  and
    API->>AG: ADO
  and
    API->>AG: SCO
  end
  par review
    API->>AG: Content Optimiser
  and
    API->>AG: Critic
  end
  API->>GOV: evaluate(output) → one repair pass → re-evaluate (fail-closed)
  API->>GOV: append audit log (rulebook version + SHA-256)
  API-->>U: report + full trace
```

### 4.3 Agent roster

| # | Component | Kind | Output |
|---|---|---|---|
| 0 | Governance engine | Code | `Verdict {passed, blocking[], warnings[]}` per stage |
| 1 | Fetcher | Code | Page, robots.txt, llms.txt, sitemap (SSRF-safe) |
| 2 | Extractor | Code | `PageFacts` (60+ typed fields; PII-redacted text sample) |
| 3 | 41 checks | Code | Base score per pillar + measured findings |
| 4 | Orchestrator | `gpt-oss-20b` on Groq | `AuditPlan`: page type, intent, target queries, focus per pillar |
| 5–8 | SEO / GEO (on `gpt-oss-120b`), ADO / SCO (on `gpt-oss-20b`) | Run in parallel | Score 0–100, summary, ≤ 4 evidence-backed findings |
| 9 | Content Optimiser | `qwen3.8-27b` on Groq | Title, meta description, answer block, 3 FAQs, JSON-LD |
| 10 | Critic | `gpt-oss-120b`, reasoning | Keep or drop with reasons; priorities. It may drop AI findings, never measured ones |
| 11 | Reporter | Code | Final report, Markdown/JSON export, audit log |

Agents have **no tools**. Only deterministic code touches the network (rule AGT-03, a core invariant).

### 4.4 Contracts and model calls

- On Groq every agent replies through a **strict JSON Schema** (`agents/json-schemas.ts`, constrained decoding), so malformed JSON can't happen. Every reply is then validated again with **Zod** (`agents/schemas.ts`). Harmless variants (`"High"`, a number instead of text) are normalised; an invalid individual finding is discarded rather than failing the whole reply. Any remaining failure gets one repair retry, re-authorised like a new call; after that the agent is skipped, never trusted.
- `reasoning_effort` is set per agent from the rulebook (`low` for all); reasoning text is never returned (`include_reasoning: false`).
- Calls go through the OpenAI-compatible SDK (`openai` package) with the provider and `baseURL` from the rulebook (`https://api.groq.com/openai/v1`). DeepSeek is also supported by switching `provider`.
- A provider-agnostic `LLMClient` interface lets tests use a fake model.

### 4.4b Working within Groq's free-tier limits

Groq's free tier allows **8,000 tokens per minute per model**. One audit needs about 10–13K tokens, so:
- **Three models share the load.** `gpt-oss-120b` reasons in fewer tokens, so it takes the heavier SEO, GEO and critic work; `gpt-oss-20b` takes the planner, ADO and SCO; `qwen3.8-27b` writes the fixes.
- **Rule AGT-07 reserves each call's tokens first** (input estimate + `max_tokens`) in a per-model token bucket that drains at 8K/60 per second, like Groq's own limiter. The rulebook budgets 6,800 per model, leaving 15% headroom. Unused tokens are released when the call ends.
- **Governed fallback.** If an agent's model is full, it moves to the next allow-listed fallback model in the rulebook. If every model is full (for example, two audits in the same minute), the agent is skipped with "try again in a minute", so Groq never has to reject us.
- **Short inputs.** Each specialist sees only its pillar's page facts plus a 250-word excerpt, and the critic sees only titles and the measured values it must verify.
- **Results:** live runs completed all 7 agents in 4.5–6.3 seconds, about 10–12K tokens and $0.005–0.008 per audit, with zero 429 errors from Groq.

### 4.5 Scoring

`final = base (41 weighted checks) + clamp(AI score − base, ±15)`, enforced again by output rule OUT-05.
Scores are reproducible because the AI can only nudge them. A check that does not apply to the page type
(see 4.6) counts neither for nor against the pillar.

### 4.6 Calibration against leading sites

The checks were calibrated on 2026-11-29 against Amazon, Walmart, Gainframe, HubSpot and Google: their home pages
plus Gainframe's GEO case study, HubSpot's GEO article and Google's SEO Starter Guide, audited with the Lab itself.

| Observation on the leading sites | Rule change |
|---|---|
| None of the five home pages use question headings, answer blocks, bylines, dates, citations, FAQ markup or feeds; their GEO articles do | GEO-03…09, SCO-06, SCO-07, ADO-04 apply to content pages only (an article type, or a non-home page of 600+ words) |
| Home pages have no breadcrumb trail | SCO-05 applies to non-home pages |
| Titles of 65–106 characters (Google, HubSpot, Gainframe); a 179-character description (Walmart) | SEO-01 30–70 characters, medium; SEO-02 70–170 characters |
| llms.txt only on HubSpot; potentialAction only on Walmart; sameAs missing on several | ADO-01, ADO-05, SCO-04 weight 1, severity low |
| `WebSite` used as the page-level type (Walmart, Google) | SCO-03 accepts WebSite and other page types |
| One unnamed link on Walmart and HubSpot | ADO-07 tolerates up to 2% unnamed links |
| From some networks Amazon answers HTTP 202 with a 2 KB bot check | Any non-200 success, or a page with no title, heading or text, stops the audit with an explanation instead of a score |

Result: Walmart 94, HubSpot 94, Gainframe 89, HubSpot GEO article 98, Gainframe case study 89. Google's home page
(a search box) scores 46. Amazon is refused where it serves its bot check; from Vercel it serves the real page, which
scores 39 because Amazon blocks every AI crawler in robots.txt and has no structured data. The same rules score this
site's home page 98.

---

## 5. Governance and the rulebook

### 5.1 Principles

1. **Read before run.** `governance/rulebook.yaml` is read from disk at the start of *every* audit and *every* build.
2. **Fail closed.** Invalid YAML, a schema error, an unknown check, a duplicate ID, a missing core rule, a draft status or an overdue review all mean nothing runs.
3. **Human approval.** A new or changed rulebook ships as `draft`. It takes effect only after the owner approves it and bumps the version.
4. **Least privilege.** Agents have no tools; each agent's model, token cap and thinking mode come from the rulebook.
5. **Evidence or it didn't happen.** Findings must cite a measured PageFacts field.
6. **Traceability.** Each run logs the rulebook version and SHA-256, the rules that blocked, the agents that ran, tokens and cost.

### 5.2 Rules (full list in [governance/RULEBOOK.md](governance/RULEBOOK.md), generated from the YAML)

| Stage | When | Rules |
|---|---|---|
| Rulebook load | Every audit and build | Schema, known checks, core invariants, approval, review date |
| `pre_run` | Before any fetch or AI call | PRE-01 URL scheme/length · **PRE-02 SSRF guard** · **PRE-03 consent** · PRE-04 blocklist · PRE-05 rate limit · **PRE-06 robots.txt** · PRE-07 daily AI budget (warn → deterministic mode) |
| `agent` | Before each agent call (and retry) | AGT-01 enabled · AGT-02 model allow-list · **AGT-03 no tools** · AGT-04 token budget · **AGT-05 no PII in payload** · AGT-06 time budget · AGT-07 provider rate limit (reserves tokens; falls back to another allow-listed model) |
| `output` | Before the report is shown | **OUT-01 evidence** · **OUT-02 no black-hat** · OUT-03 no guarantees · OUT-04 no PII echo · **OUT-05 score bounds** · OUT-06 valid JSON-LD · OUT-07 disclaimer |
| `content` | Build: before compiling | CONTENT-01 sources · CONTENT-02 answer-first sections · CONTENT-03 FAQs · CONTENT-04 description lengths · CONTENT-05 profile filled (warn) |
| `site` | Build: crawl of the built site | SITE-01 titles · SITE-02 descriptions · SITE-03 one H1 · SITE-04 canonical · SITE-05 alt text · SITE-06 JSON-LD · SITE-07 unique titles · SITE-08 lang · SITE-09 llms.txt · SITE-10 AI crawlers allowed · SITE-11 sitemap complete · SITE-12 no broken links |

**Bold** = core invariant: the loader rejects a rulebook that removes these or downgrades them to `warn`.

### 5.3 Enforcement points

| When | On failure |
|---|---|
| Rulebook load (audit) | Audit refused; `/governance` shows "Refused" |
| Pre-run | Blocked with rule ID and reason; nothing fetched |
| Each agent | That agent is skipped, and the report says so |
| Output | One repair pass (remove the violating items), then fail-closed |
| `npm run build` (Vercel and CI) | **Build fails, so nothing deploys** |

### 5.4 Audit trail

`{runId, at, host, outcome, stage, blockingRules, mode, rulebookVersion, rulebookSha256, agentsRun, tokens, estCostUsd, ms}`
is stored in Upstash Redis when configured, otherwise in memory, and shown on `/governance`. Hostnames only; IPs are kept only as salted hashes.

### 5.5 Mapping to NIST AI RMF

| Function | Coverage |
|---|---|
| Govern | Owned, versioned, human-approved rulebook; review expiry; core invariants |
| Map | Documented roles, data flows and risks (SSRF, prompt injection, hallucination, cost, PII) |
| Measure | Deterministic checks, evidence rule, critic, 82 tests, Lighthouse CI, build-time site rules |
| Manage | Fail-closed gates, rate and budget limits, deterministic fallback, redaction, audit log |

---

## 6. How each pillar is incorporated

| Pillar | On this site | Audited by | Verified with |
|---|---|---|---|
| SEO | Per-page titles, descriptions and canonicals; sitemap; robots; semantic HTML; one H1; internal links; OG images; RSS | SEO agent + 13 checks | SITE rules, Lighthouse, Search Console |
| GEO | `llms.txt` + `llms-full.txt`; robots allows GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended…; `Person`/`WebSite` graph with `sameAs`; cited sources; statistics; dates; server-rendered text | GEO agent + 10 checks | SITE-09/10, schema validator, AI prompt panel |
| ADO | `llms.txt` + `llms-full.txt`; robots.txt allows user-triggered agents (ChatGPT-User, Claude-User, Perplexity-User) and declares the sitemap; RSS feed advertised on every page; `potentialAction` in the WebSite schema; labelled forms, `<main>`/`<nav>` landmarks | ADO agent + 8 checks | SITE-09, Lab self-audit |
| SCO | `Person`/`WebSite` graph with `@id`s (`sameAs` once profile links are added); typed pages (`ProfilePage`, `Article`…); `BreadcrumbList`; `FAQPage`; definitions, lists and tables | SCO agent + 8 checks | Schema validator, Rich Results Test, SITE-06 |

FAQ rich results have been limited to authoritative government and health sites since August 2023; we still use `FAQPage` for answer engines and LLMs.

---

## 7. Tech stack

| Choice | Why |
|---|---|
| Next.js 16 (App Router) + TypeScript 6 | Static generation, Metadata/sitemap/robots APIs, API routes in one repo |
| Vercel (Hobby) | Public URL; `npm run build` runs the governance gates on every deploy |
| Tailwind CSS 4 | Small CSS and theme tokens |
| **Groq API** (`openai/gpt-oss-20b`, `openai/gpt-oss-120b`, `qwen/qwen3.8-27b`) via the `openai` SDK | Very fast, free tier, strict structured outputs; DeepSeek also supported |
| Zod 4, yaml, cheerio, ipaddr.js | Schemas, rulebook parsing, HTML extraction, IP classification |
| Typed TS content instead of MDX | Article structure (question → answer → body, FAQs, sources) is enforced by types and content rules |
| Vitest 5, Lighthouse CI, GitHub Actions | Tests and quality budgets |
| Upstash Redis (optional) | Shared rate limits and a persistent audit log |

---

## 8. Repository structure (as built)

```
app/            layout, pages, api/audit (SSE), api/governance, robots.ts, sitemap.ts, llms.txt, llms-full.txt, feed.xml, opengraph-image
agents/         llm.ts (Groq/DeepSeek), runner.ts (governed call + fallback), prompts.ts, schemas.ts, json-schemas.ts, pipeline.ts, events.ts
governance/     rulebook.yaml, RULEBOOK.md (generated), schema.ts, loader.ts, engine.ts, checks/{pre-run,agent,output,content,site}.ts
tools/          net.ts (SSRF), fetcher.ts, robots.ts, extractor.ts, heuristics.ts
content/        profile.ts, projects.ts, insights.ts, types.ts
components/     LabClient, GovernanceLive, SiteChrome, JsonLd
lib/            kv, audit-log, pii, site, meta, jsonld, llms
scripts/        governance-preflight.ts, governance-postbuild.ts, site-audit.ts, lib/
tests/          governance/, tools/, agents/ (82 tests)
.github/workflows/ci.yml, lighthouserc.json
```

---

## 9. Cost (Groq list prices, USD per 1M tokens)

| Model | Input | Output | Used for |
|---|---|---|---|
| `openai/gpt-oss-20b` | $0.075 | $0.30 | Planner, ADO, SCO |
| `openai/gpt-oss-120b` | $0.15 | $0.60 | SEO, GEO, critic |
| `qwen/qwen3.8-27b` (preview) | $0.80 | $4.00 | Content optimiser |

Measured: about **$0.005–0.008 per audit** (around 10–12K tokens), and $0 on Groq's free tier. Guards: PRE-05 rate limits, a PRE-07 daily cap ($0.50 by default), a 24-hour result cache, and AGT-04/AGT-06/AGT-07 token, time and provider-rate budgets.

---

## 10. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Public endpoint abuse or API bill | Consent, per-IP and global limits, daily budget with deterministic fallback, cache |
| SSRF | Scheme, port, hostname, every DNS answer and every redirect checked; IP re-checked at connect time |
| Prompt injection in audited pages | Untrusted-data wrapping, no agent tools, schema-locked output, bounded scores |
| Hallucinated findings | Deterministic base, evidence rule, critic, output gate |
| Vercel 60 s limit | Parallel agents, fast models, AGT-06 time budget (50 s), deterministic fallback |
| Slow indexing before the deadline | Submit the sitemap right after deploy; evidence is Search Console status, not rank |
| In-memory state on serverless | Optional Upstash; the UI says which store is active |

---

## 11. Evidence

Screenshots and logs from the deployed site are in [`evidence/`](evidence/): governed build output, a failing-build demo, test results, PageSpeed reports, a schema validator result, the production site-rules run, and Lab screenshots (self-audit, SSRF block, governance page).

## 12. References

Aggarwal et al., *GEO: Generative Engine Optimization* (arXiv:2311.09735, KDD 2024) · Google Search Central (SEO Starter Guide; spam policies; Aug 2023 FAQ/HowTo change) · web.dev Web Vitals · llmstxt.org · RFC 9309 (robots.txt) · OWASP SSRF · NIST AI RMF 1.0 · Groq API docs (console.groq.com/docs).
