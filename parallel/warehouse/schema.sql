-- PARALLEL / aggregate-only synthetic example warehouse.
-- No patient data, diagnosis, lab result, email address or advertising audience identifiers.
-- The schema is intended as a privacy-minimizing decision layer, NOT a production legal approval.
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS channel(
  channel_id TEXT PRIMARY KEY,
  channel_name TEXT NOT NULL,
  buying_type TEXT NOT NULL CHECK (buying_type IN ('contextual', 'broad', 'search'))
);
CREATE TABLE IF NOT EXISTS channel_spend_aggregate(
  scenario TEXT NOT NULL CHECK (scenario IN ('control','intervention')),
  month TEXT NOT NULL,
  channel_id TEXT NOT NULL REFERENCES channel(channel_id),
  spend_usd REAL NOT NULL CHECK (spend_usd>=0),
  attributed_conversions REAL NOT NULL CHECK (attributed_conversions>=0),
  PRIMARY KEY(scenario,month,channel_id)
);
CREATE TABLE IF NOT EXISTS channel_contribution_aggregate(
  scenario TEXT NOT NULL,
  month TEXT NOT NULL,
  channel_id TEXT NOT NULL REFERENCES channel(channel_id),
  expected_incremental_members REAL NOT NULL CHECK (expected_incremental_members>=0),
  expected_incremental_contribution_usd REAL NOT NULL,
  model_version TEXT NOT NULL,
  PRIMARY KEY(scenario,month,channel_id),
  FOREIGN KEY(scenario,month,channel_id) REFERENCES channel_spend_aggregate(scenario,month,channel_id)
);
CREATE TABLE IF NOT EXISTS geo_experiment_aggregate(
  experiment_id TEXT NOT NULL,
  pair_id INTEGER NOT NULL,
  geo_id INTEGER NOT NULL,
  arm TEXT NOT NULL CHECK (arm IN ('control','intervention')),
  period TEXT NOT NULL CHECK (period IN ('pre','post')),
  expected_purchases REAL NOT NULL,
  PRIMARY KEY(experiment_id,geo_id,period)
);
CREATE VIEW IF NOT EXISTS v_marginal_contribution AS
SELECT s.scenario,s.month,s.channel_id,c.channel_name,
   ROUND(s.spend_usd,2) AS spend_usd,
   ROUND(s.attributed_conversions,2) AS platform_attributed,
   ROUND(v.expected_incremental_members,2) AS expected_incremental_members,
   ROUND(v.expected_incremental_contribution_usd,2) AS expected_incremental_contribution_usd,
   ROUND(s.spend_usd/NULLIF(v.expected_incremental_members,0),2) AS incremental_cac,
   ROUND(v.expected_incremental_contribution_usd-s.spend_usd,2) AS contribution_after_media
FROM channel_spend_aggregate s
JOIN channel_contribution_aggregate v USING(scenario,month,channel_id)
JOIN channel c USING(channel_id);
