import type { MetadataRoute } from "next";
import { SITE_ORIGIN } from "@/lib/site-origin";

const publicPaths = [
  "/",
  "/solo",
  "/solo/petris",
  "/simulation",
  "/simulation/rps",
  "/privacy",
  "/terms",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPaths.map((path) => ({ url: new URL(path, SITE_ORIGIN).href }));
}
