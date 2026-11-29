import type { Project } from "./types";

/**
 * Add your own projects below (copy the object shape). `summary` must be 70–160
 * characters — the build checks it (rule CONTENT-04).
 */
export const projects: Project[] = [
  {
    slug: "visibility-lab",
    title: "Visibility Lab",
    summary:
      "A governed multi-agent AI auditor that scores any web page for SEO, GEO, AEO and SXO, checking a written rulebook before every step.",
    problem:
      "Search is shifting from ten blue links to AI-written answers. Site owners now need to be found by search engines, quoted by generative engines and chosen by answer engines — and most audit tools only cover the first, while AI-powered tools rarely explain or constrain what their models do.",
    approach: [
      "A deterministic pipeline fetches the page through an SSRF-safe fetcher that respects robots.txt and extracts 60+ typed page facts.",
      "Thirty-seven rule-based checks give each pillar a reproducible base score.",
      "An orchestrator agent plans the audit; SEO, GEO, AEO and SXO specialist agents run in parallel on open-weight gpt-oss models served by Groq; a content optimiser drafts fixes while a critic agent verifies every finding against the measured facts.",
      "A YAML rulebook is read and validated before every run. Pre-run, per-agent and output gates enforce it, and the system fails closed if the rulebook is invalid, unapproved or overdue for review.",
      "The same rulebook gates deployment: the build crawls the generated site and refuses to ship pages that break a rule.",
    ],
    stack: ["Next.js", "TypeScript", "Groq API (gpt-oss)", "Zod", "Cheerio", "Vitest", "Vercel"],
    result:
      "A public tool with a live agent and governance trace for every audit, bounded AI influence on scores (±15 points), evidence-checked findings, and a portfolio site that passes its own rulebook on every deploy.",
    links: [
      { label: "Try Visibility Lab", url: "/lab" },
      { label: "Read the architecture", url: "/architecture" },
    ],
    datePublished: "2026-11-29",
    featured: true,
  },
  {
    slug: "health-claims-adjudicator",
    title: "Health Claims Adjudicator",
    summary:
      "An offline AI pipeline that reads insurance PDFs and decides whether claims are valid under the policy rules, using a fine-tuned 3.8B model.",
    problem:
      "Insurance claims arrive as PDF documents and have to be checked against detailed policy rules. Doing this by hand is slow, and a general-purpose language model asked to judge claims can loop or hallucinate.",
    approach: [
      "Built an offline ingestion pipeline that parses insurance PDFs and checks whether each claim is valid or invalid under the insurance rules.",
      "Used Sentence-Transformers embeddings (all-MiniLM-L6-v2) with cosine similarity to work with the policy text as vectors.",
      "Formatted custom instruction datasets (JSONL) and fine-tuned a local 3.8B small language model, Phi-3-mini-4k-instruct.",
      "Constructed multi-turn prompt blueprints and regex extraction layers, with JSON Schema for structured output, to eliminate hallucination loops.",
    ],
    stack: ["Python", "Google Gemini API", "Sentence-Transformers", "PyTorch", "Phi-3-mini", "Vector embeddings", "Regex", "JSON Schema"],
    result:
      "A claim-checking pipeline that runs offline on a fine-tuned small language model, with structured, schema-checked outputs that keep the model out of hallucination loops.",
    links: [],
    featured: true,
  },
  {
    slug: "datasetu",
    title: "DataSetu",
    summary:
      "An end-to-end cloud ingestion framework that moves large transactional datasets from legacy SQL databases into Snowflake for modern analytics.",
    problem:
      "Large transactional datasets lived in legacy SQL databases, out of reach of modern cloud analytics, and every new data-warehouse onboarding meant repetitive manual migration work.",
    approach: [
      "Architected an end-to-end cloud ingestion framework transferring large-scale transactional datasets from legacy SQL databases on Oracle and Azure into Snowflake.",
      "Created reusable ingestion modules in Scala, Java and SQL so new sources can be onboarded without one-off code.",
    ],
    stack: ["Azure", "Oracle", "Snowflake", "Scala", "Java", "SQL"],
    result:
      "Data-warehouse onboarding was streamlined, significantly reducing the manual effort required for cross-cloud database migrations.",
    links: [],
    featured: false,
  },
  {
    slug: "car-insurance-claim-outcomes",
    title: "Modeling Car Insurance Claim Outcomes",
    summary:
      "A logistic regression model, built after in-depth exploratory analysis, that predicts car insurance claim outcomes for financial risk assessment.",
    problem:
      "Insurers need to estimate the likely outcome of car insurance claims to assess financial risk, which starts with understanding what in the data actually drives a claim.",
    approach: [
      "Conducted in-depth exploratory data analysis and feature engineering on transactional insurance datasets.",
      "Developed a logistic regression model in Python with pandas and scikit-learn to predict claim outcomes.",
      "Extracted actionable business insights from the model and the analysis.",
    ],
    stack: ["Python", "pandas", "scikit-learn", "Logistic regression", "Exploratory data analysis"],
    result:
      "An interpretable claim-outcome model applying machine learning to real-world financial risk assessment, plus business insights drawn from the data.",
    links: [],
    featured: false,
  },
  {
    slug: "user-metrics-data-warehouse",
    title: "User Metrics Data Warehouse",
    summary:
      "An automated Python and SQL ETL pipeline feeding a user-metrics data warehouse, with interactive Power BI dashboards built on top of it.",
    problem:
      "Turning raw user-activity data into reliable, up-to-date reporting needs both a dependable pipeline and a clear way to see the results.",
    approach: [
      "Engineered an automated end-to-end ETL pipeline using Python and SQL.",
      "Modelled the data into a warehouse structure for user metrics.",
      "Developed dynamic, interactive Power BI dashboards to visualise the pipeline outputs.",
    ],
    stack: ["Python", "SQL", "Power BI", "ETL", "Data modeling"],
    result: "One flow from raw data to dashboards, bridging back-end data engineering with front-end visualisation.",
    links: [],
    featured: false,
  },
];
