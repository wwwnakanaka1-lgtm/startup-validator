'use client';

import { useState, useEffect, useRef } from 'react';
import type { Tag } from '@/lib/types';
import { getTags, createTag, addTagToIdea, removeTagFromIdea } from '@/lib/api';
import { TagBadge } from './TagBadge';

interface TagManagerProps {
  ideaId: number;
  currentTags: Tag[];
}

const TAG_COLORS = [
  '#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
  '#ec4899', '#14b8a6', '#f97316', '#3b82f6', '#84cc16',
];

export function TagManager({ ideaId, currentTags: initialTags }: TagManagerProps) {
  const [tags, setTags] = useState<Tag[]>(initialTags);
  const [allTags, setAllTags] = useState<Tag[]>([]);
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [selectedColor, setSelectedColor] = useState(TAG_COLORS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      getTags()
        .then(setAllTags)
        .catch(() => {/* ignore */});
    }
  }, [open]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleRemove = async (tagId: number) => {
    try {
      await removeTagFromIdea(ideaId, tagId);
      setTags((prev) => prev.filter((t) => t.id !== tagId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'タグの削除に失敗しました');
    }
  };

  const handleAdd = async (tag: Tag) => {
    if (tags.some((t) => t.id === tag.id)) return;
    setLoading(true);
    setError('');
    try {
      await addTagToIdea(ideaId, tag.id);
      setTags((prev) => [...prev, tag]);
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'タグの追加に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setLoading(true);
    setError('');
    try {
      const tag = await createTag({ name: newName.trim(), color: selectedColor });
      await addTagToIdea(ideaId, tag.id);
      setTags((prev) => [...prev, tag]);
      setNewName('');
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'タグの作成に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const availableTags = allTags.filter((t) => !tags.some((ct) => ct.id === t.id));

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="flex flex-wrap items-center gap-1.5">
        {tags.map((tag) => (
          <TagBadge key={tag.id} tag={tag} onRemove={() => handleRemove(tag.id)} />
        ))}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="inline-flex items-center justify-center w-6 h-6 rounded-full border border-dashed border-gray-300 dark:border-gray-600 text-gray-400 dark:text-gray-500 hover:border-indigo-400 hover:text-indigo-500 transition-colors"
          aria-label="タグを追加"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
          </svg>
        </button>
      </div>

      {error && (
        <p className="text-xs text-red-500 mt-1">{error}</p>
      )}

      {open && (
        <div className="absolute z-50 mt-2 w-64 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-lg p-3">
          {availableTags.length > 0 && (
            <div className="mb-3">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5">既存のタグ</p>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {availableTags.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => handleAdd(tag)}
                    disabled={loading}
                    className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium text-white hover:opacity-80 transition-opacity disabled:opacity-50"
                    style={{ backgroundColor: tag.color }}
                  >
                    + {tag.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="border-t border-gray-200 dark:border-gray-700 pt-2">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5">新しいタグを作成</p>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="タグ名"
              className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-2"
              disabled={loading}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleCreate();
                }
              }}
            />
            <div className="flex flex-wrap gap-1 mb-2">
              {TAG_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  className={`w-5 h-5 rounded-full transition-transform ${
                    selectedColor === color ? 'ring-2 ring-offset-1 ring-indigo-500 scale-110' : 'hover:scale-110'
                  }`}
                  style={{ backgroundColor: color }}
                  aria-label={`色: ${color}`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={handleCreate}
              disabled={loading || !newName.trim()}
              className="w-full py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-lg text-xs font-semibold transition-colors"
            >
              {loading ? '作成中...' : '作成して追加'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
