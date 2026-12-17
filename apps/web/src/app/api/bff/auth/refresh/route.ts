import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const API_BASE = process.env.API_BASE_URL ?? "http://localhost:4000";

// Single-flight: request paralel dengan token yang sama menunggu hasil yang sama.
const pending = new Map<string, Promise<Response>>();

export async function POST() {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get("rg_rt")?.value ?? "";
  const key = `refresh:${refreshToken || "anonymous"}`;

  const existing = pending.get(key);
  if (existing) return existing;

  const task = (async () => {
    const upstream = await fetch(`${API_BASE}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    const body = (await upstream.json().catch(() => ({ success: false }))) as {
      success: boolean;
      data?: { accessToken: string; refreshToken: string };
      error?: { code: string; message: string };
    };
    if (!upstream.ok || !body.success || !body.data) {
      return NextResponse.json(body, { status: upstream.status || 401 });
    }
    const isProd = process.env.NODE_ENV === "production" || process.env.COOKIE_SECURE === "true";
    const base = { httpOnly: true, sameSite: "lax", path: "/api/bff", secure: isProd } as const;
    const response = NextResponse.json(body.data);
    response.cookies.set("rg_at", body.data.accessToken, { ...base, maxAge: 15 * 60 });
    response.cookies.set("rg_rt", body.data.refreshToken, { ...base, maxAge: 7 * 24 * 60 * 60 });
    return response;
  })();

  pending.set(key, task);
  try {
    return await task;
  } finally {
    pending.delete(key);
  }
}
