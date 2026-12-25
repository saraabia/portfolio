"""Reproduce the state-level mart and audit it with Python standard library + SQLite."""
import csv, sqlite3, pathlib, json
p=pathlib.Path(__file__).resolve().parent
db=sqlite3.connect(":memory:")
db.executescript((p/"market.sql").read_text())
for file,table,n in [("oep.csv","oep",8),("participation.csv","participation",6)]:
    with (p/file).open(newline="",encoding="utf-8") as f:
        r=csv.reader(f); next(r)
        db.executemany("INSERT INTO "+table+" VALUES ("+",".join("?"*n)+")",r)
checks=db.execute("SELECT * FROM qa").fetchall()
print(json.dumps(dict(checks),indent=2))
assert all(v==0 for _,v in checks), "Quality gate failed"
cur=db.execute("SELECT * FROM market_metrics ORDER BY volume_rank,state")
with (p/"market_metrics.csv").open("w",newline="",encoding="utf-8") as f:
    w=csv.writer(f);w.writerow([x[0] for x in cur.description]);w.writerows(cur)
print("Exported market_metrics.csv. Total selections:",db.execute("SELECT SUM(selections) FROM oep").fetchone()[0])
