"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import type { GalleryItemRow } from "@/lib/public-api";
import { PublicImage } from "./PublicImage";

export function GalleryLightbox({ items }: { items: GalleryItemRow[] }) {
  const [active, setActive] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const close = useCallback(() => setActive(null), []);

  function open(index: number, event: MouseEvent<HTMLButtonElement>) {
    triggerRef.current = event.currentTarget;
    setActive(index);
  }

  useEffect(() => {
    if (active === null) return;
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
        return;
      }
      if (event.key === "ArrowRight") {
        setActive((current) => (current === null ? null : (current + 1) % items.length));
        return;
      }
      if (event.key === "ArrowLeft") {
        setActive((current) => (current === null ? null : (current - 1 + items.length) % items.length));
        return;
      }
      if (event.key === "Tab" && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'),
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [active, items.length, close]);

  useEffect(() => {
    if (active === null) triggerRef.current?.focus();
  }, [active]);

  const current = active === null ? null : items[active];

  return (
    <>
      <div className="public-grid public-grid-2 lg:public-grid-3">
        {items.map((item, index) => (
          <button
            key={item.id}
            type="button"
            className="public-card block w-full cursor-pointer border-0 bg-transparent p-0 text-left"
            onClick={(event) => open(index, event)}
            aria-label={`Buka gambar: ${item.altText}`}
          >
            <PublicImage media={item.media} alt={item.altText} />
            {item.caption ? <span className="public-card-body public-meta block">{item.caption}</span> : null}
          </button>
        ))}
      </div>

      {current ? (
        <div
          ref={dialogRef}
          className="gallery-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Penampil gambar"
          onClick={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div className="relative flex max-w-full flex-col items-center gap-3">
            <button
              ref={closeRef}
              type="button"
              className="absolute -top-2 right-0 z-10 rounded bg-white px-3 py-1 text-sm text-[var(--color-ink)]"
              onClick={close}
            >
              Tutup
            </button>
            <PublicImage media={current.media} variant="hero" alt={current.altText} className="max-h-[85vh] max-w-full object-contain" />
            <div className="flex items-center gap-4 text-sm text-white">
              <button type="button" onClick={() => setActive(((active ?? 0) - 1 + items.length) % items.length)}>
                ← Sebelumnya
              </button>
              <span>
                {(active ?? 0) + 1} / {items.length}
              </span>
              <button type="button" onClick={() => setActive(((active ?? 0) + 1) % items.length)}>
                Berikutnya →
              </button>
            </div>
            {current.caption ? <p className="text-center text-sm text-white">{current.caption}</p> : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
