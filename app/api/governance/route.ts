import { PROVIDER_KEY_ENV, PROVIDER_LABEL } from "@/agents/llm";
import { loadRulebook } from "@/governance/loader";
import { readAuditLog } from "@/lib/audit-log";
import { getKV } from "@/lib/kv";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Live governance status: the rulebook the API would enforce right now, plus recent runs. */
export async function GET() {
  const rb = loadRulebook();
  const kv = getKV();
  const runs = await readAuditLog(kv, 20);
  const provider = rb.ok ? rb.rulebook.agent_policy.provider : null;
  return Response.json(
    {
      rulebook: rb.ok
        ? { ok: true, version: rb.rulebook.meta.version, sha256: rb.sha256, status: rb.status }
        : { ok: false, errors: rb.errors, sha256: rb.sha256 },
      ai: {
        provider: provider ? PROVIDER_LABEL[provider] : "unknown",
        configured: provider ? Boolean(process.env[PROVIDER_KEY_ENV[provider]]?.trim()) : false,
      },
      store: kv.kind,
      runs,
    },
    { headers: { "cache-control": "no-store" } },
  );
}
