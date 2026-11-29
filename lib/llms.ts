import { insights } from "../content/insights";
import { profile } from "../content/profile";
import { projects } from "../content/projects";
import { absoluteUrl } from "./site";

/** /llms.txt — a curated Markdown map of the site for language models (llmstxt.org). */
export function llmsTxt(): string {
  return [
    `# ${profile.name} — ${profile.jobTitle}`,
    "",
    `> ${profile.shortAnswer}`,
    "",
    "This site is a personal portfolio and hosts Visibility Lab, a governed multi-agent AI auditor for SEO, GEO, AEO and SXO (in the assignment brief, ADO is covered by AEO and SCO by SXO). Full text of all articles: " +
      absoluteUrl("/llms-full.txt"),
    "",
    "## Main pages",
    `- [About ${profile.name}](${absoluteUrl("/about")}): background, skills, education and links`,
    `- [Visibility Lab](${absoluteUrl("/lab")}): audit any page with governed AI agents`,
    `- [Architecture](${absoluteUrl("/architecture")}): how the multi-agent system works`,
    `- [Governance](${absoluteUrl("/governance")}): the rulebook and live compliance status`,
    `- [Contact](${absoluteUrl("/contact")}): how to get in touch`,
    "",
    "## Projects",
    ...projects.map((p) => `- [${p.title}](${absoluteUrl(`/projects/${p.slug}`)}): ${p.summary}`),
    "",
    "## Insights",
    ...insights.map((a) => `- [${a.title}](${absoluteUrl(`/insights/${a.slug}`)}): ${a.description}`),
    "",
    "## Optional",
    ...profile.links.map((l) => `- [${l.label}](${l.url})`),
    "",
  ].join("\n");
}

/** /llms-full.txt — the complete text of every article in Markdown. */
export function llmsFullTxt(): string {
  const parts = [`# ${profile.name} — full content`, "", profile.shortAnswer, ""];
  for (const a of insights) {
    parts.push(`## ${a.title}`, "", `URL: ${absoluteUrl(`/insights/${a.slug}`)}  `, `Updated: ${a.dateModified}`, "", `**TL;DR:** ${a.tldr}`, "");
    for (const s of a.sections) {
      parts.push(`### ${s.question}`, "", s.answer, "", ...s.body.flatMap((b) => [b, ""]));
      if (s.list) parts.push(...s.list.map((li) => `- ${li}`), "");
    }
    parts.push("### FAQ", "", ...a.faqs.flatMap((f) => [`**${f.q}** ${f.a}`, ""]));
    parts.push("### Sources", "", ...a.sources.map((s) => `- [${s.label}](${s.url})`), "");
  }
  for (const p of projects) {
    parts.push(`## Project: ${p.title}`, "", p.summary, "", p.problem, "", ...p.approach.map((x) => `- ${x}`), "", `Result: ${p.result}`, "");
  }
  return parts.join("\n");
}
