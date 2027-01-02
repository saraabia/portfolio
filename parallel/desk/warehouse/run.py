"""Load the raw tables into DuckDB, run the SQL models, check them and export what the page needs.

Run: python desk/warehouse/run.py
"""
import json
from pathlib import Path

import duckdb

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "outputs"
TABLES = ["ad_clicks", "orders", "lab_draws", "platform_conversions", "ad_set_budgets", "simulation_truth"]


def connect():
    db = duckdb.connect()
    for t in TABLES:
        db.execute(f"CREATE TABLE {t} AS SELECT * FROM read_csv('{OUT / 'raw' / (t + '.csv')}', header=true)")
    for model in sorted((HERE / "models").glob("*.sql")):
        db.execute(model.read_text())
    return db


CHECKS = {
    "no order is credited twice": "SELECT COUNT(*) = COUNT(DISTINCT order_id) FROM order_credit",
    "every paid order is kept": "SELECT (SELECT COUNT(*) FROM order_credit) = (SELECT COUNT(*) FROM orders WHERE status='paid')",
    "spend in the report equals spend in the clicks": "SELECT ABS((SELECT SUM(cost_usd) FROM unit_report) - (SELECT SUM(cost_usd) FROM ad_clicks)) < 0.01",
    "no click is credited after the order": "SELECT COUNT(*) = 0 FROM order_credit oc JOIN ad_clicks c USING (click_id) WHERE c.clicked_at > oc.ordered_at",
    "credited members never exceed paid orders": "SELECT (SELECT SUM(credited_members) FROM unit_report) <= (SELECT COUNT(*) FROM orders WHERE status='paid')",
}


def run_checks(db):
    for name, sql in CHECKS.items():
        assert db.execute(sql).fetchone()[0], f"FAILED: {name}"
        print("PASS", name)


if __name__ == "__main__":
    db = connect()
    run_checks(db)
    report = db.execute("""SELECT u.*, b.daily_budget_usd FROM unit_report u
                           LEFT JOIN ad_set_budgets b ON u.platform='meta' AND b.ad_set = u.unit""").df()
    recon = db.execute("SELECT * FROM reconciliation").df().iloc[0].to_dict()
    share = db.execute("SELECT * FROM caused_share").df()
    report.to_csv(OUT / "unit_report.csv", index=False)
    payload = dict(
        google=[dict(campaign=r.campaign, group=r.ad_group, name=r.unit, match=r.match_type, clicks=int(r.clicks),
                     cost=float(r.cost_usd), members=int(r.reported_members)) for r in report[report.platform == "google"].itertuples()],
        meta=[dict(campaign=r.campaign, group=r.campaign, name=r.unit, match="", clicks=int(r.clicks), cost=float(r.cost_usd),
                   members=int(r.reported_members), budget=float(r.daily_budget_usd)) for r in report[report.platform == "meta"].itertuples()],
        reconciliation={k: float(v) for k, v in recon.items()},
        causedShare={r.bucket: float(r.share) for r in share.itertuples()},
    )
    (OUT / "sample.json").write_text(json.dumps(payload, indent=1))
    print(report.to_string()); print(recon); print(share)
