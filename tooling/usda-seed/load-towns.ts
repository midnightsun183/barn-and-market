// Loads US towns and ZIP codes from Census Gazetteer files.
//
//   pnpm seed:towns <folder>
//
// The folder holds the unzipped "places", "cousubs" and "zcta" text files from
// census.gov (Geography > Reference Files > Gazetteer Files).
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { createDatabase } from "@bam/db";
import { execute, saveTowns, STATES } from "@bam/domain";
import { parseTowns, parseZips } from "./census.ts";

const folder = process.argv[2];
const url = process.env.DATABASE_URL;
if (!folder || !url) throw new Error("Usage: pnpm seed:towns <folder> (DATABASE_URL comes from apps/web/.env.local or the environment)");
const files = (await readdir(folder)).filter((f) => f.endsWith(".txt"));
const load = async (part: string) => {
  const file = files.find((f) => f.toLowerCase().includes(part));
  if (!file) throw new Error(`No "${part}" file in ${folder}`);
  return readFile(join(folder, file), "utf8");
};
const db = createDatabase(url, 1);
const save = async (key: "towns" | "zips", rows: unknown[]) => {
  for (let i = 0; i < rows.length; i += 1000) {
    const result = await execute({ db, secret: "" }, saveTowns, { type: "system", job: "seed-towns" }, { [key]: rows.slice(i, i + 1000) });
    if (!result.ok) throw new Error(JSON.stringify(result.error));
  }
  console.log(`${rows.length} ${key}`);
};
await save("towns", parseTowns(await load("place"), await load("cousubs")).filter((t) => t.state in STATES));
await save("zips", parseZips(await load("zcta")));
await db.destroy();
