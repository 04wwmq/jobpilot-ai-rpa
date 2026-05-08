from typing import Literal

from pydantic import BaseModel, Field


ApplicationStatus = Literal["not_applied", "planned", "applied", "interview", "rejected", "offer"]


class JobBase(BaseModel):
    title: str
    company: str
    location: str
    salary: str
    requirements: list[str]
    description: str
    link: str


class JobCreate(JobBase):
    pass


class Job(JobBase):
    id: int
    status: ApplicationStatus = "not_applied"
    match_score: int | None = None
    recommendation: str | None = None
    risks: list[str] = Field(default_factory=list)


class CandidateProfile(BaseModel):
    target_roles: list[str] = Field(default_factory=lambda: ["后端开发", "Python", "全栈开发"])
    skills: list[str] = Field(default_factory=lambda: ["Python", "FastAPI", "React", "TypeScript", "SQL", "Playwright"])
    education: str = "本科"
    graduation_status: str = "应届生"
    expected_salary_min: int = 10
    expected_salary_max: int = 18
    preferred_locations: list[str] = Field(default_factory=lambda: ["上海", "杭州", "远程"])


class MatchBreakdown(BaseModel):
    tech_score: int
    graduate_score: int
    salary_score: int
    location_score: int
    risk_penalty: int


class AIAnalysis(BaseModel):
    summary: str
    match: str
    suggestion: str
    risk: str


class MatchAnalysis(BaseModel):
    job_id: int
    score: int
    breakdown: MatchBreakdown
    recommendation: str
    risks: list[str]
    ai_analysis: AIAnalysis
    ai_ready_prompt: str


class StatusUpdate(BaseModel):
    status: ApplicationStatus
