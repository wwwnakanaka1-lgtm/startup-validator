'use client';

import { useState, useEffect, useCallback } from 'react';
import type { MvpTask } from '@/lib/types';

interface MvpChecklistProps {
  ideaId: number;
  mvpSuggestions: string;
}

function parseTasks(text: string): MvpTask[] {
  return text
    .split(/\n/)
    .map((line) => line.replace(/^[\s]*[-*\d.)\]]+[\s]*/, '').trim())
    .filter((line) => line.length > 0)
    .map((title, i) => ({
      id: `task-${i}`,
      title,
      completed: false,
    }));
}

function getStorageKey(ideaId: number): string {
  return `mvp-${ideaId}`;
}

export function MvpChecklist({ ideaId, mvpSuggestions }: MvpChecklistProps) {
  const [tasks, setTasks] = useState<MvpTask[]>([]);
  const [initialized, setInitialized] = useState(false);

  // Initialize tasks from text + localStorage
  useEffect(() => {
    const parsed = parseTasks(mvpSuggestions);
    const key = getStorageKey(ideaId);
    try {
      const stored = localStorage.getItem(key);
      if (stored) {
        const completedIds: string[] = JSON.parse(stored);
        const withState = parsed.map((t) => ({
          ...t,
          completed: completedIds.includes(t.id),
        }));
        setTasks(withState);
      } else {
        setTasks(parsed);
      }
    } catch {
      setTasks(parsed);
    }
    setInitialized(true);
  }, [ideaId, mvpSuggestions]);

  // Persist to localStorage
  useEffect(() => {
    if (!initialized) return;
    const key = getStorageKey(ideaId);
    const completedIds = tasks.filter((t) => t.completed).map((t) => t.id);
    try {
      localStorage.setItem(key, JSON.stringify(completedIds));
    } catch {
      // ignore quota errors
    }
  }, [tasks, ideaId, initialized]);

  const toggleTask = useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  }, []);

  const handleReset = () => {
    setTasks((prev) => prev.map((t) => ({ ...t, completed: false })));
    try {
      localStorage.removeItem(getStorageKey(ideaId));
    } catch {
      // ignore
    }
  };

  if (tasks.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
        <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
          MVPタスクがありません
        </p>
      </div>
    );
  }

  const completedCount = tasks.filter((t) => t.completed).length;
  const progress = Math.round((completedCount / tasks.length) * 100);

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
          MVPチェックリスト
        </h3>
        <button
          onClick={handleReset}
          className="text-xs text-gray-400 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400 transition-colors"
        >
          リセット
        </button>
      </div>

      {/* Progress bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {completedCount}/{tasks.length} 完了
          </span>
          <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            {progress}%
          </span>
        </div>
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
          <div
            className="bg-indigo-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Task list */}
      <div className="space-y-1.5">
        {tasks.map((task) => (
          <label
            key={task.id}
            className={`flex items-start gap-2.5 p-2 rounded-lg cursor-pointer transition-colors ${
              task.completed
                ? 'bg-gray-50 dark:bg-gray-900/50'
                : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
            }`}
          >
            <input
              type="checkbox"
              checked={task.completed}
              onChange={() => toggleTask(task.id)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 dark:border-gray-600 text-indigo-600 focus:ring-indigo-500 dark:bg-gray-700"
            />
            <span
              className={`text-sm leading-relaxed ${
                task.completed
                  ? 'line-through text-gray-400 dark:text-gray-500'
                  : 'text-gray-700 dark:text-gray-300'
              }`}
            >
              {task.title}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
