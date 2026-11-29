import { JsonLd } from "@/components/JsonLd";
import { PageIntro } from "@/components/SiteChrome";
import { profile } from "@/content/profile";
import { breadcrumbLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta({
  title: "Contact Me About Roles and Projects",
  description: `How to contact ${profile.name} about data engineering, analytics or AI roles, projects and collaborations.`,
  path: "/contact",
});

export default function ContactPage() {
  return (
    <>
      <PageIntro eyebrow="Contact" title="Get in touch">
        <p>
          I am open to roles and collaborations in data engineering, analytics and AI. The quickest way to reach me
          is below.
        </p>
      </PageIntro>
      <ul className="grid max-w-xl gap-3">
        {profile.email ? (
          <li>
            <a href={`mailto:${profile.email}`} className="block rounded-xl border border-line bg-card p-5 hover:bg-soft">
              <span className="font-semibold">Email</span>
              <span className="mt-1 block text-muted">{profile.email}</span>
            </a>
          </li>
        ) : null}
        {profile.links.map((l) => (
          <li key={l.url}>
            <a href={l.url} rel="me noopener" className="block rounded-xl border border-line bg-card p-5 hover:bg-soft">
              <span className="font-semibold">{l.label}</span>
              <span className="mt-1 block break-all text-muted">{l.url}</span>
            </a>
          </li>
        ))}
      </ul>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Contact", path: "/contact" }])} />
    </>
  );
}
