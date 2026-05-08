import re
from dataclasses import dataclass

from .ai_service import analyze_job_with_ai
from .schemas import CandidateProfile, MatchAnalysis, MatchBreakdown


RISK_KEYWORDS = {
    "996": "出现 996，工作强度风险较高",
    "大小周": "出现大小周，休息节奏可能不稳定",
    "抗压": "强调抗压，可能存在高压交付环境",
    "外包": "外包岗位，需确认项目稳定性和成长空间",
    "长期出差": "长期出差，需确认个人接受度",
}


@dataclass
class JobLike:
    id: int
    title: str
    company: str
    location: str
    salary: str
    requirements: list[str]
    description: str
    link: str


DEFAULT_PROFILE = CandidateProfile()


def ai_analyze(job: JobLike) -> dict[str, str]:
    """
    输入：岗位对象
    输出：AI分析结果（字典）
    """
    description = job.description.lower()

    # MVP 阶段先使用轻量规则模拟 AI 分析，后续可替换为大模型调用。
    if "python" in description:
        summary = "该岗位偏Python后端开发"
    elif "react" in description or "vue" in description:
        summary = "该岗位偏前端开发"
    else:
        summary = "综合型岗位"

    _, risks = _score_risk(job)

    return {
        "summary": summary,
        "match": "与当前技能有一定匹配度",
        "suggestion": "建议补充相关项目经验以提升竞争力",
        "risk": "；".join(risks) if risks else "暂无明显风险提示",
    }


def analyze_job(job: JobLike, profile: CandidateProfile | None = None) -> MatchAnalysis:
    candidate = profile or DEFAULT_PROFILE
    tech_score, matched_skills = _score_tech(job, candidate)
    graduate_score, graduate_notes = _score_graduate_friendly(job)
    salary_score, salary_note = _score_salary(job.salary, candidate)
    location_score, location_note = _score_location(job.location, candidate)
    risk_penalty, risks = _score_risk(job)

    score = max(0, min(100, tech_score + graduate_score + salary_score + location_score - risk_penalty))
    recommendation = _build_recommendation(job, matched_skills, graduate_notes, salary_note, location_note, score)

    return MatchAnalysis(
        job_id=job.id,
        score=score,
        breakdown=MatchBreakdown(
            tech_score=tech_score,
            graduate_score=graduate_score,
            salary_score=salary_score,
            location_score=location_score,
            risk_penalty=risk_penalty,
        ),
        recommendation=recommendation,
        risks=risks,
        ai_analysis=analyze_job_with_ai(job),
        ai_ready_prompt=_build_ai_prompt(job, candidate),
    )


def _score_tech(job: JobLike, profile: CandidateProfile) -> tuple[int, list[str]]:
    text = " ".join([job.title, job.description, *job.requirements]).lower()
    matched = [skill for skill in profile.skills if skill.lower() in text]
    if not profile.skills:
        return 0, []
    return round(40 * len(matched) / len(profile.skills)), matched


def _score_graduate_friendly(job: JobLike) -> tuple[int, str]:
    text = " ".join([job.title, job.description, *job.requirements])
    friendly_keywords = ["应届", "校招", "实习转正", "导师", "培养", "0-1年", "1年以内"]
    unfriendly_keywords = ["3年以上", "5年以上", "专家", "架构师", "资深"]

    if any(word in text for word in unfriendly_keywords):
        return 4, "经验要求偏高"
    if any(word in text for word in friendly_keywords):
        return 20, "对应届生友好"
    return 12, "未明确限制应届生"


def _score_salary(salary: str, profile: CandidateProfile) -> tuple[int, str]:
    numbers = [int(num) for num in re.findall(r"\d+", salary)]
    if len(numbers) < 2:
        return 8, "薪资信息不完整"

    low, high = min(numbers[:2]), max(numbers[:2])
    expected_low = profile.expected_salary_min
    expected_high = profile.expected_salary_max

    if high < expected_low:
        return 4, "薪资低于预期"
    if low > expected_high:
        return 10, "薪资较高但需确认要求"
    overlap = min(high, expected_high) - max(low, expected_low)
    if overlap >= 0:
        return 15, "薪资区间匹配"
    return 8, "薪资区间接近"


def _score_location(location: str, profile: CandidateProfile) -> tuple[int, str]:
    if any(place in location for place in profile.preferred_locations):
        return 15, "地点匹配"
    if "全国" in location or "多地" in location:
        return 10, "地点有协商空间"
    return 5, "地点不是首选"


def _score_risk(job: JobLike) -> tuple[int, list[str]]:
    text = " ".join([job.title, job.company, job.location, job.description, *job.requirements])
    risks = [message for keyword, message in RISK_KEYWORDS.items() if keyword in text]
    return min(20, len(risks) * 8), risks


def _build_recommendation(
    job: JobLike,
    matched_skills: list[str],
    graduate_note: str,
    salary_note: str,
    location_note: str,
    score: int,
) -> str:
    if score >= 80:
        level = "强烈推荐优先投递"
    elif score >= 65:
        level = "值得投递"
    elif score >= 50:
        level = "可作为备选"
    else:
        level = "暂不优先"

    skill_text = "、".join(matched_skills) if matched_skills else "暂无明显技术重合"
    return f"{level}：{job.title} 与候选人技能重合项为 {skill_text}；{graduate_note}，{salary_note}，{location_note}。"


def _build_ai_prompt(job: JobLike, profile: CandidateProfile) -> str:
    return (
        "你是求职岗位匹配 Agent。请基于候选人画像和岗位 JD 输出匹配评分、推荐理由和风险提示。\n"
        f"候选人技能：{', '.join(profile.skills)}\n"
        f"候选人地点偏好：{', '.join(profile.preferred_locations)}\n"
        f"岗位：{job.title} - {job.company}\n"
        f"地点：{job.location}\n"
        f"薪资：{job.salary}\n"
        f"要求：{', '.join(job.requirements)}\n"
        f"描述：{job.description}"
    )
