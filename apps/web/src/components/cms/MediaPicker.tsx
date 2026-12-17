"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useCms } from "./CmsProvider";

export interface MediaRow {
  id: string;
  url: string;
  altText: string | null;
  originalFilename: string;
  width: number | null;
  height: number | null;
  variants?: Record<string, { url?: string }>;
}

export function useMediaLibrary() {
  const { websiteId } = useCms();
  const [items, setItems] = useState<MediaRow[]>([]);
  const [loading, setLoading] = useState(false);

  async function reload() {
    if (!websiteId) return;
    setLoading(true);
    try {
      const result = await apiFetch<MediaRow[]>(`admin/websites/${websiteId}/media?limit=100`);
      setItems(result.data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [websiteId]);

  return { items, loading, reload };
}

export function MediaPicker({
  value,
  onChange,
  label,
}: {
  value: string | null | undefined;
  onChange: (id: string | null) => void;
  label?: string;
}) {
  const { items } = useMediaLibrary();
  const selected = items.find((item) => item.id === value);

  return (
    <div className="space-y-1">
      {label ? <span className="block text-sm font-medium">{label}</span> : null}
      <div className="flex items-center gap-2">
        <select
          className="w-full rounded border border-[var(--color-ink)]/20 bg-white px-2 py-1.5 text-sm"
          value={value ?? ""}
          onChange={(event) => onChange(event.target.value || null)}
        >
          <option value="">— Tidak ada —</option>
          {items.map((item) => (
            <option key={item.id} value={item.id}>
              {item.altText || item.originalFilename}
            </option>
          ))}
        </select>
        {selected ? <img src={selected.variants?.thumb?.url ?? selected.url} alt="" className="h-10 w-10 rounded object-cover" /> : null}
      </div>
      <p className="text-xs text-[var(--color-muted)]">
        Kelola berkas di <a className="underline" href="/cms/media">Media</a>.
      </p>
    </div>
  );
}
