import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteUrl } from "@/app/layout";
import { Article } from "@/features/panduan/article";
import { findGuide, guides } from "@/features/panduan/registry";

export const dynamicParams = false;
export const generateStaticParams = () => guides.map((g) => ({ slug: g.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const guide = findGuide((await params).slug);
  if (!guide) return {};
  const url = `/panduan/${guide.slug}`;
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: url },
    openGraph: { type: "article", title: guide.title, description: guide.description, url, publishedTime: guide.published, modifiedTime: guide.updated },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const guide = findGuide((await params).slug);
  if (!guide) notFound();
  const url = `${siteUrl}/panduan/${guide.slug}`;
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: guide.heading,
      description: guide.description,
      inLanguage: "id-ID",
      datePublished: guide.published,
      dateModified: guide.updated,
      mainEntityOfPage: url,
      author: { "@type": "Organization", name: "Try CAT", url: siteUrl },
      publisher: { "@type": "Organization", name: "Try CAT", url: siteUrl },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Beranda", item: siteUrl },
        { "@type": "ListItem", position: 2, name: "Panduan", item: `${siteUrl}/panduan` },
        { "@type": "ListItem", position: 3, name: guide.heading, item: url },
      ],
    },
  ];
  return (
    <>
      <Article guide={guide} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </>
  );
}
