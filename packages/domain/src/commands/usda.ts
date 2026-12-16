// USDA import, one batch at a time. Safe to repeat.
//
//   record --> on the removed list? ------------------> skip, forever
//          --> already linked to a farm?
//                 claimed -> leave everything alone
//                 unclaimed, unchanged -> leave alone
//                 unclaimed, changed   -> update
//          --> same name and town as another farm? ---> link it, don't make a twin
//          --> otherwise -----------------------------> new unclaimed farm
import { sql } from "@bam/db";
import { z } from "zod";
import { defineCommand } from "../command.ts";
import { redactContact, type UsdaFarm } from "../usda/parse.ts";
import { KINDS } from "../rules/labels.ts";
import { savePlace } from "./places.ts";
import { newSlug } from "./sellers.ts";

const outcomes = { created: 0, updated: 0, unchanged: 0, linked: 0, claimed: 0, removed: 0, unknownTown: 0 };
export type ImportCounts = typeof outcomes;

export const importUsdaBatch = defineCommand({
  name: "importUsdaBatch",
  input: z.object({
    source: z.string().min(1).max(60),
    kind: z.enum(KINDS),
    farms: z.array(z.custom<UsdaFarm>((v) => typeof v === "object" && v !== null && "sourceId" in v && "hash" in v)).max(500),
  }),
  allow: "system",
  async run(ctx, { source, kind, farms }) {
    const counts: ImportCounts = { ...outcomes };
    for (const farm of farms) counts[await importOne(farm)]++;
    return counts;

    async function importOne(farm: UsdaFarm): Promise<keyof ImportCounts> {
      const removed = await ctx.trx
        .selectFrom("removed_farms")
        .select("source_id")
        .where("source", "=", source)
        .where("source_id", "=", farm.sourceId)
        .executeTakeFirst();
      if (removed) return "removed";

      const town = await ctx.trx
        .selectFrom("towns")
        .select("id")
        .where(sql`lower(name)`, "=", farm.town.toLowerCase())
        .where("state", "=", farm.state)
        .executeTakeFirst();
      if (!town) return "unknownTown";

      const linked = await ctx.trx
        .selectFrom("seeded_farms as f")
        .innerJoin("seller_accounts as s", "s.id", "f.seller_account_id")
        .select(["s.id", "s.status", "s.kind", "f.content_hash"])
        .where("f.source", "=", source)
        .where("f.source_id", "=", farm.sourceId)
        .forUpdate()
        .executeTakeFirst();

      if (linked) {
        const unchanged = linked.content_hash === farm.hash;
        await ctx.trx
          .updateTable("seeded_farms")
          .set({ last_seen_at: ctx.now, contact_email: farm.email, content_hash: farm.hash })
          .where("source", "=", source)
          .where("source_id", "=", farm.sourceId)
          .execute();
        if (linked.status !== "unclaimed") return "claimed";
        if (unchanged) return "unchanged";
        await ctx.trx.updateTable("seller_accounts").set(publicDetails(farm, linked.kind === "market")).where("id", "=", linked.id).execute();
        await savePlace(ctx.trx, { id: linked.id, kind: linked.kind, claimed: false }, { ...farm, exactPoint: farm.point, visibility: "area" });
        return "updated";
      }

      const twin = await ctx.trx
        .selectFrom("seller_accounts as s")
        .innerJoin("places as p", "p.seller_account_id", "s.id")
        .select(["s.id", "s.status"])
        .where(sql`lower(s.name)`, "=", farm.name.toLowerCase())
        .where(sql`lower(p.town)`, "=", farm.town.toLowerCase())
        .where("p.state", "=", farm.state)
        .executeTakeFirst();
      if (twin?.status === "removed") {
        await ctx.trx.insertInto("removed_farms").values({ source, source_id: farm.sourceId }).execute();
        return "removed";
      }

      const sellerId = twin?.id ?? (await create(farm));
      await ctx.trx
        .insertInto("seeded_farms")
        .values({ source, source_id: farm.sourceId, seller_account_id: sellerId, contact_email: farm.email, content_hash: farm.hash, last_seen_at: ctx.now })
        .execute();
      return twin ? "linked" : "created";
    }

    async function create(farm: UsdaFarm): Promise<string> {
      const { id } = await ctx.trx
        .insertInto("seller_accounts")
        .values({ slug: await newSlug(ctx.trx, farm.name, farm.town, farm.state), kind, status: "unclaimed", ...publicDetails(farm, kind === "market") })
        .returning("id")
        .executeTakeFirstOrThrow();
      await savePlace(ctx.trx, { id, kind, claimed: false }, { ...farm, exactPoint: farm.point, visibility: "area" });
      return id;
    }
  },
});

const publicDetails = (farm: UsdaFarm, isMarket: boolean) => ({
  name: farm.name,
  description: isMarket ? farm.description : redactContact(farm.description),
  website_url: farm.website,
});

export const saveTowns = defineCommand({
  name: "saveTowns",
  input: z.object({
    towns: z.array(z.object({ name: z.string().min(1), state: z.string().length(2), lat: z.number(), lng: z.number() })).max(1000).default([]),
    zips: z.array(z.object({ code: z.string().regex(/^\d{5}$/), lat: z.number(), lng: z.number() })).max(1000).default([]),
  }),
  allow: "system",
  async run(ctx, { towns, zips }) {
    if (towns.length > 0) {
      await sql`insert into towns (name, state, point)
        select distinct on (t.name, t.state) t.name, t.state, ST_SetSRID(ST_MakePoint(t.lng, t.lat), 4326)::geography
        from jsonb_to_recordset(${JSON.stringify(towns)}::jsonb) as t(name text, state text, lat float8, lng float8)
        on conflict (name, state) do update set point = excluded.point`.execute(ctx.trx);
    }
    if (zips.length > 0) {
      await sql`insert into zip_codes (code, point)
        select distinct on (z.code) z.code, ST_SetSRID(ST_MakePoint(z.lng, z.lat), 4326)::geography
        from jsonb_to_recordset(${JSON.stringify(zips)}::jsonb) as z(code text, lat float8, lng float8)
        on conflict (code) do update set point = excluded.point`.execute(ctx.trx);
    }
    return { towns: towns.length, zips: zips.length };
  },
});
