export function hasCsrfGuard(request: Request): boolean {
  if (request.headers.get("x-csrf") === "1") return true;
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("host");
  return Boolean(host && (origin === `http://${host}` || origin === `https://${host}`));
}
