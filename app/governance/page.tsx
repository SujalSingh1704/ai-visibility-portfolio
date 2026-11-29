import Link from "next/link";
import { GovernanceLive } from "@/components/GovernanceLive";
import { JsonLd } from "@/components/JsonLd";
import { PageIntro } from "@/components/SiteChrome";
import { MANDATORY } from "@/governance/checks";
import { loadRulebook, stageRules } from "@/governance/loader";
import type { Rule } from "@/governance/schema";
import type { Stage } from "@/governance/types";
import { breadcrumbLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";

// Read the rulebook on every request, so this page always shows the rules actually in force.
export const dynamic = "force-dynamic";

export const metadata = pageMeta({
  title: "Governance Rulebook and Compliance Status",
  description:
    "The rulebook that governs Visibility Lab and this website: every rule, when it is enforced, its approval status and recent audit outcomes.",
  path: "/governance",
});

const STAGES: { stage: Stage; title: string; when: string }[] = [
  { stage: "pre_run", title: "Pre-run rules", when: "Checked before any page is fetched or any AI model is called." },
  { stage: "agent", title: "Agent rules", when: "Checked before each individual AI agent is allowed to run." },
  { stage: "output", title: "Output rules", when: "Checked on the finished report before anyone sees it; one repair pass, then fail-closed." },
  { stage: "site", title: "Site rules", when: "Checked at build time by crawling the generated site — a failure stops the deploy." },
  { stage: "content", title: "Content rules", when: "Checked on the source content before the site is compiled." },
];

export default function GovernancePage() {
  const loaded = loadRulebook();
  const mandatory = new Set(MANDATORY.map((m) => `${m.stage}:${m.check}`));

  return (
    <>
      <PageIntro eyebrow="Governance" title="Rulebook and compliance">
        <p>
          One machine-readable rulebook governs both this website and the{" "}
          <Link href="/lab" className="underline">
            Visibility Lab
          </Link>{" "}
          agents. It is read and validated before every audit and every build. If it is invalid, unapproved by a human
          owner, or overdue for review, the system refuses to run.
        </p>
      </PageIntro>

      {loaded.ok ? (
        <section aria-labelledby="meta" className="grid gap-3 sm:grid-cols-4">
          <h2 id="meta" className="sr-only">
            Rulebook metadata
          </h2>
          {[
            ["Version", `v${loaded.rulebook.meta.version}`],
            ["Owner", loaded.rulebook.meta.owner],
            [
              "Approval",
              loaded.status.approved
                ? `Approved by ${loaded.status.approvedBy} on ${loaded.status.approvedOn}`
                : "Draft — awaiting owner approval",
            ],
            ["SHA-256", `${loaded.sha256.slice(0, 16)}…`],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-line bg-card p-4 text-sm">
              <p className="text-muted">{k}</p>
              <p className="mt-1 break-words font-semibold">{v}</p>
            </div>
          ))}
        </section>
      ) : (
        <div role="alert" className="rounded-xl border border-bad p-4 text-sm">
          <p className="font-semibold text-bad">Rulebook invalid — all audits are refused</p>
          <ul className="mt-2 list-disc pl-5">
            {loaded.errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <section aria-labelledby="live" className="mt-12">
        <h2 id="live" className="text-2xl font-semibold tracking-tight">
          What is the live status?
        </h2>
        <p className="mt-2 max-w-3xl text-muted">
          Read from the server at request time. Hostnames only — full URLs, page content and visitor IPs are never shown.
        </p>
        <div className="mt-4">
          <GovernanceLive />
        </div>
      </section>

      <section aria-labelledby="site" className="mt-12">
        <h2 id="site" className="text-2xl font-semibold tracking-tight">
          Is this website compliant?
        </h2>
        <p className="mt-2 max-w-3xl text-muted">
          Yes — by construction. The build runs the content rules, compiles the site, then starts it and crawls every
          page against the site rules. Any blocking failure stops the deployment, so a live page is a page that passed.
        </p>
      </section>

      {loaded.ok ? (
        <section aria-labelledby="rules" className="mt-12">
          <h2 id="rules" className="text-2xl font-semibold tracking-tight">
            Which rules are enforced, and when?
          </h2>
          <p className="mt-2 max-w-3xl text-muted">
            <span className="font-semibold">Core</span> rules are invariants the rulebook cannot remove or downgrade.{" "}
            <span className="font-semibold">Block</span> stops the run; <span className="font-semibold">warn</span> is
            recorded and shown.
          </p>
          {STAGES.map(({ stage, title, when }) => {
            const rules: Rule[] = stageRules(loaded.rulebook)[stage];
            return (
              <div key={stage} className="mt-8">
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="text-sm text-muted">{when}</p>
                <div className="mt-3 overflow-x-auto rounded-xl border border-line">
                  <table className="w-full text-left text-sm">
                    <caption className="sr-only">{title}</caption>
                    <thead className="bg-soft text-xs uppercase tracking-wider text-muted">
                      <tr>
                        <th className="px-3 py-2">ID</th>
                        <th className="px-3 py-2">Rule</th>
                        <th className="px-3 py-2">Why</th>
                        <th className="px-3 py-2">Severity</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rules.map((r) => (
                        <tr key={r.id} className="border-t border-line align-top">
                          <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">{r.id}</td>
                          <td className="px-3 py-2">
                            {r.title}
                            {mandatory.has(`${stage}:${r.check}`) ? (
                              <span className="ml-2 rounded bg-soft px-1.5 py-0.5 text-xs font-semibold">core</span>
                            ) : null}
                          </td>
                          <td className="px-3 py-2 text-muted">{r.why}</td>
                          <td className={`px-3 py-2 ${r.severity === "block" ? "text-bad" : "text-warn"}`}>{r.severity}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </section>
      ) : null}

      <section aria-labelledby="change" className="prose-site mt-12 max-w-3xl">
        <h2 id="change">How is the rulebook changed?</h2>
        <p>
          Edit <code>governance/rulebook.yaml</code>, bump its version, and have the owner set the approval fields. Until
          then the system treats it as a draft and refuses to audit. Every audit records the rulebook version and its
          SHA-256 hash, so anyone can verify which rules a given run was held to.
        </p>
      </section>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Governance", path: "/governance" }])} />
    </>
  );
}
