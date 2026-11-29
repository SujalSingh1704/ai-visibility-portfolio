export interface Link {
  label: string;
  url: string;
}

export interface QA {
  q: string;
  a: string;
}

export interface Profile {
  name: string;
  /** Short job-style title, e.g. "AI & Search Engineer". */
  jobTitle: string;
  headline: string;
  location: string;
  /** 40–60 words, starting "<Name> is a …" — the answer we want AI engines to quote. */
  shortAnswer: string;
  bio: string[];
  skills: { group: string; items: string[] }[];
  knowsAbout: string[];
  education: { degree: string; institution: string; location?: string; years: string; grade?: string }[];
  experience: { role: string; org: string; location?: string; dates: string; highlights: string[] }[];
  certifications: string[];
  publications: { title: string; publisher: string }[];
  links: Link[];
  /** Public professional email, or null to show only social links. */
  email: string | null;
  /** Path under /public, e.g. "/profile.webp", or null for a monogram avatar. */
  image: string | null;
  faqs: QA[];
}

export interface Project {
  slug: string;
  title: string;
  /** 70–160 characters — used as the meta description. */
  summary: string;
  problem: string;
  approach: string[];
  stack: string[];
  result: string;
  links: Link[];
  /** ISO date, if known. */
  datePublished?: string;
  featured: boolean;
}

export interface InsightSection {
  /** Phrased as the question a reader would ask. */
  question: string;
  /** 30–90-word direct answer shown first (GEO answer-first). */
  answer: string;
  body: string[];
  list?: string[];
}

export interface Insight {
  slug: string;
  title: string;
  /** 70–160 characters — used as the meta description. */
  description: string;
  datePublished: string;
  dateModified: string;
  tldr: string;
  keywords: string[];
  sections: InsightSection[];
  faqs: QA[];
  sources: Link[];
}
