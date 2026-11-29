import Link from "next/link";
import { profile } from "@/content/profile";

const NAV = [
  { href: "/projects", label: "Projects" },
  { href: "/insights", label: "Insights" },
  { href: "/lab", label: "Lab" },
  { href: "/architecture", label: "Architecture" },
  { href: "/governance", label: "Governance" },
  { href: "/about", label: "About" },
];

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4">
        <Link href="/" className="font-semibold tracking-tight">
          {profile.name}
        </Link>
        <nav aria-label="Main">
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="hover:text-fg">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-8 text-sm text-muted sm:flex-row sm:justify-between">
        <p>
          © {new Date().getFullYear()} {profile.name}. Built with Next.js; audited by its own{" "}
          <Link href="/governance" className="underline">
            rulebook
          </Link>
          .
        </p>
        <ul className="flex flex-wrap gap-4">
          {profile.links.map((l) => (
            <li key={l.url}>
              <a href={l.url} rel="me noopener" className="hover:text-fg">
                {l.label}
              </a>
            </li>
          ))}
          <li>
            <Link href="/contact" className="hover:text-fg">
              Contact
            </Link>
          </li>
          <li>
            <a href="/llms.txt" className="hover:text-fg">
              llms.txt
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}

export function PageIntro({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-10">
      {eyebrow ? <div className="mb-2 text-sm font-medium uppercase tracking-wider text-accent">{eyebrow}</div> : null}
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      {children ? <div className="mt-4 max-w-3xl text-lg leading-relaxed text-muted">{children}</div> : null}
    </div>
  );
}
