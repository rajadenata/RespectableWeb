type Labels = Record<string, string | number>;

const counters = new Map<string, number>();
const histograms = new Map<string, number[]>();

function key(name: string, labels: Labels): string {
  const parts = Object.keys(labels)
    .sort()
    .map((label) => `${label}="${String(labels[label]).replace(/["\\]/g, "_")}"`);
  return parts.length ? `${name}{${parts.join(",")}}` : name;
}

function labelText(labels: Labels): string {
  const parts = Object.keys(labels)
    .sort()
    .map((label) => `${label}="${String(labels[label]).replace(/["\\]/g, "_")}"`);
  return parts.length ? `{${parts.join(",")}}` : "";
}

function percentile(values: number[], ratio: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * ratio))] ?? 0;
}

export const metrics = {
  inc(name: string, labels: Labels = {}, value = 1) {
    const id = key(name, labels);
    counters.set(id, (counters.get(id) ?? 0) + value);
  },

  observe(name: string, labels: Labels, value: number) {
    const id = key(name, labels);
    const series = histograms.get(id) ?? [];
    series.push(value);
    if (series.length > 1000) series.shift();
    histograms.set(id, series);
  },

  snapshot() {
    return { counters: new Map(counters), histograms: new Map(histograms) };
  },

  render(): string {
    const lines: string[] = ["# HELP rg_http_requests_total Total HTTP request.", "# TYPE rg_http_requests_total counter"];
    for (const [id, value] of counters) {
      const match = id.match(/^([^{]+)(\{.*\})?$/);
      lines.push(`${match?.[1] ?? id}${match?.[2] ?? ""} ${value}`);
    }
    lines.push("# HELP rg_http_request_duration_seconds HTTP request latency.", "# TYPE rg_http_request_duration_seconds summary");
    for (const [id, values] of histograms) {
      const match = id.match(/^([^{]+)(\{.*\})?$/);
      const suffix = match?.[2] ?? "";
      lines.push(`${match?.[1] ?? id}${suffix} ${values.length} ${values.reduce((total, value) => total + value, 0).toFixed(6)}`);
      lines.push(`${match?.[1] ?? id}_p95${suffix} ${percentile(values, 0.95).toFixed(6)}`);
    }
    lines.push("# HELP rg_process_uptime_seconds Process uptime.", "# TYPE rg_process_uptime_seconds gauge");
    lines.push(`rg_process_uptime_seconds ${process.uptime().toFixed(2)}`);
    lines.push("# HELP rg_process_memory_bytes Resident memory.", "# TYPE rg_process_memory_bytes gauge");
    lines.push(`rg_process_memory_bytes ${process.memoryUsage().rss}`);
    return `${lines.join("\n")}\n`;
  },
};

export function metricLabels(name: string, labels: Labels): Labels {
  return { ...labels, name };
}

export function renderLabelText(labels: Labels): string {
  return labelText(labels);
}
