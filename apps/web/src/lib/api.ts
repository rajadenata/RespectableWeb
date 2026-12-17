export interface ApiMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta?: ApiMeta;
  error?: { code: string; message: string; details?: unknown };
}

export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

async function request(path: string, init: RequestInit = {}, retry = true): Promise<Response> {
  const headers = new Headers(init.headers);
  if (init.method && !["GET", "HEAD"].includes(init.method.toUpperCase())) headers.set("x-csrf", "1");
  if (!(init.body instanceof FormData) && init.body !== undefined && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  const response = await fetch(`/api/bff/proxy/${path}`, { ...init, headers, cache: "no-store" });
  if (response.status === 401 && retry) {
    const refreshed = await fetch("/api/bff/auth/refresh", { method: "POST" });
    if (refreshed.ok) return request(path, init, false);
  }
  return response;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<ApiEnvelope<T>> {
  const response = await request(path, init);
  const body = (await response.json().catch(() => ({ success: false, error: { code: "ERROR_INTERNAL", message: "Respons tidak valid" } }))) as ApiEnvelope<T>;
  if (!response.ok || !body.success) {
    throw new ApiClientError(response.status, body.error?.code ?? "ERROR_INTERNAL", body.error?.message ?? "Permintaan gagal", body.error?.details);
  }
  return body;
}

export function jsonBody(value: unknown): RequestInit {
  return { body: JSON.stringify(value) };
}

export function pageQuery(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

export function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}
