import { read, type Database } from "@bam/db";

export async function getMe(db: Database, userId: string) {
  return read(db, userId, async (trx) => {
    const profile = await trx.selectFrom("profiles").select(["id", "display_name", "primary_role", "deleted_at"]).where("id", "=", userId).executeTakeFirst();
    const admin = await trx.selectFrom("admins").select("profile_id").where("profile_id", "=", userId).executeTakeFirst();
    return profile && !profile.deleted_at ? { ...profile, isAdmin: Boolean(admin) } : null;
  });
}

export function mySellers(db: Database, userId: string) {
  return read(db, userId, (trx) =>
    trx
      .selectFrom("memberships as m")
      .innerJoin("seller_accounts as s", "s.id", "m.seller_account_id")
      .innerJoin("places as p", "p.seller_account_id", "s.id")
      .select(["s.id", "s.slug", "s.name", "s.kind", "p.town", "p.state", "p.visibility", "s.description", "s.offerings", "s.updated_at", "m.role"])
      .where("m.profile_id", "=", userId)
      .where("s.status", "in", ["unclaimed", "claimed"])
      .orderBy("s.name")
      .execute(),
  );
}

export function myClaims(db: Database, userId: string) {
  return read(db, userId, (trx) =>
    trx
      .selectFrom("claims as c")
      .innerJoin("seller_accounts as s", "s.id", "c.seller_account_id")
      .select(["c.id", "c.status", "s.name", "s.slug"])
      .where("c.profile_id", "=", userId)
      .where("c.status", "in", ["code_sent", "in_review"])
      .execute(),
  );
}

/** Includes the private address, so RLS returns nothing unless this person runs the farm. */
export async function getSellerToEdit(db: Database, userId: string, sellerId: string) {
  const row = await read(db, userId, (trx) =>
    trx
      .selectFrom("memberships as m")
      .innerJoin("seller_accounts as s", "s.id", "m.seller_account_id")
      .innerJoin("places as p", "p.seller_account_id", "s.id")
      .leftJoin("private_places as a", "a.place_id", "p.id")
      .select(["s.id", "s.slug", "s.name", "s.kind", "s.description", "s.offerings", "s.website_url", "s.payment_note", "p.town", "p.state", "p.visibility", "a.address", "m.role", "s.updated_at"])
      .where("m.profile_id", "=", userId)
      .where("s.id", "=", sellerId)
      .where("s.status", "in", ["unclaimed", "claimed"])
      .executeTakeFirst(),
  );
  return row ?? null;
}

/** RLS returns nothing to anyone but an admin. */
export function adminQueues(db: Database, userId: string) {
  return read(db, userId, async (trx) => {
    const claims = await trx
      .selectFrom("claims as c")
      .innerJoin("seller_accounts as s", "s.id", "c.seller_account_id")
      .innerJoin("admins as a", (j) => j.on("a.profile_id", "=", userId))
      .select(["c.id", "c.evidence", "c.attempts", "c.created_at", "s.name", "s.slug", "s.status as farmStatus"])
      .where("c.status", "=", "in_review")
      .orderBy("c.created_at")
      .limit(100)
      .execute();
    const removals = await trx
      .selectFrom("removal_requests as r")
      .innerJoin("seller_accounts as s", "s.id", "r.seller_account_id")
      .select(["r.id", "r.requester_email", "r.reason", "r.created_at", "s.name", "s.slug"])
      .where("r.status", "=", "open")
      .orderBy("r.created_at")
      .limit(100)
      .execute();
    const failedNotices = await trx
      .selectFrom("notices")
      .select(["id", "kind", "last_error", "created_at"])
      .where("status", "=", "failed")
      .orderBy("created_at", "desc")
      .limit(50)
      .execute();
    const jobs = await trx.selectFrom("job_runs").selectAll().orderBy("name").execute();
    return { claims, removals, failedNotices, jobs };
  });
}
