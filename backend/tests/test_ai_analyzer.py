"""Tests for the AI analyzer service (app.services.ai_analyzer)."""

import asyncio
import json
from unittest.mock import AsyncMock, MagicMock, patch


def _make_mock_response(status_code, content_dict=None, text=""):
    """Build a mock httpx response."""
    mock = MagicMock()
    mock.status_code = status_code
    mock.text = text
    if content_dict is not None:
        mock.json.return_value = content_dict
    return mock


def _groq_body(scores=None, extra=None):
    """Build a standard Groq-style response body."""
    data = {
        "market_score": 7.0,
        "uniqueness_score": 6.0,
        "feasibility_score": 8.0,
        "competitive_analysis": "テスト競合分析",
        "target_customers": "テストターゲット顧客",
        "revenue_models": "テスト収益モデル",
        "risks": "テストリスク",
        "mvp_suggestions": "テストMVP提案",
    }
    if scores:
        data.update(scores)
    if extra:
        data.update(extra)

    return {
        "choices": [{"message": {"content": json.dumps(data, ensure_ascii=False)}}]
    }


def _groq_body_code_block(scores=None):
    """Build a Groq response body with JSON wrapped in a markdown code block."""
    data = {
        "market_score": 7.0,
        "uniqueness_score": 6.0,
        "feasibility_score": 8.0,
        "competitive_analysis": "テスト競合分析",
        "target_customers": "テストターゲット顧客",
        "revenue_models": "テスト収益モデル",
        "risks": "テストリスク",
        "mvp_suggestions": "テストMVP提案",
    }
    if scores:
        data.update(scores)

    wrapped_content = f"```json\n{json.dumps(data, ensure_ascii=False)}\n```"
    return {"choices": [{"message": {"content": wrapped_content}}]}


def _sample_idea_dict():
    """Return a dict representing an idea (as the analyzer receives it)."""
    return {
        "name": "AI料理アシスタント",
        "description": "冷蔵庫の食材を撮影すると、レシピを自動提案するAIアプリ",
        "target_market": "一人暮らしの20-30代",
        "problem": "毎日の献立を考えるのが面倒、食材を無駄にしがち",
        "solution": "AIが食材を認識し、栄養バランスを考慮したレシピを即座に提案",
    }


class TestAnalyzeIdeaSuccess:
    def test_analyze_idea_success(self):
        """analyze_idea should parse scores from the Groq API response."""
        from app.services.ai_analyzer import analyze_idea

        mock_response = _make_mock_response(200, _groq_body())

        mock_client = AsyncMock()
        mock_client.post.return_value = mock_response
        mock_client.__aenter__ = AsyncMock(return_value=mock_client)
        mock_client.__aexit__ = AsyncMock(return_value=None)

        with patch("httpx.AsyncClient", return_value=mock_client), patch(
            "app.services.ai_analyzer.GROQ_API_KEY", "test-key"
        ):
            result = asyncio.run(analyze_idea(**_sample_idea_dict()))

        assert result["market_score"] == 7.0
        assert result["uniqueness_score"] == 6.0
        assert result["feasibility_score"] == 8.0
        assert "competitive_analysis" in result
        assert "target_customers" in result
        assert "revenue_models" in result
        assert "risks" in result
        assert "mvp_suggestions" in result


class TestAnalyzeIdeaJsonInCodeBlock:
    def test_analyze_idea_json_in_code_block(self):
        """analyze_idea should handle JSON wrapped in ```json ... ``` code blocks."""
        from app.services.ai_analyzer import analyze_idea

        mock_response = _make_mock_response(
            200, _groq_body_code_block({"market_score": 9.0})
        )

        mock_client = AsyncMock()
        mock_client.post.return_value = mock_response
        mock_client.__aenter__ = AsyncMock(return_value=mock_client)
        mock_client.__aexit__ = AsyncMock(return_value=None)

        with patch("httpx.AsyncClient", return_value=mock_client), patch(
            "app.services.ai_analyzer.GROQ_API_KEY", "test-key"
        ):
            result = asyncio.run(analyze_idea(**_sample_idea_dict()))

        assert result["market_score"] == 9.0


class TestAnalyzeIdeaRateLimit:
    def test_analyze_idea_rate_limit(self):
        """analyze_idea should raise RateLimitError on 429."""
        from app.services.ai_analyzer import RateLimitError, analyze_idea

        mock_response = _make_mock_response(429, text="Rate limit exceeded")

        mock_client = AsyncMock()
        mock_client.post.return_value = mock_response
        mock_client.__aenter__ = AsyncMock(return_value=mock_client)
        mock_client.__aexit__ = AsyncMock(return_value=None)

        import pytest

        with patch("httpx.AsyncClient", return_value=mock_client), patch(
            "app.services.ai_analyzer.GROQ_API_KEY", "test-key"
        ):
            with pytest.raises(RateLimitError):
                asyncio.run(analyze_idea(**_sample_idea_dict()))


class TestAnalyzeIdeaError:
    def test_analyze_idea_error(self):
        """analyze_idea should raise AIAnalyzerError on 500."""
        from app.services.ai_analyzer import AIAnalyzerError, analyze_idea

        mock_response = _make_mock_response(500, text="Internal server error")

        mock_client = AsyncMock()
        mock_client.post.return_value = mock_response
        mock_client.__aenter__ = AsyncMock(return_value=mock_client)
        mock_client.__aexit__ = AsyncMock(return_value=None)

        import pytest

        with patch("httpx.AsyncClient", return_value=mock_client), patch(
            "app.services.ai_analyzer.GROQ_API_KEY", "test-key"
        ):
            with pytest.raises(AIAnalyzerError):
                asyncio.run(analyze_idea(**_sample_idea_dict()))


class TestAnalyzeIdeaNoApiKey:
    def test_analyze_idea_no_api_key(self):
        """analyze_idea should raise AIAnalyzerError when GROQ_API_KEY is empty."""
        from app.services.ai_analyzer import AIAnalyzerError, analyze_idea

        import pytest

        with patch("app.services.ai_analyzer.GROQ_API_KEY", ""):
            with pytest.raises(AIAnalyzerError):
                asyncio.run(analyze_idea(**_sample_idea_dict()))


class TestScoreClamping:
    def test_score_clamping(self):
        """Scores greater than 10 should be clamped to 10."""
        from app.services.ai_analyzer import analyze_idea

        mock_response = _make_mock_response(
            200,
            _groq_body(
                {"market_score": 15.0, "uniqueness_score": 12.0, "feasibility_score": 11.0}
            ),
        )

        mock_client = AsyncMock()
        mock_client.post.return_value = mock_response
        mock_client.__aenter__ = AsyncMock(return_value=mock_client)
        mock_client.__aexit__ = AsyncMock(return_value=None)

        with patch("httpx.AsyncClient", return_value=mock_client), patch(
            "app.services.ai_analyzer.GROQ_API_KEY", "test-key"
        ):
            result = asyncio.run(analyze_idea(**_sample_idea_dict()))

        assert result["market_score"] <= 10.0
        assert result["uniqueness_score"] <= 10.0
        assert result["feasibility_score"] <= 10.0


class TestOverallScoreCalculation:
    def test_overall_score_calculation(self):
        """overall_score should be: market*0.35 + uniqueness*0.25 + feasibility*0.40."""
        from app.services.ai_analyzer import analyze_idea

        market = 8.0
        uniqueness = 6.0
        feasibility = 9.0
        expected_overall = round(
            market * 0.35 + uniqueness * 0.25 + feasibility * 0.40, 1
        )
        # 8.0*0.35 + 6.0*0.25 + 9.0*0.40 = 2.8 + 1.5 + 3.6 = 7.9

        mock_response = _make_mock_response(
            200,
            _groq_body(
                {
                    "market_score": market,
                    "uniqueness_score": uniqueness,
                    "feasibility_score": feasibility,
                }
            ),
        )

        mock_client = AsyncMock()
        mock_client.post.return_value = mock_response
        mock_client.__aenter__ = AsyncMock(return_value=mock_client)
        mock_client.__aexit__ = AsyncMock(return_value=None)

        with patch("httpx.AsyncClient", return_value=mock_client), patch(
            "app.services.ai_analyzer.GROQ_API_KEY", "test-key"
        ):
            result = asyncio.run(analyze_idea(**_sample_idea_dict()))

        assert result["overall_score"] == expected_overall
