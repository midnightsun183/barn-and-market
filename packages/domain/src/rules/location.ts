// THE rule for what the public may see about a location. Nothing else decides this.
//
//   market                       exact is fine, it's a public site
//   unclaimed farm from USDA     town only: nobody there has agreed to more
//   gardener                     town only, whatever they pick; shared after accepting (Release 2)
//   claimed farm, stand or CSA   the farm chooses
//
// Hidden places are pinned to the town center, never near the real spot. A blurred
// pin in a rural area can still point at the only house around.
export type Visibility = "exact" | "area" | "on_acceptance";
export type SellerKind = "farm" | "stand" | "csa" | "gardener" | "restaurant_store" | "market";
export interface Point {
  lat: number;
  lng: number;
}

export function allowedVisibility(kind: SellerKind, claimed: boolean, wanted: Visibility): Visibility {
  if (kind === "market") return "exact";
  if (!claimed) return "area";
  if (kind === "gardener" && wanted === "exact") return "on_acceptance";
  return wanted;
}

export function publicLocation(place: {
  kind: SellerKind;
  claimed: boolean;
  visibility: Visibility;
  address: string | null;
  exactPoint: Point | null;
  townPoint: Point;
}): { visibility: Visibility; address: string | null; point: Point; pointIsExact: boolean } {
  const visibility = allowedVisibility(place.kind, place.claimed, place.visibility);
  if (visibility !== "exact") return { visibility, address: null, point: place.townPoint, pointIsExact: false };
  return {
    visibility,
    address: place.address,
    point: place.exactPoint ?? place.townPoint,
    pointIsExact: place.exactPoint !== null,
  };
}

/** Distances are rounded so nobody can work out a spot from several of them. */
export function formatDistance(meters: number, exact: boolean): string {
  const miles = meters / 1609.344;
  if (miles < 1) return exact ? "Under a mile" : "In your town";
  const text = `${Math.round(miles)} ${Math.round(miles) === 1 ? "mile" : "miles"}`;
  return exact ? text : `About ${text}`;
}
