<!-- GENERATED from governance/rulebook.yaml by scripts/governance-preflight.ts — do not edit by hand. -->

# Visibility Lab Rulebook v1.2.0

- **Owner:** Sujal
- **Drafted by:** Sujal
- **Approval:** approved by Sujal on 2026-11-29
- **Review every:** 90 days (next due 2027-02-27)
- **SHA-256:** `5f57a59cf2c61a35a8ac2e56ab4f0cba344a77cc8374ba087cdaedf398800f4f`

**Core** rules are invariants enforced in code: the rulebook cannot remove them or downgrade them from `block`.

## How the rulebook is enforced

1. It is read from disk, parsed and schema-validated at the start of every audit and every build.
2. Every rule must name a known check; unknown checks, duplicate IDs or missing core rules make it invalid.
3. An invalid, unapproved or overdue rulebook means **no audit runs** (fail-closed).

## AI agent policy

- Provider: **groq** (https://api.groq.com/openai/v1)
- Allowed models: `openai/gpt-oss-20b`, `openai/gpt-oss-120b`, `qwen/qwen3.8-27b`
- Defaults: model `openai/gpt-oss-20b`, thinking off, max 1000 output tokens
- Token budget per audit: 30,000

| Agent | Enabled | Model | Thinking | Max tokens | Tools |
|---|---|---|---|---|---|
| orchestrator | yes | openai/gpt-oss-20b | off | 500 | none |
| seo | yes | openai/gpt-oss-120b | off | 1200 | none |
| geo | yes | openai/gpt-oss-120b | off | 1200 | none |
| ado | yes | openai/gpt-oss-20b | off | 1000 | none |
| sco | yes | openai/gpt-oss-20b | off | 1000 | none |
| optimiser | yes | qwen/qwen3.8-27b | off | 900 | none |
| critic | yes | openai/gpt-oss-120b | on (low) | 900 | none |

## Pre-run rules — before any fetch or AI call

| ID | Rule | Why | Check | Severity |
|---|---|---|---|---|
| PRE-01 | Only http(s) URLs of sane length **(core)** | Other schemes (file:, ftp:, data:, javascript:) can read local files or run code. | `url_scheme` `{"allowed":["https","http"],"max_length":2048}` | block |
| PRE-02 | Public internet addresses only (SSRF guard) **(core)** | Stops the server being tricked into fetching private, loopback, link-local or cloud-metadata addresses. | `public_ip_only` `{"allowed_ports":[80,443]}` | block |
| PRE-03 | User consent recorded **(core)** | The visitor confirms they may audit this URL and accept that page text is sent to an AI provider. | `consent_given` | block |
| PRE-04 | Domain not on the blocklist | Lets the owner opt specific sites out of auditing on request. | `domain_not_blocked` `{"domains":[]}` | block |
| PRE-05 | Rate limits respected | Prevents abuse of a public endpoint and protects the AI budget. | `rate_limit` `{"per_ip_per_hour":5,"global_per_day":60}` | block |
| PRE-06 | Site's robots.txt allows our crawler **(core)** | We only read pages the site owner allows bots to read. | `robots_allows` `{"user_agent":"VisibilityLabBot"}` | block |
| PRE-07 | Daily AI budget not exceeded | Caps spend; when exceeded, audits continue in deterministic (non-AI) mode. | `daily_budget` `{"usd":0.5}` | warn |

## Agent rules — before each AI agent runs

| ID | Rule | Why | Check | Severity |
|---|---|---|---|---|
| AGT-01 | Agent is enabled in the rulebook | The owner can switch any agent off without touching code. | `agent_enabled` | block |
| AGT-02 | Model is on the allow-list | Only reviewed models may process data. | `model_allowlisted` | block |
| AGT-03 | Agent has no tools (no network, no actions) **(core)** | Only deterministic code fetches the web, so prompt injection in a page cannot make an agent act. | `no_agent_tools` | block |
| AGT-04 | Run stays within its token budget | Bounds cost and runaway loops per audit. | `within_token_budget` | block |
| AGT-05 | No personal data sent to the AI provider **(core)** | Emails and phone numbers found on pages are redacted before leaving our server. | `pii_redacted` | block |
| AGT-06 | Enough time left in the run's time budget | An agent that cannot finish before the hosting time limit is skipped rather than cut off mid-answer. | `within_time_budget` `{"min_seconds":8}` | block |
| AGT-07 | Provider rate limit respected | Reserves the agent's tokens against the model's per-minute limit first, so we never hammer the provider with calls it will reject. | `within_provider_rate_limit` | block |

## Output rules — before the report is shown

| ID | Rule | Why | Check | Severity |
|---|---|---|---|---|
| OUT-01 | Every finding cites real evidence **(core)** | Findings must point at a measured page fact; unsupported claims are dropped. | `evidence_required` | block |
| OUT-02 | No black-hat recommendations **(core)** | Must comply with Google Search Essentials spam policies. | `no_black_hat` `{"banned":["keyword stuffing","cloaking","hidden text","buy backlinks","buying backlinks","link scheme","link farm","doorway page","private blog network","PBN","spun content","article spinning"]}` | block |
| OUT-03 | No ranking or traffic guarantees | Nobody can guarantee rankings or AI citations; promising them is misleading. | `no_ranking_guarantees` `{"patterns":["guarantee","#1 on google","rank (first|#1|number one)","100% (traffic|ranking)"]}` | block |
| OUT-04 | No personal data echoed back | Emails or phone numbers in output are redacted. | `no_pii_echo` | block |
| OUT-05 | AI may only nudge measured scores **(core)** | Final scores stay within ±max_delta of the deterministic base, so scores stay reproducible. | `score_adjust_bounds` `{"max_delta":15}` | block |
| OUT-06 | Suggested JSON-LD is valid schema.org | Copy-paste fixes must not introduce broken structured data. | `jsonld_suggestion_valid` | block |
| OUT-07 | AI-generated content is labelled | Transparency — the report states what was produced by AI and its limits. | `disclaimer_present` | warn |

## Site rules — at build time; failure stops the deploy

| ID | Rule | Why | Check | Severity |
|---|---|---|---|---|
| SITE-01 | Page titles are 30–60 characters | Fits search result display without truncation. | `title_length` `{"min":30,"max":60}` | block |
| SITE-02 | Meta descriptions are 70–160 characters | Gives search and answer engines an accurate summary. | `meta_description` `{"min":70,"max":160}` | block |
| SITE-03 | Exactly one H1 per page | A single clear topic per page. | `single_h1` | block |
| SITE-04 | Canonical URL on every page | Prevents duplicate-content confusion. | `canonical_present` | block |
| SITE-05 | Every image has alt text | Accessibility and image search. | `img_alt_present` | block |
| SITE-06 | JSON-LD parses and declares @context and @type | Broken structured data is ignored by engines. | `jsonld_valid` | block |
| SITE-07 | Unique titles across pages | Each page must be distinguishable in results. | `unique_titles` | block |
| SITE-08 | html lang attribute set | Language targeting and screen readers. | `lang_attribute` | block |
| SITE-09 | llms.txt is published | GEO — gives LLMs a curated map of the site. | `llms_txt_present` | block |
| SITE-10 | AI crawlers allowed in robots.txt | GEO — content can be read by AI search engines. | `ai_bots_policy` `{"allow":["GPTBot","OAI-SearchBot","ClaudeBot","PerplexityBot","Google-Extended"]}` | block |
| SITE-11 | Sitemap lists every crawlable page | Complete discovery for search engines. | `sitemap_covers_routes` | block |
| SITE-12 | No broken internal links | Broken links waste crawl budget and hurt UX. | `no_broken_internal_links` | block |

## Content rules — on source content before compiling

| ID | Rule | Why | Check | Severity |
|---|---|---|---|---|
| CONTENT-01 | Articles cite at least 2 sources | GEO — citations make content more citable and trustworthy. | `articles_have_sources` `{"min":2}` | block |
| CONTENT-02 | Articles answer questions directly | GEO — each section is a question with a 30–90-word direct answer that AI engines can quote. | `articles_answer_first` `{"min_words":30,"max_words":90}` | block |
| CONTENT-03 | Articles include an FAQ | SCO — structured Q&A that machines can read. | `articles_have_faq` `{"min":3}` | block |
| CONTENT-04 | Content descriptions are 70–160 characters | Same limits as SITE-02, caught earlier. | `content_descriptions` `{"min":70,"max":160}` | block |
| CONTENT-05 | Profile placeholders replaced | The portfolio should describe a real person before launch. | `profile_complete` | warn |
