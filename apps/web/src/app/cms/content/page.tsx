"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { SECTION_DEFAULT_DATA, SECTION_METAS, type SectionKey } from "@respectable/shared";
import { apiFetch, formatDate, jsonBody } from "@/lib/api";
import { revalidateWebsite } from "@/lib/revalidate";
import { useCms } from "@/components/cms/CmsProvider";
import { MediaPicker } from "@/components/cms/MediaPicker";
import { RichTextEditor } from "@/components/cms/RichTextEditor";
import { Button, ErrorNote, PageHeader, Panel, StatusBadge } from "@/components/cms/ui";

interface SectionRow {
  sectionKey: SectionKey;
  sectionCode: string;
  hasDraft: boolean;
  draftUpdatedAt: string | null;
  publishedAt: string | null;
  version: number;
  publishedData: Record<string, unknown>;
  draftData: Record<string, unknown> | null;
}

type Row = Record<string, string>;

function mergeDefaults(key: SectionKey, value: Record<string, unknown> | null | undefined) {
  return { ...SECTION_DEFAULT_DATA[key], ...(value ?? {}) } as Record<string, unknown>;
}

function RowEditor({
  rows,
  columns,
  onChange,
  addLabel,
}: {
  rows: Row[];
  columns: Array<{ key: string; label: string; placeholder?: string }>;
  onChange: (rows: Row[]) => void;
  addLabel: string;
}) {
  return (
    <div className="space-y-2">
      {rows.map((row, index) => (
        <div key={index} className="flex flex-wrap items-end gap-2 rounded border border-[var(--color-ink)]/10 p-2">
          {columns.map((column) => (
            <label key={column.key} className="min-w-[120px] flex-1 space-y-1">
              <span className="block text-xs text-[var(--color-muted)]">{column.label}</span>
              <input
                className="w-full rounded border border-[var(--color-ink)]/20 px-2 py-1 text-sm"
                value={row[column.key] ?? ""}
                placeholder={column.placeholder}
                onChange={(event) => {
                  const next = [...rows];
                  next[index] = { ...next[index], [column.key]: event.target.value };
                  onChange(next);
                }}
              />
            </label>
          ))}
          <Button type="button" variant="danger" onClick={() => onChange(rows.filter((_, position) => position !== index))}>
            Hapus
          </Button>
        </div>
      ))}
      <Button type="button" onClick={() => onChange([...rows, Object.fromEntries(columns.map((column) => [column.key, ""]))])}>
        + {addLabel}
      </Button>
    </div>
  );
}

function ListField({ name, value, onChange }: { name: string; value: unknown; onChange: (value: unknown) => void }) {
  if (name === "missions") {
    const text = Array.isArray(value) ? (value as string[]).join("\n") : "";
    return (
      <textarea
        className="min-h-[110px] w-full rounded border border-[var(--color-ink)]/20 px-3 py-2 text-sm"
        value={text}
        placeholder="Satu misi per baris"
        onChange={(event) => onChange(event.target.value.split("\n"))}
      />
    );
  }
  if (name === "values") {
    return (
      <RowEditor
        rows={(value as Row[]) ?? []}
        columns={[
          { key: "title", label: "Nilai", placeholder: "Integritas" },
          { key: "description", label: "Deskripsi", placeholder: "Penjelasan singkat" },
        ]}
        onChange={onChange}
        addLabel="Nilai"
      />
    );
  }
  if (name === "items") {
    return (
      <RowEditor
        rows={(value as Row[]) ?? []}
        columns={[
          { key: "label", label: "Label", placeholder: "Anggota" },
          { key: "value", label: "Nilai", placeholder: "1.200" },
          { key: "suffix", label: "Akhiran", placeholder: "+" },
        ]}
        onChange={(rows) => onChange(rows.map((row, index) => ({ ...row, sortOrder: index + 1 })))}
        addLabel="Item statistik"
      />
    );
  }
  if (name === "socialLinks") {
    return (
      <RowEditor
        rows={(value as Row[]) ?? []}
        columns={[
          { key: "platform", label: "Platform", placeholder: "instagram" },
          { key: "label", label: "Label", placeholder: "@akun" },
          { key: "url", label: "URL", placeholder: "https://" },
        ]}
        onChange={onChange}
        addLabel="Tautan sosial"
      />
    );
  }
  if (name === "navLinks") {
    return (
      <div className="space-y-2">
        <p className="text-xs text-[var(--color-muted)]">
          Kolom <strong>Anak dropdown</strong> berisi JSON array. Contoh:{" "}
          <code className="rounded bg-[var(--color-ink)]/10 px-1">
            [{"{ \"label\": \"Berita\", \"url\": \"/berita\" }"}]
          </code>
          . Kosongkan untuk tautan biasa.
        </p>
        <RowEditor
          rows={((value as Row[]) ?? []).map((row) => ({
            ...row,
            children:
              typeof row.children === "string"
                ? row.children
                : row.children
                  ? JSON.stringify(row.children)
                  : "",
          }))}
          columns={[
            { key: "label", label: "Label", placeholder: "Profil" },
            { key: "url", label: "URL", placeholder: "/profil" },
            { key: "children", label: "Anak dropdown (JSON)", placeholder: '[]' },
          ]}
          onChange={onChange}
          addLabel="Tautan navigasi"
        />
      </div>
    );
  }
  if (name === "quotes") {
    return (
      <RowEditor
        rows={(value as Row[]) ?? []}
        columns={[
          { key: "name", label: "Nama Pimpinan", placeholder: "KH. Heru Saiful Anwar, M.A" },
          { key: "role", label: "Jabatan", placeholder: "Pimpinan Pondok" },
          { key: "text", label: "Isi Kutipan", placeholder: "Tulis kutipan..." },
        ]}
        onChange={onChange}
        addLabel="Kutipan pimpinan"
      />
    );
  }
  return (
    <textarea
      className="min-h-[90px] w-full rounded border border-[var(--color-ink)]/20 px-3 py-2 font-mono text-xs"
      value={JSON.stringify(value ?? [], null, 2)}
      onChange={(event) => {
        try {
          onChange(JSON.parse(event.target.value));
        } catch {
          // biarkan input sementara tidak valid
        }
      }}
    />
  );
}

export default function ContentPage() {
  const { websiteId, website } = useCms();
  const [sections, setSections] = useState<SectionRow[]>([]);
  const [selected, setSelected] = useState<SectionKey>("hero");
  const [data, setData] = useState<Record<string, unknown>>({});
  const [baseline, setBaseline] = useState("{}");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const current = sections.find((section) => section.sectionKey === selected);
  const meta = useMemo(() => SECTION_METAS.find((section) => section.key === selected)!, [selected]);

  const load = useCallback(
    async (key: SectionKey = selected) => {
      if (!websiteId) return;
      setLoading(true);
      setError(null);
      try {
        const result = await apiFetch<SectionRow[]>(`admin/websites/${websiteId}/content`);
        setSections(result.data);
        const row = result.data.find((section) => section.sectionKey === key);
        const next = mergeDefaults(key, row?.draftData ?? row?.publishedData);
        setData(next);
        setBaseline(JSON.stringify(next));
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Gagal memuat section");
      } finally {
        setLoading(false);
      }
    },
    [websiteId, selected],
  );

  useEffect(() => {
    void load(selected);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [websiteId, selected]);

  const dirty = JSON.stringify(data) !== baseline;

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  function selectSection(key: SectionKey) {
    if (dirty && !window.confirm("Perubahan belum tersimpan akan hilang. Lanjutkan?")) return;
    setSelected(key);
  }

  function buildPayload() {
    const payload: Record<string, unknown> = {};
    for (const field of meta.fields) {
      let value = data[field.field];
      if (field.field === "missions" && Array.isArray(value)) value = (value as string[]).filter((item) => item.trim() !== "");
      if (field.field === "values" && Array.isArray(value)) {
        value = (value as Row[]).filter((row) => row.title?.trim() || row.description?.trim());
      }
      if (field.field === "items" && Array.isArray(value)) {
        value = (value as Row[]).filter((row) => row.label?.trim() || row.value?.trim());
      }
      if (field.field === "socialLinks" && Array.isArray(value)) {
        value = (value as Row[]).filter((row) => row.platform?.trim() || row.url?.trim());
      }
      if (field.field === "navLinks" && Array.isArray(value)) {
        value = (value as Row[])
          .filter((row) => row.label?.trim() || row.url?.trim())
          .map((row) => {
            const next: Record<string, unknown> = { label: row.label, url: row.url };
            if (row.children?.trim()) {
              try {
                const parsed = JSON.parse(row.children);
                if (Array.isArray(parsed) && parsed.length > 0) next.children = parsed;
              } catch {
                // biarkan anak tidak valid diabaikan
              }
            }
            return next;
          });
      }
      if (field.field === "quotes" && Array.isArray(value)) {
        value = (value as Row[]).filter((row) => row.name?.trim() || row.text?.trim());
      }
      if (typeof value === "string" && value.trim() === "" && !field.required) continue;
      if (value === null && !field.required) continue;
      payload[field.field] = value;
    }
    return payload;
  }

  async function saveDraft() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiFetch(`admin/websites/${websiteId}/sections/${selected}`, { method: "PATCH", ...jsonBody({ data: buildPayload() }) });
      setNotice("Draft tersimpan.");
      await load(selected);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menyimpan draft");
    } finally {
      setBusy(false);
    }
  }

  async function publish() {
    if (!window.confirm("Publikasikan section ini? Draft akan menggantikan konten publik saat ini.")) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiFetch(`admin/websites/${websiteId}/sections/${selected}/publish`, { method: "POST", ...jsonBody({}) });
      await revalidateWebsite(website?.slug);
      setNotice("Section dipublikasikan.");
      await load(selected);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal mempublikasikan");
    } finally {
      setBusy(false);
    }
  }

  async function discard() {
    if (!window.confirm("Buang draft section ini?")) return;
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`admin/websites/${websiteId}/sections/${selected}/discard-draft`, { method: "POST", ...jsonBody({}) });
      setNotice("Draft dibuang.");
      await load(selected);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal membuang draft");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Konten Section"
        description="Section tetap sistem. Simpan draft, publikasikan, atau buang draft. Item koleksi dikelola dari menu Berita, Kegiatan, Galeri, dan Cabang."
        actions={
          <Link className="rounded border border-[var(--color-ink)]/20 bg-white px-3 py-1.5 text-sm" href="/cms/preview">
            Pratinjau
          </Link>
        }
      />
      <ErrorNote message={error} />
      {notice ? <p className="mb-3 rounded bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{notice}</p> : null}

      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <Panel className="h-fit">
          <nav className="space-y-1" aria-label="Daftar section">
            {SECTION_METAS.map((section) => {
              const row = sections.find((item) => item.sectionKey === section.key);
              return (
                <button
                  key={section.key}
                  className={`flex w-full items-center justify-between rounded px-2 py-2 text-left text-sm ${selected === section.key ? "bg-[var(--color-primary)] text-white" : "hover:bg-[var(--color-primary)]/5"}`}
                  onClick={() => selectSection(section.key)}
                >
                  <span>
                    <span className="mr-2 text-xs opacity-70">{section.code}</span>
                    {section.label}
                  </span>
                  {row?.hasDraft ? <span className={`h-2 w-2 rounded-full ${selected === section.key ? "bg-white" : "bg-amber-500"}`} title="Ada draft" /> : null}
                </button>
              );
            })}
          </nav>
        </Panel>

        <Panel>
          {loading ? (
            <p className="py-8 text-center text-sm text-[var(--color-muted)]">Memuat…</p>
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-ink)]/10 pb-3">
                <div>
                  <h2 className="font-semibold">
                    {meta.code} · {meta.label}
                  </h2>
                  <p className="text-xs text-[var(--color-muted)]">
                    Versi {current?.version ?? 1} · Publikasi terakhir {formatDate(current?.publishedAt)} ·{" "}
                    {current?.hasDraft ? "Draft belum dipublikasikan" : "Tidak ada draft"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {current?.hasDraft ? <StatusBadge status="draft" /> : null}
                  <Button onClick={() => void discard()} disabled={busy || !current?.hasDraft}>
                    Buang draft
                  </Button>
                  <Button onClick={() => void saveDraft()} disabled={busy}>
                    Simpan draft
                  </Button>
                  <Button variant="primary" onClick={() => void publish()} disabled={busy || !current?.hasDraft}>
                    Publish
                  </Button>
                </div>
              </div>

              <div className="space-y-4">
                {meta.fields.map((field) => (
                  <div key={field.field}>
                    {field.type === "rich-text" ? (
                      <RichTextEditor
                        label={`${field.label}${field.required ? " *" : ""}`}
                        value={String(data[field.field] ?? "")}
                        onChange={(html) => setData((currentData) => ({ ...currentData, [field.field]: html }))}
                      />
                    ) : field.type === "media" ? (
                      <MediaPicker
                        label={field.label}
                        value={(data[field.field] as string) || null}
                        onChange={(id) => setData((currentData) => ({ ...currentData, [field.field]: id }))}
                      />
                    ) : field.type === "list" ? (
                      <div>
                        <span className="mb-1 block text-sm font-medium">
                          {field.label}
                          {field.required ? " *" : ""}
                        </span>
                        <ListField
                          name={field.field}
                          value={data[field.field]}
                          onChange={(value) => setData((currentData) => ({ ...currentData, [field.field]: value }))}
                        />
                      </div>
                    ) : (
                      <label className="block space-y-1">
                        <span className="text-sm font-medium">
                          {field.label}
                          {field.required ? " *" : ""}
                        </span>
                        <input
                          className="w-full rounded border border-[var(--color-ink)]/20 px-3 py-2 text-sm"
                          value={String(data[field.field] ?? "")}
                          placeholder={field.placeholder}
                          onChange={(event) => setData((currentData) => ({ ...currentData, [field.field]: event.target.value }))}
                        />
                      </label>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </Panel>
      </div>
    </div>
  );
}
