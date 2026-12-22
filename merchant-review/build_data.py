"""Rebuild the fictional CSV, SQLite analysis, and static-site data. Standard library only."""
from pathlib import Path
from datetime import date, timedelta
import csv, json, sqlite3

ROOT = Path(__file__).resolve().parent
MERCHANTS = [
    ('M01', 'Halo Curl', 'Beauty'),
    ('M02', 'Sunday Home', 'Home'),
    ('M03', 'Dew Lab', 'Beauty'),
    ('M04', 'Loop Kitchen', 'Home'),
    ('M05', 'Soft Sleep', 'Home'),
    ('M06', 'New Leaf Body', 'Beauty'),
]
# sessions, orders, AOV cents, refunded orders within 28 days, stockout SKU-days
WEEKS = {
    'M01': [(70000, 2100, 2400, 63, 2), (77000, 1540, 2500, 62, 14)],
    'M02': [(50000, 1500, 4000, 45, 1), (38000, 1140, 4200, 34, 1)],
    'M03': [(40000, 1600, 3000, 48, 0), (44000, 1760, 2700, 53, 0)],
    'M04': [(35000, 700, 5500, 21, 1), (42000, 1008, 5500, 30, 1)],
    'M05': [(60000, 1800, 3500, 72, 2), (62000, 1860, 3500, 223, 2)],
    'M06': [(8000, 0, 0, 0, 0), (12000, 240, 2500, 7, 0)],
}
COLUMNS = ['merchant_id','date','sessions','orders','gross_sales_cents',
           'refunded_orders_28d','refund_value_28d_cents','stockout_sku_days','tracked_sku_days']

def split(total):
    weights = [12, 13, 14, 14, 15, 16, 16]
    values = [total * w // 100 for w in weights]
    for i in range(total - sum(values)):
        values[i % 7] += 1
    return values

def generate():
    result = []
    for merchant_id, _, _ in MERCHANTS:
        for week, (sessions, orders, aov, refunded, stockouts) in enumerate(WEEKS[merchant_id]):
            ses, ords, refs, stocks = map(split, [sessions, orders, refunded, stockouts])
            for day in range(7):
                result.append(dict(zip(COLUMNS, [
                    merchant_id, (date(2026, 11, 2) + timedelta(days=week*7+day)).isoformat(),
                    ses[day], ords[day], ords[day]*aov, refs[day], refs[day]*aov,
                    stocks[day], 10
                ])))
    return result

def validate(rows):
    expected_dates = {(date(2026,11,2)+timedelta(days=i)).isoformat() for i in range(14)}
    ids = {m[0] for m in MERCHANTS}
    seen = set()
    by_merchant = {m: set() for m in ids}
    for row in rows:
        key = row['merchant_id'], row['date']
        if key in seen: raise ValueError('Duplicate merchant-day')
        seen.add(key)
        if key[0] not in ids or key[1] not in expected_dates: raise ValueError('Unknown merchant/date')
        by_merchant[key[0]].add(key[1])
        for field in COLUMNS[2:]:
            if not isinstance(row[field], int) or row[field] < 0: raise ValueError('Invalid numeric value')
        if row['orders'] > row['sessions']: raise ValueError('Orders exceed sessions')
        if row['refunded_orders_28d'] > row['orders']: raise ValueError('Refunded orders exceed orders')
        if row['refund_value_28d_cents'] > row['gross_sales_cents']: raise ValueError('Refund value exceeds gross')
        if row['stockout_sku_days'] > row['tracked_sku_days']: raise ValueError('Stockout exposure exceeds total')
        if row['orders'] == 0 and (row['gross_sales_cents'] or row['refunded_orders_28d']): raise ValueError('Sales without orders')
    if any(dates != expected_dates for dates in by_merchant.values()): raise ValueError('Incomplete or unequal periods')

def query(rows):
    validate(rows)
    con = sqlite3.connect(':memory:')
    con.row_factory = sqlite3.Row
    con.execute('CREATE TABLE merchants (merchant_id TEXT PRIMARY KEY, merchant_name TEXT, category TEXT)')
    con.executemany('INSERT INTO merchants VALUES (?,?,?)', MERCHANTS)
    con.execute('CREATE TABLE merchant_daily (merchant_id TEXT, date TEXT, sessions INTEGER, orders INTEGER, gross_sales_cents INTEGER, refunded_orders_28d INTEGER, refund_value_28d_cents INTEGER, stockout_sku_days INTEGER, tracked_sku_days INTEGER, PRIMARY KEY(merchant_id,date))')
    con.executemany('INSERT INTO merchant_daily VALUES (?,?,?,?,?,?,?,?,?)', [[r[k] for k in COLUMNS] for r in rows])
    result = [dict(r) for r in con.execute((ROOT/'analysis.sql').read_text())]
    con.close()
    return result

def build():
    rows = generate()
    result = query(rows)
    with (ROOT/'synthetic_merchant_daily.csv').open('w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=COLUMNS); w.writeheader(); w.writerows(rows)
    data = {'fictional': True, 'baseline': 'Nov 2–8, 2026', 'current': 'Nov 9–15, 2026',
            'refund_window': '28 days from each order date', 'merchants': [dict(zip(['id','name','category'], m)) for m in MERCHANTS], 'weekly': result}
    (ROOT/'analysis.json').write_text(json.dumps(data,indent=2)+'\n')
    (ROOT/'data.js').write_text('window.MERCHANT_REVIEW_DATA = '+json.dumps(data,separators=(',',':'))+';\n')
    print(json.dumps({'daily_rows': len(rows), 'weekly_rows': len(result), 'fictional': True}))

if __name__ == '__main__': build()
