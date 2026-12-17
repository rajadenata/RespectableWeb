export async function revalidateWebsite(slug?: string | null) {
  if (!slug) return;
  await fetch("/api/bff/revalidate", {
    method: "POST",
    cache: "no-store",
    headers: { "content-type": "application/json", "x-csrf": "1" },
    body: JSON.stringify({ slug }),
  }).catch(() => undefined);
}
