import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { PageIntro } from "@/components/SiteChrome";
import { projects } from "@/content/projects";
import { breadcrumbLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta({
  title: "Projects in Data Engineering and AI",
  description:
    "Case studies in data engineering, machine learning and AI agents — the problem, the approach, the tech stack and the result of each project.",
  path: "/projects",
});

export default function ProjectsPage() {
  return (
    <>
      <PageIntro eyebrow="Projects" title="Projects and case studies">
        <p>Each case study explains the problem, how I approached it, the technology used and what came out of it.</p>
      </PageIntro>
      <ul className="grid gap-4">
        {projects.map((p) => (
          <li key={p.slug} className="rounded-2xl bg-soft p-6">
            <h2 className="text-xl font-medium">
              <Link href={`/projects/${p.slug}`} className="hover:underline">
                {p.title}
              </Link>
            </h2>
            <p className="mt-2 text-muted">{p.summary}</p>
            <p className="mt-3 text-sm text-muted">{p.stack.join(" · ")}</p>
          </li>
        ))}
      </ul>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Projects", path: "/projects" }])} />
    </>
  );
}
