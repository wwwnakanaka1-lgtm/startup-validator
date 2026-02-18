import type { DashboardStats as DashboardStatsType } from '@/lib/types';

interface DashboardStatsProps {
  stats: DashboardStatsType;
}

interface StatCardProps {
  label: string;
  value: string;
  color: string;
}

function StatCard({ label, value, color }: StatCardProps) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-4">
      <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
        {label}
      </p>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
    </div>
  );
}

export function DashboardStats({ stats }: DashboardStatsProps) {
  const formatScore = (score: number | null): string => {
    if (score === null || score === undefined) return '---';
    return score.toFixed(1);
  };

  return (
    <div className="grid grid-cols-3 gap-3">
      <StatCard
        label="登録アイデア数"
        value={String(stats.total_ideas)}
        color="text-indigo-600 dark:text-indigo-400"
      />
      <StatCard
        label="分析済み"
        value={String(stats.analyzed_ideas)}
        color="text-green-600 dark:text-green-400"
      />
      <StatCard
        label="平均スコア"
        value={formatScore(stats.avg_overall_score)}
        color="text-amber-600 dark:text-amber-400"
      />
    </div>
  );
}
