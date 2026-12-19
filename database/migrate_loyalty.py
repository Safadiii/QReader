"""Run the additive loyalty migrations as a single release transaction."""
from pathlib import Path
from database.init_db import engine

if __name__ == "__main__":
    with engine.begin() as conn:
        conn.exec_driver_sql("SET LOCAL lock_timeout='5s'")
        conn.exec_driver_sql("SET LOCAL statement_timeout='90s'")
        for name in ("012_loyalty_club", "013_loyalty_delivery", "014_google_wallet", "015_ordering", "016_menu_options"):
            conn.exec_driver_sql((Path(__file__).parent/"migrations"/(name+".sql")).read_text())
    print("Loyalty migration committed")
