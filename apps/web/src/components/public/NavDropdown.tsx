"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

export function NavDropdown({
  label,
  url,
  children,
}: {
  label: string;
  url: string;
  children: Array<{ label: string; url: string }>;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathname = usePathname();
  const active = children.some((item) => item.url === pathname);

  function show() {
    if (timer.current) clearTimeout(timer.current);
    setOpen(true);
  }
  function hide() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(false), 150);
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return (
    <div
      className="nav-dropdown"
      ref={ref}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={(event) => {
        if (!ref.current?.contains(event.relatedTarget as Node)) hide();
      }}
    >
      <button
        type="button"
        className={`nav-dropdown-trigger${active ? " active" : ""}`}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => (open ? hide() : show())}
      >
        {label}
        <ChevronDown
          size={14}
          strokeWidth={2}
          className={open ? "chevron open" : "chevron"}
          aria-hidden="true"
        />
      </button>
      {open ? (
        <div className="nav-dropdown-menu" role="menu">
          <Link className="nav-dropdown-item" href={url} role="menuitem" onClick={() => setOpen(false)}>
            {label}
          </Link>
          {children.map((item) => (
            <Link
              key={`${item.label}-${item.url}`}
              className="nav-dropdown-item"
              href={item.url}
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
