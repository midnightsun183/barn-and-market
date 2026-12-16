import type { SellerKind } from "./location.ts";

export const KIND_LABEL: Record<SellerKind, string> = {
  farm: "Farm",
  stand: "Farm stand",
  csa: "CSA",
  gardener: "Backyard garden",
  restaurant_store: "Store or kitchen",
  market: "Farmers market",
};
export const KINDS = Object.keys(KIND_LABEL) as SellerKind[];

export function slugify(text: string): string {
  return (
    text
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 70)
      .replace(/-+$/, "") || "farm"
  );
}
