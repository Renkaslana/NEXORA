import type { Metadata } from "next";

export const SITE_URL = "https://speco.nour.web.id";

export interface SeoPageInput {
  title: string;
  description: string;
  /** Path absolut tanpa domain, misalnya /laptop/advan-workplus-lp001. */
  path: string;
  image?: string;
}

/** Metadata halaman dengan canonical yang benar. Root layout sengaja tidak punya canonical global. */
export function seoMetadata({ title, description, path, image = "/brand/speco-logo.png" }: SeoPageInput): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "id_ID",
      url: `${SITE_URL}${path}`,
      siteName: "SPECO Indonesia",
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
