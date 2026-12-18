import type { Metadata } from "next";

// Canonical origin used for absolute URLs in metadata, the sitemap and robots.
// Set NEXT_PUBLIC_SITE_URL in the deployment environment; localhost is the
// development fallback so relative OG paths still resolve.
export const SITE_NAME = "BuildBench";
export const SITE_TAGLINE = "From Idea to Engineering Reality";
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
).replace(/\/+$/, "");

type PageMetaInput = {
  title: string;
  description: string;
  /** Route path beginning with a slash, e.g. "/learning/rover-build". */
  path: string;
  image?: { url: string; alt?: string };
  noIndex?: boolean;
};

/**
 * One shape for every route's metadata so shared links differ in title,
 * description and canonical instead of all repeating the root defaults.
 */
export function pageMetadata({
  title,
  description,
  path,
  image,
  noIndex,
}: PageMetaInput): Metadata {
  // Absolute, because Next otherwise resolves OG images against the request
  // origin (localhost:PORT) instead of SITE_URL in development.
  const images = image
    ? [{ url: new URL(image.url, `${SITE_URL}/`).toString(), alt: image.alt ?? title }]
    : undefined;
  const fullTitle = `${title} · ${SITE_NAME}`;

  return {
    // absolute: nested layouts (e.g. /learning) otherwise reset the root title
    // template, which left the module and rover pages without the site suffix.
    title: { absolute: fullTitle },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: fullTitle,
      description,
      url: path,
      ...(images ? { images } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: fullTitle,
      description,
      ...(images ? { images } : {}),
    },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}
