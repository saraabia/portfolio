"""Write 90 days of invented raw tables: clicks, sessions, orders, lab draws and platform conversions.

Everything here is made up. The table shapes are what Google Ads, Meta, a web
analytics tool and a billing system export, so the SQL in models/ would run on
real exports after renaming columns.

Run: python desk/warehouse/generate_raw.py
"""
from datetime import datetime, timedelta
from pathlib import Path

import numpy as np
import pandas as pd

OUT = Path(__file__).resolve().parents[1] / "outputs" / "raw"
START = datetime(2026, 10, 1)
DAYS = 90
rng = np.random.default_rng(20270102)

# keyword, match type, ad group, campaign, clicks in 90 days, cost per click, true conversion rate
KEYWORDS = [
    ("superpower blood test", "Exact", "Brand", "Brand", 1480, 0.74, 0.168),
    ("superpower membership", "Exact", "Brand", "Brand", 610, 0.61, 0.205),
    ("superpower reviews", "Phrase", "Brand", "Brand", 420, 0.88, 0.094),
    ("function health", "Phrase", "Comparison", "Competitor", 2350, 1.18, 0.009),
    ("function health alternative", "Exact", "Comparison", "Competitor", 260, 1.94, 0.071),
    ("insidetracker alternative", "Exact", "Comparison", "Competitor", 64, 1.72, 0.058),
    ("blood test", "Broad", "Blood test", "Blood test", 2100, 3.44, 0.008),
    ("full body blood test", "Phrase", "Blood test", "Blood test", 690, 2.80, 0.061),
    ("comprehensive blood panel", "Phrase", "Blood test", "Blood test", 540, 2.95, 0.066),
    ("annual blood test", "Phrase", "Blood test", "Blood test", 148, 2.45, 0.072),
    ("blood work near me", "Phrase", "Local", "Blood test", 1650, 1.30, 0.006),
    ("blood test without doctor", "Phrase", "Local", "Blood test", 380, 2.10, 0.048),
    ("order blood test online", "Exact", "Local", "Blood test", 455, 2.62, 0.055),
    ("at home blood test", "Phrase", "At home", "Blood test", 870, 5.12, 0.012),
    ("at home blood test kit", "Exact", "At home", "Blood test", 240, 4.86, 0.007),
    ("hormone test", "Phrase", "Hormones", "Single markers", 760, 2.77, 0.017),
    ("testosterone test", "Phrase", "Hormones", "Single markers", 980, 3.31, 0.014),
    ("thyroid blood test", "Phrase", "Hormones", "Single markers", 310, 2.40, 0.024),
    ("apob test", "Exact", "Heart", "Single markers", 120, 1.86, 0.052),
    ("advanced lipid panel", "Exact", "Heart", "Single markers", 88, 2.05, 0.047),
    ("longevity blood test", "Exact", "Longevity", "Longevity", 205, 2.35, 0.083),
    ("biological age test", "Phrase", "Longevity", "Longevity", 510, 1.95, 0.031),
    ("executive physical", "Phrase", "Longevity", "Longevity", 230, 2.17, 0.036),
    ("biomarker test", "Phrase", "Longevity", "Longevity", 335, 2.25, 0.064),
]
# ad set, campaign, daily budget, clicks in 90 days, cost per click, true conversion rate
ADSETS = [
    ("Broad, US, 25+", "Prospecting", 135, 7900, 1.52, 0.0210),
    ("Creator partnerships", "Prospecting", 80, 4300, 1.71, 0.0420),
    ("Founder story video", "Prospecting", 38, 1720, 1.96, 0.0130),
    ("Explainer carousel", "Prospecting", 27, 1180, 2.04, 0.0230),
    ("Site visitors, 30 days", "Retargeting", 27, 1310, 1.83, 0.0480),
    ("Cart abandoners, 14 days", "Retargeting", 8, 290, 2.35, 0.1000),
]
# Share of a channel's buyers who would have joined with no ad. Only a simulation knows this.
ANYWAY = {"Brand": 0.78, "Competitor": 0.22, "Blood test": 0.18, "Single markers": 0.15,
          "Longevity": 0.24, "Prospecting": 0.16, "Retargeting": 0.60}


def when(n):
    return pd.to_datetime(START) + pd.to_timedelta(rng.uniform(0, DAYS * 86400, n).astype(int), unit="s")


def build():
    clicks, buyers, visitor = [], [], 0
    for channel, rows in (("google", KEYWORDS), ("meta", ADSETS)):
        for row in rows:
            if channel == "google":
                unit, match, group, campaign, n, cpc, cvr = row
            else:
                unit, campaign, _, n, cpc, cvr = row
                match, group = "", unit
            t = when(n)
            cost = np.round(rng.gamma(9, cpc / 9, n), 2)
            bought = rng.random(n) < cvr
            for i in range(n):
                visitor += 1
                cid = f"{'g' if channel == 'google' else 'fb'}_{visitor:06d}"
                clicks.append((cid, channel, visitor, t[i], campaign, group, unit, match, cost[i]))
                if bought[i]:
                    buyers.append((visitor, t[i], channel, campaign, cid))
    clicks = pd.DataFrame(clicks, columns=["click_id", "platform", "visitor_id", "clicked_at", "campaign", "ad_group", "unit", "match_type", "cost_usd"])
    buyers = pd.DataFrame(buyers, columns=["visitor_id", "t", "channel", "campaign", "cid"])

    # Some Meta clickers later search the brand, click that ad and buy. Both platforms will claim them.
    meta_buyers = buyers.index[buyers.channel == "meta"]
    both = rng.choice(meta_buyers, int(len(meta_buyers) * 0.34), replace=False)
    extra = []
    for k, ix in enumerate(both):
        b = buyers.loc[ix]
        extra.append((f"g_{900000 + k}", "google", b.visitor_id, b.t + timedelta(hours=float(rng.uniform(2, 90))),
                      "Brand", "Brand", "superpower blood test", "Exact", round(float(rng.gamma(9, 0.74 / 9)), 2)))
    clicks = pd.concat([clicks, pd.DataFrame(extra, columns=clicks.columns)], ignore_index=True)

    last = clicks.groupby("visitor_id").clicked_at.max()
    buyers["ordered_at"] = buyers.visitor_id.map(last) + pd.to_timedelta(rng.exponential(20, len(buyers)), unit="h")
    organic_n = 410
    organic = pd.DataFrame({"visitor_id": np.arange(1, organic_n + 1) + 1_000_000, "ordered_at": when(organic_n)})
    orders = pd.concat([buyers[["visitor_id", "ordered_at"]], organic], ignore_index=True).sort_values("ordered_at").reset_index(drop=True)
    orders.insert(0, "order_id", [f"o_{i:05d}" for i in range(1, len(orders) + 1)])
    nynj = rng.random(len(orders)) < 0.08
    orders["state_group"] = np.where(nynj, "NY_NJ", "STANDARD")
    orders["price_usd"] = np.where(nynj, 399, 199)
    orders["status"] = np.where(rng.random(len(orders)) < 0.015, "refunded", "paid")

    draws = orders[(orders.status == "paid") & (rng.random(len(orders)) < 0.84)][["order_id", "ordered_at"]].copy()
    draws["drawn_at"] = draws.ordered_at + pd.to_timedelta(rng.gamma(2, 6, len(draws)), unit="D")

    # What each platform reports. Duplicates: the browser pixel and the server both fire and share no event id.
    by_visitor = orders.set_index("visitor_id")
    conv = []
    for c in clicks[clicks.visitor_id.isin(buyers.visitor_id)].itertuples():
        o = by_visitor.loc[c.visitor_id]
        conv.append((c.platform, c.campaign, c.unit, o.order_id, o.ordered_at, "click"))
        if c.platform == "meta" and rng.random() < 0.09:
            conv.append((c.platform, c.campaign, c.unit, o.order_id, o.ordered_at + timedelta(seconds=3), "click"))
    viewers = organic.sample(64, random_state=4).visitor_id.tolist() + \
        buyers[buyers.channel == "google"].sample(70, random_state=5).visitor_id.tolist()
    share = np.array([a[3] * a[4] for a in ADSETS]); share = share / share.sum()
    for v in viewers:  # saw a Meta ad, never clicked it, bought within a day
        o, a = by_visitor.loc[v], ADSETS[rng.choice(len(ADSETS), p=share)]
        conv.append(("meta", a[1], a[0], o.order_id, o.ordered_at, "view"))
    conv = pd.DataFrame(conv, columns=["platform", "campaign", "unit", "order_id", "converted_at", "claim_type"])

    anyway = rng.random(len(buyers)) < buyers.campaign.map(ANYWAY).to_numpy()
    # The ad that started the journey is the cause, even when a later brand click takes the credit.
    truth = buyers.assign(caused=~anyway)[["visitor_id", "channel", "campaign", "caused"]]
    budgets = pd.DataFrame([(a[0], a[2]) for a in ADSETS], columns=["ad_set", "daily_budget_usd"])
    return dict(ad_clicks=clicks, orders=orders, lab_draws=draws[["order_id", "drawn_at"]], platform_conversions=conv,
                ad_set_budgets=budgets, simulation_truth=truth)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for name, frame in build().items():
        frame.to_csv(OUT / f"{name}.csv", index=False, date_format="%Y-%m-%d %H:%M:%S")
        print(f"{name:22s}{len(frame):>8,} rows")
