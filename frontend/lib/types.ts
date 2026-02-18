export interface Idea {
  id: number;
  name: string;
  description: string;
  target_market: string;
  problem: string;
  solution: string;
  created_at: string | null;
  updated_at: string | null;
  latest_analysis: Analysis | null;
  tags?: Tag[];
}

export interface Analysis {
  id: number;
  idea_id: number;
  overall_score: number;
  market_score: number;
  uniqueness_score: number;
  feasibility_score: number;
  competitive_analysis: string;
  target_customers: string;
  revenue_models: string;
  risks: string;
  mvp_suggestions: string;
  ai_model: string;
  created_at: string | null;
}

export interface IdeaCreate {
  name: string;
  description: string;
  target_market: string;
  problem: string;
  solution: string;
}

export interface DashboardStats {
  total_ideas: number;
  analyzed_ideas: number;
  avg_overall_score: number | null;
  avg_market_score: number | null;
  avg_uniqueness_score: number | null;
  avg_feasibility_score: number | null;
}

export interface TopIdea {
  id: number;
  name: string;
  overall_score: number;
  market_score: number;
  uniqueness_score: number;
  feasibility_score: number;
}

export interface SuggestNamesResponse {
  names: string[];
}

export type SuggestFieldName = 'description' | 'target_market' | 'problem' | 'solution';

export interface SuggestFieldRequest {
  field: SuggestFieldName;
  name: string;
  description?: string;
  target_market?: string;
  problem?: string;
  solution?: string;
}

export interface SuggestFieldResponse {
  field: string;
  value: string;
}

// #4 Tags
export interface Tag {
  id: number;
  name: string;
  color: string;
}

// #5 AI Improvement Advice
export interface Improvement {
  category: string;
  current_score: number;
  suggestion: string;
  expected_impact: string;
}

export interface ImprovementAdviceResponse {
  overall_assessment: string;
  improvements: Improvement[];
}

// #6 Pivot Suggestions
export interface PivotSuggestion {
  pivot_type: string;
  description: string;
  new_target_market: string;
  expected_advantage: string;
  risk: string;
}

export interface PivotSuggestionsResponse {
  suggestions: PivotSuggestion[];
}

// #7 Competitive Map
export interface Competitor {
  name: string;
  description: string;
  strength: string;
  weakness: string;
  position_x: number;
  position_y: number;
}

export interface CompetitiveMapResponse {
  competitors: Competitor[];
  our_position_x: number;
  our_position_y: number;
  our_differentiation: string;
  axis_x_label: string;
  axis_y_label: string;
}

// #9 MVP Checklist (localStorage)
export interface MvpTask {
  id: string;
  title: string;
  completed: boolean;
}
