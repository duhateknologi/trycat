import type { MetadataRoute } from "next";
import { guides } from "@/features/panduan/registry";

const site = "https://try-cat.web.id";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date("2026-12-10");
  const newest = new Date(guides.reduce((a, g) => (g.updated > a ? g.updated : a), "2026-12-10"));
  return [
    { url: site, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${site}/panduan`, lastModified: newest, changeFrequency: "weekly", priority: 0.8 },
    ...guides.map((g) => ({ url: `${site}/panduan/${g.slug}`, lastModified: new Date(g.updated), changeFrequency: "monthly" as const, priority: 0.7 })),
    { url: `${site}/syarat`, lastModified, changeFrequency: "yearly", priority: 0.3 },
    { url: `${site}/privasi`, lastModified, changeFrequency: "yearly", priority: 0.3 },
  ];
}
