"""Tests for the Ideas API endpoints (/api/ideas)."""

import json
from unittest.mock import AsyncMock, MagicMock, patch


def make_groq_response(analysis_data=None):
    """Create a mock Groq API response."""
    if analysis_data is None:
        analysis_data = {}

    content = {
        "market_score": analysis_data.get("market_score", 7.0),
        "uniqueness_score": analysis_data.get("uniqueness_score", 6.0),
        "feasibility_score": analysis_data.get("feasibility_score", 8.0),
        "competitive_analysis": "テスト競合分析",
        "target_customers": "テストターゲット顧客",
        "revenue_models": "テスト収益モデル",
        "risks": "テストリスク",
        "mvp_suggestions": "テストMVP提案",
    }

    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.json.return_value = {
        "choices": [{"message": {"content": json.dumps(content)}}]
    }
    mock_response.raise_for_status = MagicMock()
    return mock_response


# ---------------------------------------------------------------------------
# POST /api/ideas
# ---------------------------------------------------------------------------


class TestCreateIdeaAPI:
    def test_create_idea_201(self, client, sample_idea_data):
        """POST /api/ideas with valid data should return 201."""
        resp = client.post("/api/ideas", json=sample_idea_data)

        assert resp.status_code == 201
        body = resp.json()
        assert body["name"] == sample_idea_data["name"]
        assert body["description"] == sample_idea_data["description"]
        assert body["target_market"] == sample_idea_data["target_market"]
        assert body["problem"] == sample_idea_data["problem"]
        assert body["solution"] == sample_idea_data["solution"]
        assert "id" in body
        assert "created_at" in body

    def test_create_idea_422_empty_name(self, client, sample_idea_data):
        """POST /api/ideas with empty name should return 422."""
        data = sample_idea_data.copy()
        data["name"] = ""
        resp = client.post("/api/ideas", json=data)

        assert resp.status_code == 422

    def test_create_idea_422_missing_field(self, client, sample_idea_data):
        """POST /api/ideas with a missing required field should return 422."""
        data = sample_idea_data.copy()
        del data["description"]
        resp = client.post("/api/ideas", json=data)

        assert resp.status_code == 422


# ---------------------------------------------------------------------------
# GET /api/ideas
# ---------------------------------------------------------------------------


class TestListIdeasAPI:
    def test_list_ideas_empty(self, client):
        """GET /api/ideas with no data should return an empty list."""
        resp = client.get("/api/ideas")

        assert resp.status_code == 200
        assert resp.json() == []

    def test_list_ideas(self, client, sample_idea_data):
        """GET /api/ideas should return all created ideas."""
        # Create 2 ideas
        client.post("/api/ideas", json=sample_idea_data)

        data2 = sample_idea_data.copy()
        data2["name"] = "二番目のアイデア"
        client.post("/api/ideas", json=data2)

        resp = client.get("/api/ideas")

        assert resp.status_code == 200
        body = resp.json()
        assert len(body) == 2


# ---------------------------------------------------------------------------
# GET /api/ideas/{id}
# ---------------------------------------------------------------------------


class TestGetIdeaAPI:
    def test_get_idea_200(self, client, sample_idea_data):
        """GET /api/ideas/{id} should return the idea."""
        create_resp = client.post("/api/ideas", json=sample_idea_data)
        idea_id = create_resp.json()["id"]

        resp = client.get(f"/api/ideas/{idea_id}")

        assert resp.status_code == 200
        body = resp.json()
        assert body["id"] == idea_id
        assert body["name"] == sample_idea_data["name"]

    def test_get_idea_404(self, client):
        """GET /api/ideas/999 should return 404."""
        resp = client.get("/api/ideas/999")

        assert resp.status_code == 404


# ---------------------------------------------------------------------------
# DELETE /api/ideas/{id}
# ---------------------------------------------------------------------------


class TestDeleteIdeaAPI:
    def test_delete_idea_204(self, client, sample_idea_data):
        """DELETE /api/ideas/{id} should return 204 and remove the idea."""
        create_resp = client.post("/api/ideas", json=sample_idea_data)
        idea_id = create_resp.json()["id"]

        resp = client.delete(f"/api/ideas/{idea_id}")

        assert resp.status_code == 204

        # Verify it's gone
        get_resp = client.get(f"/api/ideas/{idea_id}")
        assert get_resp.status_code == 404

    def test_delete_idea_404(self, client):
        """DELETE /api/ideas/999 should return 404."""
        resp = client.delete("/api/ideas/999")

        assert resp.status_code == 404


# ---------------------------------------------------------------------------
# POST /api/ideas/{id}/analyze
# ---------------------------------------------------------------------------


class TestAnalyzeIdeaAPI:
    def test_analyze_idea_success(self, client, sample_idea_data):
        """POST /api/ideas/{id}/analyze should call Groq and save analysis."""
        # Create an idea first
        create_resp = client.post("/api/ideas", json=sample_idea_data)
        idea_id = create_resp.json()["id"]

        mock_response = make_groq_response(
            {"market_score": 8.0, "uniqueness_score": 7.0, "feasibility_score": 9.0}
        )

        mock_client_instance = AsyncMock()
        mock_client_instance.post.return_value = mock_response
        mock_client_instance.__aenter__ = AsyncMock(return_value=mock_client_instance)
        mock_client_instance.__aexit__ = AsyncMock(return_value=None)

        with patch("httpx.AsyncClient", return_value=mock_client_instance), \
             patch("app.services.ai_analyzer.GROQ_API_KEY", "test-key"):
            resp = client.post(f"/api/ideas/{idea_id}/analyze")

        assert resp.status_code == 200
        body = resp.json()
        assert body["idea_id"] == idea_id
        assert body["market_score"] is not None
        assert body["uniqueness_score"] is not None
        assert body["feasibility_score"] is not None

    def test_analyze_idea_404(self, client):
        """POST /api/ideas/999/analyze should return 404 for nonexistent idea."""
        resp = client.post("/api/ideas/999/analyze")

        assert resp.status_code == 404

    def test_analyze_idea_rate_limit(self, client, sample_idea_data):
        """POST /api/ideas/{id}/analyze should return 429 when rate-limited."""
        create_resp = client.post("/api/ideas", json=sample_idea_data)
        idea_id = create_resp.json()["id"]

        mock_response = MagicMock()
        mock_response.status_code = 429
        mock_response.json.return_value = {"error": "Rate limit exceeded"}
        mock_response.text = "Rate limit exceeded"

        mock_client_instance = AsyncMock()
        mock_client_instance.post.return_value = mock_response
        mock_client_instance.__aenter__ = AsyncMock(return_value=mock_client_instance)
        mock_client_instance.__aexit__ = AsyncMock(return_value=None)

        with patch("httpx.AsyncClient", return_value=mock_client_instance), \
             patch("app.services.ai_analyzer.GROQ_API_KEY", "test-key"):
            resp = client.post(f"/api/ideas/{idea_id}/analyze")

        assert resp.status_code == 429

    def test_analyze_idea_error(self, client, sample_idea_data):
        """POST /api/ideas/{id}/analyze should return 502 on upstream error."""
        create_resp = client.post("/api/ideas", json=sample_idea_data)
        idea_id = create_resp.json()["id"]

        mock_response = MagicMock()
        mock_response.status_code = 500
        mock_response.json.return_value = {"error": "Internal server error"}
        mock_response.text = "Internal server error"

        mock_client_instance = AsyncMock()
        mock_client_instance.post.return_value = mock_response
        mock_client_instance.__aenter__ = AsyncMock(return_value=mock_client_instance)
        mock_client_instance.__aexit__ = AsyncMock(return_value=None)

        with patch("httpx.AsyncClient", return_value=mock_client_instance):
            resp = client.post(f"/api/ideas/{idea_id}/analyze")

        assert resp.status_code == 502
