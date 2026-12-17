import { headers } from "next/headers";

export const revalidate = 3600;

export async function GET() {
  const requestHeaders = await headers();
  const host = requestHeaders.get("host") ?? "localhost";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "http";
  const origin = (process.env.PUBLIC_SITE_URL ?? `${protocol}://${host}`).replace(/\/$/, "");
  const body = `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
