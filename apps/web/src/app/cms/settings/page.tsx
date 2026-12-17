"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_THEME,
  THEME_ALLOWED_FONTS,
  THEME_CONTAINERS,
  THEME_RADII,
  contrastRatio,
  type Theme,
} from "@respectable/shared";
import { apiFetch, jsonBody } from "@/lib/api";
import { revalidateWebsite } from "@/lib/revalidate";
import { useCms } from "@/components/cms/CmsProvider";
import { Button, ErrorNote, PageHeader, Panel } from "@/components/cms/ui";

interface SettingsRow {
  id: string;
  websiteId: string;
  tagline: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  theme: Theme | Record<string, never>;
  themeVersion: number;
}

const COLOR_FIELDS: Array<{ key: keyof Theme["colors"]; label: string }> = [
  { key: "primary", label: "Primer" },
  { key: "primaryDark", label: "Primer gelap" },
  { key: "primarySoft", label: "Primer lembut" },
  { key: "accent", label: "Aksen" },
  { key: "accentSoft", label: "Aksen lembut" },
  { key: "surface", label: "Permukaan" },
  { key: "ink", label: "Teks" },
  { key: "muted", label: "Teks redup" },
];

function normalizeTheme(value: SettingsRow["theme"] | undefined): Theme {
  if (!value || Object.keys(value).length === 0) return DEFAULT_THEME;
  return value as Theme;
}

export default function SettingsPage() {
  const { user, websiteId, website } = useCms();
  const isSuperuser = user?.role === "superuser";
  const [settings, setSettings] = useState<SettingsRow | null>(null);
  const [theme, setTheme] = useState<Theme>(DEFAULT_THEME);
  const [tagline, setTagline] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!websiteId || !isSuperuser) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await apiFetch<SettingsRow>(`superuser/websites/${websiteId}/settings`);
      setSettings(result.data);
      setTheme(normalizeTheme(result.data.theme));
      setTagline(result.data.tagline ?? "");
      setMetaTitle(result.data.metaTitle ?? "");
      setMetaDescription(result.data.metaDescription ?? "");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memuat pengaturan");
    } finally {
      setLoading(false);
    }
  }, [websiteId, isSuperuser]);

  useEffect(() => {
    void load();
  }, [load]);

  function setColor(key: keyof Theme["colors"], value: string) {
    setTheme((current) => ({ ...current, colors: { ...current.colors, [key]: value } }));
  }

  const contrast = [
    { label: "Teks / permukaan", ratio: contrastRatio(theme.colors.ink, theme.colors.surface) },
    { label: "Putih / primer", ratio: contrastRatio("#ffffff", theme.colors.primary) },
    { label: "Teks / aksen lembut", ratio: contrastRatio(theme.colors.ink, theme.colors.accentSoft) },
  ];

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await apiFetch(`superuser/websites/${websiteId}/settings`, {
        method: "PATCH",
        ...jsonBody({
          tagline: tagline || null,
          metaTitle: metaTitle || null,
          metaDescription: metaDescription || null,
          theme,
        }),
      });
      await revalidateWebsite(website?.slug);
      setNotice("Pengaturan dan tema tersimpan.");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menyimpan pengaturan");
    } finally {
      setSaving(false);
    }
  }

  if (!isSuperuser) {
    return (
      <div>
        <PageHeader title="Tema & Identitas" />
        <Panel>
          <p className="text-sm text-[var(--color-muted)]">
            Tema dan identitas website hanya dapat diubah oleh Superuser.
          </p>
        </Panel>
      </div>
    );
  }

  if (loading) {
    return <p className="py-8 text-center text-sm text-[var(--color-muted)]">Memuat pengaturan…</p>;
  }

  return (
    <div>
      <PageHeader
        title="Tema & Identitas"
        description={`Identitas visual per website. Versi tema saat ini: ${settings?.themeVersion ?? 1}. Hanya Superuser yang dapat mengubah.`}
      />
      <ErrorNote message={error} />
      {notice ? <p className="mb-3 rounded bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{notice}</p> : null}

      <form className="grid gap-4 lg:grid-cols-[1fr_320px]" onSubmit={save}>
        <div className="space-y-4">
          <Panel>
            <h2 className="mb-3 text-sm font-semibold">Identitas</h2>
            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-sm font-medium">Tagline</span>
                <input
                  className="w-full rounded border border-[var(--color-ink)]/20 px-3 py-2 text-sm"
                  value={tagline}
                  onChange={(event) => setTagline(event.target.value)}
                  maxLength={200}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium">Meta title</span>
                <input
                  className="w-full rounded border border-[var(--color-ink)]/20 px-3 py-2 text-sm"
                  value={metaTitle}
                  onChange={(event) => setMetaTitle(event.target.value)}
                  maxLength={200}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium">Meta description</span>
                <textarea
                  className="min-h-[80px] w-full rounded border border-[var(--color-ink)]/20 px-3 py-2 text-sm"
                  value={metaDescription}
                  onChange={(event) => setMetaDescription(event.target.value)}
                  maxLength={320}
                />
              </label>
            </div>
          </Panel>

          <Panel>
            <h2 className="mb-3 text-sm font-semibold">Warna</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {COLOR_FIELDS.map((field) => (
                <label key={field.key} className="flex items-center gap-2 text-sm">
                  <input
                    type="color"
                    className="h-9 w-12 rounded border border-[var(--color-ink)]/20"
                    value={theme.colors[field.key]}
                    onChange={(event) => setColor(field.key, event.target.value)}
                  />
                  <span className="flex-1">{field.label}</span>
                  <span className="font-mono text-xs text-[var(--color-muted)]">{theme.colors[field.key]}</span>
                </label>
              ))}
            </div>
          </Panel>

          <Panel>
            <h2 className="mb-3 text-sm font-semibold">Tipografi & Tata Letak</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {(["headingFont", "bodyFont", "quoteFont"] as const).map((key) => (
                <label key={key} className="block space-y-1">
                  <span className="text-sm font-medium">
                    {key === "headingFont" ? "Font judul" : key === "bodyFont" ? "Font isi" : "Font kutipan"}
                  </span>
                  <select
                    className="w-full rounded border border-[var(--color-ink)]/20 px-3 py-2 text-sm"
                    value={theme.typography[key]}
                    onChange={(event) =>
                      setTheme((current) => ({
                        ...current,
                        typography: { ...current.typography, [key]: event.target.value as Theme["typography"][typeof key] },
                      }))
                    }
                  >
                    {THEME_ALLOWED_FONTS.map((font) => (
                      <option key={font} value={font}>
                        {font}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              <label className="block space-y-1">
                <span className="text-sm font-medium">Ukuran dasar (px)</span>
                <input
                  type="number"
                  min={14}
                  max={20}
                  className="w-full rounded border border-[var(--color-ink)]/20 px-3 py-2 text-sm"
                  value={theme.typography.baseSize}
                  onChange={(event) =>
                    setTheme((current) => ({
                      ...current,
                      typography: { ...current.typography, baseSize: Number(event.target.value) },
                    }))
                  }
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium">Radius</span>
                <select
                  className="w-full rounded border border-[var(--color-ink)]/20 px-3 py-2 text-sm"
                  value={theme.layout.radius}
                  onChange={(event) =>
                    setTheme((current) => ({
                      ...current,
                      layout: { ...current.layout, radius: event.target.value as Theme["layout"]["radius"] },
                    }))
                  }
                >
                  {THEME_RADII.map((radius) => (
                    <option key={radius} value={radius}>
                      {radius}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium">Lebar kontainer</span>
                <select
                  className="w-full rounded border border-[var(--color-ink)]/20 px-3 py-2 text-sm"
                  value={theme.layout.container}
                  onChange={(event) =>
                    setTheme((current) => ({
                      ...current,
                      layout: { ...current.layout, container: event.target.value as Theme["layout"]["container"] },
                    }))
                  }
                >
                  {THEME_CONTAINERS.map((container) => (
                    <option key={container} value={container}>
                      {container}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium">Varian hero</span>
                <select
                  className="w-full rounded border border-[var(--color-ink)]/20 px-3 py-2 text-sm"
                  value={theme.layout.heroVariant}
                  onChange={(event) =>
                    setTheme((current) => ({
                      ...current,
                      layout: { ...current.layout, heroVariant: event.target.value as Theme["layout"]["heroVariant"] },
                    }))
                  }
                >
                  <option value="curtains">curtains</option>
                  <option value="overlay">overlay</option>
                  <option value="split">split</option>
                  <option value="centered">centered</option>
                </select>
              </label>
            </div>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel>
            <h2 className="mb-3 text-sm font-semibold">Pratinjau</h2>
            <div
              className="space-y-2 p-4"
              style={{ background: theme.colors.surface, color: theme.colors.ink, borderRadius: theme.layout.radius }}
            >
              <p style={{ color: theme.colors.primary, fontWeight: 600 }}>Respectable Generation</p>
              <p className="text-sm" style={{ color: theme.colors.muted }}>
                Contoh teks isi dengan warna redup.
              </p>
              <button
                type="button"
                className="rounded px-3 py-1.5 text-sm text-white"
                style={{ background: theme.colors.primary, borderRadius: theme.layout.radius }}
              >
                Tombol utama
              </button>
            </div>
          </Panel>

          <Panel>
            <h2 className="mb-2 text-sm font-semibold">Kontras (WCAG AA)</h2>
            <ul className="space-y-1 text-sm">
              {contrast.map((item) => (
                <li key={item.label} className="flex items-center justify-between gap-2">
                  <span>{item.label}</span>
                  <span className={item.ratio >= 4.5 ? "text-emerald-700" : "text-[var(--color-primary)]"}>
                    {item.ratio.toFixed(2)}:1 {item.ratio >= 4.5 ? "✓" : "✗"}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-[var(--color-muted)]">
              Simpan akan ditolak server jika kontras minimum 4.5:1 tidak terpenuhi.
            </p>
          </Panel>

          <Button type="submit" variant="primary" className="w-full" disabled={saving}>
            {saving ? "Menyimpan…" : "Simpan pengaturan"}
          </Button>
        </div>
      </form>
    </div>
  );
}
