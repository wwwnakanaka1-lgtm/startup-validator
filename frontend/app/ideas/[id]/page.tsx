'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { getIdea, analyzeIdea, deleteIdea } from '@/lib/api';
import type { Idea } from '@/lib/types';
import { ScoreBadge } from '@/components/ScoreBadge';
import { ScoreRadarChart } from '@/components/ScoreRadarChart';
import { AnalysisResult } from '@/components/AnalysisResult';
import { AnalysisSkeleton } from '@/components/AnalysisSkeleton';

// Dynamic imports for heavy components (ssr: false for chart-heavy ones)
const AnalysisHistory = dynamic(
  () => import('@/components/AnalysisHistory').then((mod) => mod.AnalysisHistory),
  { ssr: false, loading: () => <TabLoadingSpinner /> }
);

const ExportButton = dynamic(
  () => import('@/components/ExportButton').then((mod) => mod.ExportButton),
  { ssr: false }
);

const TagManager = dynamic(
  () => import('@/components/TagManager').then((mod) => mod.TagManager),
  { ssr: false }
);

const ImprovementAdvice = dynamic(
  () => import('@/components/ImprovementAdvice').then((mod) => mod.ImprovementAdvice),
  { ssr: false, loading: () => <TabLoadingSpinner /> }
);

const PivotSuggestions = dynamic(
  () => import('@/components/PivotSuggestions').then((mod) => mod.PivotSuggestions),
  { ssr: false, loading: () => <TabLoadingSpinner /> }
);

const CompetitiveMap = dynamic(
  () => import('@/components/CompetitiveMap').then((mod) => mod.CompetitiveMap),
  { ssr: false, loading: () => <TabLoadingSpinner /> }
);

const RevenueSimulator = dynamic(
  () => import('@/components/RevenueSimulator').then((mod) => mod.RevenueSimulator),
  { ssr: false, loading: () => <TabLoadingSpinner /> }
);

const MvpChecklist = dynamic(
  () => import('@/components/MvpChecklist').then((mod) => mod.MvpChecklist),
  { ssr: false, loading: () => <TabLoadingSpinner /> }
);

function TabLoadingSpinner() {
  return (
    <div className="flex items-center justify-center py-8">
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
      <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">読み込み中...</span>
    </div>
  );
}

const TABS = [
  { key: 'history', label: '分析履歴' },
  { key: 'advice', label: '改善アドバイス' },
  { key: 'pivot', label: 'ピボット提案' },
  { key: 'competitive', label: '競合マップ' },
  { key: 'revenue', label: '収益シミュレーション' },
  { key: 'mvp', label: 'MVPチェックリスト' },
] as const;

type TabKey = (typeof TABS)[number]['key'];

export default function IdeaDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = Number(params.id);

  const [idea, setIdea] = useState<Idea | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('history');

  const fetchIdea = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getIdea(id);
      setIdea(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'データの取得に失敗しました');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchIdea();
  }, [fetchIdea]);

  const handleAnalyze = async () => {
    try {
      setAnalyzing(true);
      setError(null);
      await analyzeIdea(id);
      await fetchIdea();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AI分析に失敗しました';
      setError(message);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('このアイデアを削除してもよろしいですか？')) return;

    try {
      setDeleting(true);
      setError(null);
      await deleteIdea(id);
      router.push('/ideas');
    } catch (err) {
      setError(err instanceof Error ? err.message : '削除に失敗しました');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-5 space-y-3 animate-pulse-slow">
          <div className="h-6 w-48 bg-gray-200 dark:bg-gray-700 rounded" />
          <div className="h-4 bg-gray-100 dark:bg-gray-800 rounded w-full" />
          <div className="h-4 bg-gray-100 dark:bg-gray-800 rounded w-3/4" />
        </div>
      </div>
    );
  }

  if (error && !idea) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-6 text-center">
        <p className="text-sm text-red-500 dark:text-red-400 mb-3">{error}</p>
        <button
          onClick={fetchIdea}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors"
        >
          再試行
        </button>
      </div>
    );
  }

  if (!idea) return null;

  const analysis = idea.latest_analysis;

  return (
    <div className="space-y-4">
      {/* Idea details */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-5">
        <div className="flex items-start justify-between gap-3 mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
            {idea.name}
          </h2>
          <ScoreBadge score={analysis?.overall_score ?? null} />
        </div>

        <div className="space-y-4">
          <DetailSection label="概要" content={idea.description} />
          <DetailSection label="ターゲット市場" content={idea.target_market} />
          <DetailSection label="解決する課題" content={idea.problem} />
          <DetailSection label="ソリューション" content={idea.solution} />
        </div>
      </div>

      {/* Export & Tag Manager */}
      <div className="flex items-center gap-2 flex-wrap">
        <ExportButton idea={idea} />
        <TagManager ideaId={idea.id} currentTags={idea.tags ?? []} />
      </div>

      {/* Error message */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-3">
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      {/* Analysis section */}
      {analyzing ? (
        <AnalysisSkeleton />
      ) : analysis ? (
        <>
          {/* Score cards */}
          <div className="grid grid-cols-3 gap-3">
            <ScoreCard label="市場性" score={analysis.market_score} />
            <ScoreCard label="独自性" score={analysis.uniqueness_score} />
            <ScoreCard label="実現性" score={analysis.feasibility_score} />
          </div>

          {/* Radar chart */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-4">
            <ScoreRadarChart
              market_score={analysis.market_score}
              uniqueness_score={analysis.uniqueness_score}
              feasibility_score={analysis.feasibility_score}
            />
          </div>

          {/* Analysis details */}
          <AnalysisResult analysis={analysis} />

          {/* Re-analyze button */}
          <button
            onClick={handleAnalyze}
            disabled={analyzing}
            className="w-full py-2.5 px-6 bg-indigo-50 dark:bg-indigo-900/20 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-4 h-4"
              aria-hidden="true"
            >
              <path d="M21.5 2v6h-6" />
              <path d="M2.5 22v-6h6" />
              <path d="M2.5 11.5a10 10 0 0 1 18.8-4.3" />
              <path d="M21.5 12.5a10 10 0 0 1-18.8 4.2" />
            </svg>
            再分析する
          </button>

          {/* Tabbed sections for extended features */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 overflow-hidden">
            {/* Tab navigation with horizontal scroll */}
            <div className="overflow-x-auto scrollbar-hide">
              <div className="flex p-1.5 gap-1 bg-gray-100 dark:bg-gray-800 rounded-t-2xl min-w-max">
                {TABS.map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex-shrink-0 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      activeTab === tab.key
                        ? 'bg-white dark:bg-gray-700 shadow-sm text-indigo-600 dark:text-indigo-400'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tab content */}
            <div className="p-5">
              {activeTab === 'history' && (
                <AnalysisHistory ideaId={id} />
              )}
              {activeTab === 'advice' && (
                <ImprovementAdvice ideaId={id} />
              )}
              {activeTab === 'pivot' && (
                <PivotSuggestions ideaId={id} />
              )}
              {activeTab === 'competitive' && (
                <CompetitiveMap ideaId={id} />
              )}
              {activeTab === 'revenue' && (
                <RevenueSimulator idea={idea} />
              )}
              {activeTab === 'mvp' && (
                <MvpChecklist
                  ideaId={id}
                  mvpSuggestions={analysis.mvp_suggestions}
                />
              )}
            </div>
          </div>
        </>
      ) : (
        <button
          onClick={handleAnalyze}
          className="w-full py-3 px-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
            aria-hidden="true"
          >
            <path d="M12 2L2 7l10 5 10-5-10-5z" />
            <path d="M2 17l10 5 10-5" />
            <path d="M2 12l10 5 10-5" />
          </svg>
          AI分析を実行
        </button>
      )}

      {/* Delete button */}
      <button
        onClick={handleDelete}
        disabled={deleting || analyzing}
        className="w-full py-3 px-6 bg-white dark:bg-gray-900 hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500 dark:text-red-400 border border-gray-200 dark:border-gray-800 hover:border-red-200 dark:hover:border-red-800 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
      >
        {deleting ? '削除中...' : 'このアイデアを削除'}
      </button>
    </div>
  );
}

function DetailSection({ label, content }: { label: string; content: string }) {
  return (
    <div>
      <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
        {label}
      </p>
      <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
        {content}
      </p>
    </div>
  );
}

function ScoreCard({ label, score }: { label: string; score: number }) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-3 text-center">
      <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
        {label}
      </p>
      <p className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
        {score.toFixed(1)}
      </p>
    </div>
  );
}
