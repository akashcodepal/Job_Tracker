"use client";

import type { JobStats } from "@/types/job";

interface StatsCardsProps {
  stats: JobStats;
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string | number;
  accent: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <p className="text-sm font-medium text-zinc-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${accent}`}>{value}</p>
    </div>
  );
}

export function StatsCards({ stats }: StatsCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatCard label="Jobs Found" value={stats.total} accent="text-zinc-900" />
      <StatCard
        label="Average ATS"
        value={stats.averageAts > 0 ? `${stats.averageAts}%` : "—"}
        accent="text-blue-600"
      />
      <StatCard label="Remote" value={stats.remote} accent="text-emerald-600" />
      <StatCard label="New Today" value={stats.newToday} accent="text-violet-600" />
    </div>
  );
}
