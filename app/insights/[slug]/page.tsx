import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { getInsight, insights } from "@/content/insights";
import { profile } from "@/content/profile";
import { articleLd, breadcrumbLd, faqLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";

export const dynamicParams = false;

export function generateStaticParams() {
  return insights.map((a) => ({ slug: a.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const a = getInsight(slug);
  if (!a) return {};
  return pageMeta({
    title: a.title,
    absoluteTitle: true,
    description: a.description,
    path: `/insights/${a.slug}`,
    type: "article",
    publishedTime: a.datePublished,
    modifiedTime: a.dateModified,
  });
}

export default async function InsightPage({ params }: Props) {
  const { slug } = await params;
  const a = getInsight(slug);
  if (!a) notFound();
  return (
    <article className="max-w-3xl">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
        <Link href="/insights" className="hover:text-fg">
          ← All insights
        </Link>
      </nav>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{a.title}</h1>
      <p className="mt-3 text-sm text-muted">
        By{" "}
        <Link href="/about" className="underline">
          {profile.name}
        </Link>{" "}
        · Published <time dateTime={a.datePublished}>{a.datePublished}</time> · Updated{" "}
        <time dateTime={a.dateModified}>{a.dateModified}</time>
      </p>

      <aside className="mt-8 rounded-xl border border-line bg-soft p-5" aria-label="Summary">
        <p className="text-sm font-semibold uppercase tracking-wider text-accent">TL;DR</p>
        <p className="mt-2 leading-relaxed">{a.tldr}</p>
      </aside>

      <div className="prose-site">
        {a.sections.map((s) => (
          <section key={s.question}>
            <h2>{s.question}</h2>
            <p className="font-medium">{s.answer}</p>
            {s.body.map((b) => (
              <p key={b.slice(0, 40)}>{b}</p>
            ))}
            {s.list ? (
              <ul>
                {s.list.map((li) => (
                  <li key={li.slice(0, 40)}>{li}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}

        <h2>Frequently asked questions</h2>
        {a.faqs.map((f) => (
          <div key={f.q}>
            <h3 className="mt-5 font-semibold">{f.q}</h3>
            <p className="!mt-1">{f.a}</p>
          </div>
        ))}

        <h2>Sources</h2>
        <ol className="mt-3 list-decimal space-y-1 pl-5">
          {a.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} rel="noopener">
                {s.label}
              </a>
            </li>
          ))}
        </ol>
      </div>
      <JsonLd data={articleLd(a)} />
      <JsonLd data={faqLd(a.faqs)} />
      <JsonLd
        data={breadcrumbLd([
          { name: "Home", path: "/" },
          { name: "Insights", path: "/insights" },
          { name: a.title, path: `/insights/${a.slug}` },
        ])}
      />
    </article>
  );
}
