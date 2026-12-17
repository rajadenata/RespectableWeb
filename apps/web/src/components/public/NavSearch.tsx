"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";

export function NavSearch() {
  const [query, setQuery] = useState("");
  const router = useRouter();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const q = query.trim();
    if (!q) return;
    router.push(`/berita?q=${encodeURIComponent(q)}`);
    setQuery("");
  }

  return (
    <form className="nav-search-form" onSubmit={submit} role="search">
      <Search className="nav-search-icon" size={16} strokeWidth={2} aria-hidden="true" />
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Cari berita…"
        aria-label="Cari berita"
      />
    </form>
  );
}
