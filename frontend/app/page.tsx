'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getDashboardStats, getTopIdeas } from '@/lib/api';
import type { DashboardStats as DashboardStatsType, TopIdea } from '@/lib/types';
import { DashboardStats } from '@/components/DashboardStats';
import { TopIdeasChart } from '@/components/TopIdeasChart';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsType | null>(null);
  const [topIdeas, setTopIdeas] = useState<TopIdea[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        setError(null);
        const [statsData, topData] = await Promise.all([
          getDashboardStats(),
          getTopIdeas(),
        ]);
        setStats(statsData);
        setTopIdeas(topData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'データの取得に失敗しました');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-4 h-20 animate-pulse-slow"
            />
          ))}
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-4 h-64 animate-pulse-slow" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-6 text-center">
        <p className="text-sm text-red-500 dark:text-red-400 mb-3">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors"
        >
          再試行
        </button>
      </div>
    );
  }

  if (stats && stats.total_ideas === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-8 max-w-sm w-full">
          <div className="w-16 h-16 mx-auto mb-4 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-8 h-8 text-indigo-600 dark:text-indigo-400"
              aria-hidden="true"
            >
              <path d="M9 18h6" />
              <path d="M10 22h4" />
              <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14" />
            </svg>
          </div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-2">
            アイデアを登録してAI分析を始めよう
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            起業アイデアを入力すると、AIが市場性・独自性・実現性を分析します
          </p>
          <Link
            href="/ideas/new"
            className="inline-flex items-center justify-center w-full py-3 px-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors"
          >
            最初のアイデアを登録
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {stats && <DashboardStats stats={stats} />}
      <TopIdeasChart ideas={topIdeas} />
    </div>
  );
}
