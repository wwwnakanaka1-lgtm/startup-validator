from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .. import crud
from ..db import get_db
from ..schemas import TagCreate, TagOut

logger = logging.getLogger("startup-validator")

router = APIRouter(prefix="/api/tags", tags=["tags"])


@router.get("", response_model=list[TagOut])
def list_tags(
    db: Session = Depends(get_db),
) -> list[TagOut]:
    """全タグ一覧を取得する"""
    tags = crud.get_tags(db)
    return [TagOut.model_validate(t) for t in tags]


@router.post("", response_model=TagOut, status_code=201)
def create_tag(
    data: TagCreate,
    db: Session = Depends(get_db),
) -> TagOut:
    """新しいタグを作成する"""
    try:
        tag = crud.create_tag(db, data)
    except IntegrityError:
        raise HTTPException(
            status_code=409,
            detail=f"タグ名 '{data.name}' は既に存在します",
        )
    return TagOut.model_validate(tag)


@router.delete("/{tag_id}", status_code=204)
def delete_tag(
    tag_id: int,
    db: Session = Depends(get_db),
) -> None:
    """指定されたタグを削除する"""
    tag = crud.get_tag(db, tag_id)
    if tag is None:
        raise HTTPException(status_code=404, detail="タグが見つかりません")
    crud.delete_tag(db, tag)
