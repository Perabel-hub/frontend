import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { SITE_ORIGIN } from "@/lib/site-origin";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = (await headers()).get("host");

  return {
    // Crawlers need to reach HTML pages to read their noindex headers.
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: host === new URL(SITE_ORIGIN).host ? `${SITE_ORIGIN}/sitemap.xml` : undefined,
  };
}
