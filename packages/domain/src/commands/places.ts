import { sql, type Tx } from "@bam/db";
import { UnknownTownError } from "../errors.ts";
import { publicLocation, type Point, type SellerKind, type Visibility } from "../rules/location.ts";

export const geography = (p: Point) => sql<string>`ST_SetSRID(ST_MakePoint(${p.lng}, ${p.lat}), 4326)::geography`;

export async function findTown(trx: Tx, town: string, state: string): Promise<{ name: string; state: string; point: Point }> {
  const row = await trx
    .selectFrom("towns")
    .select(["name", "state", sql<number>`ST_Y(point::geometry)`.as("lat"), sql<number>`ST_X(point::geometry)`.as("lng")])
    .where(sql`lower(name)`, "=", town.trim().toLowerCase())
    .where("state", "=", state)
    .executeTakeFirst();
  if (!row) throw new UnknownTownError();
  return { name: row.name, state: row.state, point: { lat: row.lat, lng: row.lng } };
}

/** People type an address, not a map point. Keep the point we had if the address is still the same. */
async function knownPoint(trx: Tx, sellerId: string, place: { town: string; state: string; address: string | null }): Promise<Point | null> {
  if (!place.address) return null;
  const row = await trx
    .selectFrom("places")
    .select([sql<number>`ST_Y(point::geometry)`.as("lat"), sql<number>`ST_X(point::geometry)`.as("lng")])
    .where("seller_account_id", "=", sellerId)
    .where("point_is_exact", "=", true)
    .where("public_address", "=", place.address)
    .where(sql`lower(town)`, "=", place.town.trim().toLowerCase())
    .where("state", "=", place.state)
    .executeTakeFirst();
  return row ?? null;
}

/** The only way a location is saved: splits it into what's public and what's private. */
export async function savePlace(
  trx: Tx,
  seller: { id: string; kind: SellerKind; claimed: boolean },
  place: { town: string; state: string; address: string | null; visibility: Visibility; exactPoint?: Point | null },
): Promise<void> {
  const town = await findTown(trx, place.town, place.state);
  const shown = publicLocation({
    kind: seller.kind,
    claimed: seller.claimed,
    visibility: place.visibility,
    address: place.address,
    exactPoint: place.exactPoint ?? (await knownPoint(trx, seller.id, place)),
    townPoint: town.point,
  });
  const values = {
    town: town.name,
    state: town.state,
    visibility: shown.visibility,
    public_address: shown.address,
    point: geography(shown.point),
    point_is_exact: shown.pointIsExact,
  };
  const { id } = await trx
    .insertInto("places")
    .values({ seller_account_id: seller.id, ...values })
    .onConflict((c) => c.column("seller_account_id").doUpdateSet(values))
    .returning("id")
    .executeTakeFirstOrThrow();
  // A hidden address from an unclaimed farm is not stored at all: we don't need it.
  if (place.address && (seller.claimed || shown.visibility === "exact")) {
    await trx
      .insertInto("private_places")
      .values({ place_id: id, address: place.address })
      .onConflict((c) => c.column("place_id").doUpdateSet({ address: place.address as string }))
      .execute();
  } else {
    await trx.deleteFrom("private_places").where("place_id", "=", id).execute();
  }
}
