import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The rulebook is read from disk on every audit ("read before run"), so ship it with the API functions.
  outputFileTracingIncludes: {
    "/api/**/*": ["./governance/rulebook.yaml"],
    "/governance": ["./governance/rulebook.yaml"],
  },
  async redirects() {
    // The comparison article was renamed when the pillars became SEO, GEO, ADO and SCO.
    return [
      { source: "/insights/seo-aeo-geo-sxo-differences", destination: "/insights/seo-geo-ado-sco-differences", permanent: true },
    ];
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
