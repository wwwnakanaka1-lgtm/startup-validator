'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { TopIdea } from '@/lib/types';

interface TopIdeasChartProps {
  ideas: TopIdea[];
}

export function TopIdeasChart({ ideas }: TopIdeasChartProps) {
  if (ideas.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-6 text-center">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          分析済みのアイデアがありません
        </p>
      </div>
    );
  }

  const data = ideas.map((idea) => ({
    name: idea.name.length > 8 ? idea.name.slice(0, 8) + '...' : idea.name,
    スコア: idea.overall_score,
  }));

  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-4">
      <h2 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-3">
        トップアイデア
      </h2>
      <div className="w-full h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            layout="vertical"
            data={data}
            margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              type="number"
              domain={[0, 10]}
              tick={{ fill: '#9ca3af', fontSize: 11 }}
              tickFormatter={(value) => String(Number(value))}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={80}
              tick={{ fill: '#6b7280', fontSize: 11 }}
            />
            <Tooltip
              formatter={(value) => [Number(value).toFixed(1), '総合スコア']}
              contentStyle={{
                backgroundColor: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                fontSize: '12px',
              }}
            />
            <Bar
              dataKey="スコア"
              fill="#6366f1"
              radius={[0, 6, 6, 0]}
              barSize={20}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
