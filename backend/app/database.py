import json
import sqlite3
from pathlib import Path
from typing import Iterable

from .matcher import JobLike, analyze_job
from .schemas import Job, JobCreate


BACKEND_DIR = Path(__file__).resolve().parents[1]
DB_PATH = BACKEND_DIR / "jobpilot.sqlite3"
SEED_PATH = BACKEND_DIR.parent / "data" / "mock_jobs.json"


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db(seed: bool = True) -> None:
    with get_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS jobs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                company TEXT NOT NULL,
                location TEXT NOT NULL,
                salary TEXT NOT NULL,
                requirements TEXT NOT NULL,
                description TEXT NOT NULL,
                link TEXT NOT NULL UNIQUE,
                status TEXT NOT NULL DEFAULT 'not_applied',
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.execute("CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_jobs_location ON jobs(location)")

    if seed and count_jobs() == 0 and SEED_PATH.exists():
        jobs = json.loads(SEED_PATH.read_text(encoding="utf-8"))
        upsert_jobs(JobCreate(**job) for job in jobs)


def count_jobs() -> int:
    with get_connection() as conn:
        row = conn.execute("SELECT COUNT(*) AS total FROM jobs").fetchone()
        return int(row["total"])


def upsert_jobs(jobs: Iterable[JobCreate]) -> int:
    changed = 0
    with get_connection() as conn:
        for job in jobs:
            conn.execute(
                """
                INSERT INTO jobs (title, company, location, salary, requirements, description, link)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(link) DO UPDATE SET
                    title = excluded.title,
                    company = excluded.company,
                    location = excluded.location,
                    salary = excluded.salary,
                    requirements = excluded.requirements,
                    description = excluded.description,
                    updated_at = CURRENT_TIMESTAMP
                """,
                (
                    job.title,
                    job.company,
                    job.location,
                    job.salary,
                    json.dumps(job.requirements, ensure_ascii=False),
                    job.description,
                    job.link,
                ),
            )
            changed += 1
    return changed


def list_jobs(keyword: str | None = None, location: str | None = None, status: str | None = None) -> list[Job]:
    clauses: list[str] = []
    params: list[str] = []

    if keyword:
        clauses.append("(title LIKE ? OR company LIKE ? OR description LIKE ? OR requirements LIKE ?)")
        value = f"%{keyword}%"
        params.extend([value, value, value, value])
    if location:
        clauses.append("location LIKE ?")
        params.append(f"%{location}%")
    if status:
        clauses.append("status = ?")
        params.append(status)

    where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    query = f"SELECT * FROM jobs {where} ORDER BY updated_at DESC, id DESC"

    with get_connection() as conn:
        rows = conn.execute(query, params).fetchall()
        return [_row_to_job(row, include_match=True) for row in rows]


def get_job(job_id: int) -> Job | None:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()
        return _row_to_job(row, include_match=True) if row else None


def update_status(job_id: int, status: str) -> Job | None:
    with get_connection() as conn:
        conn.execute(
            "UPDATE jobs SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            (status, job_id),
        )
    return get_job(job_id)


def _row_to_job(row: sqlite3.Row, include_match: bool = False) -> Job:
    requirements = json.loads(row["requirements"])
    job = Job(
        id=row["id"],
        title=row["title"],
        company=row["company"],
        location=row["location"],
        salary=row["salary"],
        requirements=requirements,
        description=row["description"],
        link=row["link"],
        status=row["status"],
    )

    if include_match:
        analysis = analyze_job(
            JobLike(
                id=job.id,
                title=job.title,
                company=job.company,
                location=job.location,
                salary=job.salary,
                requirements=job.requirements,
                description=job.description,
                link=job.link,
            )
        )
        job.match_score = analysis.score
        job.recommendation = analysis.recommendation
        job.risks = analysis.risks

    return job
