import { describe, expect, it } from "vitest";
import { parseRulebook } from "../../governance/loader";
import { NOW, approvedRulebookText, draftRulebookText, rulebookText } from "../fixtures";

describe("rulebook loader (read before run, fail closed)", () => {
  it("accepts the shipped rulebook as structurally valid", () => {
    const r = parseRulebook(rulebookText(), NOW);
    expect(r.ok).toBe(true);
  });

  it("treats a draft as NOT runnable until a human approves it", () => {
    const r = parseRulebook(draftRulebookText(), NOW);
    if (!r.ok) throw new Error("expected ok");
    expect(r.status.approved).toBe(false);
    expect(r.status.runnable).toBe(false);
    expect(r.status.reasons.join(" ")).toMatch(/draft/i);
  });

  it("is runnable once approved and within its review window", () => {
    const r = parseRulebook(approvedRulebookText(), NOW);
    if (!r.ok) throw new Error("expected ok");
    expect(r.status.runnable).toBe(true);
    expect(r.status.reviewDue).toBe("2027-01-30");
  });

  it("stops running once the review date has passed", () => {
    const r = parseRulebook(approvedRulebookText(), new Date("2027-03-01T00:00:00Z"));
    if (!r.ok) throw new Error("expected ok");
    expect(r.status.expired).toBe(true);
    expect(r.status.runnable).toBe(false);
  });

  it("rejects YAML syntax errors", () => {
    const r = parseRulebook("meta: [unclosed", NOW);
    expect(r.ok).toBe(false);
  });

  it("rejects a rule naming an unknown check", () => {
    const r = parseRulebook(approvedRulebookText().replace("check: consent_given", "check: consent_maybe"), NOW);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join(" ")).toMatch(/unknown check "consent_maybe"/);
  });

  it("refuses to drop a core rule (SSRF guard) or downgrade it to warn", () => {
    const downgraded = approvedRulebookText().replace(
      /(check: public_ip_only\n\s+params: \{ allowed_ports: \[80, 443\] \}\n\s+severity: )block/,
      "$1warn",
    );
    const r = parseRulebook(downgraded, NOW);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join(" ")).toMatch(/mandatory check "public_ip_only" must have severity block/);
  });

  it("rejects duplicate rule ids", () => {
    const r = parseRulebook(approvedRulebookText().replace("id: PRE-04", "id: PRE-03"), NOW);
    expect(r.ok).toBe(false);
  });

  it("rejects a model that is not allow-listed", () => {
    const r = parseRulebook(approvedRulebookText().replace("defaults: { model: openai/gpt-oss-20b", "defaults: { model: gpt-unknown"), NOW);
    expect(r.ok).toBe(false);
  });

  it("rejects an agent fallback model that is not allow-listed", () => {
    const r = parseRulebook(approvedRulebookText().replace("max_tokens: 500, fallback_models: [qwen/qwen3.8-27b]", "max_tokens: 500, fallback_models: [some/unreviewed-model]"), NOW);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join(" ")).toMatch(/orchestrator uses model some\/unreviewed-model, which is not allow-listed/);
  });

  it("produces a stable SHA-256 so runs can prove which rules applied", () => {
    const a = parseRulebook(rulebookText(), NOW);
    const b = parseRulebook(rulebookText(), NOW);
    expect(a.sha256).toBe(b.sha256);
    expect(a.sha256).toMatch(/^[0-9a-f]{64}$/);
  });
});
