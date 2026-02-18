from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from .. import crud
from ..db import get_db
from ..schemas import (
    AnalysisOut,
    CompetitiveMapResponse,
    IdeaCreate,
    IdeaOut,
    IdeaWithAnalysis,
    ImprovementAdviceResponse,
    PivotSuggestionsResponse,
    SuggestFieldOut,
    SuggestFieldRequest,
    SuggestNamesOut,
    TagOut,
)
from ..services.ai_analyzer import (
    AIAnalyzerError,
    RateLimitError,
    analyze_idea,
    generate_idea,
    get_competitive_map,
    get_improvement_advice,
    get_pivot_suggestions,
    suggest_idea_field,
    suggest_idea_names,
)

logger = logging.getLogger("startup-validator")

router = APIRouter(prefix="/api/ideas", tags=["ideas"])


@router.post("/suggest-names", response_model=SuggestNamesOut)
async def suggest_names() -> SuggestNamesOut:
    """AIでスタートアップアイデアの名前候補を生成する"""
    try:
        names = await suggest_idea_names()
    except RateLimitError as exc:
        raise HTTPException(status_code=429, detail=str(exc)) from exc
    except AIAnalyzerError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    return SuggestNamesOut(names=names)


@router.post("/suggest-field", response_model=SuggestFieldOut)
async def suggest_field(req: SuggestFieldRequest) -> SuggestFieldOut:
    """AIで指定フィールドの内容を提案する"""
    try:
        value = await suggest_idea_field(
            field=req.field,
            name=req.name,
            description=req.description,
            target_market=req.target_market,
            problem=req.problem,
            solution=req.solution,
        )
    except RateLimitError as exc:
        raise HTTPException(status_code=429, detail=str(exc)) from exc
    except AIAnalyzerError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    return SuggestFieldOut(field=req.field, value=value)


@router.post("/generate", response_model=IdeaCreate)
async def generate(
) -> IdeaCreate:
    """AIでスタートアップアイデアを自動生成する"""
    try:
        result = await generate_idea()
    except RateLimitError as exc:
        logger.warning("レート制限エラー: %s", exc)
        raise HTTPException(status_code=429, detail=str(exc)) from exc
    except AIAnalyzerError as exc:
        logger.error("アイデア生成エラー: %s", exc)
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    return IdeaCreate.model_validate(result)


@router.post("", response_model=IdeaOut, status_code=201)
def create_idea(
    data: IdeaCreate,
    db: Session = Depends(get_db),
) -> IdeaOut:
    """新しいスタートアップアイデアを登録する"""
    idea = crud.create_idea(db, data)
    return IdeaOut.model_validate(idea)


@router.get("", response_model=list[IdeaWithAnalysis])
def list_ideas(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
) -> list[IdeaWithAnalysis]:
    """アイデア一覧を最新分析結果付きで取得する"""
    results = crud.get_ideas_with_latest_analysis(db, limit=limit, offset=offset)
    return [IdeaWithAnalysis.model_validate(r) for r in results]


@router.get("/{idea_id}", response_model=IdeaWithAnalysis)
def get_idea(
    idea_id: int,
    db: Session = Depends(get_db),
) -> IdeaWithAnalysis:
    """指定されたアイデアを最新分析結果付きで取得する"""
    result = crud.get_idea_with_latest_analysis(db, idea_id)
    if result is None:
        raise HTTPException(status_code=404, detail="アイデアが見つかりません")
    return IdeaWithAnalysis.model_validate(result)


@router.delete("/{idea_id}", status_code=204)
def delete_idea(
    idea_id: int,
    db: Session = Depends(get_db),
) -> None:
    """指定されたアイデアを削除する"""
    idea = crud.get_idea(db, idea_id)
    if idea is None:
        raise HTTPException(status_code=404, detail="アイデアが見つかりません")
    crud.delete_idea(db, idea)


@router.post("/{idea_id}/analyze", response_model=AnalysisOut)
async def analyze(
    idea_id: int,
    db: Session = Depends(get_db),
) -> AnalysisOut:
    """指定されたアイデアをAIで分析する"""
    idea = crud.get_idea(db, idea_id)
    if idea is None:
        raise HTTPException(status_code=404, detail="アイデアが見つかりません")

    try:
        analysis_data = await analyze_idea(
            name=idea.name,
            description=idea.description,
            target_market=idea.target_market,
            problem=idea.problem,
            solution=idea.solution,
        )
    except RateLimitError as exc:
        logger.warning("レート制限エラー: idea_id=%s, %s", idea_id, exc)
        raise HTTPException(status_code=429, detail=str(exc)) from exc
    except AIAnalyzerError as exc:
        logger.error("AI分析エラー: idea_id=%s, %s", idea_id, exc)
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    analysis = crud.create_analysis(db, idea_id=idea_id, data=analysis_data)
    return AnalysisOut.model_validate(analysis)


# ---------------------------------------------------------------------------
# #2 Analysis History
# ---------------------------------------------------------------------------


@router.get("/{idea_id}/analyses", response_model=list[AnalysisOut])
def get_analyses(
    idea_id: int,
    db: Session = Depends(get_db),
) -> list[AnalysisOut]:
    """指定されたアイデアの全分析履歴を取得する（作成日時の降順）"""
    idea = crud.get_idea(db, idea_id)
    if idea is None:
        raise HTTPException(status_code=404, detail="アイデアが見つかりません")

    analyses = crud.get_analyses_for_idea(db, idea_id)
    return [AnalysisOut.model_validate(a) for a in analyses]


# ---------------------------------------------------------------------------
# #4 Tags on Ideas
# ---------------------------------------------------------------------------


@router.put("/{idea_id}/tags/{tag_id}", response_model=TagOut)
def add_tag_to_idea(
    idea_id: int,
    tag_id: int,
    db: Session = Depends(get_db),
) -> TagOut:
    """アイデアにタグを付与する"""
    idea = crud.get_idea(db, idea_id)
    if idea is None:
        raise HTTPException(status_code=404, detail="アイデアが見つかりません")

    tag = crud.get_tag(db, tag_id)
    if tag is None:
        raise HTTPException(status_code=404, detail="タグが見つかりません")

    crud.add_tag_to_idea(db, idea, tag)
    return TagOut.model_validate(tag)


@router.delete("/{idea_id}/tags/{tag_id}", status_code=204)
def remove_tag_from_idea(
    idea_id: int,
    tag_id: int,
    db: Session = Depends(get_db),
) -> None:
    """アイデアからタグを除去する"""
    idea = crud.get_idea(db, idea_id)
    if idea is None:
        raise HTTPException(status_code=404, detail="アイデアが見つかりません")

    tag = crud.get_tag(db, tag_id)
    if tag is None:
        raise HTTPException(status_code=404, detail="タグが見つかりません")

    crud.remove_tag_from_idea(db, idea, tag)


# ---------------------------------------------------------------------------
# #5 AI Improvement Advice
# ---------------------------------------------------------------------------


@router.post("/{idea_id}/advice", response_model=ImprovementAdviceResponse)
async def advice(
    idea_id: int,
    db: Session = Depends(get_db),
) -> ImprovementAdviceResponse:
    """指定されたアイデアのAI改善アドバイスを取得する"""
    idea = crud.get_idea(db, idea_id)
    if idea is None:
        raise HTTPException(status_code=404, detail="アイデアが見つかりません")

    latest_analysis = crud.get_latest_analysis(db, idea_id)
    if latest_analysis is None:
        raise HTTPException(
            status_code=400,
            detail="分析結果が存在しません。先にAI分析を実行してください。",
        )

    try:
        result = await get_improvement_advice(
            name=idea.name,
            description=idea.description,
            target_market=idea.target_market,
            problem=idea.problem,
            solution=idea.solution,
            market_score=latest_analysis.market_score or 0,
            uniqueness_score=latest_analysis.uniqueness_score or 0,
            feasibility_score=latest_analysis.feasibility_score or 0,
        )
    except RateLimitError as exc:
        raise HTTPException(status_code=429, detail=str(exc)) from exc
    except AIAnalyzerError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    return ImprovementAdviceResponse.model_validate(result)


# ---------------------------------------------------------------------------
# #6 Pivot Suggestions
# ---------------------------------------------------------------------------


@router.post("/{idea_id}/pivot", response_model=PivotSuggestionsResponse)
async def pivot(
    idea_id: int,
    db: Session = Depends(get_db),
) -> PivotSuggestionsResponse:
    """指定されたアイデアのピボット提案を取得する"""
    idea = crud.get_idea(db, idea_id)
    if idea is None:
        raise HTTPException(status_code=404, detail="アイデアが見つかりません")

    try:
        result = await get_pivot_suggestions(
            name=idea.name,
            description=idea.description,
            target_market=idea.target_market,
            problem=idea.problem,
            solution=idea.solution,
        )
    except RateLimitError as exc:
        raise HTTPException(status_code=429, detail=str(exc)) from exc
    except AIAnalyzerError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    return PivotSuggestionsResponse.model_validate(result)


# ---------------------------------------------------------------------------
# #7 Competitive Map
# ---------------------------------------------------------------------------


@router.post("/{idea_id}/competitive-map", response_model=CompetitiveMapResponse)
async def competitive_map(
    idea_id: int,
    db: Session = Depends(get_db),
) -> CompetitiveMapResponse:
    """指定されたアイデアの競合マップを取得する"""
    idea = crud.get_idea(db, idea_id)
    if idea is None:
        raise HTTPException(status_code=404, detail="アイデアが見つかりません")

    try:
        result = await get_competitive_map(
            name=idea.name,
            description=idea.description,
            target_market=idea.target_market,
            problem=idea.problem,
            solution=idea.solution,
        )
    except RateLimitError as exc:
        raise HTTPException(status_code=429, detail=str(exc)) from exc
    except AIAnalyzerError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    return CompetitiveMapResponse.model_validate(result)
