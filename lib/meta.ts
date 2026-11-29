import type { Metadata } from "next";
import { profile } from "../content/profile";

const MAX_TITLE = 60;

/**
 * Per-page metadata with canonical + Open Graph, so nothing is inherited by accident.
 * Appends " | <name>" only when the result still fits SITE-01 (≤ 60 characters).
 */
export function pageMeta(opts: {
  title: string;
  description: string;
  path: string;
  absoluteTitle?: boolean;
  type?: "website" | "article" | "profile";
  publishedTime?: string;
  modifiedTime?: string;
}): Metadata {
  const withName = `${opts.title} | ${profile.name}`;
  const fullTitle = !opts.absoluteTitle && withName.length <= MAX_TITLE ? withName : opts.title;
  return {
    title: { absolute: fullTitle },
    description: opts.description,
    // ADO: every page advertises the machine-readable feed, not only the home page.
    alternates: { canonical: opts.path, types: { "application/rss+xml": "/feed.xml" } },
    openGraph: {
      title: fullTitle,
      description: opts.description,
      url: opts.path,
      siteName: `${profile.name} — Portfolio`,
      locale: "en_US",
      type: opts.type ?? "website",
      ...(opts.publishedTime ? { publishedTime: opts.publishedTime } : {}),
      ...(opts.modifiedTime ? { modifiedTime: opts.modifiedTime } : {}),
    },
    twitter: { card: "summary_large_image", title: fullTitle, description: opts.description },
  };
}
