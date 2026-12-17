import { cookies } from "next/headers";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { hasCsrfGuard } from "@/lib/csrf";

const API_BASE = process.env.API_BASE_URL ?? "http://localhost:4000";

export async function POST(request: Request) {
  if (!hasCsrfGuard(request)) {
    return NextResponse.json({ success: false, error: { code: "VALIDASI_GAGAL", message: "Permintaan lintas situs ditolak" } }, { status: 403 });
  }
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("rg_at")?.value;
  if (!accessToken) {
    return NextResponse.json({ success: false, error: { code: "TIDAK_TERAUTENTIKASI", message: "Tanpa sesi" } }, { status: 401 });
  }

  const upstream = await fetch(`${API_BASE}/api/v1/auth/me`, {
    headers: { authorization: `Bearer ${accessToken}` },
  }).catch(() => null);
  if (!upstream?.ok) {
    return NextResponse.json({ success: false, error: { code: "TIDAK_TERAUTENTIKASI", message: "Sesi tidak valid" } }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { slug?: unknown };
  const slug = typeof body.slug === "string" ? body.slug : "";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 160) {
    return NextResponse.json({ success: false, error: { code: "VALIDASI_GAGAL", message: "Slug tidak valid" } }, { status: 400 });
  }

  revalidateTag(`website:${slug}`, { expire: 0 });
  revalidateTag(`website:${slug}:home`, { expire: 0 });
  revalidatePath("/");
  return NextResponse.json({ success: true, data: { revalidated: slug } });
}
