"use client";

import { useState } from "react";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/bff/auth/login", { method: "POST", body: form });
      const body = (await response.json().catch(() => ({}))) as { success?: boolean; error?: { message?: string } };
      if (!response.ok) {
        setError(body.error?.message ?? "Login gagal");
        return;
      }
      const next = new URLSearchParams(window.location.search).get("next");
      window.location.href = next && next.startsWith("/cms") ? next : "/cms";
    } catch {
      setError("Tidak dapat menghubungi server");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--color-surface)] px-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 rounded-lg border border-[var(--color-ink)]/10 bg-white p-6 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="h-8 w-8 rounded-sm bg-[var(--color-primary)]" aria-hidden="true" />
            <h1 className="text-lg font-semibold">Masuk CMS</h1>
          </div>
          <p className="text-sm text-[var(--color-muted)]">Respectable Generation</p>
        </div>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Email</span>
          <input className="w-full rounded border border-[var(--color-ink)]/20 px-3 py-2" name="email" type="email" autoComplete="username" required />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Password</span>
          <input className="w-full rounded border border-[var(--color-ink)]/20 px-3 py-2" name="password" type="password" autoComplete="current-password" required />
        </label>
        {error ? <p className="rounded bg-[var(--color-primary)]/10 px-3 py-2 text-sm text-[var(--color-primary)]">{error}</p> : null}
        <button className="w-full rounded bg-[var(--color-primary)] px-4 py-2 text-white disabled:opacity-60" type="submit" disabled={loading}>
          {loading ? "Memproses…" : "Masuk"}
        </button>
      </form>
    </main>
  );
}
