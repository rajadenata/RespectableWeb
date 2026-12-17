"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface TrendPoint {
  date: string;
  label: string;
  visitors: number;
  readers: number;
}

export function TrendChart({ data }: { data: TrendPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
        <CartesianGrid stroke="var(--cms-border)" strokeDasharray="4 4" vertical={false} />
        <XAxis dataKey="label" tick={{ fill: "var(--color-muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={{ fill: "var(--color-muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
        <Tooltip
          formatter={(value, name) => [`${Number(value ?? 0).toLocaleString("id-ID")} view`, name === "visitors" ? "Pengunjung" : "Pembaca Berita"]}
          contentStyle={{ border: "1px solid var(--cms-border)", borderRadius: 8, fontSize: 12, background: "var(--cms-surface)", color: "var(--cms-text)" }}
        />
        <Line type="monotone" dataKey="visitors" stroke="#7A1822" strokeWidth={3} dot={{ r: 4, fill: "#7A1822" }} activeDot={{ r: 6 }} />
        <Line type="monotone" dataKey="readers" stroke="#C49A52" strokeWidth={3} dot={{ r: 4, fill: "#C49A52" }} activeDot={{ r: 6 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}
