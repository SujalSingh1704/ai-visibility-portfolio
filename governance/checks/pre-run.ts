import type { KV } from "../../lib/kv";
import { assertPublicUrl, SsrfError, type LookupFn } from "../../tools/net";
import { robotsAllows, type RobotsInfo } from "../../tools/fetcher";
import type { CheckRegistry } from "../types";

export interface PreRunContext {
  rawUrl: string;
  url: URL | null;
  consent: boolean;
  ipHash: string;
  now: Date;
  kv: KV;
  lookup?: LookupFn;
  /** Loads robots.txt for the target origin (SSRF-safe). */
  loadRobots: (origin: string) => Promise<RobotsInfo>;
  /** Mutable run state that later stages read. */
  state: { mode: "ai" | "heuristic"; robots?: RobotsInfo; modeReason?: string };
}

const day = (d: Date) => d.toISOString().slice(0, 10);
const hour = (d: Date) => d.toISOString().slice(0, 13);

export const preRunChecks: CheckRegistry<PreRunContext> = {
  url_scheme(ctx, p) {
    const allowed = (p.allowed as string[] | undefined) ?? ["https", "http"];
    const max = Number(p.max_length ?? 2048);
    if (ctx.rawUrl.length > max) return { passed: false, message: `URL is longer than ${max} characters` };
    let url: URL;
    try {
      url = new URL(ctx.rawUrl);
    } catch {
      return { passed: false, message: "Not a valid absolute URL (include https://)" };
    }
    const scheme = url.protocol.replace(":", "");
    if (!allowed.includes(scheme)) return { passed: false, message: `Scheme "${scheme}" is not allowed` };
    ctx.url = url;
    return { passed: true, message: `${scheme}:// URL accepted` };
  },

  async public_ip_only(ctx, p) {
    if (!ctx.url) return { passed: false, message: "No valid URL to check" };
    try {
      await assertPublicUrl(ctx.url, { allowedPorts: p.allowed_ports as number[] | undefined, lookup: ctx.lookup });
      return { passed: true, message: `${ctx.url.hostname} resolves only to public addresses` };
    } catch (e) {
      return { passed: false, message: e instanceof SsrfError ? e.message : "Address check failed" };
    }
  },

  consent_given(ctx) {
    return ctx.consent
      ? { passed: true, message: "Visitor confirmed permission and AI processing" }
      : { passed: false, message: "Tick the consent box to confirm you may audit this URL" };
  },

  domain_not_blocked(ctx, p) {
    if (!ctx.url) return { passed: false, message: "No valid URL to check" };
    const host = ctx.url.hostname.toLowerCase();
    const blocked = ((p.domains as string[] | undefined) ?? []).map((d) => d.toLowerCase());
    const hit = blocked.find((d) => host === d || host.endsWith(`.${d}`));
    return hit ? { passed: false, message: `${hit} has opted out of auditing` } : { passed: true, message: "Domain not on blocklist" };
  },

  async rate_limit(ctx, p) {
    const perIp = Number(p.per_ip_per_hour ?? 5);
    const perDay = Number(p.global_per_day ?? 60);
    const ipCount = await ctx.kv.incr(`rl:ip:${ctx.ipHash}:${hour(ctx.now)}`, 3600);
    if (ipCount > perIp) return { passed: false, message: `Limit of ${perIp} audits per hour reached — try again later` };
    const dayCount = await ctx.kv.incr(`rl:global:${day(ctx.now)}`, 86400);
    if (dayCount > perDay) return { passed: false, message: `Site-wide daily limit of ${perDay} audits reached` };
    return { passed: true, message: `${ipCount}/${perIp} this hour, ${dayCount}/${perDay} today` };
  },

  async robots_allows(ctx, p) {
    if (!ctx.url) return { passed: false, message: "No valid URL to check" };
    const ua = String(p.user_agent ?? "VisibilityLabBot");
    const robots = await ctx.loadRobots(ctx.url.origin);
    ctx.state.robots = robots;
    if (robots.status === "unreachable") {
      return { passed: false, message: "robots.txt could not be read (server error/timeout) — not crawling, per RFC 9309" };
    }
    const path = ctx.url.pathname + ctx.url.search;
    return robotsAllows(robots, ua, path)
      ? { passed: true, message: robots.found ? `robots.txt allows ${ua} on ${path}` : "No robots.txt — crawling allowed" }
      : { passed: false, message: `robots.txt disallows ${ua} on ${path}` };
  },

  async daily_budget(ctx, p) {
    const cap = Number(p.usd ?? 0.5);
    const spent = await ctx.kv.getFloat(`spend:${day(ctx.now)}`);
    if (ctx.state.mode === "heuristic") {
      return { passed: true, message: `AI not used for this run (${ctx.state.modeReason ?? "heuristic mode"})` };
    }
    if (spent >= cap) {
      ctx.state.mode = "heuristic";
      ctx.state.modeReason = "daily AI budget reached";
      return { passed: false, message: `Daily AI budget $${cap.toFixed(2)} reached — running deterministic checks only` };
    }
    return { passed: true, message: `$${spent.toFixed(4)} of $${cap.toFixed(2)} used today` };
  },
};
