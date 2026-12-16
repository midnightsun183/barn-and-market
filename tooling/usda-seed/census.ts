import { parseTable } from "./csv.ts";

export interface Town { name: string; state: string; lat: number; lng: number }

function rows(text: string, columns: string[]) {
  const all = parseTable(text, text.slice(0, 200).includes("|") ? "|" : "\t");
  const missing = columns.filter((c) => !(c in (all[0] ?? {})));
  if (missing.length > 0) throw new Error(`The Census file has changed. Missing: ${missing.join(", ")}`);
  return all;
}
const point = (r: Record<string, string>) => ({ lat: Number(r.intptlat), lng: Number(r.intptlong) });
const valid = (p: { lat: number; lng: number }) => Number.isFinite(p.lat) && Number.isFinite(p.lng) && p.lat !== 0;

const MERGED = / (consolidated government|metro government|metropolitan government|unified government|urban county)( \(balance\))?$/;
const KIND = / (city and borough|charter township|municipality|township|borough|village|city|town|CDP|plantation|municipio|zona urbana|comunidad)( \(balance\))?$/;
/** Statistical areas, not places anyone says they live in. */
const NOT_A_TOWN = / (CCD|UT|precinct|district|barrio|gore|grant|purchase|location)$|\d|not defined/i;
const EVERYDAY: Record<string, string> = { "Boise City, ID": "Boise", "Urban Honolulu, HI": "Honolulu", "Butte-Silver Bow, MT": "Butte", "San Buenaventura (Ventura), CA": "Ventura" };

/**
 * One center for each town name in a state.
 *
 *   incorporated place --> wins
 *   census-named place --> used if there's no incorporated one
 *   township           --> used if there's neither
 *
 * If two of the same sort share a name (28 Washington Townships in one state), we
 * leave the name out. A missing town is asked about; a wrong one misleads people.
 */
export function parseTowns(places: string, townships: string): Town[] {
  const found = new Map<string, { rank: number; count: number; town: Town }>();
  const add = (rank: number, town: Town) => {
    const key = `${town.state}|${town.name.toLowerCase()}`;
    const held = found.get(key);
    if (!held || rank < held.rank) found.set(key, { rank, count: 1, town });
    else if (rank === held.rank) held.count++;
  };
  const read = (text: string, rank: (full: string) => number) => {
    for (const r of rows(text, ["usps", "name", "intptlat", "intptlong"])) {
      const full = (r.name ?? "").trim();
      const state = (r.usps ?? "").trim();
      if (!full || !valid(point(r)) || NOT_A_TOWN.test(full)) continue;
      const name = full.replace(MERGED, "").replace(KIND, "").replace(/ \(balance\)$/, "");
      add(rank(full), { name, state, ...point(r) });
      // "Nashville-Davidson metropolitan government" --> Nashville
      const everyday = MERGED.test(full) ? name.split(/[-/]/)[0] : EVERYDAY[`${name}, ${state}`];
      if (everyday && everyday !== name) add(0, { name: everyday, state, ...point(r) });
    }
  };
  read(places, (full) => (/ CDP$/.test(full) ? 1 : 0));
  read(townships, () => 2);
  return [...found.values()].filter((f) => f.count === 1).map((f) => f.town);
}

export function parseZips(text: string) {
  return rows(text, ["geoid", "intptlat", "intptlong"])
    .map((r) => ({ code: (r.geoid ?? "").trim(), ...point(r) }))
    .filter((z) => /^\d{5}$/.test(z.code) && valid(z));
}
