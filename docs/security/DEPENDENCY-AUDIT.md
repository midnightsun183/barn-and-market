# Dependency audit

## 2026-12-18

Lockfile at commit `026eded` plus the uncommitted working tree. Node 24, pnpm 10.28.0.

`pnpm audit` results: 0 critical, 0 high, 1 moderate, 0 low.

### Vite: CVE-2026-140097 / GHSA-p4f5-76q4-ffq7 (critical, actively exploited)

Remote code execution on a Vite dev server exposed to the network (`--host` or `server.host`). Module IDs taken from the request are placed into generated JavaScript without escaping. The flaw is in CISA's Known Exploited Vulnerabilities (KEV) catalog. Attackers have used it to plant backdoors (Havoc C2) and to steal cloud and AI coding tool credentials.

| Patched versions | 6.4.6, 7.3.8, 8.1.7, 8.2.5, 8.3.7 (and vite-plus 1.5.1) |
| --- | --- |
| Our version | **vite 8.4.3**, pulled in by Vitest 5.1.2, dev-only |
| Status | **Not affected.** 8.4.0 (released 2026-11-26) came after the fixes, and the advisory has no 8.4 range. |

Further evidence that we're not exposed:

- Every commit of `pnpm-lock.yaml` (`c8143b8`, `bcc8f86`) locks vite 8.4.3 only.
- Nothing in the repo starts a Vite server. Vitest runs in-process with no UI or browser mode, and there is no `--host`. The website runs on Next.js, which doesn't use Vite.

Other Vite advisories are also not affected:

| Advisory | Affected | Patched |
| --- | --- | --- |
| GHSA-qppr-rxr4-jjq2 / CVE-2026-140098 | 8.4.0-beta.1 only | 8.4.0-beta.2 |
| GHSA-rq7h-c2jc-7f22 / CVE-2026-112946 | 8.1.5 and older; 8.2.0 to 8.2.3; 8.3.0 to 8.3.2 | 8.1.6, 8.2.4, 8.3.3 |
| GHSA-vfpm-58rq-9qcg / CVE-2026-112947 | 8.2.0 to 8.2.3; 8.3.0 to 8.3.2 | 8.2.4, 8.3.3 |
| GHSA-9jrq-w75r-8gcw / CVE-2026-112945 | 8.1.5 and older; 8.2.0 to 8.2.3; 8.3.0 to 8.3.2 | 8.1.6, 8.2.4, 8.3.3 |
| GHSA-8g5g-mxqh-grgj / CVE-2026-118662 | 6.4.4 only | 6.4.5 |

vite 8.4.4 came out on 2026-12-15. No advisory points to it, but it is the current patch release.

### terser: CVE-2026-140012 / GHSA-6jpm-p5cq-9q44 (moderate)

Content from an input sourcemap's `sourcesContent` can leak into the output, exposing source code.

| Affected | 5.0.0 to 5.51.2 |
| --- | --- |
| Our version | terser 5.46.0, through `vitest > vite > terser`, dev-only |
| Status | **Affected, low real risk.** Our build doesn't run terser: Next.js and OpenNext use their own minifiers, and Vitest doesn't minify. Fix it anyway so the audit stays clean (see `TODO.md`). |

### Next.js: December 15, 2026 security release (5 high, 3 medium)

| Patched versions | 16.5.2 and 15.5.31 |
| --- | --- |
| Our version | **next 16.5.2** |
| Status | **Not affected.** CVE-2025-29927, added to CISA KEV on 2026-12-16, is an older middleware bypass that doesn't affect 16.x. |

### Other runtime dependencies

`pnpm audit` found no advisories for:

- `@opennextjs/cloudflare` 1.21.1, wrangler 4.174.0
- react and react-dom 19.3.1
- `@supabase/supabase-js` 2.120.0, `@supabase/ssr` 0.12.7
- kysely 0.29.9, pg 8.23.1, zod 4.6.7
- maplibre-gl 6.22.0, tailwindcss 4.3.5, esbuild 0.28.2, undici 6.29.2 and 8.13.1

### Sources

- https://censys.com/advisory/cve-2026-140097/
- https://www.helpnetsecurity.com/2026/12/15/cve-2026-140097-vite-dev-server-vulnerability-exploited/
- https://www.stepsecurity.io/blog/vite-cve-2026-140097-dev-server-rce
- https://watchtowr.com/intelligence/vite-cve-2026-140097-faq/
- GitHub advisory database API: `api.github.com/advisories?ecosystem=npm&affects=vite`
- https://www.netlify.com/changelog/2026-12-15-nextjs-security-vulnerabilities/
- https://dev.to/eric_culus/nextjs-security-release-on-15-december-2026-get-on-165-first-1ehm
