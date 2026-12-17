"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

export interface CategorySlice {
  label: string;
  value: number;
  percent: number;
  color: string;
}

export function CategoryDoughnut({ data }: { data: CategorySlice[] }) {
  if (data.length === 0) {
    return <p className="py-10 text-center text-sm text-[var(--color-muted)]">Belum ada kategori berita published.</p>;
  }
  return (
    <div>
      <ResponsiveContainer width="100%" height={170}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="label" innerRadius={52} outerRadius={78} paddingAngle={2} stroke="none">
            {data.map((slice) => (
              <Cell key={slice.label} fill={slice.color} />
            ))}
          </Pie>
          <Tooltip formatter={(value, name) => [`${Number(value ?? 0)} berita`, name]} contentStyle={{ fontSize: 12, borderRadius: 8, background: "var(--cms-surface)", color: "var(--cms-text)", border: "1px solid var(--cms-border)" }} />
        </PieChart>
      </ResponsiveContainer>
      <ul className="mt-2 space-y-1 text-xs">
        {data.map((slice) => (
          <li key={slice.label} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: slice.color }} />
              {slice.label}
            </span>
            <strong>{slice.percent}%</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
