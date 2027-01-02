-- The report the bid desk reads: one row per keyword or ad set.
-- "reported" is what the platform claims, "credited" is what survives de-duplication.
CREATE OR REPLACE VIEW unit_report AS
WITH spend AS (
    SELECT platform, campaign, ad_group, unit, match_type,
           COUNT(*)                AS clicks,
           ROUND(SUM(cost_usd), 2) AS cost_usd
    FROM ad_clicks
    GROUP BY ALL
),
reported AS (
    SELECT platform, campaign, unit, COUNT(*) AS reported_members
    FROM platform_conversions
    GROUP BY ALL
),
credited AS (
    SELECT platform, campaign, unit, COUNT(*) AS credited_members
    FROM order_credit
    WHERE click_id IS NOT NULL
    GROUP BY ALL
)
SELECT s.*,
       COALESCE(r.reported_members, 0) AS reported_members,
       COALESCE(c.credited_members, 0) AS credited_members
FROM spend s
LEFT JOIN reported r USING (platform, campaign, unit)
LEFT JOIN credited c USING (platform, campaign, unit)
ORDER BY s.platform, s.cost_usd DESC;
