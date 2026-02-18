'use client';

import { useState } from 'react';
import type { Idea } from '@/lib/types';

interface ExportButtonProps {
  idea: Idea;
}

function generateMarkdown(idea: Idea): string {
  const lines: string[] = [];
  lines.push(`# ${idea.name}`);
  lines.push('');
  lines.push(`## 概要`);
  lines.push(idea.description);
  lines.push('');
  lines.push(`## ターゲット市場`);
  lines.push(idea.target_market);
  lines.push('');
  lines.push(`## 解決する課題`);
  lines.push(idea.problem);
  lines.push('');
  lines.push(`## ソリューション`);
  lines.push(idea.solution);
  lines.push('');

  if (idea.latest_analysis) {
    const a = idea.latest_analysis;
    lines.push(`## AI分析結果`);
    lines.push('');
    lines.push(`| スコア | 値 |`);
    lines.push(`|--------|-----|`);
    lines.push(`| 総合 | ${a.overall_score}/10 |`);
    lines.push(`| 市場性 | ${a.market_score}/10 |`);
    lines.push(`| 独自性 | ${a.uniqueness_score}/10 |`);
    lines.push(`| 実現性 | ${a.feasibility_score}/10 |`);
    lines.push('');
    lines.push(`### 競合環境分析`);
    lines.push(a.competitive_analysis);
    lines.push('');
    lines.push(`### ターゲット顧客`);
    lines.push(a.target_customers);
    lines.push('');
    lines.push(`### 収益モデル`);
    lines.push(a.revenue_models);
    lines.push('');
    lines.push(`### リスク要因`);
    lines.push(a.risks);
    lines.push('');
    lines.push(`### MVP提案`);
    lines.push(a.mvp_suggestions);
    lines.push('');
    lines.push(`---`);
    lines.push(`*AIモデル: ${a.ai_model}*`);
  }

  lines.push('');
  lines.push(`---`);
  lines.push(`*エクスポート日時: ${new Date().toLocaleString('ja-JP')}*`);
  return lines.join('\n');
}

export function ExportButton({ idea }: ExportButtonProps) {
  const [copied, setCopied] = useState(false);

  const markdown = generateMarkdown(idea);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
      const textarea = document.createElement('textarea');
      textarea.value = markdown;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${idea.name}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const btnBase =
    'inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors';

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={handleCopy}
        className={`${btnBase} ${
          copied
            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
            : 'bg-gray-100 hover:bg-gray-200 text-gray-700 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-300'
        }`}
      >
        {copied ? (
          <>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            コピー済み
          </>
        ) : (
          <>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
              <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
            </svg>
            コピー
          </>
        )}
      </button>
      <button
        onClick={handleDownload}
        className={`${btnBase} bg-gray-100 hover:bg-gray-200 text-gray-700 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-300`}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
        </svg>
        ダウンロード
      </button>
    </div>
  );
}
