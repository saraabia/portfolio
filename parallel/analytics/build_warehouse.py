"""Build an auditable SQLite aggregate demonstration warehouse.
No raw users, diagnoses, lab results, personal identifiers, or live account credentials.
Usage: python analytics/build_warehouse.py
"""
import csv
import sqlite3
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'outputs/channel_marginals.csv'
DEST=ROOT/'outputs/aggregate_warehouse.sqlite'
SCHEMA=ROOT/'warehouse/schema.sql'
if __name__=='__main__':
    if not DATA.exists():
        raise SystemExit('Run node src/export_audit.js first.')
    with DATA.open(newline='') as f:
        rows=list(csv.DictReader(f))
    allowed={'scenario','month','channel_id','channel_name','spend_usd','platform_attributed','incremental_members','incremental_contribution_usd'}
    assert all(set(row)==allowed for row in rows),'unexpected column detected: possible PII, refusing import'
    assert len(rows)==8
    if DEST.exists(): DEST.unlink()
    db=sqlite3.connect(DEST)
    db.executescript(SCHEMA.read_text())
    buying={'search':'search','meta':'broad','creator':'contextual','video':'contextual'}
    for row in rows:
        ch=row['channel_id'];assert ch in buying
        db.execute('INSERT OR IGNORE INTO channel VALUES (?,?,?)',(ch,row['channel_name'],buying[ch]))
        db.execute('INSERT INTO channel_spend_aggregate VALUES (?,?,?,?,?)',(row['scenario'],row['month'],ch,float(row['spend_usd']),float(row['platform_attributed'])))
        db.execute('INSERT INTO channel_contribution_aggregate VALUES (?,?,?,?,?,?)',(row['scenario'],row['month'],ch,float(row['incremental_members']),float(row['incremental_contribution_usd']),'synthetic-1.0'))
    db.commit()
    report=db.execute('''SELECT scenario,ROUND(SUM(spend_usd),2),ROUND(SUM(expected_incremental_members),2),ROUND(SUM(contribution_after_media),2)
                         FROM v_marginal_contribution GROUP BY scenario ORDER BY scenario''').fetchall()
    for s,spend,members,net in report: print(f'{s:14s} budget=${spend:,.0f} expected incremental customers={members:,.1f} contribution=${net:,.0f}')
    assert all(abs(item[1]-43000)<.001 for item in report)
    db.close();print(f'Aggregate-only SQLite created at {DEST}')
