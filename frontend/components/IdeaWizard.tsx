'use client';

import { useState } from 'react';
import type { IdeaCreate, SuggestFieldName } from '@/lib/types';
import { suggestNames, suggestField } from '@/lib/api';

interface IdeaWizardProps {
  onSubmit: (data: IdeaCreate) => Promise<void>;
  loading: boolean;
}

type Step = 'names' | 'description' | 'target_market' | 'problem' | 'solution' | 'confirm';

const STEPS: { key: Step; label: string }[] = [
  { key: 'names', label: 'アイデア名' },
  { key: 'description', label: '概要' },
  { key: 'target_market', label: '市場' },
  { key: 'problem', label: '課題' },
  { key: 'solution', label: '解決策' },
  { key: 'confirm', label: '確認' },
];

const FIELD_LABELS: Record<string, string> = {
  description: '概要説明',
  target_market: 'ターゲット市場',
  problem: '解決する課題',
  solution: 'ソリューション',
};

const Spinner = () => (
  <svg
    className="animate-spin h-4 w-4"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
  </svg>
);

export function IdeaWizard({ onSubmit, loading }: IdeaWizardProps) {
  const [step, setStep] = useState<Step>('names');
  const [form, setForm] = useState<IdeaCreate>({
    name: '',
    description: '',
    target_market: '',
    problem: '',
    solution: '',
  });

  const [names, setNames] = useState<string[]>([]);
  const [suggesting, setSuggesting] = useState(false);
  const [error, setError] = useState('');

  const stepIndex = STEPS.findIndex((s) => s.key === step);

  const handleGenerateNames = async () => {
    setSuggesting(true);
    setError('');
    try {
      const res = await suggestNames();
      setNames(res.names);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'アイデア名の生成に失敗しました');
    } finally {
      setSuggesting(false);
    }
  };

  const handleSelectName = (name: string) => {
    setForm((prev) => ({ ...prev, name }));
    setStep('description');
  };

  const handleSuggestField = async (field: SuggestFieldName) => {
    setSuggesting(true);
    setError('');
    try {
      const res = await suggestField({
        field,
        name: form.name,
        description: form.description,
        target_market: form.target_market,
        problem: form.problem,
        solution: form.solution,
      });
      setForm((prev) => ({ ...prev, [field]: res.value }));
    } catch (err) {
      setError(err instanceof Error ? err.message : '提案の取得に失敗しました');
    } finally {
      setSuggesting(false);
    }
  };

  const handleFieldChange = (value: string) => {
    if (step !== 'names' && step !== 'confirm') {
      setForm((prev) => ({ ...prev, [step]: value }));
    }
  };

  const handleNext = () => {
    const nextIndex = stepIndex + 1;
    if (nextIndex < STEPS.length) {
      setError('');
      setStep(STEPS[nextIndex].key);
    }
  };

  const handleBack = () => {
    const prevIndex = stepIndex - 1;
    if (prevIndex >= 0) {
      setError('');
      setStep(STEPS[prevIndex].key);
    }
  };

  const handleSubmit = async () => {
    await onSubmit(form);
  };

  const currentFieldValue = step !== 'names' && step !== 'confirm' ? form[step] : '';
  const canProceed = step === 'names' ? !!form.name : step === 'confirm' ? true : !!currentFieldValue;

  const inputClass =
    'w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-colors placeholder-gray-400 dark:placeholder-gray-500';

  return (
    <div className="space-y-5">
      {/* Progress bar */}
      <div className="flex items-center gap-1">
        {STEPS.map((s, i) => (
          <div key={s.key} className="flex-1 flex flex-col items-center gap-1">
            <div
              className={`h-1.5 w-full rounded-full transition-colors ${
                i <= stepIndex
                  ? 'bg-purple-500'
                  : 'bg-gray-200 dark:bg-gray-700'
              }`}
            />
            <span
              className={`text-[10px] ${
                i === stepIndex
                  ? 'text-purple-600 dark:text-purple-400 font-semibold'
                  : 'text-gray-400 dark:text-gray-500'
              }`}
            >
              {s.label}
            </span>
          </div>
        ))}
      </div>

      {error && <p className="text-sm text-red-500 text-center">{error}</p>}

      {/* Step: Names */}
      {step === 'names' && (
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            AIがスタートアップのアイデア名を提案します。気になるものを選んでください。
          </p>

          <button
            type="button"
            onClick={handleGenerateNames}
            disabled={suggesting}
            className="w-full py-3 px-6 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 disabled:from-purple-300 disabled:to-pink-300 text-white rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 shadow-md"
          >
            {suggesting ? (
              <>
                <Spinner />
                AIが考え中...
              </>
            ) : names.length > 0 ? (
              '別のアイデアを生成'
            ) : (
              'アイデア名を生成'
            )}
          </button>

          {names.length > 0 && (
            <div className="grid grid-cols-1 gap-2">
              {names.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => handleSelectName(name)}
                  className={`text-left px-4 py-3 rounded-xl border text-sm transition-all ${
                    form.name === name
                      ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 font-semibold'
                      : 'border-gray-200 dark:border-gray-700 hover:border-purple-300 dark:hover:border-purple-600 text-gray-700 dark:text-gray-300 hover:bg-purple-50 dark:hover:bg-purple-900/10'
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          )}

          <div className="relative">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-gray-200 dark:border-gray-700" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white dark:bg-gray-900 px-3 text-gray-400 dark:text-gray-500">
                または自分で入力
              </span>
            </div>
          </div>

          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="例: AIペット健康管理アプリ"
            className={inputClass}
          />

          {form.name && (
            <button
              type="button"
              onClick={() => setStep('description')}
              className="w-full py-3 px-6 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-semibold transition-colors"
            >
              「{form.name}」で進める
            </button>
          )}
        </div>
      )}

      {/* Steps: description, target_market, problem, solution */}
      {step !== 'names' && step !== 'confirm' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-purple-600 dark:text-purple-400">
              {form.name}
            </span>
            <span className="text-xs text-gray-400">の</span>
            <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              {FIELD_LABELS[step]}
            </span>
          </div>

          <button
            type="button"
            onClick={() => handleSuggestField(step)}
            disabled={suggesting}
            className="w-full py-2.5 px-4 border-2 border-dashed border-purple-300 dark:border-purple-600 hover:border-purple-500 hover:bg-purple-50 dark:hover:bg-purple-900/10 disabled:border-gray-200 disabled:bg-transparent rounded-xl text-sm text-purple-600 dark:text-purple-400 font-medium transition-all flex items-center justify-center gap-2"
          >
            {suggesting ? (
              <>
                <Spinner />
                AIが提案中...
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" />
                </svg>
                AIに提案してもらう
              </>
            )}
          </button>

          <textarea
            value={currentFieldValue}
            onChange={(e) => handleFieldChange(e.target.value)}
            placeholder={`${FIELD_LABELS[step]}を入力してください`}
            rows={step === 'target_market' ? 2 : 4}
            className={inputClass}
            disabled={suggesting}
          />

          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleBack}
              className="flex-1 py-3 px-4 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 rounded-xl text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              戻る
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={!canProceed}
              className="flex-1 py-3 px-4 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-300 text-white rounded-xl text-sm font-semibold transition-colors"
            >
              次へ
            </button>
          </div>
        </div>
      )}

      {/* Step: Confirm */}
      {step === 'confirm' && (
        <div className="space-y-4">
          <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
            内容を確認してください
          </p>

          <div className="space-y-3 bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4">
            {[
              { label: 'アイデア名', value: form.name },
              { label: '概要説明', value: form.description },
              { label: 'ターゲット市場', value: form.target_market },
              { label: '解決する課題', value: form.problem },
              { label: 'ソリューション', value: form.solution },
            ].map(({ label, value }) => (
              <div key={label}>
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-0.5">
                  {label}
                </p>
                <p className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                  {value}
                </p>
              </div>
            ))}
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleBack}
              className="flex-1 py-3 px-4 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 rounded-xl text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              戻る
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="flex-1 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Spinner />
                  登録中...
                </>
              ) : (
                'アイデアを登録'
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
