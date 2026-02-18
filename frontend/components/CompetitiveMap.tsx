'use client';

import { useState } from 'react';
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Label,
} from 'recharts';
import type { CompetitiveMapResponse } from '@/lib/types';
import { getCompetitiveMap } from '@/lib/api';

interface CompetitiveMapProps {
  ideaId: number;
}

const COMPETITOR_COLOR = '#94a3b8';
const OUR_COLOR = '#6366f1';

export function CompetitiveMap({ ideaId }: CompetitiveMapProps) {
  const [data, setData] = useState<CompetitiveMapResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFetch = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getCompetitiveMap(ideaId);
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : '競合マップの取得に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const chartData = data
    ? [
        ...data.competitors.map((c) => ({
          x: c.position_x,
          y: c.position_y,
          name: c.name,
          isOurs: false,
        })),
        {
          x: data.our_position_x,
          y: data.our_position_y,
          name: '自社',
          isOurs: true,
        },
      ]
    : [];

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
        競合マップ
      </h3>

      {!data && !loading && (
        <button
          onClick={handleFetch}
          disabled={loading}
          className="w-full py-2.5 px-4 bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 disabled:from-indigo-300 disabled:to-purple-300 text-white rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 shadow-md hover:shadow-lg"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M3 3a1 1 0 000 2v8a2 2 0 002 2h2.586l-1.293 1.293a1 1 0 101.414 1.414L10 15.414l2.293 2.293a1 1 0 001.414-1.414L12.414 15H15a2 2 0 002-2V5a1 1 0 100-2H3zm11 4a1 1 0 10-2 0v4a1 1 0 102 0V7zm-3 1a1 1 0 10-2 0v3a1 1 0 102 0V8zM8 9a1 1 0 00-2 0v2a1 1 0 102 0V9z" clipRule="evenodd" />
          </svg>
          競合マップを生成
        </button>
      )}

      {loading && (
        <div className="flex items-center justify-center py-6">
          <svg
            className="animate-spin h-6 w-6 text-indigo-500"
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
        <div className="space-y-4">
          {/* Legend */}
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: OUR_COLOR }} />
              <span className="text-gray-600 dark:text-gray-400">自社</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COMPETITOR_COLOR }} />
              <span className="text-gray-600 dark:text-gray-400">競合</span>
            </div>
          </div>

          {/* Chart */}
          <div className="w-full" style={{ height: 400 }}>
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 20, right: 20, bottom: 30, left: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  type="number"
                  dataKey="x"
                  domain={[0, 10]}
                  tick={{ fill: '#9ca3af', fontSize: 11 }}
                  stroke="#d1d5db"
                  tickFormatter={(value) => Number(value).toFixed(0)}
                >
                  <Label
                    value={data.axis_x_label}
                    position="bottom"
                    offset={10}
                    style={{ fill: '#6b7280', fontSize: 12, fontWeight: 600 }}
                  />
                </XAxis>
                <YAxis
                  type="number"
                  dataKey="y"
                  domain={[0, 10]}
                  tick={{ fill: '#9ca3af', fontSize: 11 }}
                  stroke="#d1d5db"
                  tickFormatter={(value) => Number(value).toFixed(0)}
                >
                  <Label
                    value={data.axis_y_label}
                    angle={-90}
                    position="left"
                    offset={10}
                    style={{ fill: '#6b7280', fontSize: 12, fontWeight: 600 }}
                  />
                </YAxis>
                <Tooltip
                  content={({ payload }) => {
                    if (!payload || payload.length === 0) return null;
                    const item = payload[0].payload as (typeof chartData)[0];
                    return (
                      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-2 text-xs">
                        <p className="font-semibold text-gray-900 dark:text-gray-100">{item.name}</p>
                        <p className="text-gray-500 dark:text-gray-400">
                          {data.axis_x_label}: {item.x} / {data.axis_y_label}: {item.y}
                        </p>
                      </div>
                    );
                  }}
                />
                <Scatter data={chartData}>
                  {chartData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={entry.isOurs ? OUR_COLOR : COMPETITOR_COLOR}
                      r={entry.isOurs ? 8 : 6}
                      strokeWidth={entry.isOurs ? 2 : 0}
                      stroke={entry.isOurs ? '#4f46e5' : 'none'}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>

          {/* Differentiation */}
          <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-lg p-3 border border-indigo-100 dark:border-indigo-800">
            <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 mb-1">差別化ポイント</p>
            <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">
              {data.our_differentiation}
            </p>
          </div>

          {/* Competitor details */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">競合詳細</p>
            {data.competitors.map((c, i) => (
              <div
                key={i}
                className="bg-gray-50 dark:bg-gray-900 rounded-lg p-3 border border-gray-100 dark:border-gray-700"
              >
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-1">{c.name}</p>
                <p className="text-xs text-gray-600 dark:text-gray-400 mb-1.5">{c.description}</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="font-medium text-emerald-600 dark:text-emerald-400">強み: </span>
                    <span className="text-gray-600 dark:text-gray-400">{c.strength}</span>
                  </div>
                  <div>
                    <span className="font-medium text-red-600 dark:text-red-400">弱み: </span>
                    <span className="text-gray-600 dark:text-gray-400">{c.weakness}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={handleFetch}
            className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            再生成
          </button>
        </div>
      )}
    </div>
  );
}
