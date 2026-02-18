'use client';

import { useState } from 'react';
import type { IdeaCreate } from '@/lib/types';
import { generateIdea } from '@/lib/api';

interface IdeaFormProps {
  onSubmit: (data: IdeaCreate) => Promise<void>;
  loading: boolean;
}

export function IdeaForm({ onSubmit, loading }: IdeaFormProps) {
  const [form, setForm] = useState<IdeaCreate>({
    name: '',
    description: '',
    target_market: '',
    problem: '',
    solution: '',
  });
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(form);
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setGenError('');
    try {
      const idea = await generateIdea();
      setForm(idea);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'アイデア生成に失敗しました');
    } finally {
      setGenerating(false);
    }
  };

  const disabled = loading || generating;

  const inputClass =
    'w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors placeholder-gray-400 dark:placeholder-gray-500';

  const labelClass = 'block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5';

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <button
        type="button"
        onClick={handleGenerate}
        disabled={disabled}
        className="w-full py-3 px-6 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 disabled:from-purple-300 disabled:to-pink-300 text-white rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 shadow-md hover:shadow-lg"
      >
        {generating ? (
          <>
            <svg
              className="animate-spin h-4 w-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            AIが考え中...
          </>
        ) : (
          <>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" />
            </svg>
            AIでアイデアを自動生成
          </>
        )}
      </button>

      {genError && (
        <p className="text-sm text-red-500 text-center">{genError}</p>
      )}

      <div className="relative">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <div className="w-full border-t border-gray-200 dark:border-gray-700" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-white dark:bg-gray-900 px-3 text-gray-400 dark:text-gray-500">
            または手動で入力
          </span>
        </div>
      </div>

      <div>
        <label htmlFor="name" className={labelClass}>
          アイデア名 <span className="text-red-500">*</span>
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          value={form.name}
          onChange={handleChange}
          placeholder="例: AIペット健康管理アプリ"
          className={inputClass}
          disabled={disabled}
        />
      </div>

      <div>
        <label htmlFor="description" className={labelClass}>
          概要説明 <span className="text-red-500">*</span>
        </label>
        <textarea
          id="description"
          name="description"
          required
          value={form.description}
          onChange={handleChange}
          placeholder="アイデアの概要を200文字以内で記載してください"
          rows={3}
          className={inputClass}
          disabled={disabled}
        />
      </div>

      <div>
        <label htmlFor="target_market" className={labelClass}>
          ターゲット市場 <span className="text-red-500">*</span>
        </label>
        <input
          id="target_market"
          name="target_market"
          type="text"
          required
          value={form.target_market}
          onChange={handleChange}
          placeholder="例: 20-40代のペット飼育者"
          className={inputClass}
          disabled={disabled}
        />
      </div>

      <div>
        <label htmlFor="problem" className={labelClass}>
          解決する課題 <span className="text-red-500">*</span>
        </label>
        <textarea
          id="problem"
          name="problem"
          required
          value={form.problem}
          onChange={handleChange}
          placeholder="ユーザーが抱えている課題を具体的に記載してください"
          rows={3}
          className={inputClass}
          disabled={disabled}
        />
      </div>

      <div>
        <label htmlFor="solution" className={labelClass}>
          ソリューション <span className="text-red-500">*</span>
        </label>
        <textarea
          id="solution"
          name="solution"
          required
          value={form.solution}
          onChange={handleChange}
          placeholder="課題をどのように解決するか記載してください"
          rows={3}
          className={inputClass}
          disabled={disabled}
        />
      </div>

      <button
        type="submit"
        disabled={disabled}
        className="w-full py-3 px-6 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <svg
              className="animate-spin h-4 w-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            登録中...
          </>
        ) : (
          'アイデアを登録'
        )}
      </button>
    </form>
  );
}
