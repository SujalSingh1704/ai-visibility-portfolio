/**
 * Run the site rules against any deployed copy of this site:
 *   npm run governance:site -- https://your-site.vercel.app
 */
import { siteChecks } from "../governance/checks";
import { evaluate } from "../governance/engine";
import { loadRulebook } from "../governance/loader";
import { crawlSite } from "./lib/crawl";
import { color, printVerdict } from "./lib/print";

async function main() {
  const base = process.argv[2];
  if (!base || !/^https?:\/\//.test(base)) {
    console.error("Usage: npm run governance:site -- https://your-site.example");
    process.exit(2);
  }
  const loaded = loadRulebook();
  if (!loaded.ok) {
    console.error(color.red("✕ Rulebook invalid — failing closed"));
    process.exit(1);
  }
  const ctx = await crawlSite(base);
  console.log(color.dim(`Crawled ${ctx.pages.length} pages from ${base}`));
  const verdict = await evaluate("site", loaded.rulebook.site_rules, siteChecks, ctx);
  printVerdict("Site rules", verdict);
  process.exit(verdict.passed ? 0 : 1);
}

void main();
