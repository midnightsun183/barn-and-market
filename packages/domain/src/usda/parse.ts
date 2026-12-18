// Reads a USDA local food directory export.
// If a column we depend on is missing, stop: guessing could publish the wrong thing.
import { createHash } from "node:crypto";
import type { SellerKind } from "../rules/location.ts";
import { STATES, stateCode } from "../rules/states.ts";

export type Directory = "farmersmarket" | "csa" | "onfarmmarket" | "foodhub" | "agritourism";
export const DIRECTORY_KIND: Record<Directory, SellerKind> = {
  farmersmarket: "market",
  csa: "csa",
  onfarmmarket: "stand",
  foodhub: "market",
  agritourism: "farm",
};

export interface UsdaFarm {
  sourceId: string;
  name: string;
  town: string;
  state: string;
  address: string | null;
  point: { lat: number; lng: number } | null;
  email: string | null;
  website: string | null;
  description: string;
  hash: string;
}
export interface RowIssue {
  row: number;
  reason: string;
}
export class SeedSchemaError extends Error {
  override name = "SeedSchemaError";
}

const REQUIRED = ["listing_id", "listing_name", "location_address"];
const clean = (v: string | undefined) => (v ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

const STREET = "Road|Rd|Street|St|Avenue|Ave|Lane|Ln|Drive|Dr|Highway|Hwy|Route|Rte|Way|Court|Ct|Boulevard|Blvd|Pike|Trail|Trl|Place|Pl|Circle|Cir";
// ZIPs lose their leading zero in USDA's files ("Connecticut 6484"), so 4 digits count too.
const ZIP = /\s*\b\d{4,5}(-\d{4})?$/;

/** "Estero FL" or "Ruther Glen Virginia" --> the state and whatever is in front of it. */
function splitState(text: string): { before: string; state: string } | null {
  const whole = stateCode(text);
  if (whole) return { before: "", state: whole };
  const words = text.split(/\s+/);
  for (let n = Math.min(3, words.length - 1); n >= 1; n--) {
    const tail = words.slice(-n).join(" ");
    // A bare two-letter word only counts in capitals: "Kent, Oh" is not Ohio by accident.
    const state = n === 1 && tail.length === 2 && tail !== tail.toUpperCase() ? null : stateCode(tail);
    if (!state) continue;
    const before = words.slice(0, -n).join(" ");
    // "Tennessee TN": the state written twice.
    return stateCode(before) === state ? { before: "", state } : { before, state };
  }
  return null;
}

/**
 * "1435 E Main St Kent" --> "Kent": the words after a street word, when the comma is missing.
 * A road number and direction go with the street ("Hwy 70 West Efland"). Takes the first
 * street word that leaves no digits behind, so "1st St. NW & 1st Ave. NW Hampton" --> "Hampton".
 */
function townAfterStreet(text: string): string | null {
  const street = new RegExp(`\\b(?:${STREET})\\b\\.?(?:\\s+\\d+\\w*(?:\\s+(?:North|South|East|West)\\b)?)?(?:\\s+(?:N|S|E|W|NE|NW|SE|SW)\\b\\.?)?\\s+`, "gi");
  for (const match of text.matchAll(street)) {
    const rest = text.slice(match.index + match[0].length).trim();
    if (rest && !/\d/.test(rest)) return rest;
  }
  return null;
}

const TYPOS: [RegExp, string][] = [[/\bMassachussetts\b/gi, "Massachusetts"]];
const STATE_WORD = `(?:[A-Z]{2}|${Object.values(STATES).join("|")})`;
/** Drops a trailing country and anything typed after the ZIP ("..., MD 21032 On-site parking"). */
function tidy(address: string): string {
  let a = TYPOS.reduce((s, [typo, fix]) => s.replace(typo, fix), address);
  a = a.replace(/,?\s*\b(?:USA|US|United States)\b\.?(?=,?\s*(?:\d{5}(?:-\d{4})?)?\s*$)/i, "");
  return a.replace(new RegExp(`^(.*?\\b${STATE_WORD},?\\s+\\d{5}(?:-\\d{4})?)\\b.*$`), "$1");
}

/** "12 Mill Rd, Ithaca, New York 14850" --> Ithaca, NY. Also reads the looser forms in USDA's files. */
export function townFromAddress(address: string): { town: string; state: string } | null {
  const parts = tidy(address).split(",").map((p) => p.trim()).filter(Boolean);
  const last = parts.at(-1)?.replace(ZIP, "").trim();
  if (last === undefined) return null;
  if (last === "") parts.pop();
  else parts[parts.length - 1] = last;

  const found = splitState(parts.at(-1) ?? "");
  if (!found) return null;
  let town = found.before || parts.at(-2);
  if (town && /\d/.test(town)) town = townAfterStreet(town) ?? town;
  return town && !/\d/.test(town) ? { town, state: found.state } : null;
}

export function parseUsda(rows: Record<string, string>[]): { farms: UsdaFarm[]; issues: RowIssue[] } {
  const first = rows[0];
  if (!first) throw new SeedSchemaError("The file has no rows.");
  const missing = REQUIRED.filter((c) => !(c in first));
  if (missing.length > 0) throw new SeedSchemaError(`Missing columns: ${missing.join(", ")}`);

  const farms: UsdaFarm[] = [];
  const issues: RowIssue[] = [];
  const seen = new Set<string>();
  rows.forEach((r, i) => {
    const row = i + 2; // the header is row 1
    const sourceId = clean(r.listing_id);
    const name = clean(r.listing_name).slice(0, 120);
    const address = clean(r.location_address).slice(0, 300);
    if (!sourceId || name.length < 2) return void issues.push({ row, reason: "No ID or name" });
    if (seen.has(sourceId)) return void issues.push({ row, reason: "Repeated ID" });
    const where = townFromAddress(address);
    if (!where) return void issues.push({ row, reason: "Can't read the town" });
    seen.add(sourceId);

    const lat = Number(r.location_y);
    const lng = Number(r.location_x);
    const hasPoint = Boolean(r.location_x && r.location_y) && lat > 17 && lat < 72 && lng > -180 && lng < -64;
    const email = clean(r.contact_email).toLowerCase();
    const site = clean(r.media_website);
    const url = site && !/^https?:\/\//i.test(site) ? `https://${site}` : site;
    const farm = {
      sourceId,
      name,
      ...where,
      address: address || null,
      point: hasPoint ? { lat, lng } : null,
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null,
      website: url && URL.canParse(url) && new URL(url).hostname.includes(".") ? url : null,
      description: clean(r.listing_desc).slice(0, 2000),
    };
    farms.push({ ...farm, hash: createHash("sha256").update(JSON.stringify(farm)).digest("hex") });
  });
  return { farms, issues };
}

/** Descriptions are written by farms and can contain an address or phone number. */
export function redactContact(text: string): string {
  return text
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "")
    .replace(/(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g, "")
    .replace(/\b\d{1,6}\s+(?:[NSEW]\.?\s+)?(?:[A-Z][\w'.-]*\s+){1,4}(?:Road|Rd|Street|St|Avenue|Ave|Lane|Ln|Drive|Dr|Highway|Hwy|Route|Rte|Way|Court|Ct|Boulevard|Blvd|Pike|Trail|Trl|Place|Pl|Circle|Cir)\b\.?/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}
