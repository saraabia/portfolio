"""Run: python desk/tests/test_python.py"""
import json, subprocess, sys
from pathlib import Path
from types import SimpleNamespace as NS

import numpy as np
from scipy import stats

DESK = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(DESK / "ads"), str(DESK / "warehouse"), str(DESK / "renewals")]


def js(expr):
    code = f"const D=require({json.dumps(str(DESK / 'src' / 'engine.js'))});console.log(JSON.stringify({expr}))"
    return json.loads(subprocess.check_output(["node", "-"], input=code.encode()))


# 1. The browser's statistics agree with SciPy.
cases = [(0.01, 3.2, 240.0), (0.06, 21.5, 410.2), (0.2, 324, 1245), (0.5, 0.8, 0.9), (0.004, 0.4, 700)]
ours = js("[" + ",".join(f"D.betaCdf({x},{a},{b})" for x, a, b in cases) + "]")
assert np.allclose(ours, [stats.beta.cdf(*c) for c in cases], atol=1e-10)
ours = js("[" + ",".join(f"D.betaQuantile({q},{a},{b})" for q in (.1, .5, .9) for _, a, b in cases) + "]")
assert np.allclose(ours, [stats.beta.ppf(q, a, b) for q in (.1, .5, .9) for _, a, b in cases], atol=1e-9)
assert np.allclose(js("[3,7,15,40].map(D.tQuantile975)"), stats.t.ppf(.975, [3, 7, 15, 40]), atol=1e-6)
assert np.allclose(js("[[1.6,7],[2.8,14],[.5,4],[4,30]].map(([d,f])=>D.tPower(d,f,D.tQuantile975(f)))"),
                   [stats.nct.sf(stats.t.ppf(.975, f), f, d) + stats.nct.cdf(-stats.t.ppf(.975, f), f, d) for d, f in ((1.6, 7), (2.8, 14), (.5, 4), (4, 30))], atol=2e-3)
print("PASS beta, t and test-power functions match SciPy")

# 2. The renewal curve from two rates equals the curve fitted in Python.
from validate_renewals import COHORTS, fit, survival
c = COHORTS["regular"]
assert np.allclose(js(f"D.renewalCurve({c[1] / 100},{c[2] / c[1]},12)"), survival(*fit(c[:3]), 12), atol=2e-3)
print("PASS renewal curve matches the Python fit")

# 3. The intervals mean what they say: on invented accounts, 80% intervals hold the truth about 80% of the time.
rng = np.random.default_rng(3); hit = total = 0
accounts = []
for _ in range(400):
    rows = []
    for g in range(5):
        base = rng.beta(4, 110)
        for k in range(5):
            p, n = rng.beta(base * 90, (1 - base) * 90), int(rng.integers(60, 1500))
            rows.append(dict(campaign="c", group=f"g{g}", name=f"k{k}", clicks=n, cost=n * 2.0, members=int(rng.binomial(n, p)), truth=p))
    accounts.append(rows)
out = js(f"{json.dumps(accounts)}.map(a=>D.decide(a,60,()=>1).map(r=>[r.low,r.high,2/r.truth,r.rate,r.members/r.clicks,r.truth]))")
flat = np.array([r for a in out for r in a])
cover = np.mean((flat[:, 0] <= flat[:, 2]) & (flat[:, 2] <= flat[:, 1]))
ours_err, raw_err = np.mean((flat[:, 3] - flat[:, 5]) ** 2), np.mean((flat[:, 4] - flat[:, 5]) ** 2)
assert 0.77 < cover < 0.85, cover
assert ours_err < raw_err
print(f"PASS 80% intervals hold the truth {cover:.0%} of the time; join-rate error is {1 - ours_err / raw_err:.0%} lower than raw rates")

# 4. The test planner agrees with brute-force simulation.
for cfg in (dict(membersPerWeek=250, pairs=8, weeks=4, lift=.15), dict(membersPerWeek=600, pairs=15, weeks=6, lift=.10)):
    said = js(f"D.planTest({json.dumps(cfg)}).chance")
    m, P, W, noise = cfg["membersPerWeek"] / (2 * cfg["pairs"]), cfg["pairs"], cfg["weeks"], .12
    wins, runs = 0, 6000
    for _ in range(runs):
        def block(w, lift):
            level = m * (1 + lift) * np.exp(rng.normal(0, noise, (P, w)))
            return np.log(np.maximum(.5, rng.poisson(level).sum(1)) / w)
        d = (block(W, cfg["lift"]) - block(8, 0)) - (block(W, 0) - block(8, 0))
        wins += abs(d.mean() / (d.std(ddof=1) / np.sqrt(P))) > stats.t.ppf(.975, P - 1)
    assert abs(said - wins / runs) < .035, (cfg, said, wins / runs)
    print(f"PASS planner says {said:.0%}, simulation says {wins / runs:.0%}")

# 5. SQL models keep their promises.
import run as warehouse
warehouse.run_checks(warehouse.connect())

# 6. Google Ads requests: rehearsal by default, 20% limit enforced, right fields sent.
import google_ads_io as g
from google.ads.googleads.client import GoogleAdsClient
client = GoogleAdsClient(credentials=None, developer_token="test", version=g.API_VERSION, use_proto_plus=True)
sent = {}
service = NS(mutate_ad_group_criteria=lambda request: sent.update(r=request))
fake = NS(enums=client.enums, get_type=client.get_type, copy_from=client.copy_from, get_service=lambda name: service)
current = [["Blood test", "At home", "at home blood test", "Phrase", 870, 4518.1, 12, 5.19, "customers/1/adGroupCriteria/2~3"]]
ask = lambda bid, word="at home blood test": {"Campaign": "Blood test", "Ad group": "At home", "Keyword": word, "Criterion type": "Phrase", "Max CPC": bid}
ok, refused = g.plan(current, [ask("4.15")]); assert len(ok) == 1 and not refused
ok2, refused = g.plan(current, [ask("2.00"), ask("4.15", "unknown")]); assert not ok2 and len(refused) == 2
g.push(fake, "1", ok)
op = sent["r"].operations[0]
assert sent["r"].validate_only and op.update.cpc_bid_micros == 4_150_000
assert sorted(op.update_mask.paths) == ["cpc_bid_micros", "resource_name"]
stop, _ = g.plan(current, [dict(ask(""), Status="Paused")]); g.push(fake, "1", stop)
assert sent["r"].operations[0].update.status.name == "PAUSED" and list(sent["r"].operations[0].update_mask.paths).count("cpc_bid_micros") == 0
g.push(fake, "1", ok, live=True); assert sent["r"].validate_only is False
print("PASS Google Ads changes are a rehearsal unless asked, capped at 20%, matched to live keywords")
