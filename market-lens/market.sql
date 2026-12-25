-- SQLite: run with python3 audit.py. Source grains: one row/state in each snapshot.
CREATE TABLE oep(state TEXT PRIMARY KEY, platform TEXT NOT NULL CHECK(platform IN ('H','S')), selections INTEGER NOT NULL, new_consumers INTEGER NOT NULL, returning_consumers INTEGER NOT NULL, gross REAL NOT NULL, net REAL NOT NULL, aptc_consumers INTEGER NOT NULL);
CREATE TABLE participation(state TEXT PRIMARY KEY, name TEXT NOT NULL, bench25 REAL NOT NULL, bench26 REAL NOT NULL, insurers25 INTEGER NOT NULL, insurers26 INTEGER NOT NULL);
CREATE VIEW market_metrics AS
WITH joined AS (
 SELECT o.*, p.name, p.bench25,p.bench26,p.insurers25,p.insurers26
 FROM oep o JOIN participation p USING(state)
), metrics AS (
 SELECT *, 100.0*(bench26-bench25)/NULLIF(bench25,0) AS benchmark_yoy_pct,
  100.0*aptc_consumers/NULLIF(selections,0) AS aptc_pct,
  100.0*new_consumers/NULLIF(selections,0) AS new_pct,
  insurers26-insurers25 AS insurer_change
 FROM joined
)
SELECT *, DENSE_RANK() OVER (ORDER BY benchmark_yoy_pct DESC) AS premium_growth_rank,
 DENSE_RANK() OVER (ORDER BY net DESC) AS net_premium_rank,
 DENSE_RANK() OVER (ORDER BY selections DESC) AS volume_rank,
 ROUND(100.0*selections/SUM(selections) OVER(),3) AS national_selection_pct
FROM metrics;
CREATE VIEW qa AS
SELECT 'OEP row count' AS test, ABS(COUNT(*)-51) AS failures FROM oep
UNION ALL SELECT 'KFF row count',ABS(COUNT(*)-51) FROM participation
UNION ALL SELECT 'Missing KFF state',COUNT(*) FROM oep WHERE state NOT IN (SELECT state FROM participation)
UNION ALL SELECT 'Missing OEP state',COUNT(*) FROM participation WHERE state NOT IN (SELECT state FROM oep)
UNION ALL SELECT 'Selection reconciliation',COUNT(*) FROM oep WHERE selections<>new_consumers+returning_consumers
UNION ALL SELECT 'Invalid metrics',COUNT(*) FROM oep WHERE selections<=0 OR new_consumers<0 OR returning_consumers<0 OR aptc_consumers NOT BETWEEN 0 AND selections OR gross<0 OR net<0 OR net>gross
UNION ALL SELECT 'Invalid benchmark or count',COUNT(*) FROM participation WHERE bench25<=0 OR bench26<=0 OR insurers25<1 OR insurers26<1
UNION ALL SELECT 'National total outside rounded CMS 23.1m',CASE WHEN SUM(selections) BETWEEN 23050000 AND 23149999 THEN 0 ELSE 1 END FROM oep;
-- Reusable example: investigate large markets with declining carrier participation.
-- SELECT state,name,selections,benchmark_yoy_pct,insurer_change,net,aptc_pct FROM market_metrics WHERE selections>=250000 AND insurer_change<0 ORDER BY benchmark_yoy_pct DESC;
