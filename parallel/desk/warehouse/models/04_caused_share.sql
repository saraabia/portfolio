-- Of every 100 members a platform reports, how many did its ads cause?
-- In a live account this number comes from a holdout test. Here the simulation knows it.
CREATE OR REPLACE VIEW caused_share AS
WITH bucketed_claims AS (
    SELECT CASE WHEN platform = 'meta' THEN 'Meta ' || LOWER(campaign)
                WHEN campaign = 'Brand' THEN 'Google brand'
                ELSE 'Google other' END AS bucket,
           COUNT(*) AS reported
    FROM platform_conversions
    GROUP BY ALL
),
bucketed_causes AS (
    SELECT CASE WHEN t.channel = 'meta' THEN 'Meta ' || LOWER(t.campaign)
                WHEN t.campaign = 'Brand' THEN 'Google brand'
                ELSE 'Google other' END AS bucket,
           COUNT(*) AS caused
    FROM simulation_truth t
    JOIN orders o USING (visitor_id)
    WHERE t.caused AND o.status = 'paid'
    GROUP BY ALL
)
SELECT bucket, reported, caused, ROUND(caused / reported, 3) AS share
FROM bucketed_claims JOIN bucketed_causes USING (bucket)
ORDER BY bucket;
