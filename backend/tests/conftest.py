import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from fastapi.testclient import TestClient

from app.db import Base, get_db
from app.main import app

TEST_DB_URL = "sqlite:///./test_startup_validator.db"
engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def db():
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client(db):
    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture
def sample_idea_data():
    return {
        "name": "AI料理アシスタント",
        "description": "冷蔵庫の食材を撮影すると、レシピを自動提案するAIアプリ",
        "target_market": "一人暮らしの20-30代",
        "problem": "毎日の献立を考えるのが面倒、食材を無駄にしがち",
        "solution": "AIが食材を認識し、栄養バランスを考慮したレシピを即座に提案",
    }


@pytest.fixture
def sample_analysis_data():
    return {
        "overall_score": 7.5,
        "market_score": 8.0,
        "uniqueness_score": 6.0,
        "feasibility_score": 8.0,
        "competitive_analysis": "既存のレシピアプリは多いが、AI食材認識は差別化要素",
        "target_customers": "一人暮らしの若年層、共働き世帯",
        "revenue_models": "フリーミアム＋プレミアムサブスクリプション",
        "risks": "食材認識精度、レシピデータの整備コスト",
        "mvp_suggestions": "テキスト入力でのレシピ提案から開始",
        "ai_model": "llama-3.3-70b-versatile",
    }
