import type {
  Idea,
  IdeaCreate,
  Analysis,
  DashboardStats,
  TopIdea,
  SuggestNamesResponse,
  SuggestFieldRequest,
  SuggestFieldResponse,
  Tag,
  ImprovementAdviceResponse,
  PivotSuggestionsResponse,
  CompetitiveMapResponse,
} from './types';

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:8000').trim();
const TIMEOUT_MS = 60_000;

function fetchWithTimeout(url: string, options: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), TIMEOUT_MS);
  return fetch(url, { ...options, signal: controller.signal })
    .catch((err) => {
      if (err.name === 'AbortError') {
        throw new Error('リクエストがタイムアウトしました。もう一度お試しください。');
      }
      throw err;
    })
    .finally(() => clearTimeout(id));
}

const STATUS_MESSAGES: Record<number, string> = {
  400: 'リクエストが不正です',
  404: 'データが見つかりません',
  422: '入力内容に誤りがあります',
  429: 'AI分析の利用上限に達しました。しばらくしてからお試しください。',
  500: 'サーバーエラーが発生しました',
  502: 'AI分析サービスでエラーが発生しました',
};

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const message = STATUS_MESSAGES[res.status] || `エラーが発生しました (${res.status})`;
    let detail = '';
    try {
      const body = await res.json();
      detail = body.detail || '';
    } catch {
      // ignore parse errors
    }
    throw new Error(detail || message);
  }
  return res.json();
}

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetchWithTimeout(`${API_BASE}${path}`);
  return handleResponse<T>(res);
}

async function postJson<T>(path: string, data: unknown): Promise<T> {
  const res = await fetchWithTimeout(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse<T>(res);
}

async function deleteJson<T>(path: string): Promise<T> {
  const res = await fetchWithTimeout(`${API_BASE}${path}`, {
    method: 'DELETE',
  });
  return handleResponse<T>(res);
}

async function putJson<T>(path: string, data: unknown): Promise<T> {
  const res = await fetchWithTimeout(`${API_BASE}${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse<T>(res);
}

// AI Generate & Suggest
export async function generateIdea(): Promise<IdeaCreate> {
  return postJson<IdeaCreate>('/api/ideas/generate', {});
}

export async function suggestNames(): Promise<SuggestNamesResponse> {
  return postJson<SuggestNamesResponse>('/api/ideas/suggest-names', {});
}

export async function suggestField(data: SuggestFieldRequest): Promise<SuggestFieldResponse> {
  return postJson<SuggestFieldResponse>('/api/ideas/suggest-field', data);
}

// Ideas API
export async function getIdeas(): Promise<Idea[]> {
  return fetchJson<Idea[]>('/api/ideas');
}

export async function getIdea(id: number): Promise<Idea> {
  return fetchJson<Idea>(`/api/ideas/${id}`);
}

export async function createIdea(data: IdeaCreate): Promise<Idea> {
  return postJson<Idea>('/api/ideas', data);
}

export async function deleteIdea(id: number): Promise<void> {
  await deleteJson<{ message: string }>(`/api/ideas/${id}`);
}

export async function analyzeIdea(id: number): Promise<Analysis> {
  return postJson<Analysis>(`/api/ideas/${id}/analyze`, {});
}

// #2 Analysis History
export async function getAnalysisHistory(ideaId: number): Promise<Analysis[]> {
  return fetchJson<Analysis[]>(`/api/ideas/${ideaId}/analyses`);
}

// #4 Tags
export async function getTags(): Promise<Tag[]> {
  return fetchJson<Tag[]>('/api/tags');
}

export async function createTag(data: { name: string; color: string }): Promise<Tag> {
  return postJson<Tag>('/api/tags', data);
}

export async function addTagToIdea(ideaId: number, tagId: number): Promise<void> {
  await putJson<{ message: string }>(`/api/ideas/${ideaId}/tags/${tagId}`, {});
}

export async function removeTagFromIdea(ideaId: number, tagId: number): Promise<void> {
  await deleteJson<{ message: string }>(`/api/ideas/${ideaId}/tags/${tagId}`);
}

// #5 AI Improvement Advice
export async function getImprovementAdvice(ideaId: number): Promise<ImprovementAdviceResponse> {
  return postJson<ImprovementAdviceResponse>(`/api/ideas/${ideaId}/advice`, {});
}

// #6 Pivot Suggestions
export async function getPivotSuggestions(ideaId: number): Promise<PivotSuggestionsResponse> {
  return postJson<PivotSuggestionsResponse>(`/api/ideas/${ideaId}/pivot`, {});
}

// #7 Competitive Map
export async function getCompetitiveMap(ideaId: number): Promise<CompetitiveMapResponse> {
  return postJson<CompetitiveMapResponse>(`/api/ideas/${ideaId}/competitive-map`, {});
}

// Dashboard API
export async function getDashboardStats(): Promise<DashboardStats> {
  return fetchJson<DashboardStats>('/api/dashboard/stats');
}

export async function getTopIdeas(): Promise<TopIdea[]> {
  return fetchJson<TopIdea[]>('/api/dashboard/top-ideas');
}
