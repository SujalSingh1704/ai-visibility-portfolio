import dns from "node:dns";
import net from "node:net";
import ipaddr from "ipaddr.js";

/** Error thrown whenever a URL or address is refused by the SSRF guard. */
export class SsrfError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SsrfError";
  }
}

const BLOCKED_HOST_SUFFIXES = [".localhost", ".local", ".internal", ".home.arpa", ".lan", ".intranet"];
const BLOCKED_HOSTS = new Set(["localhost", "metadata.google.internal", "metadata"]);

/** True only for globally routable unicast addresses (IPv4 or IPv6). */
export function isPublicAddress(address: string): boolean {
  if (!ipaddr.isValid(address)) return false;
  let ip: ipaddr.IPv4 | ipaddr.IPv6 = ipaddr.parse(address);
  if (ip.kind() === "ipv6" && (ip as ipaddr.IPv6).isIPv4MappedAddress()) {
    ip = (ip as ipaddr.IPv6).toIPv4Address();
  }
  return ip.range() === "unicast";
}

export function isBlockedHostname(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/\.$/, "");
  if (BLOCKED_HOSTS.has(h)) return true;
  if (!h.includes(".") && !net.isIP(h)) return true; // single-label names resolve on internal networks
  return BLOCKED_HOST_SUFFIXES.some((s) => h.endsWith(s));
}

export type LookupFn = (hostname: string) => Promise<{ address: string; family: number }[]>;

export const systemLookup: LookupFn = (hostname) =>
  dns.promises.lookup(hostname, { all: true, verbatim: true });

export function effectivePort(url: URL): number {
  if (url.port) return Number(url.port);
  return url.protocol === "https:" ? 443 : 80;
}

/**
 * Validates scheme, credentials, port, hostname and every resolved IP.
 * Called before the first request AND before every redirect hop.
 */
export async function assertPublicUrl(
  raw: string | URL,
  opts: { allowedPorts?: number[]; lookup?: LookupFn } = {},
): Promise<URL> {
  let url: URL;
  try {
    url = typeof raw === "string" ? new URL(raw) : raw;
  } catch {
    throw new SsrfError("Not a valid absolute URL");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new SsrfError(`Scheme ${url.protocol} is not allowed`);
  }
  if (url.username || url.password) throw new SsrfError("URLs with embedded credentials are not allowed");
  const allowedPorts = opts.allowedPorts ?? [80, 443];
  const port = effectivePort(url);
  if (!allowedPorts.includes(port)) throw new SsrfError(`Port ${port} is not allowed`);

  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host)) {
    if (!isPublicAddress(host)) throw new SsrfError(`Address ${host} is not a public internet address`);
    return url;
  }
  if (isBlockedHostname(host)) throw new SsrfError(`Host ${host} is an internal name`);

  const lookup = opts.lookup ?? systemLookup;
  let addresses: { address: string; family: number }[];
  try {
    addresses = await lookup(host);
  } catch {
    throw new SsrfError(`Could not resolve ${host}`);
  }
  if (addresses.length === 0) throw new SsrfError(`Could not resolve ${host}`);
  const bad = addresses.find((a) => !isPublicAddress(a.address));
  if (bad) throw new SsrfError(`${host} resolves to non-public address ${bad.address}`);
  return url;
}

/**
 * A dns.lookup replacement for http(s).request that re-checks the address at
 * CONNECT time. This defeats DNS-rebinding (a name that resolves publicly for the
 * pre-check, then privately for the real connection).
 */
export function guardedLookup(
  hostname: string,
  options: dns.LookupOptions,
  callback: (err: NodeJS.ErrnoException | null, address: string | dns.LookupAddress[], family?: number) => void,
): void {
  dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, "");
    const list = addresses as unknown as dns.LookupAddress[];
    const bad = list.find((a) => !isPublicAddress(a.address));
    if (list.length === 0 || bad) {
      const e = new SsrfError(`Blocked connection to non-public address ${bad?.address ?? "(none)"}`);
      return callback(e as NodeJS.ErrnoException, "");
    }
    if (options.all) return callback(null, list);
    return callback(null, list[0].address, list[0].family);
  });
}
