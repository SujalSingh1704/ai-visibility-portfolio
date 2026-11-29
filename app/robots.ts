import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

/**
 * GEO: AI search crawlers are explicitly welcome (rule SITE-10).
 * ADO: user-triggered agents (ChatGPT-User, Claude-User, Perplexity-User) may open pages for a person.
 * API routes are not for crawling.
 */
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: "/api/" },
      { userAgent: AI_CRAWLERS, allow: "/", disallow: "/api/" },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: absoluteUrl("/"),
  };
}
