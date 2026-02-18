'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getIdeas, getTags } from '@/lib/api';
import type { Idea, Tag } from '@/lib/types';
import { IdeaCard } from '@/components/IdeaCard';

export default function IdeasPage() {
  const router = useRouter();
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTagId, setSelectedTagId] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        setError(null);
        const [ideasData, tagsData] = await Promise.all([getIdeas(), getTags()]);
        setIdeas(ideasData);
        setTags(tagsData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'データの取得に失敗しました');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const filteredIdeas = useMemo(() => {
    if (selectedTagId === null) return ideas;
    return ideas.filter(
      (idea) => idea.tags && idea.tags.some((tag) => tag.id === selectedTagId)
    );
  }, [ideas, selectedTagId]);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleCompare = () => {
    const idsStr = Array.from(selectedIds).join(',');
    router.push(`/ideas/compare?ids=${idsStr}`);
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
            アイデア一覧
          </h2>
          <div className="w-24 h-9 bg-gray-200 dark:bg-gray-700 rounded-xl animate-pulse-slow" />
        </div>
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-4 h-20 animate-pulse-slow"
          />
        ))}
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

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
          アイデア一覧
        </h2>
        <Link
          href="/ideas/new"
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors"
        >
          新規登録
        </Link>
      </div>

      {/* Tag filter */}
      {tags.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-hide">
          <button
            onClick={() => setSelectedTagId(null)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              selectedTagId === null
                ? 'bg-white dark:bg-gray-700 shadow-sm text-indigo-600 dark:text-indigo-400'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            すべて
          </button>
          {tags.map((tag) => (
            <button
              key={tag.id}
              onClick={() =>
                setSelectedTagId(selectedTagId === tag.id ? null : tag.id)
              }
              className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                selectedTagId === tag.id
                  ? 'bg-white dark:bg-gray-700 shadow-sm text-indigo-600 dark:text-indigo-400'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              <span
                className="inline-block w-2 h-2 rounded-full mr-1.5"
                style={{ backgroundColor: tag.color }}
                aria-hidden="true"
              />
              {tag.name}
            </button>
          ))}
        </div>
      )}

      {/* Compare button (sticky at bottom when 2+ selected) */}
      {selectedIds.size >= 2 && (
        <div className="sticky top-0 z-20">
          <button
            onClick={handleCompare}
            className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 shadow-lg"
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
              <path d="M16 3h5v5" />
              <path d="M8 3H3v5" />
              <path d="M21 3l-7 7" />
              <path d="M3 3l7 7" />
              <path d="M16 21h5v-5" />
              <path d="M8 21H3v-5" />
              <path d="M21 21l-7-7" />
              <path d="M3 21l7-7" />
            </svg>
            {selectedIds.size}件を比較する
          </button>
        </div>
      )}

      {filteredIdeas.length === 0 ? (
        ideas.length === 0 ? (
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-8 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              まだアイデアが登録されていません
            </p>
            <Link
              href="/ideas/new"
              className="inline-flex items-center justify-center px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors"
            >
              最初のアイデアを登録
            </Link>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-6 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              このタグに該当するアイデアはありません
            </p>
          </div>
        )
      ) : (
        filteredIdeas.map((idea) => (
          <div key={idea.id} className="flex items-stretch gap-2">
            {/* Checkbox for comparison */}
            <button
              onClick={() => toggleSelect(idea.id)}
              className={`flex-shrink-0 w-10 flex items-center justify-center rounded-xl border transition-colors ${
                selectedIds.has(idea.id)
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-400 dark:text-gray-600 hover:border-indigo-300 dark:hover:border-indigo-700'
              }`}
              aria-label={`${idea.name}を比較対象に${selectedIds.has(idea.id) ? '解除' : '追加'}`}
              aria-pressed={selectedIds.has(idea.id)}
            >
              {selectedIds.has(idea.id) ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4"
                  aria-hidden="true"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <span className="w-4 h-4 rounded border-2 border-current" />
              )}
            </button>
            <div className="flex-1 min-w-0">
              <IdeaCard idea={idea} />
            </div>
          </div>
        ))
      )}

      {/* Selection hint */}
      {filteredIdeas.length > 0 && selectedIds.size < 2 && (
        <p className="text-xs text-center text-gray-400 dark:text-gray-500 pt-1">
          左のチェックで2つ以上選ぶと比較できます
        </p>
      )}
    </div>
  );
}
