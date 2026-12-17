"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronDown, Menu, X } from "lucide-react";

export interface NavItem {
  label: string;
  url: string;
  children?: Array<{ label: string; url: string }>;
}

export function MobileNav({ items }: { items: NavItem[] }) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="mobile-nav" ref={ref}>
      <button
        type="button"
        className="mobile-nav-toggle"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Tutup menu" : "Buka menu"}
        aria-expanded={open}
      >
        {open ? <X size={22} strokeWidth={2} /> : <Menu size={22} strokeWidth={2} />}
      </button>
      {open ? (
        <div className="mobile-nav-menu" role="menu">
          {items.map((item) =>
            item.children && item.children.length > 0 ? (
              <div key={`${item.label}-${item.url}`} className="mobile-nav-group">
                <button
                  type="button"
                  className="mobile-nav-group-trigger"
                  onClick={() => setExpanded((value) => (value === item.label ? null : item.label))}
                  aria-expanded={expanded === item.label}
                >
                  {item.label}
                  <ChevronDown
                    size={16}
                    className={expanded === item.label ? "chevron open" : "chevron"}
                    aria-hidden="true"
                  />
                </button>
                {expanded === item.label ? (
                  <div className="mobile-nav-submenu">
                    <Link href={item.url} role="menuitem" onClick={() => setOpen(false)}>
                      {item.label}
                    </Link>
                    {item.children.map((child) => (
                      <Link
                        key={`${child.label}-${child.url}`}
                        href={child.url}
                        role="menuitem"
                        onClick={() => setOpen(false)}
                      >
                        {child.label}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : (
              <Link
                key={`${item.label}-${item.url}`}
                className={`mobile-nav-link${item.url === "/login" ? " external" : ""}`}
                href={item.url}
                role="menuitem"
                onClick={() => setOpen(false)}
              >
                {item.label}
                {item.url === "/login" ? <ArrowUpRight size={15} strokeWidth={2} aria-hidden="true" /> : null}
              </Link>
            ),
          )}
        </div>
      ) : null}
    </div>
  );
}
