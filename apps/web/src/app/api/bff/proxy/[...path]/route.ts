import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { hasCsrfGuard } from "@/lib/csrf";

const API_BASE = process.env.API_BASE_URL ?? "http://localhost:4000";

type ProxyContext = {
  params: Promise<{ path: string[] }>;
};

async function proxy(request: NextRequest, context: ProxyContext) {
  if (!["GET", "HEAD", "OPTIONS"].includes(request.method) && !hasCsrfGuard(request)) {
    return NextResponse.json({ success: false, error: { code: "VALIDASI_GAGAL", message: "Permintaan lintas situs ditolak" } }, { status: 403 });
  }
  const { path } = await context.params;
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("rg_at")?.value ?? "";
  const apiPath = [...path].filter(Boolean).join("/");
  const url = `${API_BASE}/api/v1/${apiPath}${request.nextUrl.search}`;

  const headers = new Headers(request.headers);
  headers.set("Authorization", `Bearer ${accessToken}`);
  if (!headers.has("content-type") && request.method !== "GET" && request.method !== "HEAD") {
    headers.set("content-type", "application/json");
  }

  const init: RequestInit = { method: request.method, headers };
  if (!["GET", "HEAD"].includes(request.method)) {
    init.body = await request.arrayBuffer();
  }

  const upstream = await fetch(url, init);
  const body = await upstream.arrayBuffer();
  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    if (!["content-encoding", "connection", "transfer-encoding"].includes(key)) responseHeaders.set(key, value);
  });
  responseHeaders.set("content-length", String(body.byteLength));
  return new Response(body, { status: upstream.status, headers: responseHeaders });
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const PUT = proxy;
export const DELETE = proxy;
