import json
import os
from typing import Any

from pydantic import BaseModel, Field, ValidationError


DEFAULT_OPENAI_MODEL = "gpt-4.1-mini"


class AIJobAnalysisResult(BaseModel):
    summary: str = Field(description="岗位总结")
    match: str = Field(description="匹配分析")
    suggestion: str = Field(description="简历或技能优化建议")
    risk: str = Field(description="风险提示")


def analyze_job_with_ai(job: Any) -> dict[str, str]:
    """Analyze a job with OpenAI, falling back to rule-based analysis when unavailable."""
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        return _fallback_ai_analyze(job)

    try:
        from openai import OpenAI

        client = OpenAI(api_key=api_key)
        response = client.responses.parse(
            model=os.getenv("OPENAI_MODEL", DEFAULT_OPENAI_MODEL),
            instructions=(
                "你是 JobPilot 的求职岗位分析助手。"
                "请面向软件工程应届生，用中文输出客观、简洁、可执行的岗位分析。"
            ),
            input=_build_job_prompt(job),
            text_format=AIJobAnalysisResult,
        )

        parsed = response.output_parsed
        if isinstance(parsed, AIJobAnalysisResult):
            return parsed.model_dump()
        if isinstance(parsed, dict):
            return AIJobAnalysisResult(**parsed).model_dump()
    except (ImportError, ValidationError, Exception):
        # API 未安装、密钥无效、网络异常或模型返回异常时，保持接口可用。
        return _fallback_ai_analyze(job)

    return _fallback_ai_analyze(job)


def _build_job_prompt(job: Any) -> str:
    requirements = ", ".join(getattr(job, "requirements", []) or [])
    payload = {
        "title": getattr(job, "title", ""),
        "skills": requirements,
        "description": getattr(job, "description", ""),
        "salary": getattr(job, "salary", ""),
        "city": getattr(job, "location", ""),
    }

    return (
        "请分析以下岗位，并严格返回 summary、match、suggestion、risk 四个字段。\n"
        f"{json.dumps(payload, ensure_ascii=False)}"
    )


def _fallback_ai_analyze(job: Any) -> dict[str, str]:
    from .matcher import ai_analyze

    return ai_analyze(job)
