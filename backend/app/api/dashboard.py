from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from .. import crud
from ..db import get_db
from ..schemas import DashboardStats, TopIdea

logger = logging.getLogger("startup-validator")

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/stats", response_model=DashboardStats)
def get_stats(
    db: Session = Depends(get_db),
) -> DashboardStats:
    """ダッシュボード用の統計情報を取得する"""
    stats = crud.get_dashboard_stats(db)
    return DashboardStats.model_validate(stats)


@router.get("/top-ideas", response_model=list[TopIdea])
def get_top_ideas(
    limit: int = Query(5, ge=1, le=20),
    db: Session = Depends(get_db),
) -> list[TopIdea]:
    """総合スコア上位のアイデア一覧を取得する"""
    top_ideas = crud.get_top_ideas(db, limit=limit)
    return [TopIdea.model_validate(item) for item in top_ideas]
