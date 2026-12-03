import type { Metadata } from "next";
import type { Article, Category, User } from "@prisma/client";
import { absoluteUrl } from "@/lib/utils";

const siteName = "KelechiUgoh.com";

export const defaultMetadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: {
    default: "KelechiUgoh.com — Global Perspectives, Humanitarian Impact",
    template: "%s | KelechiUgoh.com",
  },
  description:
    "Verified global perspectives, humanitarian reporting, policy analysis, and original editorial by Kelechi Kestermartins Ugoh.",
  applicationName: siteName,
  keywords: [
    "Kelechi Ugoh",
    "Kelechi Kestermartins Ugoh",
    "Nigeria news",
    "humanitarian news",
    "global perspectives",
  ],
  authors: [{ name: "Kelechi Kestermartins Ugoh", url: absoluteUrl("/about") }],
  openGraph: {
    type: "website",
    siteName,
    title: "KelechiUgoh.com",
    description: "Global Perspectives, Humanitarian Impact & Curated News.",
    images: [{ url: absoluteUrl("/og-default.svg"), width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "KelechiUgoh.com",
    description: "Global Perspectives, Humanitarian Impact & Curated News.",
  },
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
};

export function articleMetadata(
  article: Article & { category: Category; author: Pick<User, "name"> },
): Metadata {
  const url = `/news/${article.slug}`;
  return {
    title: article.metaTitle ?? article.title,
    description: article.metaDescription ?? article.excerpt ?? article.dek ?? undefined,
    alternates: { canonical: article.canonicalUrl ?? url },
    openGraph: {
      type: "article",
      title: article.metaTitle ?? article.title,
      description: article.metaDescription ?? article.excerpt ?? undefined,
      url,
      images: [
        {
          url: article.ogImageUrl ?? article.featuredImageUrl,
          width: 1200,
          height: 630,
          alt: article.featuredImageAlt ?? article.title,
        },
      ],
      publishedTime: article.publishedAt?.toISOString(),
      section: article.category.name,
      tags: [article.category.name],
    },
    twitter: {
      card: "summary_large_image",
      title: article.metaTitle ?? article.title,
      description: article.metaDescription ?? article.excerpt ?? undefined,
      images: [article.ogImageUrl ?? article.featuredImageUrl],
    },
  };
}

export function newsArticleJsonLd(
  article: Article & { category: Category; author: Pick<User, "name"> },
) {
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.metaDescription ?? article.excerpt,
    image: [article.featuredImageUrl],
    datePublished: article.publishedAt?.toISOString(),
    dateModified: article.updatedAt.toISOString(),
    author: {
      "@type": "Person",
      name: article.author.name ?? "Kelechi Kestermartins Ugoh",
      url: absoluteUrl("/about"),
    },
    publisher: {
      "@type": "Organization",
      name: "KelechiUgoh.com",
      url: absoluteUrl(),
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/brand/mark.svg"),
      },
    },
    mainEntityOfPage: absoluteUrl(`/news/${article.slug}`),
    articleSection: article.category.name,
    isAccessibleForFree: true,
  };
}
