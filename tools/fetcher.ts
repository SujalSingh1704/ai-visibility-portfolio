import http from "node:http";
import https from "node:https";
import zlib from "node:zlib";
import type { Readable } from "node:stream";
import { assertPublicUrl, guardedLookup, SsrfError, type LookupFn } from "./net";
import { aiBotAccess, isAllowed, parseRobots, type ParsedRobots } from "./robots";

export const BOT_NAME = "VisibilityLabBot";

export function botUserAgent(siteUrl: string): string {
  return `Mozilla/5.0 (compatible; ${BOT_NAME}/1.0; +${siteUrl}/lab#bot)`;
}

export interface FetchResult {
  requestedUrl: string;
  finalUrl: string;
  status: number;
  headers: Record<string, string>;
  body: string;
  bytes: number;
  truncated: boolean;
  ms: number;
  redirects: string[];
}

export interface FetchOptions {
  userAgent: string;
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
  accept?: string;
  allowedPorts?: number[];
  lookup?: LookupFn;
}

/** Anything that can fetch a URL safely. Tests inject a fake. */
export type Fetcher = (url: string, opts: FetchOptions) => Promise<FetchResult>;

function decode(res: http.IncomingMessage): Readable {
  const enc = String(res.headers["content-encoding"] ?? "").toLowerCase();
  if (enc === "gzip" || enc === "x-gzip") return res.pipe(zlib.createGunzip());
  if (enc === "deflate") return res.pipe(zlib.createInflate());
  if (enc === "br") return res.pipe(zlib.createBrotliDecompress());
  return res;
}

function requestOnce(
  url: URL,
  opts: Required<Pick<FetchOptions, "userAgent" | "timeoutMs" | "maxBytes" | "accept">>,
): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer; truncated: boolean }> {
  return new Promise((resolve, reject) => {
    const mod = url.protocol === "https:" ? https : http;
    const req = mod.request(
      url,
      {
        method: "GET",
        lookup: guardedLookup as unknown as http.RequestOptions["lookup"],
        headers: {
          "user-agent": opts.userAgent,
          accept: opts.accept,
          "accept-encoding": "gzip, deflate, br",
          "accept-language": "en;q=0.9, *;q=0.5",
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400) {
          res.resume();
          resolve({ status, headers: res.headers, body: Buffer.alloc(0), truncated: false });
          return;
        }
        const chunks: Buffer[] = [];
        let size = 0;
        let truncated = false;
        let stream: Readable;
        try {
          stream = decode(res);
        } catch (e) {
          reject(e);
          return;
        }
        stream.on("data", (chunk: Buffer) => {
          if (truncated) return;
          size += chunk.length;
          if (size > opts.maxBytes) {
            truncated = true;
            chunks.push(chunk.subarray(0, chunk.length - (size - opts.maxBytes)));
            res.destroy();
            resolve({ status, headers: res.headers, body: Buffer.concat(chunks), truncated });
            return;
          }
          chunks.push(chunk);
        });
        stream.on("end", () => resolve({ status, headers: res.headers, body: Buffer.concat(chunks), truncated }));
        stream.on("error", (e) => (truncated ? undefined : reject(e)));
      },
    );
    // Idle timeout per socket AND a hard wall-clock cap (stops slow-drip responses).
    req.setTimeout(opts.timeoutMs, () => req.destroy(new Error(`Timed out after ${opts.timeoutMs} ms`)));
    const hard = setTimeout(() => req.destroy(new Error(`Timed out after ${opts.timeoutMs} ms`)), opts.timeoutMs);
    req.on("close", () => clearTimeout(hard));
    req.on("error", (e) => {
      clearTimeout(hard);
      reject(e);
    });
    req.end();
  });
}

/**
 * SSRF-safe GET: validates the URL and every redirect hop, re-checks the IP at
 * connect time, caps size and time, and decompresses gzip/deflate/br.
 */
export const safeFetch: Fetcher = async (input, options) => {
  const opts = {
    userAgent: options.userAgent,
    timeoutMs: options.timeoutMs ?? 10_000,
    maxBytes: options.maxBytes ?? 2_000_000,
    accept: options.accept ?? "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
  };
  const maxRedirects = options.maxRedirects ?? 3;
  const started = Date.now();
  const redirects: string[] = [];
  let url = await assertPublicUrl(input, { allowedPorts: options.allowedPorts, lookup: options.lookup });

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const res = await requestOnce(url, opts);
    if (res.status >= 300 && res.status < 400 && res.headers.location) {
      if (hop === maxRedirects) throw new Error(`Too many redirects (>${maxRedirects})`);
      const next = new URL(String(res.headers.location), url);
      url = await assertPublicUrl(next, { allowedPorts: options.allowedPorts, lookup: options.lookup });
      redirects.push(url.toString());
      continue;
    }
    const headers: Record<string, string> = {};
    for (const [k, v] of Object.entries(res.headers)) {
      if (v !== undefined) headers[k] = Array.isArray(v) ? v.join(", ") : String(v);
    }
    return {
      requestedUrl: String(input),
      finalUrl: url.toString(),
      status: res.status,
      headers,
      body: new TextDecoder("utf-8").decode(res.body),
      bytes: res.body.length,
      truncated: res.truncated,
      ms: Date.now() - started,
      redirects,
    };
  }
  throw new Error("Unreachable");
};

export interface RobotsInfo {
  url: string;
  found: boolean;
  /** "ok" (parsed), "missing" (4xx → no restrictions), "unreachable" (5xx/timeout → treat as disallow). */
  status: "ok" | "missing" | "unreachable";
  parsed: ParsedRobots | null;
  sitemaps: string[];
  aiBots: Record<string, boolean>;
}

export async function fetchRobots(origin: string, fetcher: Fetcher, userAgent: string): Promise<RobotsInfo> {
  const url = new URL("/robots.txt", origin).toString();
  try {
    const res = await fetcher(url, { userAgent, maxBytes: 500_000, timeoutMs: 6_000, accept: "text/plain,*/*;q=0.5" });
    if (res.status >= 200 && res.status < 300) {
      const parsed = parseRobots(res.body);
      return { url, found: true, status: "ok", parsed, sitemaps: parsed.sitemaps, aiBots: aiBotAccess(parsed) };
    }
    if (res.status >= 400 && res.status < 500) {
      const empty = parseRobots("");
      return { url, found: false, status: "missing", parsed: empty, sitemaps: [], aiBots: aiBotAccess(empty) };
    }
    return { url, found: false, status: "unreachable", parsed: null, sitemaps: [], aiBots: {} };
  } catch (e) {
    if (e instanceof SsrfError) throw e;
    return { url, found: false, status: "unreachable", parsed: null, sitemaps: [], aiBots: {} };
  }
}

export function robotsAllows(info: RobotsInfo, userAgent: string, path: string): boolean {
  if (info.status === "unreachable" || !info.parsed) return false;
  return isAllowed(info.parsed, userAgent, path);
}

/** HEAD-like probe for small files (llms.txt, sitemap.xml). */
export async function probe(
  url: string,
  fetcher: Fetcher,
  userAgent: string,
): Promise<{ found: boolean; bytes: number; sample: string }> {
  try {
    const res = await fetcher(url, { userAgent, maxBytes: 200_000, timeoutMs: 6_000, accept: "text/plain,application/xml,*/*;q=0.5" });
    const ok = res.status >= 200 && res.status < 300 && res.bytes > 0 && !/<html[\s>]/i.test(res.body.slice(0, 500));
    return { found: ok, bytes: res.bytes, sample: ok ? res.body.slice(0, 400) : "" };
  } catch {
    return { found: false, bytes: 0, sample: "" };
  }
}
