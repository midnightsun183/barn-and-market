import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic"; // read SITE_ENV when asked, not when built

export default function robots(): MetadataRoute.Robots {
  // Previews and test sites must never show up in search engines.
  if (process.env.SITE_ENV !== "production") return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/sell/", "/settings", "/search"] }, sitemap: `${SITE_URL}/sitemap.xml` };
}
