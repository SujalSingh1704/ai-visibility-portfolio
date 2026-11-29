/**
 * BUILD GATE 2 — runs after `next build`.
 * Starts the production server, crawls every page, and enforces the site rules.
 * Any blocking failure exits non-zero, so Vercel (or CI) never deploys a non-compliant site.
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { createRequire } from "node:module";
import net from "node:net";
import { siteChecks } from "../governance/checks";
import { evaluate } from "../governance/engine";
import { loadRulebook } from "../governance/loader";
import { crawlSite } from "./lib/crawl";
import { color, printVerdict } from "./lib/print";

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address() as net.AddressInfo;
      srv.close(() => resolve(port));
    });
    srv.on("error", reject);
  });
}

async function waitFor(url: string, ms: number): Promise<void> {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    try {
      const r = await fetch(url);
      if (r.status < 500) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Server did not start within ${ms / 1000}s`);
}

function stop(child: ChildProcess) {
  if (!child.pid) return;
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  else child.kill("SIGTERM");
}

async function main() {
  console.log(color.bold("\n▶ Governance post-build: crawling the built site against site rules"));
  const loaded = loadRulebook();
  if (!loaded.ok) {
    console.error(color.red("✕ Rulebook invalid — failing closed"));
    process.exit(1);
  }

  const port = await freePort();
  const nextBin = createRequire(import.meta.url).resolve("next/dist/bin/next");
  const child = spawn(process.execPath, [nextBin, "start", "-p", String(port), "-H", "127.0.0.1"], {
    env: { ...process.env, NODE_ENV: "production" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let serverLog = "";
  child.stdout?.on("data", (d) => (serverLog += d));
  child.stderr?.on("data", (d) => (serverLog += d));

  let exitCode = 1;
  try {
    const base = `http://127.0.0.1:${port}`;
    await waitFor(`${base}/robots.txt`, 60_000);
    const ctx = await crawlSite(base);
    console.log(color.dim(`  Crawled ${ctx.pages.length} pages · sitemap lists ${ctx.sitemapPaths.length} URLs`));
    const verdict = await evaluate("site", loaded.rulebook.site_rules, siteChecks, ctx);
    printVerdict("Site rules", verdict);
    exitCode = verdict.passed ? 0 : 1;
    console.log(verdict.passed ? color.green("\n✓ Site complies with the rulebook — OK to deploy\n") : color.red("\n✕ Site breaks blocking rules — deployment stopped\n"));
  } catch (e) {
    console.error(color.red(`✕ Post-build check crashed — failing closed: ${(e as Error).message}`));
    if (serverLog) console.error(color.dim(serverLog.slice(-2000)));
  } finally {
    stop(child);
  }
  process.exit(exitCode);
}

void main();
