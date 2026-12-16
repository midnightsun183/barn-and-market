import { read, sql, type Database } from "@bam/db";
import type { SellerKind, Visibility } from "../rules/location.ts";
import type { Where } from "../rules/where.ts";

export interface Center {
  lat: number;
  lng: number;
  label: string;
}
export type Resolved = { found: true; center: Center } | { found: false; reason: "unknown" | "empty" } | { found: false; reason: "choose"; choices: string[] };

/** Turn what someone typed into a spot on the map. */
export async function resolveWhere(db: Database, where: Where): Promise<Resolved> {
  if (!where) return { found: false, reason: "empty" };
  if (where.type === "point") return { found: true, center: { lat: where.lat, lng: where.lng, label: "you" } };
  return read(db, null, async (trx) => {
    const coords = [sql<number>`ST_Y(point::geometry)`.as("lat"), sql<number>`ST_X(point::geometry)`.as("lng")] as const;
    if (where.type === "zip") {
      const zip = await trx.selectFrom("zip_codes").select(coords).where("code", "=", where.code).executeTakeFirst();
      return zip ? { found: true, center: { ...zip, label: where.code } } : { found: false, reason: "unknown" };
    }
    let query = trx.selectFrom("towns").select(["name", "state", ...coords]).where(sql`lower(name)`, "=", where.name.toLowerCase());
    if (where.state) query = query.where("state", "=", where.state);
    const towns = await query.orderBy("state").limit(60).execute();
    const [only] = towns;
    if (!only) return { found: false, reason: "unknown" };
    if (towns.length > 1) return { found: false, reason: "choose", choices: towns.map((t) => `${t.name}, ${t.state}`) };
    return { found: true, center: { lat: only.lat, lng: only.lng, label: `${only.name}, ${only.state}` } };
  });
}

export interface ListingCard {
  id: string;
  slug: string;
  name: string;
  kind: SellerKind;
  claimed: boolean;
  description: string;
  offerings: string;
  town: string;
  state: string;
  lat: number;
  lng: number;
  exact: boolean;
  meters: number | null;
}

const escapeLike = (text: string) => text.replace(/[\\%_]/g, "\\$&");

/** The one directory search. The home page, list and map all use it. */
export async function searchDirectory(
  db: Database,
  options: { text?: string; kinds?: SellerKind[]; near?: { lat: number; lng: number }; claimedOnly?: boolean; limit?: number; offset?: number },
): Promise<{ listings: ListingCard[]; more: boolean }> {
  const limit = Math.min(Math.max(options.limit ?? 30, 1), 200);
  const offset = Math.min(Math.max(options.offset ?? 0, 0), 2000);
  const text = options.text?.trim().toLowerCase().slice(0, 80);
  return read(db, null, async (trx) => {
    const here = options.near ? sql`ST_SetSRID(ST_MakePoint(${options.near.lng}, ${options.near.lat}), 4326)::geography` : null;
    let query = trx
      .selectFrom("seller_accounts as s")
      .innerJoin("places as p", "p.seller_account_id", "s.id")
      .select([
        "s.id", "s.slug", "s.name", "s.kind", "s.offerings", "p.town", "p.state", "p.point_is_exact as exact",
        sql<boolean>`s.status = 'claimed'`.as("claimed"),
        sql<string>`left(s.description, 220)`.as("description"),
        sql<number>`ST_Y(p.point::geometry)`.as("lat"),
        sql<number>`ST_X(p.point::geometry)`.as("lng"),
        (here ? sql<number | null>`ST_Distance(p.point, ${here})` : sql<number | null>`null::float8`).as("meters"),
      ])
      // Said here as well as in RLS, so an admin or member never sees removed farms in search.
      .where("s.status", "in", options.claimedOnly ? ["claimed"] : ["unclaimed", "claimed"]);
    if (options.kinds?.length) query = query.where("s.kind", "in", options.kinds);
    if (text) {
      const pattern = `%${escapeLike(text)}%`;
      query = query.where(
        sql<boolean>`(lower(s.name) like ${pattern} or lower(s.offerings) like ${pattern} or ${text} <% lower(s.name) or ${text} <% lower(s.offerings) or lower(p.town) = ${text})`,
      );
    }
    const ordered = here
      ? query.orderBy(sql`p.point <-> ${here}`)
      : text
        ? query.orderBy(sql`word_similarity(${text}, lower(s.name)) desc`)
        : query.orderBy(sql`s.status = 'claimed' desc`);
    const rows = await ordered.orderBy("s.name").orderBy("s.id").limit(limit + 1).offset(offset).execute();
    return { listings: rows.slice(0, limit), more: rows.length > limit };
  });
}

export interface SellerPage extends ListingCard {
  websiteUrl: string | null;
  visibility: Visibility;
  address: string | null;
}

export async function getSeller(db: Database, slug: string): Promise<SellerPage | null> {
  const row = await read(db, null, (trx) =>
    trx
      .selectFrom("seller_accounts as s")
      .innerJoin("places as p", "p.seller_account_id", "s.id")
      .select([
        "s.id", "s.slug", "s.name", "s.kind", "s.description", "s.offerings", "s.website_url as websiteUrl",
        "p.town", "p.state", "p.visibility", "p.public_address as address", "p.point_is_exact as exact",
        sql<boolean>`s.status = 'claimed'`.as("claimed"),
        sql<number>`ST_Y(p.point::geometry)`.as("lat"),
        sql<number>`ST_X(p.point::geometry)`.as("lng"),
      ])
      .where("s.slug", "=", slug)
      .executeTakeFirst(),
  );
  return row ? { ...row, meters: null } : null;
}

export function listSlugs(db: Database, page: number, size: number) {
  return read(db, null, (trx) =>
    trx.selectFrom("seller_accounts").select(["slug", "updated_at"]).where("status", "in", ["unclaimed", "claimed"]).orderBy("id").limit(size).offset(page * size).execute(),
  );
}
export async function countListings(db: Database): Promise<number> {
  const row = await read(db, null, (trx) =>
    trx.selectFrom("seller_accounts").select((eb) => eb.fn.countAll<string>().as("n")).where("status", "in", ["unclaimed", "claimed"]).executeTakeFirstOrThrow(),
  );
  return Number(row.n);
}
