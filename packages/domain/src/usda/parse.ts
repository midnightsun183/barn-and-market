// Reads a USDA local food directory export.
// If a column we depend on is missing, stop: guessing could publish the wrong thing.
import { createHash } from "node:crypto";
import type { SellerKind } from "../rules/location.ts";
import { stateCode } from "../rules/states.ts";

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

/** "12 Mill Rd, Ithaca, New York 14850" --> Ithaca, NY */
export function townFromAddress(address: string): { town: string; state: string } | null {
  const parts = address.replace(/,?\s*(USA|United States)\.?$/i, "").split(",").map((p) => p.trim()).filter(Boolean);
  const last = parts.at(-1)?.replace(/\s*\d{5}(-\d{4})?$/, "").trim();
  if (last === "" && parts.length > 2) parts.pop();
  const state = stateCode((parts.at(-1) ?? "").replace(/\s*\d{5}(-\d{4})?$/, ""));
  const town = parts.at(-2);
  return state && town && !/\d/.test(town) ? { town, state } : null;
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
