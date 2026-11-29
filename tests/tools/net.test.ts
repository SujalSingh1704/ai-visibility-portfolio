import { describe, expect, it } from "vitest";
import { assertPublicUrl, isPublicAddress, SsrfError } from "../../tools/net";
import { publicLookup } from "../fixtures";

describe("SSRF guard", () => {
  it.each([
    ["127.0.0.1", false],
    ["10.1.2.3", false],
    ["172.16.0.1", false],
    ["192.168.1.1", false],
    ["169.254.169.254", false],
    ["100.64.0.1", false],
    ["0.0.0.0", false],
    ["::1", false],
    ["fc00::1", false],
    ["fe80::1", false],
    ["::ffff:127.0.0.1", false],
    ["93.184.215.14", true],
    ["8.8.8.8", true],
    ["2606:4700:4700::1111", true],
  ])("isPublicAddress(%s) = %s", (ip, expected) => {
    expect(isPublicAddress(ip)).toBe(expected);
  });

  const blocked = [
    "http://127.0.0.1/",
    "http://169.254.169.254/latest/meta-data/",
    "http://[::1]/",
    "http://localhost:3000/",
    "http://intranet/",
    "http://printer.local/",
    "ftp://example.com/",
    "file:///etc/passwd",
    "https://user:pass@example.com/",
    "https://example.com:8443/",
    "https://internal.example.com/",
  ];
  it.each(blocked)("blocks %s", async (u) => {
    await expect(assertPublicUrl(u, { lookup: publicLookup })).rejects.toBeInstanceOf(SsrfError);
  });

  it("allows a normal public https URL", async () => {
    const u = await assertPublicUrl("https://example.com/page?x=1", { lookup: publicLookup });
    expect(u.hostname).toBe("example.com");
  });
});
