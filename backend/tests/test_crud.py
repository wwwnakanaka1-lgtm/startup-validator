"""Tests for CRUD operations (app.crud)."""

import time

from app.crud import (
    create_analysis,
    create_idea,
    delete_idea,
    get_dashboard_stats,
    get_idea,
    get_ideas,
    get_latest_analysis,
    get_top_ideas,
)
from app.models import Analysis, Idea
from app.schemas import IdeaCreate


# ---------------------------------------------------------------------------
# Idea CRUD
# ---------------------------------------------------------------------------


class TestCreateIdea:
    def test_create_idea(self, db, sample_idea_data):
        """create_idea should persist all fields and return an Idea object."""
        schema = IdeaCreate(**sample_idea_data)
        idea = create_idea(db, schema)

        assert idea.id is not None
        assert idea.name == sample_idea_data["name"]
        assert idea.description == sample_idea_data["description"]
        assert idea.target_market == sample_idea_data["target_market"]
        assert idea.problem == sample_idea_data["problem"]
        assert idea.solution == sample_idea_data["solution"]
        assert idea.created_at is not None


class TestGetIdeas:
    def test_get_ideas(self, db, sample_idea_data):
        """get_ideas should return ideas in newest-first order."""
        idea1 = create_idea(db, IdeaCreate(**sample_idea_data))

        data2 = sample_idea_data.copy()
        data2["name"] = "二番目のアイデア"
        idea2 = create_idea(db, IdeaCreate(**data2))

        ideas = get_ideas(db)

        assert len(ideas) == 2
        # newest first
        assert ideas[0].id == idea2.id
        assert ideas[1].id == idea1.id


class TestGetIdea:
    def test_get_idea_found(self, db, sample_idea_data):
        """get_idea should return the matching Idea by ID."""
        created = create_idea(db, IdeaCreate(**sample_idea_data))
        found = get_idea(db, created.id)

        assert found is not None
        assert found.id == created.id
        assert found.name == created.name

    def test_get_idea_not_found(self, db):
        """get_idea should return None for a non-existent ID."""
        result = get_idea(db, 99999)
        assert result is None


class TestDeleteIdea:
    def test_delete_idea(self, db, sample_idea_data):
        """delete_idea should remove the idea from the database."""
        idea = create_idea(db, IdeaCreate(**sample_idea_data))
        idea_id = idea.id
        delete_idea(db, idea)

        assert get_idea(db, idea_id) is None

    def test_delete_idea_cascades_analyses(
        self, db, sample_idea_data, sample_analysis_data
    ):
        """Deleting an idea should cascade-delete its analyses."""
        idea = create_idea(db, IdeaCreate(**sample_idea_data))
        create_analysis(db, idea.id, sample_analysis_data)

        # Verify analysis exists
        assert get_latest_analysis(db, idea.id) is not None

        idea_id = idea.id
        delete_idea(db, idea)

        # Idea gone
        assert get_idea(db, idea_id) is None
        # Analysis also gone
        assert get_latest_analysis(db, idea_id) is None
        # Double-check via direct query
        remaining = db.query(Analysis).filter(Analysis.idea_id == idea_id).count()
        assert remaining == 0


# ---------------------------------------------------------------------------
# Analysis CRUD
# ---------------------------------------------------------------------------


class TestCreateAnalysis:
    def test_create_analysis(self, db, sample_idea_data, sample_analysis_data):
        """create_analysis should persist all fields."""
        idea = create_idea(db, IdeaCreate(**sample_idea_data))
        analysis = create_analysis(db, idea.id, sample_analysis_data)

        assert analysis.id is not None
        assert analysis.idea_id == idea.id
        assert analysis.overall_score == sample_analysis_data["overall_score"]
        assert analysis.market_score == sample_analysis_data["market_score"]
        assert analysis.uniqueness_score == sample_analysis_data["uniqueness_score"]
        assert analysis.feasibility_score == sample_analysis_data["feasibility_score"]
        assert (
            analysis.competitive_analysis
            == sample_analysis_data["competitive_analysis"]
        )
        assert analysis.target_customers == sample_analysis_data["target_customers"]
        assert analysis.revenue_models == sample_analysis_data["revenue_models"]
        assert analysis.risks == sample_analysis_data["risks"]
        assert analysis.mvp_suggestions == sample_analysis_data["mvp_suggestions"]
        assert analysis.ai_model == sample_analysis_data["ai_model"]
        assert analysis.created_at is not None


class TestGetLatestAnalysis:
    def test_get_latest_analysis(self, db, sample_idea_data, sample_analysis_data):
        """get_latest_analysis should return the most recent analysis for an idea."""
        idea = create_idea(db, IdeaCreate(**sample_idea_data))

        # Create first analysis
        data1 = sample_analysis_data.copy()
        data1["overall_score"] = 5.0
        create_analysis(db, idea.id, data1)

        # Small delay to ensure different created_at timestamps
        time.sleep(0.05)

        # Create second (newer) analysis
        data2 = sample_analysis_data.copy()
        data2["overall_score"] = 9.0
        analysis2 = create_analysis(db, idea.id, data2)

        latest = get_latest_analysis(db, idea.id)

        assert latest is not None
        assert latest.id == analysis2.id
        assert latest.overall_score == 9.0


# ---------------------------------------------------------------------------
# Dashboard
# ---------------------------------------------------------------------------


class TestGetDashboardStats:
    def test_get_dashboard_stats_empty(self, db):
        """Dashboard stats with no data should return zeros and None averages."""
        stats = get_dashboard_stats(db)

        assert stats["total_ideas"] == 0
        assert stats["analyzed_ideas"] == 0
        assert stats["avg_overall_score"] is None
        assert stats["avg_market_score"] is None
        assert stats["avg_uniqueness_score"] is None
        assert stats["avg_feasibility_score"] is None

    def test_get_dashboard_stats_with_data(
        self, db, sample_idea_data, sample_analysis_data
    ):
        """Dashboard stats should reflect counts and averages correctly."""
        # Create 2 ideas
        idea1 = create_idea(db, IdeaCreate(**sample_idea_data))

        data2 = sample_idea_data.copy()
        data2["name"] = "二番目のアイデア"
        idea2 = create_idea(db, IdeaCreate(**data2))

        # Analyze only idea1
        create_analysis(db, idea1.id, sample_analysis_data)

        stats = get_dashboard_stats(db)

        assert stats["total_ideas"] == 2
        assert stats["analyzed_ideas"] == 1
        assert stats["avg_overall_score"] == sample_analysis_data["overall_score"]
        assert stats["avg_market_score"] == sample_analysis_data["market_score"]
        assert stats["avg_uniqueness_score"] == sample_analysis_data["uniqueness_score"]
        assert (
            stats["avg_feasibility_score"]
            == sample_analysis_data["feasibility_score"]
        )


class TestGetTopIdeas:
    def test_get_top_ideas(self, db, sample_idea_data, sample_analysis_data):
        """get_top_ideas should return ideas ordered by overall_score DESC."""
        # Create 3 ideas with different scores
        idea1 = create_idea(db, IdeaCreate(**sample_idea_data))
        data1 = sample_analysis_data.copy()
        data1["overall_score"] = 6.0
        create_analysis(db, idea1.id, data1)

        data_idea2 = sample_idea_data.copy()
        data_idea2["name"] = "二番目"
        idea2 = create_idea(db, IdeaCreate(**data_idea2))
        data2 = sample_analysis_data.copy()
        data2["overall_score"] = 9.0
        create_analysis(db, idea2.id, data2)

        data_idea3 = sample_idea_data.copy()
        data_idea3["name"] = "三番目"
        idea3 = create_idea(db, IdeaCreate(**data_idea3))
        data3 = sample_analysis_data.copy()
        data3["overall_score"] = 7.5
        create_analysis(db, idea3.id, data3)

        top = get_top_ideas(db, limit=5)

        assert len(top) == 3
        # Highest score first
        assert top[0]["overall_score"] == 9.0
        assert top[0]["name"] == "二番目"
        assert top[1]["overall_score"] == 7.5
        assert top[2]["overall_score"] == 6.0
