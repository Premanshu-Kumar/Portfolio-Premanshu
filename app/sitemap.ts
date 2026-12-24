import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/work", "/stack", "/contact"].map((path) => ({ url: `https://premanshu.netlify.app${path || "/"}` }));
}
