from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from .database import get_job, init_db, list_jobs, update_status, upsert_jobs
from .matcher import JobLike, analyze_job
from .schemas import CandidateProfile, Job, JobCreate, MatchAnalysis, StatusUpdate


app = FastAPI(title="JobPilot API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    init_db(seed=True)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/jobs", response_model=list[Job])
def api_list_jobs(
    keyword: str | None = Query(default=None),
    location: str | None = Query(default=None),
    status: str | None = Query(default=None),
    min_score: int | None = Query(default=None, ge=0, le=100),
) -> list[Job]:
    jobs = list_jobs(keyword=keyword, location=location, status=status)
    if min_score is not None:
        jobs = [job for job in jobs if (job.match_score or 0) >= min_score]
    return jobs


@app.get("/api/jobs/{job_id}", response_model=Job)
def api_get_job(job_id: int) -> Job:
    job = get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


@app.post("/api/jobs/{job_id}/analyze", response_model=MatchAnalysis)
def api_analyze_job(job_id: int, profile: CandidateProfile | None = None) -> MatchAnalysis:
    job = get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return analyze_job(
        JobLike(
            id=job.id,
            title=job.title,
            company=job.company,
            location=job.location,
            salary=job.salary,
            requirements=job.requirements,
            description=job.description,
            link=job.link,
        ),
        profile=profile,
    )


@app.patch("/api/jobs/{job_id}/status", response_model=Job)
def api_update_status(job_id: int, payload: StatusUpdate) -> Job:
    job = update_status(job_id, payload.status)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


@app.post("/api/jobs/import")
def api_import_jobs(jobs: list[JobCreate]) -> dict[str, int]:
    return {"upserted": upsert_jobs(jobs)}

