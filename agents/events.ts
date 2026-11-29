import type { RulebookStatus } from "../governance/loader";
import type { AgentName } from "../governance/schema";
import type { Stage, Verdict } from "../governance/types";
import type { PageFacts } from "../tools/extractor";
import type { AuditPlan, Finding, OptimiserOutput, Pillar, PillarScore } from "./schemas";

export type StepId =
  | "rulebook"
  | "pre_run"
  | "fetch"
  | "extract"
  | "checks"
  | "orchestrator"
  | "specialists"
  | "review"
  | "output"
  | "report";

export type AuditEvent =
  | { type: "start"; runId: string; url: string; at: string }
  | {
      type: "rulebook";
      ok: boolean;
      version?: string;
      sha256?: string | null;
      status?: RulebookStatus;
      errors?: string[];
    }
  | { type: "step"; step: StepId; status: "running" | "done" | "skipped" | "failed"; detail?: string }
  | { type: "governance"; stage: Stage; agent?: AgentName; verdict: Verdict; note?: string }
  | {
      type: "agent";
      agent: AgentName;
      status: "running" | "done" | "skipped" | "failed";
      ms?: number;
      tokens?: number;
      detail?: string;
    }
  | { type: "blocked"; stage: Stage | "rulebook"; reasons: string[] }
  | { type: "result"; report: FinalReport }
  | { type: "error"; message: string };

export type Emit = (e: AuditEvent) => void;

export type DisplayFacts = Omit<PageFacts, "textSample" | "headings">;

export interface FinalReport {
  runId: string;
  url: string;
  finalUrl: string;
  auditedAt: string;
  mode: "ai" | "heuristic";
  modeReason: string | null;
  cached: boolean;
  rulebook: { version: string; sha256: string; approvedBy: string | null };
  plan: AuditPlan | null;
  scores: Record<Pillar, PillarScore>;
  overall: number;
  findings: Finding[];
  dropped: { id: string; reason: string }[];
  suggestions: OptimiserOutput | null;
  summaries: Partial<Record<Pillar, string>>;
  criticNotes: string | null;
  governance: {
    preRun: Verdict;
    agents: Partial<Record<AgentName, Verdict>>;
    output: Verdict;
    outputRepaired: boolean;
  };
  usage: { provider: string | null; calls: number; inputTokens: number; outputTokens: number; estCostUsd: number };
  timings: Record<string, number>;
  facts: DisplayFacts;
  disclaimer: string;
}
