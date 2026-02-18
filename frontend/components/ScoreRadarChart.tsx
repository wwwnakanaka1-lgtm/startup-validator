'use client';

import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
} from 'recharts';

interface ScoreRadarChartProps {
  market_score: number;
  uniqueness_score: number;
  feasibility_score: number;
}

export function ScoreRadarChart({ market_score, uniqueness_score, feasibility_score }: ScoreRadarChartProps) {
  const data = [
    { subject: '市場性', score: market_score },
    { subject: '独自性', score: uniqueness_score },
    { subject: '実現性', score: feasibility_score },
  ];

  return (
    <div className="w-full h-64" role="img" aria-label={`スコア: 市場性 ${market_score}, 独自性 ${uniqueness_score}, 実現性 ${feasibility_score}`}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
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
          <Radar
            name="スコア"
            dataKey="score"
            stroke="#6366f1"
            fill="#6366f1"
            fillOpacity={0.25}
            strokeWidth={2}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
