"""Tests for the Dashboard API endpoints (/api/dashboard)."""


class TestDashboardStatsAPI:
    def test_dashboard_stats_empty(self, client):
        """GET /api/dashboard/stats with no data should return zero counts."""
        resp = client.get("/api/dashboard/stats")

        assert resp.status_code == 200
        body = resp.json()
        assert body["total_ideas"] == 0
        assert body["analyzed_ideas"] == 0
        assert body["avg_overall_score"] is None
        assert body["avg_market_score"] is None
        assert body["avg_uniqueness_score"] is None
        assert body["avg_feasibility_score"] is None

    def test_dashboard_stats_with_data(
        self, client, sample_idea_data, sample_analysis_data
    ):
        """GET /api/dashboard/stats should return correct counts and averages."""
        # Create 2 ideas
        resp1 = client.post("/api/ideas", json=sample_idea_data)
        idea1_id = resp1.json()["id"]

        data2 = sample_idea_data.copy()
        data2["name"] = "二番目のアイデア"
        resp2 = client.post("/api/ideas", json=data2)
        idea2_id = resp2.json()["id"]

        # Manually insert analyses via CRUD to avoid needing the Groq mock
        from app.crud import create_analysis
        from tests.conftest import TestingSessionLocal

        db = TestingSessionLocal()
        try:
            analysis_data_1 = sample_analysis_data.copy()
            analysis_data_1["overall_score"] = 8.0
            create_analysis(db, idea1_id, analysis_data_1)

            analysis_data_2 = sample_analysis_data.copy()
            analysis_data_2["overall_score"] = 6.0
            create_analysis(db, idea2_id, analysis_data_2)
        finally:
            db.close()

        resp = client.get("/api/dashboard/stats")

        assert resp.status_code == 200
        body = resp.json()
        assert body["total_ideas"] == 2
        assert body["analyzed_ideas"] == 2
        assert body["avg_overall_score"] is not None
        # Average of 8.0 and 6.0 = 7.0
        assert body["avg_overall_score"] == 7.0


class TestTopIdeasAPI:
    def test_top_ideas_empty(self, client):
        """GET /api/dashboard/top-ideas with no data should return empty list."""
        resp = client.get("/api/dashboard/top-ideas")

        assert resp.status_code == 200
        assert resp.json() == []

    def test_top_ideas(self, client, sample_idea_data, sample_analysis_data):
        """GET /api/dashboard/top-ideas should return ideas ordered by score DESC."""
        from app.crud import create_analysis
        from tests.conftest import TestingSessionLocal

        # Create 3 ideas with different scores
        ideas = []
        scores = [6.0, 9.0, 7.5]
        names = ["低スコア", "高スコア", "中スコア"]

        for i, (name, score) in enumerate(zip(names, scores)):
            data = sample_idea_data.copy()
            data["name"] = name
            resp = client.post("/api/ideas", json=data)
            idea_id = resp.json()["id"]
            ideas.append((idea_id, name, score))

        db = TestingSessionLocal()
        try:
            for idea_id, _, score in ideas:
                analysis_data = sample_analysis_data.copy()
                analysis_data["overall_score"] = score
                create_analysis(db, idea_id, analysis_data)
        finally:
            db.close()

        resp = client.get("/api/dashboard/top-ideas")

        assert resp.status_code == 200
        body = resp.json()
        assert len(body) == 3
        # Highest score first
        assert body[0]["overall_score"] == 9.0
        assert body[0]["name"] == "高スコア"
        assert body[1]["overall_score"] == 7.5
        assert body[2]["overall_score"] == 6.0

    def test_top_ideas_limit(self, client, sample_idea_data, sample_analysis_data):
        """GET /api/dashboard/top-ideas?limit=2 should respect the limit parameter."""
        from app.crud import create_analysis
        from tests.conftest import TestingSessionLocal

        # Create 3 ideas
        for i in range(3):
            data = sample_idea_data.copy()
            data["name"] = f"アイデア{i + 1}"
            resp = client.post("/api/ideas", json=data)
            idea_id = resp.json()["id"]

            db = TestingSessionLocal()
            try:
                analysis_data = sample_analysis_data.copy()
                analysis_data["overall_score"] = float(5 + i)
                create_analysis(db, idea_id, analysis_data)
            finally:
                db.close()

        resp = client.get("/api/dashboard/top-ideas?limit=2")

        assert resp.status_code == 200
        body = resp.json()
        assert len(body) == 2
