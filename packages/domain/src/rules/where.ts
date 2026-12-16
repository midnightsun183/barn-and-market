import { stateCode } from "./states.ts";

export type Where =
  | { type: "zip"; code: string }
  | { type: "town"; name: string; state: string | null }
  | { type: "point"; lat: number; lng: number }
  | null;

/** Reads "14850", "Ithaca, NY", "Ithaca New York", "Ithaca" or "42.44,-76.50". */
export function parseWhere(text: string | null | undefined): Where {
  const t = (text ?? "").trim().replace(/\s+/g, " ");
  if (!t || t.length > 80) return null;
  const zip = /^(\d{5})(-\d{4})?$/.exec(t);
  if (zip?.[1]) return { type: "zip", code: zip[1] };
  const point = /^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/.exec(t);
  if (point) {
    const lat = Number(point[1]);
    const lng = Number(point[2]);
    return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { type: "point", lat, lng } : null;
  }
  if (/\d/.test(t)) return null;
  const comma = t.lastIndexOf(",");
  if (comma > 0) {
    const state = stateCode(t.slice(comma + 1));
    return state ? { type: "town", name: t.slice(0, comma).trim(), state } : null;
  }
  const words = t.split(" ");
  for (const n of [2, 1]) {
    if (words.length <= n) continue;
    const state = stateCode(words.slice(-n).join(" "));
    if (state) return { type: "town", name: words.slice(0, -n).join(" "), state };
  }
  return { type: "town", name: t, state: null };
}
