import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { PageIntro } from "@/components/SiteChrome";
import { projects } from "@/content/projects";
import { breadcrumbLd, projectLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const p = projects.find((x) => x.slug === slug);
  if (!p) return {};
  return pageMeta({ title: `${p.title}: Case Study`, description: p.summary, path: `/projects/${p.slug}` });
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const p = projects.find((x) => x.slug === slug);
  if (!p) notFound();
  return (
    <article>
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
        <Link href="/projects" className="hover:text-fg">
          ← All projects
        </Link>
      </nav>
      <PageIntro eyebrow="Case study" title={p.title}>
        <p>{p.summary}</p>
      </PageIntro>
      <div className="prose-site max-w-3xl">
        <h2>What problem does it solve?</h2>
        <p>{p.problem}</p>
        <h2>How was it built?</h2>
        <ul>
          {p.approach.map((a) => (
            <li key={a.slice(0, 40)}>{a}</li>
          ))}
        </ul>
        <h2>What technology does it use?</h2>
        <p>{p.stack.join(", ")}.</p>
        <h2>What was the result?</h2>
        <p>{p.result}</p>
        {p.links.length ? (
          <>
            <h2>Where can I see it?</h2>
            <ul>
              {p.links.map((l) => (
                <li key={l.url}>
                  {l.url.startsWith("/") ? <Link href={l.url}>{l.label}</Link> : <a href={l.url}>{l.label}</a>}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>
      <JsonLd data={projectLd(p)} />
      <JsonLd
        data={breadcrumbLd([
          { name: "Home", path: "/" },
          { name: "Projects", path: "/projects" },
          { name: p.title, path: `/projects/${p.slug}` },
        ])}
      />
    </article>
  );
}
