from app.database import init_db


if __name__ == "__main__":
    init_db(seed=True)
    print("JobPilot database initialized.")

