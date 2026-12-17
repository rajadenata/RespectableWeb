import { prisma } from "../../common/database/prisma";
import { notFound } from "../../common/errors/errors";
import { metrics } from "../../common/monitoring/metrics";
import { apiConfig } from "../../common/config/config";
import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

type CountFilter = { websiteId?: string; status?: "draft" | "published" | "archived" };

const CONTENT_COUNTERS: Array<{ key: string; count: (filter: CountFilter) => Promise<number> }> = [
  { key: "news", count: (filter) => prisma.news.count({ where: { websiteId: filter.websiteId, status: filter.status as never, deletedAt: null } }) },
  { key: "activities", count: (filter) => prisma.activities.count({ where: { websiteId: filter.websiteId, status: filter.status as never, deletedAt: null } }) },
  { key: "galleries", count: (filter) => prisma.galleries.count({ where: { websiteId: filter.websiteId, status: filter.status as never, deletedAt: null } }) },
  { key: "branches", count: (filter) => prisma.branches.count({ where: { websiteId: filter.websiteId, status: filter.status as never, deletedAt: null } }) },
  { key: "leadership", count: (filter) => prisma.leadershipMembers.count({ where: { websiteId: filter.websiteId, status: filter.status as never, deletedAt: null } }) },
];

function counts(values: Array<[string, number]>) {
  return Object.fromEntries(values) as Record<string, number>;
}

async function contentSummary(websiteId: string) {
  const entries = await Promise.all(
    CONTENT_COUNTERS.map(async ({ key, count }) => {
      const [draft, published, archived] = await Promise.all([
        count({ websiteId, status: "draft" }),
        count({ websiteId, status: "published" }),
        count({ websiteId, status: "archived" }),
      ]);
      return [key, { draft, published, archived, total: draft + published + archived }] as const;
    }),
  );
  const media = await prisma.media.aggregate({
    where: { websiteId, deletedAt: null },
    _sum: { sizeBytes: true },
    _count: { _all: true },
  });
  return {
    content: Object.fromEntries(entries),
    media: { count: media._count._all, bytes: (media._sum.sizeBytes ?? 0n).toString() },
  };
}

function backupInfo() {
  const dir = path.resolve(process.cwd(), apiConfig.STORAGE_LOCAL_DIR, "..", "..", "..", "backups");
  const candidates = [path.resolve(process.cwd(), "backups"), dir];
  for (const backupDir of candidates) {
    if (!existsSync(backupDir)) continue;
    const latest = path.join(backupDir, ".latest");
    if (!existsSync(latest)) continue;
    const file = readdirSync(backupDir).find((name) => name.endsWith(".dump"));
    if (!file) continue;
    const stat = statSync(path.join(backupDir, file));
    return { file, bytes: stat.size, createdAt: stat.mtime.toISOString() };
  }
  return null;
}

function metricTotals() {
  const { counters } = metrics.snapshot();
  let requests = 0;
  let errors = 0;
  let loginFailures = 0;
  let loginSuccess = 0;
  let refreshReuse = 0;
  for (const [id, value] of counters) {
    if (id.startsWith("rg_http_requests_total")) requests += value;
    if (id.startsWith("rg_http_errors_total")) errors += value;
    if (id.startsWith("rg_auth_login_failures_total")) loginFailures += value;
    if (id.startsWith("rg_auth_login_success_total")) loginSuccess += value;
    if (id.startsWith("rg_auth_refresh_reuse_total")) refreshReuse += value;
  }
  return { requests, errors, loginFailures, loginSuccess, refreshReuse };
}

export const dashboardService = {
  async summary(websiteId: string) {
    const website = await prisma.websites.findFirst({ where: { id: websiteId, deletedAt: null }, select: { id: true } });
    if (!website) throw notFound("Website tidak ditemukan");
    return contentSummary(websiteId);
  },

  async analytics(websiteId: string, days: number) {
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - (days - 1));
    const [views, categories] = await Promise.all([
      prisma.pageViews.findMany({
        where: { websiteId, date: { gte: since } },
        select: { date: true, kind: true, count: true },
        orderBy: { date: "asc" },
      }),
      prisma.news.groupBy({
        by: ["category"],
        where: { websiteId, status: "published", deletedAt: null, category: { not: null } },
        _count: { _all: true },
      }),
    ]);

    const lookup = new Map<string, { visitors: number; readers: number }>();
    for (const row of views) {
      const key = row.date.toISOString().slice(0, 10);
      const entry = lookup.get(key) ?? { visitors: 0, readers: 0 };
      if (row.kind === "home") entry.visitors += row.count;
      if (row.kind === "news_detail") entry.readers += row.count;
      lookup.set(key, entry);
    }

    const trend = Array.from({ length: days }, (_, index) => {
      const date = new Date(since);
      date.setUTCDate(since.getUTCDate() + index);
      const key = date.toISOString().slice(0, 10);
      const entry = lookup.get(key) ?? { visitors: 0, readers: 0 };
      return {
        date: key,
        label: new Intl.DateTimeFormat("id-ID", { weekday: "short", timeZone: "UTC" }).format(date),
        visitors: entry.visitors,
        readers: entry.readers,
      };
    });

    const usable = categories
      .map((row) => ({ label: row.category ?? "", value: row._count._all }))
      .filter((row) => row.label.trim() !== "");
    const total = usable.reduce((sum, row) => sum + row.value, 0);
    const palette = ["#7a1822", "#c49a52", "#e3c483", "#3f2a24"];
    const categoryData = usable.map((row, index) => ({
      ...row,
      percent: total === 0 ? 0 : Math.round((row.value / total) * 100),
      color: palette[index % palette.length],
    }));

    return { days, trend, categories: categoryData, total };
  },

  async superAnalytics(days: number) {
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - (days - 1));
    const [views, audits] = await Promise.all([
      prisma.pageViews.findMany({ where: { date: { gte: since } }, select: { date: true, kind: true, count: true } }),
      prisma.activityLogs.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    ]);
    const lookup = new Map<string, { visitors: number; readers: number; audits: number }>();
    for (const row of views) {
      const key = row.date.toISOString().slice(0, 10);
      const entry = lookup.get(key) ?? { visitors: 0, readers: 0, audits: 0 };
      entry[row.kind === "home" ? "visitors" : "readers"] += row.count;
      lookup.set(key, entry);
    }
    for (const row of audits) {
      const key = row.createdAt.toISOString().slice(0, 10);
      const entry = lookup.get(key) ?? { visitors: 0, readers: 0, audits: 0 };
      entry.audits += 1;
      lookup.set(key, entry);
    }
    return {
      days,
      trend: Array.from({ length: days }, (_, index) => {
        const date = new Date(since);
        date.setUTCDate(since.getUTCDate() + index);
        const key = date.toISOString().slice(0, 10);
        const entry = lookup.get(key) ?? { visitors: 0, readers: 0, audits: 0 };
        return {
          date: key,
          label: new Intl.DateTimeFormat("id-ID", { weekday: "short", timeZone: "UTC" }).format(date),
          ...entry,
        };
      }),
    };
  },

  async overview() {
    const [websiteRows, adminCount, auditCount, domainRows, mediaAggregate] = await Promise.all([
      prisma.websites.groupBy({ by: ["status"], where: { deletedAt: null }, _count: { _all: true } }),
      prisma.users.count({ where: { role: "admin", status: "active", deletedAt: null } }),
      prisma.activityLogs.count(),
      prisma.domains.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.media.aggregate({ where: { deletedAt: null }, _sum: { sizeBytes: true }, _count: { _all: true } }),
    ]);
    const websites = counts(websiteRows.map((row) => [row.status, row._count._all]));
    const domains = counts(domainRows.map((row) => [row.status, row._count._all]));
    const allContent = await Promise.all(CONTENT_COUNTERS.map((counter) => counter.count({})));
    return {
      websites: { ...websites, total: Object.values(websites).reduce((a, b) => a + b, 0) },
      admins: { active: adminCount },
      content: { total: allContent.reduce((a, b) => a + b, 0) },
      media: { count: mediaAggregate._count._all, bytes: (mediaAggregate._sum.sizeBytes ?? 0n).toString() },
      domains,
      audit: { total: auditCount },
      backup: backupInfo(),
      system: { ...metricTotals(), uptimeSeconds: Number(process.uptime().toFixed(2)), memoryBytes: process.memoryUsage().rss },
    };
  },

  async monitoring() {
    const overview = await dashboardService.overview();
    return { generatedAt: new Date().toISOString(), ...overview };
  },
};
