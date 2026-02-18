'use client';

import { useState } from 'react';
import type { PivotSuggestionsResponse } from '@/lib/types';
import { getPivotSuggestions } from '@/lib/api';

interface PivotSuggestionsProps {
  ideaId: number;
}

export function PivotSuggestions({ ideaId }: PivotSuggestionsProps) {
  const [data, setData] = useState<PivotSuggestionsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFetch = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getPivotSuggestions(ideaId);
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ピボット案の取得に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
        ピボット提案
      </h3>

      {!data && !loading && (
        <button
          onClick={handleFetch}
          disabled={loading}
          className="w-full py-2.5 px-4 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 disabled:from-amber-300 disabled:to-orange-300 text-white rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 shadow-md hover:shadow-lg"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
          </svg>
          ピボット案を取得
        </button>
      )}

      {loading && (
        <div className="flex items-center justify-center py-6">
          <svg
            className="animate-spin h-6 w-6 text-amber-500"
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
          {data.suggestions.map((item, i) => (
            <div
              key={i}
              className="bg-gray-50 dark:bg-gray-900 rounded-lg p-3 border border-gray-100 dark:border-gray-700"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                  {item.pivot_type}
                </span>
              </div>
              <p className="text-sm text-gray-700 dark:text-gray-300 mb-2 leading-relaxed">
                {item.description}
              </p>
              <div className="grid grid-cols-1 gap-1.5 text-xs">
                <div className="flex items-start gap-1.5">
                  <span className="font-medium text-blue-600 dark:text-blue-400 whitespace-nowrap">
                    新市場:
                  </span>
                  <span className="text-gray-600 dark:text-gray-400">{item.new_target_market}</span>
                </div>
                <div className="flex items-start gap-1.5">
                  <span className="font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                    優位性:
                  </span>
                  <span className="text-gray-600 dark:text-gray-400">{item.expected_advantage}</span>
                </div>
                <div className="flex items-start gap-1.5">
                  <span className="font-medium text-red-600 dark:text-red-400 whitespace-nowrap">
                    リスク:
                  </span>
                  <span className="text-gray-600 dark:text-gray-400">{item.risk}</span>
                </div>
              </div>
            </div>
          ))}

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
