import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const API_BASE = process.env.API_BASE_URL ?? "http://localhost:4000";

export async function GET() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("rg_at")?.value ?? "";
  const upstream = await fetch(`${API_BASE}/api/v1/auth/me`, {
    headers: { authorization: `Bearer ${accessToken}` },
  }).catch(() => null);
  if (!upstream) {
    return NextResponse.json({ success: false, error: { code: "TIDAK_TERAUTENTIKASI", message: "No session" } }, { status: 401 });
  }
  const body = (await upstream.json().catch(() => ({ success: false }))) as { success: boolean; data?: unknown };
  if (!body.success) return NextResponse.json(body, { status: 401 });
  return NextResponse.json(body);
}
