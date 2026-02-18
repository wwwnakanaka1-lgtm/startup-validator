'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { getIdea } from '@/lib/api';
import type { Idea } from '@/lib/types';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-8 animate-pulse-slow">
          <div className="h-64 bg-gray-100 dark:bg-gray-800 rounded-xl" />
        </div>
      }
    >
      <CompareContent />
    </Suspense>
  );
}

function CompareContent() {
  const searchParams = useSearchParams();
  const idsParam = searchParams.get('ids') || '';
  const ids = idsParam
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => !isNaN(n) && n > 0);

  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ids.length < 2) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all(ids.map((id) => getIdea(id)))
      .then((results) => {
        if (!cancelled) setIdeas(results);
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : 'データの取得に失敗しました');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsParam]);

  if (ids.length < 2) {
    return (
      <div className="space-y-4">
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-6 text-center">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            比較するアイデアを2つ以上選んでください
          </p>
          <Link
            href="/ideas"
            className="inline-flex items-center justify-center px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors"
          >
            アイデア一覧へ
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
          アイデア比較
        </h2>
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-8 animate-pulse-slow">
          <div className="h-64 bg-gray-100 dark:bg-gray-800 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-6 text-center">
        <p className="text-sm text-red-500 dark:text-red-400 mb-3">{error}</p>
        <Link
          href="/ideas"
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors"
        >
          アイデア一覧へ戻る
        </Link>
      </div>
    );
  }

  // Build radar chart data
  const radarData = [
    { subject: '市場性', ...Object.fromEntries(ideas.map((idea, i) => [`idea${i}`, idea.latest_analysis?.market_score ?? 0])) },
    { subject: '独自性', ...Object.fromEntries(ideas.map((idea, i) => [`idea${i}`, idea.latest_analysis?.uniqueness_score ?? 0])) },
    { subject: '実現性', ...Object.fromEntries(ideas.map((idea, i) => [`idea${i}`, idea.latest_analysis?.feasibility_score ?? 0])) },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
          アイデア比較
        </h2>
        <Link
          href="/ideas"
          className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          一覧へ戻る
        </Link>
      </div>

      {/* Idea name badges */}
      <div className="flex flex-wrap gap-2">
        {ideas.map((idea, i) => (
          <Link
            key={idea.id}
            href={`/ideas/${idea.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-white transition-opacity hover:opacity-80"
            style={{ backgroundColor: COLORS[i % COLORS.length] }}
          >
            <span
              className="w-2 h-2 rounded-full bg-white/50"
              aria-hidden="true"
            />
            {idea.name}
          </Link>
        ))}
      </div>

      {/* Radar chart overlay */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-4">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
          スコア比較チャート
        </h3>
        <div className="w-full h-72" role="img" aria-label="アイデア比較レーダーチャート">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
              <PolarGrid stroke="#e5e7eb" />
              <PolarAngleAxis
                dataKey="subject"
                tick={{ fill: '#6b7280', fontSize: 13, fontWeight: 600 }}
              />
              <PolarRadiusAxis
                angle={90}
                domain={[0, 10]}
                tick={{ fill: '#9ca3af', fontSize: 11 }}
                tickFormatter={(value) => String(Number(value))}
              />
              {ideas.map((idea, i) => (
                <Radar
                  key={idea.id}
                  name={idea.name}
                  dataKey={`idea${i}`}
                  stroke={COLORS[i % COLORS.length]}
                  fill={COLORS[i % COLORS.length]}
                  fillOpacity={0.12}
                  strokeWidth={2}
                />
              ))}
              <Legend
                wrapperStyle={{ fontSize: '0.75rem', paddingTop: '0.5rem' }}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Comparison table */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-800">
                <th className="text-left p-3 text-xs font-semibold text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/50 sticky left-0 z-10">
                  項目
                </th>
                {ideas.map((idea, i) => (
                  <th
                    key={idea.id}
                    className="text-center p-3 text-xs font-semibold min-w-[120px]"
                    style={{ color: COLORS[i % COLORS.length] }}
                  >
                    {idea.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <CompareRow
                label="ターゲット市場"
                values={ideas.map((idea) => idea.target_market)}
              />
              <CompareRow
                label="総合スコア"
                values={ideas.map((idea) =>
                  idea.latest_analysis
                    ? idea.latest_analysis.overall_score.toFixed(1)
                    : '未分析'
                )}
                highlight
              />
              <CompareRow
                label="市場性スコア"
                values={ideas.map((idea) =>
                  idea.latest_analysis
                    ? idea.latest_analysis.market_score.toFixed(1)
                    : '-'
                )}
              />
              <CompareRow
                label="独自性スコア"
                values={ideas.map((idea) =>
                  idea.latest_analysis
                    ? idea.latest_analysis.uniqueness_score.toFixed(1)
                    : '-'
                )}
              />
              <CompareRow
                label="実現性スコア"
                values={ideas.map((idea) =>
                  idea.latest_analysis
                    ? idea.latest_analysis.feasibility_score.toFixed(1)
                    : '-'
                )}
              />
            </tbody>
          </table>
        </div>
      </div>

      {/* Links to detail pages */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">
          各アイデアの詳細
        </p>
        {ideas.map((idea) => (
          <Link
            key={idea.id}
            href={`/ideas/${idea.id}`}
            className="block bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-3 hover:shadow-md transition-shadow"
          >
            <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              {idea.name}
            </span>
            <span className="text-xs text-gray-400 dark:text-gray-500 ml-2">
              詳細を見る →
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function CompareRow({
  label,
  values,
  highlight = false,
}: {
  label: string;
  values: string[];
  highlight?: boolean;
}) {
  return (
    <tr className="border-b border-gray-100 dark:border-gray-800/50">
      <td
        className={`p-3 text-xs font-semibold text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/50 sticky left-0 z-10 ${
          highlight ? 'bg-indigo-50 dark:bg-indigo-900/20' : ''
        }`}
      >
        {label}
      </td>
      {values.map((value, i) => (
        <td
          key={i}
          className={`p-3 text-center text-sm ${
            highlight
              ? 'font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20'
              : 'text-gray-700 dark:text-gray-300'
          }`}
        >
          {value}
        </td>
      ))}
    </tr>
  );
}
