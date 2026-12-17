import type { APIRequestContext } from "playwright/test";

export const API_BASE = process.env.API_BASE_URL ?? "http://127.0.0.1:4000";
export const API = `${API_BASE}/api/v1`;

export const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@respectable.local";
export const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "DevPassword123!";
export const SUPER_EMAIL = process.env.E2E_SUPER_EMAIL ?? "superuser@respectable.local";
export const SUPER_PASSWORD = process.env.E2E_SUPER_PASSWORD ?? "DevPassword123!";

export function authHeader(token: string) {
  return { Authorization: `Bearer ${token}` };
}

export async function loginApi(request: APIRequestContext, email: string, password: string): Promise<string> {
  const response = await request.post(`${API}/auth/login`, { data: { email, password } });
  if (!response.ok()) throw new Error(`Login gagal: ${response.status()} ${await response.text()}`);
  const body = (await response.json()) as { data: { accessToken: string } };
  return body.data.accessToken;
}

export async function adminWebsiteId(request: APIRequestContext, token: string, slug = "respectable"): Promise<string> {
  const response = await request.get(`${API}/auth/me`, { headers: authHeader(token) });
  const body = (await response.json()) as { data: { websites: Array<{ id: string; slug: string }> } };
  const website = body.data.websites.find((item) => item.slug === slug);
  if (!website) throw new Error(`Website ${slug} tidak tersedia untuk Admin`);
  return website.id;
}

export async function superuserWebsiteId(request: APIRequestContext, token: string, slug: string): Promise<string> {
  const response = await request.get(`${API}/superuser/websites`, { headers: authHeader(token) });
  const body = (await response.json()) as { data: Array<{ id: string; slug: string }> };
  const website = body.data.find((item) => item.slug === slug);
  if (!website) throw new Error(`Website ${slug} tidak ditemukan`);
  return website.id;
}

export async function getPublishedHero(request: APIRequestContext, token: string, websiteId: string) {
  const response = await request.get(`${API}/admin/websites/${websiteId}/sections/hero`, { headers: authHeader(token) });
  const body = (await response.json()) as { data: { publishedData: Record<string, unknown> } };
  return body.data.publishedData;
}

