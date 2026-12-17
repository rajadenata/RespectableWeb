import { headers } from "next/headers";
import { publicFetch, type ResolveResult, type SitemapData } from "@/lib/public-api";

export const revalidate = 3600;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const requestHeaders = await headers();
  const host = requestHeaders.get("host") ?? "localhost";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "http";
  const origin = (process.env.PUBLIC_SITE_URL ?? `${protocol}://${host}`).replace(/\/$/, "");
  const resolved = await publicFetch<ResolveResult>(`/resolve?host=${encodeURIComponent(host)}`, { revalidate: 300 });
  const sitemap = await publicFetch<SitemapData>(`/websites/${resolved.data.slug}/sitemap`);

  const urls = sitemap.data.entries
    .map(
      (entry) =>
        `  <url><loc>${escapeXml(`${origin}${entry.path}`)}</loc><lastmod>${escapeXml(entry.lastModified)}</lastmod></url>`,
    )
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8" } });
}
