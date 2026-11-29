import { profile } from "../content/profile";
import type { Insight, Project, QA } from "../content/types";
import { absoluteUrl, siteUrl } from "./site";

const PERSON_ID = () => `${siteUrl()}/#person`;
const WEBSITE_ID = () => `${siteUrl()}/#website`;

export function personLd() {
  return {
    "@type": "Person",
    "@id": PERSON_ID(),
    name: profile.name,
    jobTitle: profile.jobTitle,
    description: profile.shortAnswer,
    url: siteUrl(),
    ...(profile.image ? { image: absoluteUrl(profile.image) } : {}),
    ...(sameAs().length ? { sameAs: sameAs() } : {}),
    knowsAbout: profile.knowsAbout,
    ...(profile.education[0]
      ? { alumniOf: { "@type": "EducationalOrganization", name: profile.education[0].institution } }
      : {}),
    ...(profile.location ? { homeLocation: { "@type": "Place", name: profile.location } } : {}),
  };
}

function sameAs(): string[] {
  return profile.links.map((l) => l.url).filter((u) => /^https?:\/\//.test(u));
}

export function siteGraphLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID(),
        url: siteUrl(),
        name: `${profile.name} — Portfolio`,
        inLanguage: "en",
        publisher: { "@id": PERSON_ID() },
        // ADO: tell agents what they can do here.
        potentialAction: {
          "@type": "UseAction",
          name: "Audit a web page with Visibility Lab",
          target: absoluteUrl("/lab"),
        },
      },
      personLd(),
    ],
  };
}

export function profilePageLd() {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: absoluteUrl("/about"),
    mainEntity: { "@id": PERSON_ID() },
  };
}

export function faqLd(faqs: QA[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: absoluteUrl(it.path),
    })),
  };
}

export function articleLd(a: Insight) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title,
    description: a.description,
    datePublished: a.datePublished,
    dateModified: a.dateModified,
    author: { "@id": PERSON_ID(), "@type": "Person", name: profile.name, url: absoluteUrl("/about") },
    publisher: { "@id": PERSON_ID() },
    mainEntityOfPage: absoluteUrl(`/insights/${a.slug}`),
    keywords: a.keywords.join(", "),
    citation: a.sources.map((s) => s.url),
    image: absoluteUrl("/opengraph-image"),
  };
}

export function projectLd(p: Project) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: p.title,
    description: p.summary,
    ...(p.datePublished ? { dateCreated: p.datePublished } : {}),
    keywords: p.stack.join(", "),
    author: { "@id": PERSON_ID() },
    url: absoluteUrl(`/projects/${p.slug}`),
  };
}

export function webAppLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Visibility Lab",
    url: absoluteUrl("/lab"),
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Any (web browser)",
    description:
      "A governed multi-agent AI auditor that scores any web page for SEO, GEO, ADO and SCO after a rulebook compliance check.",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    creator: { "@id": PERSON_ID() },
  };
}
