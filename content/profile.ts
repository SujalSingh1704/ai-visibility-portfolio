import type { Profile } from "./types";

/**
 * Filled from Sujal_Kr._Singh_CS2026.pdf (2026-11-29).
 * Deliberately NOT published: phone number, GitHub and LinkedIn (owner's choice — keep `links` empty).
 * Anything added to `links` would become a sameAs link in the Person schema.
 */
export const profile: Profile = {
  name: "Sujal Kumar Singh",
  jobTitle: "Data Analyst & AI Engineer",
  headline: "Data pipelines, analytics and governed AI agents",
  location: "Pune, India",
  shortAnswer:
    "Sujal Kumar Singh is a data analyst and AI engineer based in Pune, India, with a B.Tech in Computer Science & Engineering (2022–2026). Work spans ETL pipelines into Snowflake, Power BI dashboards, RLHF training of AI models with Scale AI, and Visibility Lab — a governed multi-agent auditor for SEO, GEO, AEO and SXO.",
  bio: [
    "I am a data analyst and AI engineer based in Pune, India. I studied Computer Science & Engineering at Shri Shankaracharya Institute of Professional Management and Technology in Raipur (2022–2026, CGPA 8.1).",
    "My work sits where data engineering meets AI. As a Data Engineering Intern at Techcredo Services I built ETL pipelines from Oracle and Azure into Snowflake, automated data-quality checks and Power BI dashboards for quick-commerce analytics. With Scale AI I worked on RLHF — writing hard programming prompts that exposed model failures, then correcting the answers to train better models.",
    "I also enjoy applied machine learning and research: my paper on LiteNet-CXR v2, a lightweight and interpretable CNN for lung tumour detection in chest X-rays, was published by IEEE. Visibility Lab, on this site, brings these interests together in a governed multi-agent AI system.",
  ],
  skills: [
    { group: "Languages", items: ["SQL", "Python", "C++", "C", "Scala"] },
    { group: "Machine learning & AI", items: ["Machine learning", "scikit-learn", "pandas", "Matplotlib", "Generative AI", "Agentic AI"] },
    { group: "Data platforms", items: ["Snowflake", "Azure", "AWS", "Oracle", "Power BI"] },
    { group: "Tools", items: ["Git", "GitHub", "VS Code", "IntelliJ", "Claude"] },
    { group: "Search optimisation", items: ["SEO", "GEO", "AEO", "SXO", "Structured data"] },
  ],
  knowsAbout: [
    "Data engineering",
    "ETL pipelines",
    "Snowflake",
    "Power BI",
    "Machine learning",
    "Generative AI",
    "Agentic AI",
    "Reinforcement learning from human feedback",
    "Generative engine optimization",
  ],
  education: [
    {
      degree: "B.Tech in Computer Science & Engineering",
      institution: "Shri Shankaracharya Institute of Professional Management and Technology",
      location: "Raipur, Chhattisgarh",
      years: "Oct 2022 – Jun 2026",
      grade: "CGPA 8.1",
    },
  ],
  experience: [
    {
      role: "Data Engineering Intern",
      org: "Techcredo Services LLP",
      location: "Bengaluru, India",
      dates: "Jan 2026 – Jun 2026",
      highlights: [
        "Architected and deployed scalable ETL pipelines that extract multi-source transactional data from Oracle and Azure and centralise it in Snowflake for quick-commerce analytics.",
        "Engineered data-quality frameworks that automate source-to-target reconciliation, deduplication and anomaly detection for downstream reporting.",
        "Built interactive Power BI dashboards on curated Snowflake datasets to monitor core quick-commerce KPIs and support daily operational reviews.",
      ],
    },
    {
      role: "RLHF Training of AI Models",
      org: "Scale AI",
      location: "Remote",
      dates: "Nov 2024 – Feb 2025",
      highlights: [
        "Wrote complex programming prompts designed to expose failures in AI models.",
        "Corrected wrong answers and wrote better-than-state-of-the-art responses used to train the models.",
      ],
    },
  ],
  certifications: [
    "Machine Learning Workshop — IIT Bombay and AWS",
    "Artificial Intelligence and Machine Learning — Techonet Digital Pvt. Ltd.",
    "Machine Learning Workshop — AICTE IdeaLab",
  ],
  publications: [
    {
      title: "LiteNet-CXR v2: A Lightweight and Interpretable CNN for Lung Tumor Detection in Chest X-Rays",
      publisher: "IEEE",
    },
  ],
  links: [],
  email: "sujalsingh200425@gmail.com",
  image: null,
  faqs: [
    {
      q: "What does Sujal Kumar Singh do?",
      a: "Builds data pipelines and AI systems: ETL pipelines into Snowflake, Power BI dashboards, machine learning models, and governed multi-agent AI such as Visibility Lab.",
    },
    {
      q: "Where has Sujal Kumar Singh worked?",
      a: "As a Data Engineering Intern at Techcredo Services LLP (Jan–Jun 2026), building Oracle and Azure to Snowflake pipelines and quick-commerce dashboards, and on RLHF training of AI models with Scale AI (Nov 2024–Feb 2025).",
    },
    {
      q: "How can I contact Sujal Kumar Singh?",
      a: "Through the contact page — email is the quickest way to reach out about data engineering, analytics or AI roles and projects.",
    },
  ],
};
