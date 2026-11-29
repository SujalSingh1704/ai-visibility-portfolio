import type { Insight, Profile, Project } from "../../content/types";
import type { CheckRegistry } from "../types";

export interface ContentCheckContext {
  profile: Profile;
  projects: Project[];
  insights: Insight[];
}

const wc = (s: string) => s.split(/\s+/).filter(Boolean).length;
const PLACEHOLDER = /(your name|replace with|todo|lorem ipsum|example\.com|your-)/i;

export const contentChecks: CheckRegistry<ContentCheckContext> = {
  articles_have_sources(ctx, p) {
    const min = Number(p.min ?? 2);
    const bad = ctx.insights.filter((i) => i.sources.length < min).map((i) => i.slug);
    return bad.length
      ? { passed: false, message: `Fewer than ${min} sources: ${bad.join(", ")}`, offending: bad }
      : { passed: true, message: `All ${ctx.insights.length} articles cite ≥ ${min} sources` };
  },
  articles_answer_first(ctx, p) {
    const min = Number(p.min_words ?? 30);
    const max = Number(p.max_words ?? 90);
    const bad: string[] = [];
    for (const i of ctx.insights) {
      i.sections.forEach((s, n) => {
        const w = wc(s.answer);
        if (w < min || w > max) bad.push(`${i.slug}#${n + 1} (${w} words)`);
      });
    }
    return bad.length
      ? { passed: false, message: `Answers outside ${min}–${max} words: ${bad.join(", ")}`, offending: bad }
      : { passed: true, message: `Every section opens with a ${min}–${max}-word answer` };
  },
  articles_have_faq(ctx, p) {
    const min = Number(p.min ?? 3);
    const bad = ctx.insights.filter((i) => i.faqs.length < min).map((i) => i.slug);
    return bad.length
      ? { passed: false, message: `Fewer than ${min} FAQs: ${bad.join(", ")}`, offending: bad }
      : { passed: true, message: `All articles have ≥ ${min} FAQs` };
  },
  content_descriptions(ctx, p) {
    const min = Number(p.min ?? 70);
    const max = Number(p.max ?? 160);
    const items = [
      ...ctx.insights.map((i) => ({ id: `insight:${i.slug}`, d: i.description })),
      ...ctx.projects.map((x) => ({ id: `project:${x.slug}`, d: x.summary })),
    ];
    const bad = items.filter((x) => x.d.length < min || x.d.length > max).map((x) => `${x.id} (${x.d.length})`);
    return bad.length
      ? { passed: false, message: `Descriptions outside ${min}–${max} chars: ${bad.join(", ")}`, offending: bad }
      : { passed: true, message: `All ${items.length} descriptions are ${min}–${max} characters` };
  },
  profile_complete(ctx) {
    const json = JSON.stringify(ctx.profile);
    const m = json.match(PLACEHOLDER);
    return m
      ? { passed: false, message: `content/profile.ts still contains placeholder text ("${m[0]}") — fill in your details` }
      : { passed: true, message: "Profile filled in" };
  },
};
