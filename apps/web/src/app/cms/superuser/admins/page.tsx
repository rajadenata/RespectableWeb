"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, formatDate, jsonBody } from "@/lib/api";
import { Button, Empty, ErrorNote, PageHeader, Panel, StatusBadge } from "@/components/cms/ui";

interface AdminRow {
  id: string;
  name: string;
  email: string;
  status: string;
  lastLoginAt: string | null;
  websiteAdmins: Array<{ website: { id: string; name: string } }>;
}

interface WebsiteRow {
  id: string;
  name: string;
  slug: string;
}

export default function AdminManagementPage() {
  const [rows, setRows] = useState<AdminRow[]>([]);
  const [websites, setWebsites] = useState<WebsiteRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [assignment, setAssignment] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [adminResult, websiteResult] = await Promise.all([
        apiFetch<AdminRow[]>("superuser/admins"),
        apiFetch<WebsiteRow[]>("superuser/websites"),
      ]);
      setRows(adminResult.data);
      setWebsites(websiteResult.data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memuat Admin");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiFetch("superuser/admins", { method: "POST", ...jsonBody(form) });
      setForm({ name: "", email: "", password: "" });
      setNotice("Admin berhasil dibuat. Password awal harus diubah oleh Admin setelah login.");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal membuat Admin");
    } finally {
      setBusy(false);
    }
  }

  async function toggleStatus(row: AdminRow) {
    const status = row.status === "active" ? "disabled" : "active";
    try {
      await apiFetch(`superuser/admins/${row.id}/status`, { method: "PATCH", ...jsonBody({ status }) });
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal mengubah status");
    }
  }

  async function assign(row: AdminRow) {
    const websiteId = assignment[row.id];
    if (!websiteId) return;
    try {
      await apiFetch(`superuser/websites/${websiteId}/admins`, { method: "POST", ...jsonBody({ userId: row.id }) });
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menugaskan Admin");
    }
  }

  async function revoke(row: AdminRow, websiteId: string) {
    try {
      await apiFetch(`superuser/websites/${websiteId}/admins/${row.id}`, { method: "DELETE" });
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal mencabut penugasan");
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Manajemen Admin" description="Buat akun Admin, atur status, dan tugaskan ke website." />
      <ErrorNote message={error} />
      {notice ? <p className="rounded bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{notice}</p> : null}

      <Panel>
        <h2 className="mb-3 text-sm font-semibold">Tambah Admin</h2>
        <form className="grid gap-3 md:grid-cols-4 md:items-end" onSubmit={create}>
          <label className="space-y-1 text-sm"><span className="block font-medium">Nama</span><input className="w-full rounded border border-[var(--color-ink)]/20 px-3 py-1.5" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
          <label className="space-y-1 text-sm"><span className="block font-medium">Email</span><input className="w-full rounded border border-[var(--color-ink)]/20 px-3 py-1.5" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></label>
          <label className="space-y-1 text-sm"><span className="block font-medium">Password awal</span><input className="w-full rounded border border-[var(--color-ink)]/20 px-3 py-1.5" type="password" minLength={8} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required /></label>
          <Button type="submit" variant="primary" disabled={busy}>{busy ? "Menyimpan…" : "+ Buat Admin"}</Button>
        </form>
      </Panel>

      <Panel>
        <h2 className="mb-3 text-sm font-semibold">Daftar Admin</h2>
        {rows.length === 0 ? <Empty>Belum ada Admin.</Empty> : (
          <div className="space-y-3">
            {rows.map((row) => (
              <div key={row.id} className="rounded border border-[var(--color-ink)]/10 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium">{row.name} <span className="text-xs text-[var(--color-muted)]">{row.email}</span></p>
                    <p className="text-xs text-[var(--color-muted)]">Login terakhir: {formatDate(row.lastLoginAt)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={row.status} />
                    <Button onClick={() => void toggleStatus(row)}>{row.status === "active" ? "Nonaktifkan" : "Aktifkan"}</Button>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  {row.websiteAdmins.map((item) => (
                    <span key={item.website.id} className="rounded bg-[var(--color-primary)]/5 px-2 py-1">
                      {item.website.name}
                      <button className="ml-2 text-[var(--color-primary)] underline" onClick={() => void revoke(row, item.website.id)}>cabut</button>
                    </span>
                  ))}
                  <select
                    className="rounded border border-[var(--color-ink)]/20 px-2 py-1 text-xs"
                    value={assignment[row.id] ?? ""}
                    onChange={(event) => setAssignment({ ...assignment, [row.id]: event.target.value })}
                  >
                    <option value="">Pilih website…</option>
                    {websites.map((site) => <option key={site.id} value={site.id}>{site.name}</option>)}
                  </select>
                  <Button onClick={() => void assign(row)}>Tugaskan</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
