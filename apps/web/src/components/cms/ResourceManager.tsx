"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiFetch, formatDate, jsonBody, pageQuery } from "@/lib/api";
import { revalidateWebsite } from "@/lib/revalidate";
import { useCms } from "./CmsProvider";
import { MediaPicker } from "./MediaPicker";
import { RichTextEditor } from "./RichTextEditor";
import { Button, Empty, ErrorNote, Modal, PageHeader, Panel, StatusBadge } from "./ui";

export interface FieldDef {
  name: string;
  label: string;
  type: "text" | "textarea" | "richtext" | "datetime" | "media" | "select" | "json" | "number";
  options?: Array<{ value: string; label: string }>;
  required?: boolean;
  placeholder?: string;
  help?: string;
  clientOnly?: boolean;
}

export interface ColumnDef {
  key: string;
  label: string;
  render?: (row: Record<string, unknown>) => React.ReactNode;
}

export interface ResourceConfig {
  key: string;
  title: string;
  description?: string;
  fields: FieldDef[];
  columns: ColumnDef[];
  defaults: Record<string, unknown>;
  detailHref?: (row: Record<string, unknown>) => string;
  searchPlaceholder?: string;
  reorderPath?: string;
  extraFilters?: Array<{ key: string; label: string; placeholder?: string }>;
}

function toDatetimeLocal(value: unknown): string {
  if (!value) return "";
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function emptyForm(config: ResourceConfig, row?: Record<string, unknown> | null) {
  const form: Record<string, unknown> = {};
  for (const field of config.fields) {
    const value = row?.[field.name] ?? config.defaults[field.name] ?? "";
    if (field.type === "datetime") {
      form[field.name] = toDatetimeLocal(value);
    } else if (field.type === "json" && value && typeof value === "object") {
      form[field.name] = JSON.stringify(value, null, 2);
    } else {
      form[field.name] = value ?? "";
    }
  }
  return form;
}

export function ResourceManager({ config }: { config: ResourceConfig }) {
  const { websiteId, website } = useCms();
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [form, setForm] = useState<Record<string, unknown>>({});
  const [baseline, setBaseline] = useState("{}");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!websiteId) return;
    setLoading(true);
    setError(null);
    try {
      const result = await apiFetch<Array<Record<string, unknown>>>(
        `admin/websites/${websiteId}/${config.key}${pageQuery({ q, status, limit: 50, ...filters })}`,
      );
      setRows(result.data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memuat data");
    } finally {
      setLoading(false);
    }
  }, [websiteId, config.key, q, status, filters]);

  useEffect(() => {
    void load();
  }, [load]);

  function startCreate() {
    setEditing(null);
    const next = emptyForm(config);
    setForm(next);
    setBaseline(JSON.stringify(next));
    setError(null);
    setOpen(true);
  }

  function startEdit(row: Record<string, unknown>) {
    setEditing(row);
    const next = emptyForm(config, row);
    setForm(next);
    setBaseline(JSON.stringify(next));
    setError(null);
    setOpen(true);
  }

  const dirty = open && JSON.stringify(form) !== baseline;

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  function closeModal() {
    if (dirty && !window.confirm("Perubahan belum tersimpan akan hilang. Tutup formulir?")) return;
    setOpen(false);
  }

  function buildPayload() {
    const payload: Record<string, unknown> = {};
    for (const field of config.fields) {
      const raw = form[field.name];
      if (field.clientOnly) continue;
      if (field.type === "json") {
        if (typeof raw === "string" && raw.trim() === "") {
          payload[field.name] = undefined;
          continue;
        }
        try {
          payload[field.name] = typeof raw === "string" ? JSON.parse(raw) : raw;
        } catch {
          throw new Error(`${field.label} harus berupa JSON yang valid`);
        }
        continue;
      }
      if (field.type === "number") {
        payload[field.name] = raw === "" || raw === undefined ? undefined : Number(raw);
        continue;
      }
      if (field.type === "datetime") {
        payload[field.name] = raw ? new Date(String(raw)).toISOString() : field.required ? undefined : null;
        continue;
      }
      if (field.type === "media") {
        payload[field.name] = raw || null;
        continue;
      }
      if (raw === "" || raw === undefined || raw === null) {
        if (field.name === "slug") {
          // Slug kosong berarti biarkan sistem membuat/mempertahankan slug saat ini.
          continue;
        }
        payload[field.name] = field.required ? undefined : raw === null ? null : "";
        continue;
      }
      payload[field.name] = raw;
    }
    return payload;
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = buildPayload();
      const id = editing?.id as string | undefined;
      let savedId = id;
      if (id) {
        await apiFetch(`admin/websites/${websiteId}/${config.key}/${id}`, { method: "PATCH", ...jsonBody(payload) });
      } else {
        const created = await apiFetch<{ id: string }>(`admin/websites/${websiteId}/${config.key}`, {
          method: "POST",
          ...jsonBody(payload),
        });
        savedId = created.data.id;
      }
      const schedule = String(form.publishAt ?? "");
      if (savedId && schedule) {
        await apiFetch(`admin/websites/${websiteId}/${config.key}/${savedId}/publish`, {
          method: "POST",
          ...jsonBody({ publishedAt: new Date(schedule).toISOString() }),
        });
      }
      setOpen(false);
      await revalidateWebsite(website?.slug);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  async function action(row: Record<string, unknown>, verb: "publish" | "archive" | "restore" | "delete") {
    if (verb === "delete" && !window.confirm("Hapus konten ini? Data dapat dipulihkan oleh Superuser.")) return;
    if (verb === "publish" && !window.confirm("Publikasikan konten ini sekarang?")) return;
    if (verb === "archive" && !window.confirm("Arsipkan konten ini? Konten tidak lagi tampil publik.")) return;
    try {
      await apiFetch(`admin/websites/${websiteId}/${config.key}/${row.id}${verb === "delete" ? "" : `/${verb}`}`, {
        method: verb === "delete" ? "DELETE" : "POST",
        ...(verb === "delete" ? {} : jsonBody({})),
      });
      await revalidateWebsite(website?.slug);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Aksi gagal");
    }
  }

  async function moveRow(index: number, direction: -1 | 1) {
    if (!config.reorderPath) return;
    const target = index + direction;
    if (target < 0 || target >= rows.length) return;
    const next = [...rows];
    [next[index], next[target]] = [next[target], next[index]];
    setRows(next);
    try {
      await apiFetch(`admin/websites/${websiteId}/${config.reorderPath}`, {
        method: "PUT",
        ...jsonBody({ ids: next.map((row) => row.id) }),
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menyimpan urutan");
      await load();
    }
  }

  return (
    <div>
      <PageHeader
        title={config.title}
        description={config.description}
        actions={
          <Button variant="primary" onClick={startCreate}>
            + Tambah
          </Button>
        }
      />
      <ErrorNote message={error} />

      <Panel className="mt-3">
        <div className="mb-3 flex flex-wrap gap-2">
          <input
            className="min-w-[200px] flex-1 rounded border border-[var(--color-ink)]/20 px-3 py-1.5 text-sm"
            placeholder={config.searchPlaceholder ?? "Cari…"}
            value={q}
            onChange={(event) => setQ(event.target.value)}
          />
          <select className="rounded border border-[var(--color-ink)]/20 px-2 py-1.5 text-sm" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">Semua status</option>
            <option value="draft">draft</option>
            <option value="published">published</option>
            <option value="archived">archived</option>
          </select>
          {(config.extraFilters ?? []).map((filter) => (
            <input
              key={filter.key}
              className="min-w-[140px] rounded border border-[var(--color-ink)]/20 px-3 py-1.5 text-sm"
              placeholder={filter.placeholder ?? filter.label}
              aria-label={filter.label}
              value={filters[filter.key] ?? ""}
              onChange={(event) => setFilters({ ...filters, [filter.key]: event.target.value })}
            />
          ))}
          <Button onClick={() => void load()}>Muat ulang</Button>
        </div>

        {loading ? (
          <p className="py-6 text-center text-sm text-[var(--color-muted)]">Memuat…</p>
        ) : rows.length === 0 ? (
          <Empty>Belum ada data.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-[var(--color-ink)]/10 text-xs uppercase tracking-wide text-[var(--color-muted)]">
                <tr>
                  {config.columns.map((column) => (
                    <th key={column.key} className="px-2 py-2">
                      {column.label}
                    </th>
                  ))}
                  <th className="px-2 py-2">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={String(row.id)} className="border-b border-[var(--color-ink)]/5 align-top">
                    {config.columns.map((column) => (
                      <td key={column.key} className="px-2 py-2">
                        {column.render ? column.render(row) : String(row[column.key] ?? "—")}
                      </td>
                    ))}
                    <td className="px-2 py-2">
                      <div className="flex flex-wrap gap-1">
                        {config.reorderPath ? (
                          <>
                            <Button
                              variant="ghost"
                              className="px-2 py-1 text-xs"
                              disabled={rows.indexOf(row) === 0}
                              onClick={() => void moveRow(rows.indexOf(row), -1)}
                            >
                              ↑
                            </Button>
                            <Button
                              variant="ghost"
                              className="px-2 py-1 text-xs"
                              disabled={rows.indexOf(row) === rows.length - 1}
                              onClick={() => void moveRow(rows.indexOf(row), 1)}
                            >
                              ↓
                            </Button>
                          </>
                        ) : null}
                        <Button variant="ghost" className="px-2 py-1 text-xs" onClick={() => startEdit(row)}>
                          Ubah
                        </Button>
                        {config.detailHref ? (
                          <Link className="rounded px-2 py-1 text-xs hover:bg-[var(--color-primary)]/5" href={config.detailHref(row)}>
                            Item
                          </Link>
                        ) : null}
                        {row.status === "published" ? (
                          <Button variant="ghost" className="px-2 py-1 text-xs" onClick={() => void action(row, "archive")}>
                            Arsip
                          </Button>
                        ) : row.deletedAt ? (
                          <Button variant="ghost" className="px-2 py-1 text-xs" onClick={() => void action(row, "restore")}>
                            Pulihkan
                          </Button>
                        ) : (
                          <Button variant="ghost" className="px-2 py-1 text-xs" onClick={() => void action(row, "publish")}>
                            Publish
                          </Button>
                        )}
                        <Button variant="danger" className="px-2 py-1 text-xs" onClick={() => void action(row, "delete")}>
                          Hapus
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Modal open={open} title={`${editing ? "Ubah" : "Tambah"} ${config.title}`} onClose={closeModal}>
        <form className="space-y-3" onSubmit={save}>
          {config.fields.map((field) => (
            <div key={field.name}>
              {field.type === "richtext" ? (
                <RichTextEditor
                  label={field.label}
                  value={String(form[field.name] ?? "")}
                  onChange={(html) => setForm((current) => ({ ...current, [field.name]: html }))}
                />
              ) : field.type === "media" ? (
                <MediaPicker
                  label={field.label}
                  value={(form[field.name] as string) || null}
                  onChange={(id) => setForm((current) => ({ ...current, [field.name]: id }))}
                />
              ) : (
                <label className="block space-y-1">
                  <span className="text-sm font-medium">{field.label}</span>
                  {field.type === "textarea" || field.type === "json" ? (
                    <textarea
                      className="min-h-[90px] w-full rounded border border-[var(--color-ink)]/20 px-3 py-2 font-mono text-xs"
                      value={String(form[field.name] ?? "")}
                      placeholder={field.placeholder}
                      onChange={(event) => setForm((current) => ({ ...current, [field.name]: event.target.value }))}
                    />
                  ) : field.type === "select" ? (
                    <select
                      className="w-full rounded border border-[var(--color-ink)]/20 px-3 py-2 text-sm"
                      value={String(form[field.name] ?? "")}
                      onChange={(event) => setForm((current) => ({ ...current, [field.name]: event.target.value }))}
                    >
                      <option value="">—</option>
                      {field.options?.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      className="w-full rounded border border-[var(--color-ink)]/20 px-3 py-2 text-sm"
                      type={field.type === "datetime" ? "datetime-local" : field.type === "number" ? "number" : "text"}
                      value={String(form[field.name] ?? "")}
                      placeholder={field.placeholder}
                      required={field.required}
                      onChange={(event) => setForm((current) => ({ ...current, [field.name]: event.target.value }))}
                    />
                  )}
                  {field.help ? <span className="block text-xs text-[var(--color-muted)]">{field.help}</span> : null}
                </label>
              )}
            </div>
          ))}
          <ErrorNote message={error} />
          <div className="flex justify-end gap-2 border-t border-[var(--color-ink)]/10 pt-3">
            <Button type="button" onClick={closeModal}>
              Batal
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? "Menyimpan…" : "Simpan"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function statusColumn(): ColumnDef {
  return { key: "status", label: "Status", render: (row) => <StatusBadge status={String(row.status ?? "draft")} /> };
}

export function dateColumn(key: string, label: string): ColumnDef {
  return { key, label, render: (row) => formatDate(row[key] as string | null) };
}
