import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const API_BASE = process.env.API_BASE_URL ?? "http://localhost:4000";

export async function POST() {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get("rg_rt")?.value;
  if (refreshToken) {
    await fetch(`${API_BASE}/api/v1/auth/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    }).catch(() => undefined);
  }
  const response = NextResponse.json({ success: true, data: { loggedOut: true } });
  const base = { httpOnly: true, sameSite: "lax", path: "/api/bff", maxAge: 0 } as const;
  response.cookies.set("rg_at", "", { ...base, secure: process.env.COOKIE_SECURE === "true" });
  response.cookies.set("rg_rt", "", { ...base, secure: process.env.COOKIE_SECURE === "true" });
  return response;
}
