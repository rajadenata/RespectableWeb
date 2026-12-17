"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { apiFetch, ApiClientError } from "@/lib/api";

export interface CmsWebsite {
  id: string;
  slug: string;
  name: string;
  status: string;
}

export interface CmsUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "superuser";
  websites: CmsWebsite[];
}

interface CmsContextValue {
  user: CmsUser | null;
  websites: CmsWebsite[];
  website: CmsWebsite | null;
  websiteId: string;
  setWebsiteId: (id: string) => void;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  logout: () => Promise<void>;
}

const CmsContext = createContext<CmsContextValue | null>(null);

export function CmsProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CmsUser | null>(null);
  const [websiteId, setWebsiteIdState] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiFetch<CmsUser>("auth/me");
      setUser(result.data);
      const stored = typeof window !== "undefined" ? window.localStorage.getItem("rg_website") : null;
      const preferred = stored && result.data.websites.some((site) => site.id === stored) ? stored : result.data.websites[0]?.id ?? "";
      setWebsiteIdState(preferred);
      if (preferred) window.localStorage.setItem("rg_website", preferred);
    } catch (caught) {
      if (caught instanceof ApiClientError && caught.status === 401 && typeof window !== "undefined") {
        const next = encodeURIComponent(window.location.pathname);
        window.location.href = `/login?next=${next}`;
        return;
      }
      setError(caught instanceof Error ? caught.message : "Gagal memuat sesi");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const setWebsiteId = useCallback((id: string) => {
    setWebsiteIdState(id);
    window.localStorage.setItem("rg_website", id);
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/bff/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }, []);

  const value = useMemo<CmsContextValue>(() => {
    const websites = user?.websites ?? [];
    return {
      user,
      websites,
      website: websites.find((site) => site.id === websiteId) ?? null,
      websiteId,
      setWebsiteId,
      loading,
      error,
      reload,
      logout,
    };
  }, [user, websiteId, setWebsiteId, loading, error, reload, logout]);

  return <CmsContext.Provider value={value}>{children}</CmsContext.Provider>;
}

export function useCms() {
  const context = useContext(CmsContext);
  if (!context) throw new Error("useCms harus dipakai di dalam CmsProvider");
  return context;
}
