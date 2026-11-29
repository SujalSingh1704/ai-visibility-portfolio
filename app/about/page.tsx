import { JsonLd } from "@/components/JsonLd";
import { PageIntro } from "@/components/SiteChrome";
import { profile } from "@/content/profile";
import { breadcrumbLd, profilePageLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta({
  title: "About Me: Skills, Education & Experience",
  description: `About ${profile.name}, ${profile.jobTitle}: skills, education, internships, certifications and published research.`,
  path: "/about",
  type: "profile",
});

export default function AboutPage() {
  return (
    <article>
      <PageIntro eyebrow="About" title={`About ${profile.name}`}>
        <p>{profile.shortAnswer}</p>
      </PageIntro>

      <div className="prose-site max-w-3xl">
        <h2>Who am I?</h2>
        {profile.bio.map((p) => (
          <p key={p.slice(0, 32)}>{p}</p>
        ))}

        {profile.experience.length > 0 ? (
          <>
            <h2>Where have I worked?</h2>
            {profile.experience.map((x) => (
              <section key={x.role + x.org} className="mt-5">
                <h3 className="font-semibold">
                  {x.role}, {x.org}
                </h3>
                <p className="!mt-1 text-sm text-muted">
                  {[x.location, x.dates].filter(Boolean).join(" · ")}
                </p>
                <ul>
                  {x.highlights.map((h) => (
                    <li key={h.slice(0, 40)}>{h}</li>
                  ))}
                </ul>
              </section>
            ))}
          </>
        ) : null}

        <h2>What are my skills?</h2>
        <ul>
          {profile.skills.map((s) => (
            <li key={s.group}>
              <strong>{s.group}:</strong> {s.items.join(", ")}
            </li>
          ))}
        </ul>

        <h2>Where did I study?</h2>
        <ul>
          {profile.education.map((e) => (
            <li key={e.degree}>
              {e.degree}, {e.institution}
              {e.location ? `, ${e.location}` : ""} ({e.years}){e.grade ? ` — ${e.grade}` : ""}
            </li>
          ))}
        </ul>

        {profile.publications.length > 0 ? (
          <>
            <h2>What research have I published?</h2>
            <ul>
              {profile.publications.map((p) => (
                <li key={p.title}>
                  <cite>{p.title}</cite> — {p.publisher}
                </li>
              ))}
            </ul>
          </>
        ) : null}

        {profile.certifications.length > 0 ? (
          <>
            <h2>Which certifications do I hold?</h2>
            <ul>
              {profile.certifications.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </>
        ) : null}

        {profile.links.length > 0 ? (
          <>
            <h2>Where can you find me online?</h2>
            <ul>
              {profile.links.map((l) => (
                <li key={l.url}>
                  <a href={l.url} rel="me noopener">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>
      <JsonLd data={profilePageLd()} />
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "About", path: "/about" }])} />
    </article>
  );
}
