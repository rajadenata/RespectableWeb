"use client";

import type { ReactNode } from "react";
import { CmsShell } from "./CmsShell";
import { useCms } from "./CmsProvider";
import { SuperuserShell } from "./SuperuserShell";

export function CmsShellRouter({ children }: { children: ReactNode }) {
  const { user, loading } = useCms();
  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-[var(--color-muted)]">Memuat sesi…</div>;
  }
  return user?.role === "superuser" ? <SuperuserShell>{children}</SuperuserShell> : <CmsShell>{children}</CmsShell>;
}
