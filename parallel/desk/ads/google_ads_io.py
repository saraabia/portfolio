"""Pull a keyword report from Google Ads and send bid changes back.

Sending is a rehearsal unless you pass --live. In a rehearsal Google checks every
change and returns errors, and no bid moves. This needs your own Google Ads API
credentials in google-ads.yaml. It has been tested against request objects and a
stand-in service, never against a live ad account.

    python desk/ads/google_ads_io.py pull --customer 1234567890 --out report.csv
    python desk/ads/google_ads_io.py push --customer 1234567890 --bids bid-changes.csv
"""
from __future__ import annotations

import argparse
import csv

API_VERSION = "v26"
MAX_STEP = 0.20        # no bid moves more than 20% in one run
MAX_BID_USD = 15.00    # nothing above this is ever sent

REPORT = """
SELECT campaign.name, ad_group.name, ad_group_criterion.resource_name,
       ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type,
       ad_group_criterion.effective_cpc_bid_micros,
       metrics.clicks, metrics.cost_micros, metrics.conversions
FROM keyword_view
WHERE segments.date DURING LAST_30_DAYS
  AND campaign.status = 'ENABLED' AND ad_group.status = 'ENABLED'
  AND ad_group_criterion.status = 'ENABLED' AND metrics.clicks > 0
"""
HEADER = ["Campaign", "Ad group", "Keyword", "Match type", "Clicks", "Cost", "Conversions", "Max CPC", "Resource name"]


def key(campaign, group, keyword, match):
    return tuple(str(x).strip().lower() for x in (campaign, group, keyword, match))


def pull(client, customer):
    rows = []
    for r in client.get_service("GoogleAdsService").search(customer_id=customer, query=REPORT):
        k = r.ad_group_criterion
        rows.append([r.campaign.name, r.ad_group.name, k.keyword.text, k.keyword.match_type.name.title(), r.metrics.clicks,
                     round(r.metrics.cost_micros / 1e6, 2), round(r.metrics.conversions, 2),
                     round(k.effective_cpc_bid_micros / 1e6, 2), k.resource_name])
    return rows


def plan(current, wanted):
    """Match wanted bids to live keywords and refuse anything outside the limits."""
    live = {key(*r[:4]): (r[8], float(r[7])) for r in current}
    send, refused = [], []
    for w in wanted:
        k = key(w["Campaign"], w["Ad group"], w["Keyword"], w["Criterion type"])
        if k not in live:
            refused.append((w["Keyword"], "not found in the account"))
            continue
        name, now = live[k]
        if w.get("Status", "").lower() == "paused":
            send.append((name, None))
            continue
        bid = float(w["Max CPC"])
        if not 0.01 <= bid <= MAX_BID_USD:
            refused.append((w["Keyword"], f"${bid:.2f} is outside the allowed range"))
        elif now > 0 and abs(bid / now - 1) > MAX_STEP + 0.01:
            refused.append((w["Keyword"], f"${now:.2f} to ${bid:.2f} is more than 20%"))
        else:
            send.append((name, bid))
    return send, refused


def push(client, customer, changes, live=False):
    from google.api_core import protobuf_helpers
    request = client.get_type("MutateAdGroupCriteriaRequest")
    request.customer_id = customer
    request.validate_only = not live
    request.partial_failure = True
    for name, bid in changes:
        op = client.get_type("AdGroupCriterionOperation")
        op.update.resource_name = name
        if bid is None:
            op.update.status = client.enums.AdGroupCriterionStatusEnum.PAUSED
        else:
            op.update.cpc_bid_micros = int(round(bid * 100)) * 10_000
        client.copy_from(op.update_mask, protobuf_helpers.field_mask(None, op.update._pb))
        request.operations.append(op)
    return client.get_service("AdGroupCriterionService").mutate_ad_group_criteria(request=request)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("action", choices=["pull", "push"])
    p.add_argument("--customer", required=True)
    p.add_argument("--out", default="report.csv")
    p.add_argument("--bids")
    p.add_argument("--live", action="store_true", help="really change bids")
    a = p.parse_args()
    from google.ads.googleads.client import GoogleAdsClient
    client = GoogleAdsClient.load_from_storage(version=API_VERSION)
    current = pull(client, a.customer)
    if a.action == "pull":
        with open(a.out, "w", newline="") as f:
            csv.writer(f).writerows([HEADER, *current])
        print(f"{len(current)} keywords written to {a.out}")
        return
    with open(a.bids, newline="") as f:
        send, refused = plan(current, list(csv.DictReader(f)))
    for word, why in refused:
        print(f"Skipped {word}: {why}")
    if send:
        push(client, a.customer, send, live=a.live)
    print(f"{len(send)} keywords {'changed' if a.live else 'checked by Google, none changed'}")


if __name__ == "__main__":
    main()
