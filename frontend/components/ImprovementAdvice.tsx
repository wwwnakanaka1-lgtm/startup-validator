'use client';

import { useState } from 'react';
import type { ImprovementAdviceResponse } from '@/lib/types';
import { getImprovementAdvice } from '@/lib/api';

interface ImprovementAdviceProps {
  ideaId: number;
}

export function ImprovementAdvice({ ideaId }: ImprovementAdviceProps) {
  const [data, setData] = useState<ImprovementAdviceResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFetch = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getImprovementAdvice(ideaId);
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : '改善アドバイスの取得に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
        AI改善アドバイス
      </h3>

      {!data && !loading && (
        <button
          onClick={handleFetch}
          disabled={loading}
          className="w-full py-2.5 px-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 disabled:from-emerald-300 disabled:to-teal-300 text-white rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 shadow-md hover:shadow-lg"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" />
          </svg>
          改善アドバイスを取得
        </button>
      )}

      {loading && (
        <div className="flex items-center justify-center py-6">
          <svg
            className="animate-spin h-6 w-6 text-emerald-500"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">AIが分析中...</span>
        </div>
      )}

      {error && (
        <div className="text-center py-4">
          <p className="text-sm text-red-500 mb-2">{error}</p>
          <button
            onClick={handleFetch}
            className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            再試行
          </button>
        </div>
      )}

      {data && (
        <div className="space-y-3">
          <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-3">
            <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">
              {data.overall_assessment}
            </p>
          </div>

          <div className="space-y-2">
            {data.improvements.map((item, i) => (
              <div
                key={i}
                className="bg-gray-50 dark:bg-gray-900 rounded-lg p-3 border border-gray-100 dark:border-gray-700"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300">
                    {item.category}
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    現在スコア: <span className="font-semibold text-gray-700 dark:text-gray-200">{item.current_score}/10</span>
                  </span>
                </div>
                <p className="text-sm text-gray-700 dark:text-gray-300 mb-1.5 leading-relaxed">
                  {item.suggestion}
                </p>
                <div className="flex items-center gap-1">
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                    期待効果:
                  </span>
                  <span className="text-xs text-gray-600 dark:text-gray-400">
                    {item.expected_impact}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={handleFetch}
            className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            再取得
          </button>
        </div>
      )}
    </div>
  );
}
