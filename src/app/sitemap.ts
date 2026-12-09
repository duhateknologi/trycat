import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/harga", "/syarat", "/privasi"].map((path) => ({ url: `https://try-cat.web.id${path}` }));
}
