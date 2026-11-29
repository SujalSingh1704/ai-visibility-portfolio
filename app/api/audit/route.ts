import { z } from "zod";
import type { AuditEvent } from "@/agents/events";
import { llmFromEnv } from "@/agents/llm";
import { runAudit } from "@/agents/pipeline";
import { loadRulebook } from "@/governance/loader";
import { getKV } from "@/lib/kv";
import { siteUrl } from "@/lib/site";
import { safeFetch } from "@/tools/fetcher";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Body = z.object({
  url: z.string().min(1).max(4096),
  consent: z.boolean(),
});

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return fwd?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

export async function POST(req: Request) {
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return Response.json({ error: "Send JSON: { url: string, consent: boolean }" }, { status: 400 });
  }

  // The AI provider and its base URL come from the rulebook; read it here only to build the client.
  const rb = loadRulebook();
  const llm = rb.ok ? llmFromEnv(rb.rulebook.agent_policy.provider, rb.rulebook.agent_policy.base_url) : null;

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (e: AuditEvent) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(e)}\n\n`));
        } catch {
          // client disconnected
        }
      };
      try {
        await runAudit(
          { url: body.url, consent: body.consent, ip: clientIp(req) },
          { loadRulebook: () => loadRulebook(), fetcher: safeFetch, kv: getKV(), llm, siteUrl: siteUrl() },
          emit,
        );
      } catch (e) {
        emit({ type: "error", message: (e as Error).message || "Audit failed" });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      "x-accel-buffering": "no",
    },
  });
}
