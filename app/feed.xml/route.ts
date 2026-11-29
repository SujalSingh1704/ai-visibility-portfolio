import { insights } from "@/content/insights";
import { profile } from "@/content/profile";
import { absoluteUrl } from "@/lib/site";

export const dynamic = "force-static";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function GET() {
  const items = insights
    .map(
      (a) => `    <item>
      <title>${esc(a.title)}</title>
      <link>${absoluteUrl(`/insights/${a.slug}`)}</link>
      <guid>${absoluteUrl(`/insights/${a.slug}`)}</guid>
      <pubDate>${new Date(a.datePublished).toUTCString()}</pubDate>
      <description>${esc(a.description)}</description>
    </item>`,
    )
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${esc(profile.name)} — Insights</title>
    <link>${absoluteUrl("/insights")}</link>
    <description>${esc(`Articles on SEO, GEO, AEO, SXO and governed AI agents by ${profile.name}.`)}</description>
    <language>en</language>
${items}
  </channel>
</rss>`;
  return new Response(xml, { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
}
