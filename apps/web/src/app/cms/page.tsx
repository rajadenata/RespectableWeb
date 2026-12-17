"use client";

import { AdminDashboard } from "@/components/cms/AdminDashboard";
import { SuperuserDashboard } from "@/components/cms/SuperuserDashboard";
import { useCms } from "@/components/cms/CmsProvider";

export default function CmsHomePage() {
  const { user } = useCms();
  return user?.role === "superuser" ? <SuperuserDashboard /> : <AdminDashboard />;
}
