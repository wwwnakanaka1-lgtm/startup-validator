from __future__ import annotations

import logging
from typing import Any

from sqlalchemy import func
from sqlalchemy.orm import Session

from .models import Analysis, Idea, Tag, idea_tags
from .schemas import IdeaCreate, TagCreate

logger = logging.getLogger("startup-validator")


# ---------------------------------------------------------------------------
# Idea CRUD
# ---------------------------------------------------------------------------


def create_idea(db: Session, data: IdeaCreate) -> Idea:
    """新しいアイデアを作成する"""
    idea = Idea(
        name=data.name,
        description=data.description,
        target_market=data.target_market,
        problem=data.problem,
        solution=data.solution,
    )
    db.add(idea)
    db.commit()
    db.refresh(idea)
    logger.info("アイデアを作成しました: id=%s, name=%s", idea.id, idea.name)
    return idea


def get_ideas(db: Session, limit: int = 50, offset: int = 0) -> list[Idea]:
    """アイデア一覧を作成日時の降順で取得する"""
    return (
        db.query(Idea)
        .order_by(Idea.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )


def get_idea(db: Session, idea_id: int) -> Idea | None:
    """IDでアイデアを取得する"""
    return db.query(Idea).filter(Idea.id == idea_id).first()


def get_idea_with_latest_analysis(db: Session, idea_id: int) -> dict[str, Any] | None:
    """アイデアと最新の分析結果を取得する"""
    idea = get_idea(db, idea_id)
    if idea is None:
        return None

    latest_analysis = get_latest_analysis(db, idea_id)

    return {
        "id": idea.id,
        "name": idea.name,
        "description": idea.description,
        "target_market": idea.target_market,
        "problem": idea.problem,
        "solution": idea.solution,
        "created_at": idea.created_at,
        "updated_at": idea.updated_at,
        "latest_analysis": latest_analysis,
        "tags": idea.tags,
    }


def get_ideas_with_latest_analysis(
    db: Session, limit: int = 50, offset: int = 0
) -> list[dict[str, Any]]:
    """アイデア一覧と各アイデアの最新分析結果を取得する"""
    ideas = get_ideas(db, limit=limit, offset=offset)
    results: list[dict[str, Any]] = []

    for idea in ideas:
        latest_analysis = get_latest_analysis(db, idea.id)
        results.append(
            {
                "id": idea.id,
                "name": idea.name,
                "description": idea.description,
                "target_market": idea.target_market,
                "problem": idea.problem,
                "solution": idea.solution,
                "created_at": idea.created_at,
                "updated_at": idea.updated_at,
                "latest_analysis": latest_analysis,
                "tags": idea.tags,
            }
        )

    return results


def delete_idea(db: Session, idea: Idea) -> None:
    """アイデアを削除する（関連する分析結果もカスケード削除）"""
    logger.info("アイデアを削除します: id=%s, name=%s", idea.id, idea.name)
    db.delete(idea)
    db.commit()


# ---------------------------------------------------------------------------
# Analysis CRUD
# ---------------------------------------------------------------------------


def create_analysis(db: Session, idea_id: int, data: dict[str, Any]) -> Analysis:
    """AI分析結果を保存する"""
    analysis = Analysis(
        idea_id=idea_id,
        overall_score=data.get("overall_score"),
        market_score=data.get("market_score"),
        uniqueness_score=data.get("uniqueness_score"),
        feasibility_score=data.get("feasibility_score"),
        competitive_analysis=data.get("competitive_analysis"),
        target_customers=data.get("target_customers"),
        revenue_models=data.get("revenue_models"),
        risks=data.get("risks"),
        mvp_suggestions=data.get("mvp_suggestions"),
        ai_model=data.get("ai_model"),
    )
    db.add(analysis)
    db.commit()
    db.refresh(analysis)
    logger.info(
        "分析結果を保存しました: id=%s, idea_id=%s, overall_score=%s",
        analysis.id,
        analysis.idea_id,
        analysis.overall_score,
    )
    return analysis


def get_latest_analysis(db: Session, idea_id: int) -> Analysis | None:
    """アイデアの最新の分析結果を取得する"""
    return (
        db.query(Analysis)
        .filter(Analysis.idea_id == idea_id)
        .order_by(Analysis.id.desc())
        .limit(1)
        .first()
    )


def get_analyses_for_idea(db: Session, idea_id: int) -> list[Analysis]:
    """アイデアの全分析結果を作成日時の降順で取得する"""
    return (
        db.query(Analysis)
        .filter(Analysis.idea_id == idea_id)
        .order_by(Analysis.created_at.desc())
        .all()
    )


# ---------------------------------------------------------------------------
# Dashboard
# ---------------------------------------------------------------------------


def get_dashboard_stats(db: Session) -> dict[str, Any]:
    """ダッシュボード用の統計情報を取得する"""
    total_ideas = db.query(func.count(Idea.id)).scalar() or 0

    # 分析済みアイデア数（少なくとも1つのAnalysisが存在するアイデア）
    analyzed_ideas = (
        db.query(func.count(func.distinct(Analysis.idea_id))).scalar() or 0
    )

    # 各スコアの平均値
    avg_overall = db.query(func.avg(Analysis.overall_score)).scalar()
    avg_market = db.query(func.avg(Analysis.market_score)).scalar()
    avg_uniqueness = db.query(func.avg(Analysis.uniqueness_score)).scalar()
    avg_feasibility = db.query(func.avg(Analysis.feasibility_score)).scalar()

    return {
        "total_ideas": total_ideas,
        "analyzed_ideas": analyzed_ideas,
        "avg_overall_score": round(avg_overall, 1) if avg_overall is not None else None,
        "avg_market_score": round(avg_market, 1) if avg_market is not None else None,
        "avg_uniqueness_score": (
            round(avg_uniqueness, 1) if avg_uniqueness is not None else None
        ),
        "avg_feasibility_score": (
            round(avg_feasibility, 1) if avg_feasibility is not None else None
        ),
    }


def get_top_ideas(db: Session, limit: int = 5) -> list[dict[str, Any]]:
    """総合スコアの高いアイデア上位を取得する"""
    # 各アイデアの最新分析を取得するサブクエリ
    latest_analysis_subq = (
        db.query(
            Analysis.idea_id,
            func.max(Analysis.created_at).label("max_created_at"),
        )
        .group_by(Analysis.idea_id)
        .subquery()
    )

    results = (
        db.query(
            Idea.id,
            Idea.name,
            Analysis.overall_score,
            Analysis.market_score,
            Analysis.uniqueness_score,
            Analysis.feasibility_score,
        )
        .join(Analysis, Analysis.idea_id == Idea.id)
        .join(
            latest_analysis_subq,
            (Analysis.idea_id == latest_analysis_subq.c.idea_id)
            & (Analysis.created_at == latest_analysis_subq.c.max_created_at),
        )
        .filter(Analysis.overall_score.isnot(None))
        .order_by(Analysis.overall_score.desc())
        .limit(limit)
        .all()
    )

    return [
        {
            "id": row.id,
            "name": row.name,
            "overall_score": row.overall_score,
            "market_score": row.market_score,
            "uniqueness_score": row.uniqueness_score,
            "feasibility_score": row.feasibility_score,
        }
        for row in results
    ]


# ---------------------------------------------------------------------------
# Tag CRUD
# ---------------------------------------------------------------------------


def get_tags(db: Session) -> list[Tag]:
    """全タグを取得する"""
    return db.query(Tag).order_by(Tag.name).all()


def get_tag(db: Session, tag_id: int) -> Tag | None:
    """IDでタグを取得する"""
    return db.query(Tag).filter(Tag.id == tag_id).first()


def create_tag(db: Session, data: TagCreate) -> Tag:
    """新しいタグを作成する"""
    tag = Tag(name=data.name, color=data.color)
    db.add(tag)
    db.commit()
    db.refresh(tag)
    logger.info("タグを作成しました: id=%s, name=%s", tag.id, tag.name)
    return tag


def delete_tag(db: Session, tag: Tag) -> None:
    """タグを削除する"""
    logger.info("タグを削除します: id=%s, name=%s", tag.id, tag.name)
    db.delete(tag)
    db.commit()


def add_tag_to_idea(db: Session, idea: Idea, tag: Tag) -> None:
    """アイデアにタグを付与する"""
    if tag not in idea.tags:
        idea.tags.append(tag)
        db.commit()
        logger.info("アイデア id=%s にタグ id=%s を追加しました", idea.id, tag.id)


def remove_tag_from_idea(db: Session, idea: Idea, tag: Tag) -> None:
    """アイデアからタグを除去する"""
    if tag in idea.tags:
        idea.tags.remove(tag)
        db.commit()
        logger.info("アイデア id=%s からタグ id=%s を除去しました", idea.id, tag.id)
