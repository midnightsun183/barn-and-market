import { listSlugs } from "@bam/domain";
import type { MetadataRoute } from "next";
import { db } from "@/lib/server";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";
// One sitemap file may hold 50,000 addresses. Split it before the directory grows past that.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const farms = await listSlugs(db(), 0, 49_900);
  return [
    ...["", "/sell", "/claim", "/how-it-works", "/pricing", "/your-data", "/help", "/contact"].map((path) => ({ url: `${SITE_URL}${path}` })),
    ...farms.map((f) => ({ url: `${SITE_URL}/s/${f.slug}`, lastModified: f.updated_at })),
  ];
}
