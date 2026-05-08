import sys
from pathlib import Path

from playwright.sync_api import sync_playwright


ROOT_DIR = Path(__file__).resolve().parents[1]
BACKEND_DIR = ROOT_DIR / "backend"
LOCAL_PAGE = ROOT_DIR / "local_site" / "jobs.html"

sys.path.insert(0, str(BACKEND_DIR))

from app.database import init_db, upsert_jobs  # noqa: E402
from app.schemas import JobCreate  # noqa: E402


def scrape_jobs() -> list[JobCreate]:
    page_url = LOCAL_PAGE.resolve().as_uri()
    jobs: list[JobCreate] = []

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        page = browser.new_page()
        page.goto(page_url)
        cards = page.locator("[data-testid='job-card']")

        for index in range(cards.count()):
            card = cards.nth(index)
            requirements = [
                item.strip()
                for item in card.locator("[data-field='requirements'] span").all_inner_texts()
                if item.strip()
            ]
            jobs.append(
                JobCreate(
                    title=card.locator("[data-field='title']").inner_text().strip(),
                    company=card.locator("[data-field='company']").inner_text().strip(),
                    location=card.locator("[data-field='location']").inner_text().strip(),
                    salary=card.locator("[data-field='salary']").inner_text().strip(),
                    requirements=requirements,
                    description=card.locator("[data-field='description']").inner_text().strip(),
                    link=card.locator("[data-field='link']").get_attribute("href") or page_url,
                )
            )

        browser.close()

    return jobs


if __name__ == "__main__":
    init_db(seed=False)
    collected = scrape_jobs()
    changed = upsert_jobs(collected)
    print(f"Collected {len(collected)} jobs, upserted {changed} rows into SQLite.")

