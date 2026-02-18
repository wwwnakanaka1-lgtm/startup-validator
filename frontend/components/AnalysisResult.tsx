'use client';

import type { Analysis } from '@/lib/types';

interface AnalysisResultProps {
  analysis: Analysis;
}

interface SectionProps {
  title: string;
  content: string;
}

function AnalysisSection({ title, content }: SectionProps) {
  return (
    <details className="group bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 overflow-hidden">
      <summary className="flex items-center justify-between p-4 cursor-pointer select-none hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
        <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">{title}</h3>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-4 h-4 text-gray-400 transition-transform group-open:rotate-180"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </summary>
      <div className="px-4 pb-4">
        <div className="text-sm text-gray-600 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">
          {content}
        </div>
      </div>
    </details>
  );
}

export function AnalysisResult({ analysis }: AnalysisResultProps) {
  const sections = [
    { title: '競合環境分析', content: analysis.competitive_analysis },
    { title: 'ターゲット顧客', content: analysis.target_customers },
    { title: '収益モデル', content: analysis.revenue_models },
    { title: 'リスク要因', content: analysis.risks },
    { title: 'MVP提案', content: analysis.mvp_suggestions },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-2">
        <h2 className="text-base font-bold text-gray-900 dark:text-gray-100">
          AI分析結果
        </h2>
        <span className="text-xs text-gray-400 dark:text-gray-500">
          ({analysis.ai_model})
        </span>
      </div>
      {sections.map((section) => (
        <AnalysisSection
          key={section.title}
          title={section.title}
          content={section.content}
        />
      ))}
    </div>
  );
}
