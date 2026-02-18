from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


# ---------------------------------------------------------------------------
# Tag schemas
# ---------------------------------------------------------------------------


class TagCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    color: str = Field(default="#6366f1", max_length=20)


class TagOut(BaseModel):
    id: int
    name: str
    color: str

    model_config = ConfigDict(from_attributes=True)


# ---------------------------------------------------------------------------
# Idea schemas
# ---------------------------------------------------------------------------

class IdeaBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: str = Field(..., max_length=2000)
    target_market: str = Field(..., max_length=200)
    problem: str = Field(..., max_length=2000)
    solution: str = Field(..., max_length=2000)


class IdeaCreate(IdeaBase):
    pass


class IdeaOut(IdeaBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class IdeaWithAnalysis(IdeaOut):
    latest_analysis: Optional[AnalysisOut] = None
    tags: list[TagOut] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Analysis schemas
# ---------------------------------------------------------------------------

class AnalysisOut(BaseModel):
    id: int
    idea_id: int
    overall_score: Optional[float] = Field(None, ge=0, le=10)
    market_score: Optional[float] = None
    uniqueness_score: Optional[float] = None
    feasibility_score: Optional[float] = None
    competitive_analysis: Optional[str] = None
    target_customers: Optional[str] = None
    revenue_models: Optional[str] = None
    risks: Optional[str] = None
    mvp_suggestions: Optional[str] = None
    ai_model: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ---------------------------------------------------------------------------
# Dashboard schemas
# ---------------------------------------------------------------------------

class DashboardStats(BaseModel):
    total_ideas: int
    analyzed_ideas: int
    avg_overall_score: Optional[float] = None
    avg_market_score: Optional[float] = None
    avg_uniqueness_score: Optional[float] = None
    avg_feasibility_score: Optional[float] = None


class TopIdea(BaseModel):
    id: int
    name: str
    overall_score: Optional[float] = None
    market_score: Optional[float] = None
    uniqueness_score: Optional[float] = None
    feasibility_score: Optional[float] = None


# ---------------------------------------------------------------------------
# AI Suggest schemas
# ---------------------------------------------------------------------------

class SuggestNamesOut(BaseModel):
    names: list[str]


class SuggestFieldRequest(BaseModel):
    field: str = Field(..., pattern=r"^(description|target_market|problem|solution)$")
    name: str = Field(..., min_length=1)
    description: str = ""
    target_market: str = ""
    problem: str = ""
    solution: str = ""


class SuggestFieldOut(BaseModel):
    field: str
    value: str


# ---------------------------------------------------------------------------
# AI Improvement Advice schemas
# ---------------------------------------------------------------------------


class ImprovementItem(BaseModel):
    category: str
    current_score: float
    suggestion: str
    expected_impact: str


class ImprovementAdviceResponse(BaseModel):
    overall_assessment: str
    improvements: list[ImprovementItem]


# ---------------------------------------------------------------------------
# Pivot Suggestions schemas
# ---------------------------------------------------------------------------


class PivotSuggestionItem(BaseModel):
    pivot_type: str
    description: str
    new_target_market: str
    expected_advantage: str
    risk: str


class PivotSuggestionsResponse(BaseModel):
    suggestions: list[PivotSuggestionItem]


# ---------------------------------------------------------------------------
# Competitive Map schemas
# ---------------------------------------------------------------------------


class CompetitorItem(BaseModel):
    name: str
    description: str
    strength: str
    weakness: str
    position_x: float
    position_y: float


class CompetitiveMapResponse(BaseModel):
    competitors: list[CompetitorItem]
    our_position_x: float
    our_position_y: float
    our_differentiation: str
    axis_x_label: str
    axis_y_label: str


# ---------------------------------------------------------------------------
# Rebuild forward references (IdeaWithAnalysis -> AnalysisOut)
# ---------------------------------------------------------------------------

IdeaWithAnalysis.model_rebuild()
