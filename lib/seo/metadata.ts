import type { Metadata } from "next";
import { siteConfig } from "@/lib/seo/site";

/**
 * Per-route metadata with a correct canonical and matching Open Graph / Twitter
 * cards. `title` is the short segment before the layout template suffix.
 */
export function buildPageMetadata(opts: {
  title: string;
  description?: string;
  path: `/${string}`;
  ogTitle?: string;
}): Metadata {
  const description = opts.description ?? siteConfig.description;
  const ogDescription = opts.description ?? siteConfig.ogDescription;
  const pageTitle = opts.ogTitle ?? `${opts.title} · ${siteConfig.name}`;

  return {
    title: opts.title,
    description,
    alternates: { canonical: opts.path },
    openGraph: {
      title: pageTitle,
      description: ogDescription,
      url: opts.path,
      type: "website",
      locale: siteConfig.locale,
      siteName: siteConfig.name,
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: pageTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description: ogDescription,
      images: ["/opengraph-image"],
      ...(siteConfig.twitterHandle
        ? { site: siteConfig.twitterHandle, creator: siteConfig.twitterHandle }
        : {}),
    },
  };
}