import Link from 'next/link';
import type { Idea } from '@/lib/types';
import { ScoreBadge } from './ScoreBadge';

interface IdeaCardProps {
  idea: Idea;
}

export function IdeaCard({ idea }: IdeaCardProps) {
  const truncatedDesc =
    idea.description.length > 50
      ? idea.description.slice(0, 50) + '...'
      : idea.description;

  const formattedDate = idea.created_at
    ? new Date(idea.created_at).toLocaleDateString('ja-JP', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : '';

  const overallScore = idea.latest_analysis?.overall_score ?? null;

  return (
    <Link
      href={`/ideas/${idea.id}`}
      className="block bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-4 hover:shadow-xl transition-shadow"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-bold text-gray-900 dark:text-gray-100 truncate">
            {idea.name}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {truncatedDesc}
          </p>
          {formattedDate && (
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
              {formattedDate}
            </p>
          )}
        </div>
        <div className="flex-shrink-0">
          <ScoreBadge score={overallScore} />
        </div>
      </div>
    </Link>
  );
}
