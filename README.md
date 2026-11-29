# AI Visibility Portfolio + Visibility Lab

A personal portfolio that is itself a working example of **SEO, GEO, ADO (Agent Discovery Optimization) and SCO (Semantic Content Optimization)**, and that hosts
**Visibility Lab**: a **governed multi-agent AI auditor**. Paste any URL and seven AI agents (gpt-oss models on Groq)
audit it, but only after a machine-readable **rulebook** has been read, validated and checked.

**Live site:** https://sujal-kumar-singh.vercel.app · **Lab:** https://sujal-kumar-singh.vercel.app/lab · **Governance:** https://sujal-kumar-singh.vercel.app/governance

- Plan and design rationale: [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md)
- What only you can do: [HUMAN_TODO.md](HUMAN_TODO.md)
- Rulebook: [governance/rulebook.yaml](governance/rulebook.yaml), with a readable copy in [governance/RULEBOOK.md](governance/RULEBOOK.md) (generated)
- Report and viva notes: [docs/REPORT_NOTES.md](docs/REPORT_NOTES.md)

## Quick start

```powershell
npm install
```
```powershell
copy .env.example .env.local
```
```powershell
npm run dev
```

Open http://localhost:3000. Without `GROQ_API_KEY` the Lab runs in deterministic mode. Audits are refused
until the rulebook is approved by its owner (see HUMAN_TODO.md).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | **Governed build**: rulebook + content preflight → `next build` → start the site and crawl it against the site rules. Any blocking failure stops the deploy. |
| `npm test` | 82 Vitest tests: rulebook loader, SSRF guard, robots parser, extractor, output, content and site rules, end-to-end pipeline with a fake model |
| `npm run typecheck` | TypeScript, no emit |
| `npm run governance:check` | Preflight only (also regenerates `governance/RULEBOOK.md`) |
| `npm run governance:site -- https://your-site.vercel.app` | Run the site rules against a deployed copy |

## Layout

```
app/                 pages, /api/audit (SSE), /api/governance, robots, sitemap, llms.txt, feed
agents/              Groq/DeepSeek client, governed runner, prompts, pipeline (orchestrator → 4 specialists → optimiser ∥ critic)
governance/          rulebook.yaml, schema, loader (fail-closed), engine, checks per stage
tools/               SSRF-safe fetcher, robots.txt parser, extractor (PageFacts), 41 deterministic checks
content/             profile, projects, articles (typed: answer-first sections, FAQs, sources)
scripts/             build gates (preflight, post-build crawl), site audit
tests/               Vitest suites
```
