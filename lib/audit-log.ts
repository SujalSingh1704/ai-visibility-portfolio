import { createHash } from "node:crypto";
import type { KV } from "./kv";

/** One line per audit attempt — what ran, under which rules, and why it stopped. */
export interface AuditLogEntry {
  runId: string;
  at: string;
  /** Host only — full URLs are not published on the governance page. */
  host: string | null;
  outcome: "completed" | "blocked" | "error";
  stage: string | null;
  blockingRules: string[];
  mode: "ai" | "heuristic" | null;
  rulebookVersion: string | null;
  rulebookSha256: string | null;
  agentsRun: string[];
  tokens: number;
  estCostUsd: number;
  ms: number;
}

const KEY = "audit:log";
const MAX = 50;

export function hashIp(ip: string): string {
  const salt = process.env.AUDIT_IP_SALT ?? "visibility-lab";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 16);
}

export async function appendAuditLog(kv: KV, entry: AuditLogEntry): Promise<void> {
  try {
    await kv.pushCapped(KEY, JSON.stringify(entry), MAX);
  } catch {
    // Logging must never break an audit; failures surface in server logs only.
    console.error("audit log write failed", entry.runId);
  }
}

export async function readAuditLog(kv: KV, limit = 20): Promise<AuditLogEntry[]> {
  try {
    const rows = await kv.list(KEY, limit);
    return rows.map((r) => (typeof r === "string" ? JSON.parse(r) : r) as AuditLogEntry);
  } catch {
    return [];
  }
}
