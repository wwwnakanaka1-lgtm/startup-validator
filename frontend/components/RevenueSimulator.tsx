'use client';

import { useState, useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { Idea } from '@/lib/types';

interface RevenueSimulatorProps {
  idea: Idea;
}

function formatYen(value: number): string {
  if (value >= 100_000_000) {
    return `${(value / 100_000_000).toFixed(1)}億円`;
  }
  if (value >= 10_000) {
    return `${Math.round(value / 10_000)}万円`;
  }
  return `${Math.round(value).toLocaleString()}円`;
}

export function RevenueSimulator({ idea }: RevenueSimulatorProps) {
  const [targetUsers, setTargetUsers] = useState(10000);
  const [conversionRate, setConversionRate] = useState(3);
  const [monthlyPrice, setMonthlyPrice] = useState(980);
  const [growthRate, setGrowthRate] = useState(10);

  const chartData = useMemo(() => {
    const data: { month: string; revenue: number; users: number }[] = [];
    let currentUsers = Math.round(targetUsers * (conversionRate / 100));

    for (let m = 1; m <= 12; m++) {
      const revenue = currentUsers * monthlyPrice;
      data.push({
        month: `${m}月`,
        revenue: Math.round(revenue),
        users: Math.round(currentUsers),
      });
      currentUsers = currentUsers * (1 + growthRate / 100);
    }
    return data;
  }, [targetUsers, conversionRate, monthlyPrice, growthRate]);

  const month1Revenue = chartData[0]?.revenue ?? 0;
  const month12Revenue = chartData[11]?.revenue ?? 0;
  const totalAnnualRevenue = chartData.reduce((sum, d) => sum + d.revenue, 0);

  const inputClass =
    'w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors';

  const labelClass = 'block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1';

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
        収益シミュレーション
      </h3>
      <p className="text-xs text-gray-400 dark:text-gray-500 mb-4">
        ターゲット: {idea.target_market}
      </p>

      {/* Inputs */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <label className={labelClass}>ターゲットユーザー数</label>
          <input
            type="number"
            value={targetUsers}
            onChange={(e) => setTargetUsers(Math.max(0, Number(e.target.value)))}
            className={inputClass}
            min={0}
          />
        </div>
        <div>
          <label className={labelClass}>コンバージョン率 (%)</label>
          <input
            type="number"
            value={conversionRate}
            onChange={(e) => setConversionRate(Math.max(0, Math.min(100, Number(e.target.value))))}
            className={inputClass}
            min={0}
            max={100}
            step={0.5}
          />
        </div>
        <div>
          <label className={labelClass}>月額料金 (円)</label>
          <input
            type="number"
            value={monthlyPrice}
            onChange={(e) => setMonthlyPrice(Math.max(0, Number(e.target.value)))}
            className={inputClass}
            min={0}
          />
        </div>
        <div>
          <label className={labelClass}>月間成長率 (%)</label>
          <input
            type="number"
            value={growthRate}
            onChange={(e) => setGrowthRate(Math.max(0, Math.min(200, Number(e.target.value))))}
            className={inputClass}
            min={0}
            max={200}
            step={1}
          />
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-lg p-2 text-center">
          <p className="text-xs text-gray-500 dark:text-gray-400">1ヶ月目</p>
          <p className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
            {formatYen(month1Revenue)}
          </p>
        </div>
        <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-2 text-center">
          <p className="text-xs text-gray-500 dark:text-gray-400">12ヶ月目</p>
          <p className="text-sm font-bold text-purple-600 dark:text-purple-400">
            {formatYen(month12Revenue)}
          </p>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-lg p-2 text-center">
          <p className="text-xs text-gray-500 dark:text-gray-400">年間合計</p>
          <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
            {formatYen(totalAnnualRevenue)}
          </p>
        </div>
      </div>

      {/* Chart */}
      <div className="w-full h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <defs>
              <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="month"
              tick={{ fill: '#6b7280', fontSize: 11 }}
              stroke="#d1d5db"
            />
            <YAxis
              tick={{ fill: '#9ca3af', fontSize: 11 }}
              stroke="#d1d5db"
              tickFormatter={(value) => formatYen(Number(value))}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'rgba(255,255,255,0.95)',
                border: '1px solid #e5e7eb',
                borderRadius: '0.75rem',
                fontSize: '0.8rem',
              }}
              formatter={(value) => [formatYen(Number(value)), '月間収益']}
              labelFormatter={(label) => `${label}`}
            />
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="#6366f1"
              strokeWidth={2}
              fill="url(#revenueGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
