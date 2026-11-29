/**
 * Tiny key-value store. Uses Upstash Redis over REST when its env vars exist
 * (free tier via the Vercel Marketplace); otherwise an in-memory fallback that
 * lives for the life of one server instance.
 */
export interface KV {
  readonly kind: "upstash" | "memory";
  incr(key: string, ttlSeconds: number): Promise<number>;
  incrFloat(key: string, by: number, ttlSeconds: number): Promise<number>;
  getFloat(key: string): Promise<number>;
  pushCapped(key: string, value: string, max: number): Promise<void>;
  list(key: string, max: number): Promise<string[]>;
  getJSON<T>(key: string): Promise<T | null>;
  setJSON(key: string, value: unknown, ttlSeconds: number): Promise<void>;
}

class MemoryKV implements KV {
  readonly kind = "memory" as const;
  private nums = new Map<string, { v: number; exp: number }>();
  private lists = new Map<string, string[]>();
  private docs = new Map<string, { v: string; exp: number }>();

  async getJSON<T>(key: string) {
    const e = this.docs.get(key);
    if (!e || e.exp < Date.now()) return null;
    return JSON.parse(e.v) as T;
  }
  async setJSON(key: string, value: unknown, ttl: number) {
    this.docs.set(key, { v: JSON.stringify(value), exp: Date.now() + ttl * 1000 });
  }

  private live(key: string) {
    const e = this.nums.get(key);
    if (e && e.exp < Date.now()) {
      this.nums.delete(key);
      return undefined;
    }
    return e;
  }
  async incr(key: string, ttl: number) {
    return this.incrFloat(key, 1, ttl);
  }
  async incrFloat(key: string, by: number, ttl: number) {
    const e = this.live(key) ?? { v: 0, exp: Date.now() + ttl * 1000 };
    e.v += by;
    this.nums.set(key, e);
    return e.v;
  }
  async getFloat(key: string) {
    return this.live(key)?.v ?? 0;
  }
  async pushCapped(key: string, value: string, max: number) {
    const l = this.lists.get(key) ?? [];
    l.unshift(value);
    this.lists.set(key, l.slice(0, max));
  }
  async list(key: string, max: number) {
    return (this.lists.get(key) ?? []).slice(0, max);
  }
}

class UpstashKV implements KV {
  readonly kind = "upstash" as const;
  constructor(
    private url: string,
    private token: string,
  ) {}
  private async pipeline(cmds: (string | number)[][]): Promise<{ result: unknown }[]> {
    const res = await fetch(`${this.url}/pipeline`, {
      method: "POST",
      headers: { authorization: `Bearer ${this.token}`, "content-type": "application/json" },
      body: JSON.stringify(cmds),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Upstash error ${res.status}`);
    return res.json();
  }
  async incr(key: string, ttl: number) {
    const [r] = await this.pipeline([["INCR", key], ["EXPIRE", key, ttl, "NX"]]);
    return Number(r.result);
  }
  async incrFloat(key: string, by: number, ttl: number) {
    const [r] = await this.pipeline([["INCRBYFLOAT", key, by], ["EXPIRE", key, ttl, "NX"]]);
    return Number(r.result);
  }
  async getFloat(key: string) {
    const [r] = await this.pipeline([["GET", key]]);
    return Number(r.result ?? 0);
  }
  async pushCapped(key: string, value: string, max: number) {
    await this.pipeline([["LPUSH", key, value], ["LTRIM", key, 0, max - 1]]);
  }
  async list(key: string, max: number) {
    const [r] = await this.pipeline([["LRANGE", key, 0, max - 1]]);
    return (r.result as string[]) ?? [];
  }
  async getJSON<T>(key: string) {
    const [r] = await this.pipeline([["GET", key]]);
    return typeof r.result === "string" ? (JSON.parse(r.result) as T) : null;
  }
  async setJSON(key: string, value: unknown, ttl: number) {
    await this.pipeline([["SET", key, JSON.stringify(value), "EX", ttl]]);
  }
}

let instance: KV | null = null;

export function getKV(): KV {
  if (instance) return instance;
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  instance = url && token ? new UpstashKV(url, token) : new MemoryKV();
  return instance;
}

export function createMemoryKV(): KV {
  return new MemoryKV();
}
