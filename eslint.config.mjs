import tseslint from "typescript-eslint";
import next from "eslint-config-next/core-web-vitals";

// The boundaries from docs/PHASE-1-ENGINEERING.md:
//   packages never import apps | pages never write | the service key stays in a few server files
const write = { name: "@bam/db", importNames: ["write"], message: "Only domain commands write. Add or use a command in packages/domain." };
const admin = { name: "@/lib/server", importNames: ["supabaseAdmin"], message: "Only for deleting accounts and finding where to email someone." };

export default tseslint.config(
  { ignores: ["**/node_modules/**", "**/.next/**", "**/next-env.d.ts", "**/.open-next/**", "**/.wrangler/**", "packages/db/src/types.ts", "apps/web/public/**", ".local/**", "docs/**"] },
  ...tseslint.configs.recommended,
  { files: ["packages/**/*.ts"], rules: { "no-restricted-imports": ["error", { patterns: [{ group: ["**/apps/**", "@bam/web*", "next", "next/*", "react"], message: "Packages can't depend on the website." }] }] } },
  { files: ["packages/domain/src/{queries,rules,notices,usda}/**/*.ts", "apps/web/**/*.{ts,tsx}", "tooling/**/*.ts"], rules: { "no-restricted-imports": ["error", { paths: [write, admin] }] } },
  { files: ["apps/web/app/api/cron/**", "apps/web/lib/email.ts"], rules: { "no-restricted-imports": ["error", { paths: [write] }] } },
  ...next.map((c) => ({ ...c, files: ["apps/web/**/*.{ts,tsx}"], settings: { ...c.settings, next: { rootDir: "apps/web" }, react: { version: "19" } } })),
  { files: ["apps/web/**/*.tsx"], rules: { "react/no-unescaped-entities": "off" } },
);
