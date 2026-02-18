import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { IdeaCard } from '@/components/IdeaCard';

const baseIdea = {
  id: 1,
  name: 'AI料理アシスタント',
  description:
    '冷蔵庫の食材を撮影すると、レシピを自動提案するAIアプリ。毎日の献立を考えるのが面倒な一人暮らしの若者向けサービス。',
  target_market: '一人暮らしの20-30代',
  problem: '毎日の献立を考えるのが面倒',
  solution: 'AIが食材を認識しレシピを提案',
  created_at: '2026-02-18T12:00:00Z',
  updated_at: null,
};

const analysisData = {
  id: 1,
  idea_id: 1,
  overall_score: 7.5,
  market_score: 8.0,
  uniqueness_score: 6.0,
  feasibility_score: 8.0,
  competitive_analysis: '既存レシピアプリとの差別化あり',
  target_customers: '一人暮らしの若年層',
  revenue_models: 'フリーミアム',
  risks: '食材認識精度',
  mvp_suggestions: 'テキスト入力から開始',
  ai_model: 'llama-3.3-70b-versatile',
  created_at: '2026-02-18T12:05:00Z',
};

describe('IdeaCard', () => {
  it('renders idea name', () => {
    render(<IdeaCard idea={baseIdea} />);

    expect(screen.getByText('AI料理アシスタント')).toBeInTheDocument();
  });

  it('renders truncated description', () => {
    render(<IdeaCard idea={baseIdea} />);

    // The component should display the description (possibly truncated).
    // We check that at least the start of the description is visible.
    const descriptionEl = screen.getByText(/冷蔵庫の食材を撮影すると/);
    expect(descriptionEl).toBeInTheDocument();
  });

  it('shows score badge when analysis exists', () => {
    const ideaWithAnalysis = {
      ...baseIdea,
      latest_analysis: analysisData,
    };

    render(<IdeaCard idea={ideaWithAnalysis} />);

    // The overall score should be displayed via ScoreBadge
    expect(screen.getByText(/7\.5/)).toBeInTheDocument();
  });

  it('shows "未分析" when no analysis', () => {
    const ideaWithoutAnalysis = {
      ...baseIdea,
      latest_analysis: null,
    };

    render(<IdeaCard idea={ideaWithoutAnalysis} />);

    expect(screen.getByText('未分析')).toBeInTheDocument();
  });

  it('shows "未分析" when latest_analysis is undefined', () => {
    render(<IdeaCard idea={baseIdea} />);

    expect(screen.getByText('未分析')).toBeInTheDocument();
  });
});
