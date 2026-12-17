"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface SuperTrendPoint {
  date: string;
  label: string;
  visitors: number;
  readers: number;
  audits: number;
}

export function SuperBarChart({ data }: { data: SuperTrendPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
        <CartesianGrid stroke="var(--shell-border)" strokeDasharray="4 4" vertical={false} />
        <XAxis dataKey="label" tick={{ fill: "var(--color-muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={{ fill: "var(--color-muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
        <Tooltip
          cursor={{ fill: "var(--shell-sidebar-active)" }}
          contentStyle={{ borderRadius: 10, fontSize: 12, background: "var(--shell-surface)", color: "var(--shell-text)", border: "1px solid var(--shell-border)" }}
          formatter={(value, name) => [`${Number(value ?? 0)}`, name === "audits" ? "Aktivitas" : name === "visitors" ? "Pengunjung" : "Pembaca"]}
        />
        <Bar dataKey="visitors" fill="var(--shell-chart-1)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
        <Bar dataKey="readers" fill="var(--shell-chart-2)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}
