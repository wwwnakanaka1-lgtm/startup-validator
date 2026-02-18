interface ScoreBadgeProps {
  score: number | null;
}

export function ScoreBadge({ score }: ScoreBadgeProps) {
  if (score === null || score === undefined) {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
        未分析
      </span>
    );
  }

  let colorClasses: string;
  if (score >= 8) {
    colorClasses = 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400';
  } else if (score >= 5) {
    colorClasses = 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400';
  } else {
    colorClasses = 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400';
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${colorClasses}`}>
      {score.toFixed(1)}
    </span>
  );
}
