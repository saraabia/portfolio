"""How well can you price a member after seeing only two, three or four renewals?

Data: real yearly survival of two customer groups, published in Table 1 of
Fader and Hardie, "How to Project Customer Retention" (Journal of Interactive
Marketing, 2007). Year 0 is 100 customers. These are not Superpower members.

The forecast is their shifted beta-geometric model, fitted only on the renewals
it is allowed to see and scored on the years it is not.

Run: python desk/renewals/validate_renewals.py
"""
import json
from pathlib import Path

import numpy as np
from scipy.optimize import minimize

COHORTS = {
    "regular": [100.0, 63.1, 46.8, 38.2, 32.6, 28.9, 26.2, 24.1, 22.3, 20.7, 19.4, 18.3, 17.3],
    "highend": [100.0, 86.9, 74.3, 65.3, 59.3, 55.1, 51.7, 49.1, 46.8, 44.5, 42.7, 40.9, 39.4],
}


def survival(alpha, beta, years):
    s = [1.0]
    for t in range(1, years + 1):
        s.append(s[-1] * (beta + t - 1) / (alpha + beta + t - 1))
    return np.array(s)


def fit(seen):
    o = np.asarray(seen) / seen[0]
    k = len(o) - 1

    def loss(p):
        s = survival(*np.exp(p), k)
        return -(np.sum((o[:-1] - o[1:]) * np.log(s[:-1] - s[1:])) + o[-1] * np.log(s[-1]))

    starts = ([0, 0], [1, 1], [-1, 1], [0, 2])
    best = min((minimize(loss, x, method="Nelder-Mead", bounds=[(-5, 8)] * 2,
                         options=dict(maxiter=8000, xatol=1e-9, fatol=1e-13)) for x in starts), key=lambda r: r.fun)
    return np.exp(best.x)


def score(name, k):
    actual = np.array(COHORTS[name])
    a, b = fit(actual[: k + 1])
    model = survival(a, b, 12) * 100
    rate = (actual[k] / 100) ** (1 / k)
    flat = np.r_[actual[: k + 1], actual[k] * rate ** np.arange(1, 13 - k)]
    future = actual[k + 1:].sum()
    return dict(cohort=name, renewals_seen=k, actual=actual.tolist(), model=model.round(2).tolist(), flat=flat.round(2).tolist(),
                model_error_pct=round(100 * (model[k + 1:].sum() / future - 1), 1),
                flat_error_pct=round(100 * (flat[k + 1:].sum() / future - 1), 1))


if __name__ == "__main__":
    out = [score(c, k) for c in COHORTS for k in (2, 3, 4, 5, 6)]
    for r in out:
        print(f"{r['cohort']:8s} seen={r['renewals_seen']}  future payments: model {r['model_error_pct']:+.1f}%  flat rate {r['flat_error_pct']:+.1f}%")
    path = Path(__file__).resolve().parents[1] / "outputs" / "renewals.json"
    path.write_text(json.dumps(out))
