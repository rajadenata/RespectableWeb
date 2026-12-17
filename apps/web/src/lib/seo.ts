import type { Metadata } from "next";
import type { SiteInfo } from "./public-api";

export function seoMetadata({
  site,
  title,
  description,
  path,
}: {
  site: SiteInfo;
  title: string;
  description?: string | null;
  path: string;
}): Metadata {
  const origin = (process.env.PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const url = `${origin}${path}`;
  const resolvedDescription = description || site.website.metaDescription || site.website.tagline || undefined;
  return {
    title,
    description: resolvedDescription,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: site.website.name,
      title,
      description: resolvedDescription,
      url,
    },
    twitter: { card: "summary_large_image", title, description: resolvedDescription },
  };
}
