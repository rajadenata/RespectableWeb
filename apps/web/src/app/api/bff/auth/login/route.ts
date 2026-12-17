import { NextResponse } from "next/server";

const API_BASE = process.env.API_BASE_URL ?? "http://localhost:4000";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host && origin !== `http://${host}` && origin !== `https://${host}`) {
    return NextResponse.json({ success: false, error: { code: "VALIDASI_GAGAL", message: "Origin tidak diizinkan" } }, { status: 403 });
  }
  const form = await request.formData();
  const email = form.get("email");
  const password = form.get("password");
  if (typeof email !== "string" || !email || typeof password !== "string" || !password) {
    return NextResponse.json(
      { success: false, error: { code: "VALIDASI_GAGAL", message: "Email dan password wajib diisi" } },
      { status: 400 },
    );
  }

  const upstream = await fetch(`${API_BASE}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const body = (await upstream.json().catch(() => ({ success: false }))) as {
    success: boolean;
    data?: { user?: { id: string; email: string; name: string; role: string }; accessToken: string; refreshToken: string };
    error?: { code: string; message: string };
  };
  if (!upstream.ok || !body.success || !body.data) {
    return NextResponse.json(body, { status: upstream.status || 400 });
  }

  const isProd = process.env.NODE_ENV === "production" || process.env.COOKIE_SECURE === "true";
  const base = { httpOnly: true, sameSite: "lax", path: "/api/bff", secure: isProd } as const;
  const response = NextResponse.json(body.data.user ?? {}, { status: 200 });
  response.cookies.set("rg_at", body.data.accessToken, { ...base, maxAge: 15 * 60 });
  response.cookies.set("rg_rt", body.data.refreshToken, { ...base, maxAge: 7 * 24 * 60 * 60 });
  return response;
}
