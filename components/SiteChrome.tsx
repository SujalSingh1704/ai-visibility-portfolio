import Link from "next/link";
import { profile } from "@/content/profile";

const NAV = [
  { href: "/projects", label: "Projects" },
  { href: "/insights", label: "Insights" },
  { href: "/architecture", label: "Architecture" },
  { href: "/governance", label: "Governance" },
  { href: "/about", label: "About" },
];

export function SiteHeader() {
  return (
    <header className="border-b border-line/70 bg-bg/85 backdrop-blur md:sticky md:top-0 md:z-20">
      <nav
        aria-label="Main"
        className="mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 px-5 py-3.5 sm:px-8 md:grid-cols-[auto_1fr_auto]"
      >
        <Link href="/" className="text-[0.95rem] font-semibold tracking-tight">
          {profile.name}
        </Link>
        <ul className="no-scrollbar col-span-2 row-start-2 -mx-1 flex gap-x-5 overflow-x-auto px-1 text-sm text-muted md:col-span-1 md:col-start-2 md:row-start-1 md:justify-end">
          {NAV.map((n) => (
            <li key={n.href} className="shrink-0">
              <Link href={n.href} className="transition-colors hover:text-fg">
                {n.label}
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/lab" className="btn btn-primary whitespace-nowrap !py-1.5 !text-[0.8125rem]">
          Open the Lab
        </Link>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-28 border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 text-sm sm:grid-cols-[1fr_auto] sm:px-8">
        <div>
          <p className="font-semibold tracking-tight">{profile.name}</p>
          <p className="mt-1 max-w-sm text-muted">
            {profile.jobTitle}. This site is checked against its own{" "}
            <Link href="/governance" className="underline decoration-subtle hover:text-fg">
              rulebook
            </Link>{" "}
            on every build.
          </p>
        </div>
        <ul className="flex flex-wrap items-start gap-x-6 gap-y-2 text-muted">
          {profile.links.map((l) => (
            <li key={l.url}>
              <a href={l.url} rel="me noopener" className="hover:text-fg">
                {l.label}
              </a>
            </li>
          ))}
          <li>
            <Link href="/lab" className="hover:text-fg">
              Visibility Lab
            </Link>
          </li>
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
          <li>
            <a href="/feed.xml" className="hover:text-fg">
              RSS
            </a>
          </li>
        </ul>
        <p className="text-xs text-muted sm:col-span-2">© {new Date().getFullYear()} {profile.name}</p>
      </div>
    </footer>
  );
}

/** Two-tone heading: the title in full ink, an optional second line in grey. */
export function TwoTone({ title, sub }: { title: string; sub?: string }) {
  return (
    <>
      {title}
      {sub ? <span className="block text-subtle">{sub}</span> : null}
    </>
  );
}

export function PageIntro({
  eyebrow,
  title,
  sub,
  children,
}: {
  eyebrow?: string;
  title: string;
  sub?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-14 grid gap-6 border-b border-line pb-12 md:grid-cols-[1.2fr_1fr] md:items-end">
      <div>
        {eyebrow ? <p className="eyebrow mb-4">{eyebrow}</p> : null}
        <h1 className="text-4xl font-normal leading-[1.08] sm:text-5xl">
          <TwoTone title={title} sub={sub} />
        </h1>
      </div>
      {children ? <div className="max-w-xl space-y-3 text-[0.95rem] leading-relaxed text-muted">{children}</div> : null}
    </div>
  );
}

/** Section header used across pages: two-tone h2 on the left, a short grey note on the right. */
export function SectionHead({ id, title, sub, note }: { id: string; title: string; sub?: string; note?: React.ReactNode }) {
  return (
    <div className="mb-8 grid gap-4 md:grid-cols-[1.2fr_1fr] md:items-end">
      <h2 id={id} className="text-[1.65rem] font-normal leading-tight sm:text-3xl">
        <TwoTone title={title} sub={sub} />
      </h2>
      {note ? <p className="max-w-xl text-sm leading-relaxed text-muted">{note}</p> : null}
    </div>
  );
}
