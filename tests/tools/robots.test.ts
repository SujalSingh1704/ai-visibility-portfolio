import { describe, expect, it } from "vitest";
import { aiBotAccess, isAllowed, parseRobots } from "../../tools/robots";

describe("robots.txt parser (RFC 9309)", () => {
  const txt = `
# comment
User-agent: *
Disallow: /private/
Allow: /private/public-page
Disallow: /*.pdf$

User-agent: GPTBot
User-agent: CCBot
Disallow: /

Sitemap: https://example.com/sitemap.xml
`;
  const parsed = parseRobots(txt);

  it("applies longest-match precedence", () => {
    expect(isAllowed(parsed, "VisibilityLabBot", "/private/secret")).toBe(false);
    expect(isAllowed(parsed, "VisibilityLabBot", "/private/public-page")).toBe(true);
    expect(isAllowed(parsed, "VisibilityLabBot", "/blog")).toBe(true);
  });

  it("supports * and $ patterns", () => {
    expect(isAllowed(parsed, "VisibilityLabBot", "/files/report.pdf")).toBe(false);
    expect(isAllowed(parsed, "VisibilityLabBot", "/files/report.pdf.html")).toBe(true);
  });

  it("uses the specific group for a named bot, including grouped user-agents", () => {
    expect(isAllowed(parsed, "GPTBot", "/blog")).toBe(false);
    expect(isAllowed(parsed, "CCBot", "/")).toBe(false);
  });

  it("reports AI crawler access and sitemaps", () => {
    const access = aiBotAccess(parsed);
    expect(access.GPTBot).toBe(false);
    expect(access.ClaudeBot).toBe(true);
    expect(parsed.sitemaps).toEqual(["https://example.com/sitemap.xml"]);
  });

  it("treats an empty Disallow as allow-all", () => {
    expect(isAllowed(parseRobots("User-agent: *\nDisallow:\n"), "Any", "/x")).toBe(true);
  });
});
