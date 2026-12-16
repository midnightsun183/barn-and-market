import type { NextConfig } from "next";

const origin = (url?: string) => (url && URL.canParse(url) ? new URL(url).origin : "");
const dev = process.env.NODE_ENV === "development";
const connect = ["'self'", origin(process.env.NEXT_PUBLIC_TILES_URL), "https://protomaps.github.io", dev ? "ws:" : ""].filter(Boolean).join(" ");

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://protomaps.github.io",
  "font-src 'self'",
  "worker-src 'self' blob:",
  `connect-src ${connect}`,
  "object-src 'none'",
  "base-uri 'self'",
  `form-action 'self' https://accounts.google.com ${origin(process.env.NEXT_PUBLIC_SUPABASE_URL)}`.trim(),
  "frame-ancestors 'none'",
].join("; ");

const config: NextConfig = {
  transpilePackages: ["@bam/db", "@bam/domain"],
  serverExternalPackages: ["pg"],
  poweredByHeader: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=()" },
        ],
      },
    ];
  },
};
export default config;
