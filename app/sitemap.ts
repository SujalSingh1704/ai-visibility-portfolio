import type { MetadataRoute } from "next";
import { insights } from "@/content/insights";
import { projects } from "@/content/projects";
import { absoluteUrl } from "@/lib/site";

const BUILD_DATE = new Date().toISOString().slice(0, 10);

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = ["/", "/about", "/projects", "/insights", "/lab", "/architecture", "/governance", "/contact"].map(
    (path) => ({
      url: absoluteUrl(path),
      lastModified: BUILD_DATE,
      changeFrequency: "monthly" as const,
      priority: path === "/" ? 1 : 0.7,
    }),
  );
  return [
    ...staticRoutes,
    ...projects.map((p) => ({ url: absoluteUrl(`/projects/${p.slug}`), lastModified: p.datePublished ?? BUILD_DATE, priority: 0.8 })),
    ...insights.map((a) => ({ url: absoluteUrl(`/insights/${a.slug}`), lastModified: a.dateModified, priority: 0.8 })),
  ];
}
