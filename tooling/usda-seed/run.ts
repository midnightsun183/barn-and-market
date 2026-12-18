// Loads a USDA local food directory file.
//
//   pnpm seed:usda <file.xlsx or file.csv> <farmersmarket|csa|onfarmmarket|foodhub|agritourism> [--write]
//
// Without --write it only reports what it found. Get the files yourself from
// usdalocalfoodportal.com and check their terms first.
import { readFile } from "node:fs/promises";
import { createDatabase } from "@bam/db";
import { DIRECTORY_KIND, execute, importUsdaBatch, parseUsda, type Directory } from "@bam/domain";
import { parseTable } from "./csv.ts";
import { isZip, parseXlsx } from "./xlsx.ts";

const [file, directory] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
if (!file || !directory || !(directory in DIRECTORY_KIND)) {
  console.error(`Usage: pnpm seed:usda <file.xlsx or file.csv> <${Object.keys(DIRECTORY_KIND).join("|")}> [--write]`);
  process.exit(1);
}
// USDA downloads .xlsx; a CSV saved from Excel works too. Go by the contents, not the name.
const data = await readFile(file);
const { farms, issues } = parseUsda(isZip(data) ? parseXlsx(data) : parseTable(data.toString("utf8")));
console.log(`${farms.length} farms read, ${issues.length} rows skipped`);
for (const issue of issues.slice(0, 20)) console.log(`  row ${issue.row}: ${issue.reason}`);
if (issues.length > 20) console.log(`  and ${issues.length - 20} more`);
if (issues.length > farms.length * 0.25) {
  console.error("Too many rows were skipped, so the file has probably changed. Nothing was saved.");
  process.exit(1);
}
if (!process.argv.includes("--write")) {
  console.log("Nothing saved. Add --write to import.");
  process.exit(0);
}
const url = process.env.DATABASE_URL;
if (!url) throw new Error("Set DATABASE_URL in apps/web/.env.local or the environment first.");
const db = createDatabase(url, 1);
const total: Record<string, number> = {};
for (let i = 0; i < farms.length; i += 200) {
  // Each batch saves on its own. If one fails, fix the cause and run the same file again.
  const result = await execute({ db, secret: "" }, importUsdaBatch, { type: "system", job: "seed-usda" }, { source: directory, kind: DIRECTORY_KIND[directory as Directory], farms: farms.slice(i, i + 200) });
  if (!result.ok) throw new Error(`Stopped at farm ${i + 1}: ${result.error.message}`);
  for (const [k, n] of Object.entries(result.data)) total[k] = (total[k] ?? 0) + n;
}
console.log(total);
await db.destroy();
