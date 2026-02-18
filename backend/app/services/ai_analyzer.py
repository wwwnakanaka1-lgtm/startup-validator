from __future__ import annotations

import json
import logging

import httpx

from ..config import GROQ_API_KEY, GROQ_MAX_TOKENS, GROQ_MODEL, GROQ_TEMPERATURE

logger = logging.getLogger("startup-validator")

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"


class AIAnalyzerError(Exception):
    """AI分析処理の一般エラー"""

    pass


class RateLimitError(AIAnalyzerError):
    """APIレート制限エラー"""

    pass


ANALYSIS_PROMPT = """あなたはスタートアップアイデアを評価する専門家です。
以下のスタートアップアイデアを分析し、JSON形式で評価結果を返してください。

## アイデア情報
- 名前: {name}
- 説明: {description}
- ターゲット市場: {target_market}
- 解決する課題: {problem}
- 提案するソリューション: {solution}

## 評価基準（各1-10点）
1. market_score: 市場ポテンシャル（市場規模、成長率、参入障壁）
2. uniqueness_score: 独自性（差別化、競合優位性）
3. feasibility_score: 実現可能性（技術難易度、初期コスト、チーム要件）

## 必ず以下のJSON形式のみで回答してください
```json
{{
  "market_score": <number 1-10>,
  "uniqueness_score": <number 1-10>,
  "feasibility_score": <number 1-10>,
  "competitive_analysis": "<競合環境の分析 200-400字>",
  "target_customers": "<ターゲット顧客像 200-400字>",
  "revenue_models": "<収益モデルの提案 200-400字>",
  "risks": "<主要リスク 200-400字>",
  "mvp_suggestions": "<MVP機能の提案 200-400字>"
}}
```
JSONのみを返し、他のテキストは含めないでください。"""


async def analyze_idea(
    name: str,
    description: str,
    target_market: str,
    problem: str,
    solution: str,
) -> dict:
    """Groq APIを使用してスタートアップアイデアを分析する"""

    if not GROQ_API_KEY:
        raise AIAnalyzerError("GROQ_API_KEY が設定されていません")

    prompt = ANALYSIS_PROMPT.format(
        name=name,
        description=description,
        target_market=target_market,
        problem=problem,
        solution=solution,
    )

    logger.info("AI分析を開始します: name=%s, model=%s", name, GROQ_MODEL)

    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(
            GROQ_API_URL,
            headers={
                "Authorization": f"Bearer {GROQ_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": GROQ_MODEL,
                "messages": [{"role": "user", "content": prompt}],
                "max_tokens": GROQ_MAX_TOKENS,
                "temperature": GROQ_TEMPERATURE,
            },
        )

    if response.status_code == 429:
        logger.warning("Groq APIレート制限に到達しました")
        raise RateLimitError(
            "API利用上限に達しました。しばらくしてから再度お試しください。"
        )

    if response.status_code != 200:
        logger.error(
            "Groq APIエラー: status=%s, body=%s",
            response.status_code,
            response.text[:500],
        )
        raise AIAnalyzerError(
            f"AI分析でエラーが発生しました (status={response.status_code})"
        )

    data = response.json()
    content = data["choices"][0]["message"]["content"].strip()

    # マークダウンコードブロックの除去
    if content.startswith("```"):
        content = content.split("\n", 1)[1]
        content = content.rsplit("```", 1)[0]

    try:
        result = json.loads(content)
    except json.JSONDecodeError as exc:
        logger.error("AI応答のJSON解析に失敗しました: %s", content[:500])
        raise AIAnalyzerError("AI応答の解析に失敗しました") from exc

    # スコアを1-10の範囲にクリップ
    for key in ("market_score", "uniqueness_score", "feasibility_score"):
        result[key] = max(1.0, min(10.0, float(result[key])))

    # 総合スコアの計算: 市場35% + 独自性25% + 実現可能性40%
    result["overall_score"] = round(
        result["market_score"] * 0.35
        + result["uniqueness_score"] * 0.25
        + result["feasibility_score"] * 0.40,
        1,
    )
    result["ai_model"] = GROQ_MODEL

    logger.info(
        "AI分析が完了しました: name=%s, overall_score=%s",
        name,
        result["overall_score"],
    )

    return result


GENERATE_PROMPT = """あなたは起業アイデアを提案するクリエイティブな専門家です。
ユニークで実現可能性の高いスタートアップアイデアを1つ提案してください。

## 条件
- 日本市場向け
- テクノロジーを活用したもの
- 具体的で実現可能なアイデア
- 既存サービスの単純なコピーではないもの
- 毎回異なるジャンル・分野のアイデアを提案してください

## 必ず以下のJSON形式のみで回答してください
```json
{{
  "name": "<アイデア名 20文字以内>",
  "description": "<概要説明 100-200字>",
  "target_market": "<ターゲット市場 50字以内>",
  "problem": "<解決する課題 100-200字>",
  "solution": "<ソリューション 100-200字>"
}}
```
JSONのみを返し、他のテキストは含めないでください。"""


async def generate_idea() -> dict:
    """Groq APIを使用してスタートアップアイデアを生成する"""

    if not GROQ_API_KEY:
        raise AIAnalyzerError("GROQ_API_KEY が設定されていません")

    logger.info("アイデア生成を開始します: model=%s", GROQ_MODEL)

    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(
            GROQ_API_URL,
            headers={
                "Authorization": f"Bearer {GROQ_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": GROQ_MODEL,
                "messages": [{"role": "user", "content": GENERATE_PROMPT}],
                "max_tokens": 1024,
                "temperature": 1.0,
            },
        )

    if response.status_code == 429:
        logger.warning("Groq APIレート制限に到達しました")
        raise RateLimitError(
            "API利用上限に達しました。しばらくしてから再度お試しください。"
        )

    if response.status_code != 200:
        logger.error(
            "Groq APIエラー: status=%s, body=%s",
            response.status_code,
            response.text[:500],
        )
        raise AIAnalyzerError(
            f"アイデア生成でエラーが発生しました (status={response.status_code})"
        )

    data = response.json()
    content = data["choices"][0]["message"]["content"].strip()

    if content.startswith("```"):
        content = content.split("\n", 1)[1]
        content = content.rsplit("```", 1)[0]

    try:
        result = json.loads(content)
    except json.JSONDecodeError as exc:
        logger.error("AI応答のJSON解析に失敗しました: %s", content[:500])
        raise AIAnalyzerError("AI応答の解析に失敗しました") from exc

    required_keys = ("name", "description", "target_market", "problem", "solution")
    for key in required_keys:
        if key not in result or not result[key]:
            raise AIAnalyzerError(f"AI応答に必要な項目が不足しています: {key}")

    logger.info("アイデア生成が完了しました: name=%s", result["name"])

    return result


SUGGEST_NAMES_PROMPT = """あなたは起業アイデアを提案するクリエイティブな専門家です。
ユニークで実現可能性の高いスタートアップアイデアの**名前だけ**を6個提案してください。

## 条件
- 日本市場向け
- テクノロジーを活用したもの
- 多様なジャンル（ヘルスケア、教育、食、金融、エンタメ、環境、不動産 等）から幅広く
- 各アイデア名は20文字以内
- 名前を聞いただけで何のサービスかイメージしやすいもの

## 必ず以下のJSON形式のみで回答してください
```json
{
  "names": ["名前1", "名前2", "名前3", "名前4", "名前5", "名前6"]
}
```
JSONのみを返し、他のテキストは含めないでください。"""


async def suggest_idea_names() -> list[str]:
    """スタートアップアイデアの名前候補を複数生成する"""

    if not GROQ_API_KEY:
        raise AIAnalyzerError("GROQ_API_KEY が設定されていません")

    logger.info("アイデア名の提案を開始します: model=%s", GROQ_MODEL)

    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(
            GROQ_API_URL,
            headers={
                "Authorization": f"Bearer {GROQ_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": GROQ_MODEL,
                "messages": [{"role": "user", "content": SUGGEST_NAMES_PROMPT}],
                "max_tokens": 512,
                "temperature": 1.0,
            },
        )

    if response.status_code == 429:
        raise RateLimitError("API利用上限に達しました。しばらくしてから再度お試しください。")
    if response.status_code != 200:
        logger.error("Groq APIエラー: status=%s", response.status_code)
        raise AIAnalyzerError(f"アイデア名の生成でエラーが発生しました (status={response.status_code})")

    data = response.json()
    content = data["choices"][0]["message"]["content"].strip()

    if content.startswith("```"):
        content = content.split("\n", 1)[1]
        content = content.rsplit("```", 1)[0]

    try:
        result = json.loads(content)
    except json.JSONDecodeError as exc:
        logger.error("AI応答のJSON解析に失敗しました: %s", content[:500])
        raise AIAnalyzerError("AI応答の解析に失敗しました") from exc

    names = result.get("names", [])
    if not names:
        raise AIAnalyzerError("AI応答にアイデア名が含まれていません")

    logger.info("アイデア名の提案が完了しました: %d件", len(names))
    return names


SUGGEST_FIELD_PROMPT = """あなたはスタートアップの専門家です。
以下のアイデア情報をもとに、「{field_label}」を提案してください。

## 現在のアイデア情報
{context}

## 条件
- 日本市場向けに具体的に記載
- {field_instruction}

## 必ず以下のJSON形式のみで回答してください
```json
{{
  "value": "<提案内容>"
}}
```
JSONのみを返し、他のテキストは含めないでください。"""

FIELD_CONFIG = {
    "description": {
        "label": "概要説明",
        "instruction": "100〜200字でアイデアの概要を分かりやすく記載してください",
    },
    "target_market": {
        "label": "ターゲット市場",
        "instruction": "50字以内で具体的なターゲット層を記載してください",
    },
    "problem": {
        "label": "解決する課題",
        "instruction": "100〜200字でユーザーが抱える課題を具体的に記載してください",
    },
    "solution": {
        "label": "ソリューション",
        "instruction": "100〜200字で課題をどう解決するか記載してください",
    },
}


async def suggest_idea_field(
    field: str,
    name: str,
    description: str = "",
    target_market: str = "",
    problem: str = "",
    solution: str = "",
) -> str:
    """指定フィールドのAI提案を生成する"""

    if not GROQ_API_KEY:
        raise AIAnalyzerError("GROQ_API_KEY が設定されていません")

    if field not in FIELD_CONFIG:
        raise AIAnalyzerError(f"不正なフィールド名です: {field}")

    cfg = FIELD_CONFIG[field]

    context_parts = [f"- アイデア名: {name}"]
    if description:
        context_parts.append(f"- 概要説明: {description}")
    if target_market:
        context_parts.append(f"- ターゲット市場: {target_market}")
    if problem:
        context_parts.append(f"- 解決する課題: {problem}")
    if solution:
        context_parts.append(f"- ソリューション: {solution}")

    prompt = SUGGEST_FIELD_PROMPT.format(
        field_label=cfg["label"],
        context="\n".join(context_parts),
        field_instruction=cfg["instruction"],
    )

    logger.info("フィールド提案を開始: field=%s, name=%s", field, name)

    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(
            GROQ_API_URL,
            headers={
                "Authorization": f"Bearer {GROQ_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": GROQ_MODEL,
                "messages": [{"role": "user", "content": prompt}],
                "max_tokens": 512,
                "temperature": 0.8,
            },
        )

    if response.status_code == 429:
        raise RateLimitError("API利用上限に達しました。しばらくしてから再度お試しください。")
    if response.status_code != 200:
        logger.error("Groq APIエラー: status=%s", response.status_code)
        raise AIAnalyzerError(f"フィールド提案でエラーが発生しました (status={response.status_code})")

    data = response.json()
    content = data["choices"][0]["message"]["content"].strip()

    if content.startswith("```"):
        content = content.split("\n", 1)[1]
        content = content.rsplit("```", 1)[0]

    try:
        result = json.loads(content)
    except json.JSONDecodeError as exc:
        logger.error("AI応答のJSON解析に失敗しました: %s", content[:500])
        raise AIAnalyzerError("AI応答の解析に失敗しました") from exc

    value = result.get("value", "")
    if not value:
        raise AIAnalyzerError("AI応答に提案内容が含まれていません")

    logger.info("フィールド提案が完了: field=%s", field)
    return value


# ---------------------------------------------------------------------------
# Helper: Groq API呼び出し共通処理
# ---------------------------------------------------------------------------


async def _call_groq(prompt: str, context_label: str, max_tokens: int = 2048) -> dict:
    """Groq APIを呼び出してJSON結果を返す共通ヘルパー"""

    if not GROQ_API_KEY:
        raise AIAnalyzerError("GROQ_API_KEY が設定されていません")

    logger.info("%sを開始します: model=%s", context_label, GROQ_MODEL)

    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(
            GROQ_API_URL,
            headers={
                "Authorization": f"Bearer {GROQ_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": GROQ_MODEL,
                "messages": [{"role": "user", "content": prompt}],
                "max_tokens": max_tokens,
                "temperature": GROQ_TEMPERATURE,
            },
        )

    if response.status_code == 429:
        logger.warning("Groq APIレート制限に到達しました")
        raise RateLimitError(
            "API利用上限に達しました。しばらくしてから再度お試しください。"
        )

    if response.status_code != 200:
        logger.error(
            "Groq APIエラー: status=%s, body=%s",
            response.status_code,
            response.text[:500],
        )
        raise AIAnalyzerError(
            f"{context_label}でエラーが発生しました (status={response.status_code})"
        )

    data = response.json()
    content = data["choices"][0]["message"]["content"].strip()

    # マークダウンコードブロックの除去
    if content.startswith("```"):
        content = content.split("\n", 1)[1]
        content = content.rsplit("```", 1)[0]

    try:
        result = json.loads(content)
    except json.JSONDecodeError as exc:
        logger.error("AI応答のJSON解析に失敗しました: %s", content[:500])
        raise AIAnalyzerError("AI応答の解析に失敗しました") from exc

    logger.info("%sが完了しました", context_label)
    return result


# ---------------------------------------------------------------------------
# #5 改善アドバイス
# ---------------------------------------------------------------------------

IMPROVEMENT_ADVICE_PROMPT = """あなたはスタートアップアイデアの改善アドバイザーです。
以下のスタートアップアイデアとそのAI評価スコアを分析し、改善提案をJSON形式で返してください。

## アイデア情報
- 名前: {name}
- 説明: {description}
- ターゲット市場: {target_market}
- 解決する課題: {problem}
- 提案するソリューション: {solution}

## 現在のスコア（各1-10点）
- 市場ポテンシャル: {market_score}点
- 独自性: {uniqueness_score}点
- 実現可能性: {feasibility_score}点

## 指示
- スコアが低い項目を重点的に改善提案してください
- 各カテゴリについて具体的かつ実行可能なアドバイスを提供してください
- 日本語で回答してください

## 必ず以下のJSON形式のみで回答してください
```json
{{
  "overall_assessment": "<全体的な評価と方向性 200-400字>",
  "improvements": [
    {{
      "category": "<カテゴリ名（市場ポテンシャル/独自性/実現可能性）>",
      "current_score": <現在のスコア>,
      "suggestion": "<具体的な改善提案 200-400字>",
      "expected_impact": "<改善による期待効果 100-200字>"
    }}
  ]
}}
```
JSONのみを返し、他のテキストは含めないでください。"""


async def get_improvement_advice(
    name: str,
    description: str,
    target_market: str,
    problem: str,
    solution: str,
    market_score: float,
    uniqueness_score: float,
    feasibility_score: float,
) -> dict:
    """スタートアップアイデアの改善アドバイスを生成する"""

    prompt = IMPROVEMENT_ADVICE_PROMPT.format(
        name=name,
        description=description,
        target_market=target_market,
        problem=problem,
        solution=solution,
        market_score=market_score,
        uniqueness_score=uniqueness_score,
        feasibility_score=feasibility_score,
    )

    return await _call_groq(prompt, "改善アドバイス生成")


# ---------------------------------------------------------------------------
# #6 ピボット提案
# ---------------------------------------------------------------------------

PIVOT_SUGGESTIONS_PROMPT = """あなたはスタートアップ戦略の専門家です。
以下のスタートアップアイデアに対して、3つのピボット（方向転換）案を提案してください。

## アイデア情報
- 名前: {name}
- 説明: {description}
- ターゲット市場: {target_market}
- 解決する課題: {problem}
- 提案するソリューション: {solution}

## 指示
- 現在のアイデアの核となる強みを活かしつつ、異なる方向性を3つ提案してください
- 各ピボット案は具体的で実行可能なものにしてください
- 日本語で回答してください

## 必ず以下のJSON形式のみで回答してください
```json
{{
  "suggestions": [
    {{
      "pivot_type": "<ピボットの種類（例：顧客セグメント変更、収益モデル変更、技術応用転換）>",
      "description": "<ピボット案の説明 200-400字>",
      "new_target_market": "<新しいターゲット市場>",
      "expected_advantage": "<期待される優位性 100-200字>",
      "risk": "<想定されるリスク 100-200字>"
    }}
  ]
}}
```
JSONのみを返し、他のテキストは含めないでください。"""


async def get_pivot_suggestions(
    name: str,
    description: str,
    target_market: str,
    problem: str,
    solution: str,
) -> dict:
    """スタートアップアイデアのピボット提案を生成する"""

    prompt = PIVOT_SUGGESTIONS_PROMPT.format(
        name=name,
        description=description,
        target_market=target_market,
        problem=problem,
        solution=solution,
    )

    return await _call_groq(prompt, "ピボット提案生成")


# ---------------------------------------------------------------------------
# #7 競合マップ
# ---------------------------------------------------------------------------

COMPETITIVE_MAP_PROMPT = """あなたは市場調査の専門家です。
以下のスタートアップアイデアに関連する競合を4〜5社特定し、2次元マップ上にポジショニングしてください。

## アイデア情報
- 名前: {name}
- 説明: {description}
- ターゲット市場: {target_market}
- 解決する課題: {problem}
- 提案するソリューション: {solution}

## 指示
- X軸: イノベーション度（0=従来型、100=革新的）
- Y軸: 市場成熟度（0=新興市場、100=成熟市場）
- 競合は実在するサービス・企業を含めてください
- 自社アイデアのポジションも提案してください
- 日本語で回答してください

## 必ず以下のJSON形式のみで回答してください
```json
{{
  "competitors": [
    {{
      "name": "<競合名>",
      "description": "<概要 50-100字>",
      "strength": "<強み 50-100字>",
      "weakness": "<弱み 50-100字>",
      "position_x": <0-100の数値>,
      "position_y": <0-100の数値>
    }}
  ],
  "our_position_x": <0-100の数値>,
  "our_position_y": <0-100の数値>,
  "our_differentiation": "<自社の差別化ポイント 200-400字>",
  "axis_x_label": "イノベーション度",
  "axis_y_label": "市場成熟度"
}}
```
JSONのみを返し、他のテキストは含めないでください。"""


async def get_competitive_map(
    name: str,
    description: str,
    target_market: str,
    problem: str,
    solution: str,
) -> dict:
    """競合マップを生成する"""

    prompt = COMPETITIVE_MAP_PROMPT.format(
        name=name,
        description=description,
        target_market=target_market,
        problem=problem,
        solution=solution,
    )

    return await _call_groq(prompt, "競合マップ生成")
