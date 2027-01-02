-- Four answers to "how many members did ads bring in?", from most generous to strictest.
CREATE OR REPLACE VIEW reconciliation AS
WITH claims AS (
    SELECT platform, COUNT(*) AS n FROM platform_conversions GROUP BY platform
)
SELECT
    (SELECT n FROM claims WHERE platform = 'google')                          AS google_says,
    (SELECT n FROM claims WHERE platform = 'meta')                            AS meta_says,
    (SELECT SUM(n) FROM claims)                                               AS platforms_total,
    (SELECT COUNT(*) FROM order_credit WHERE click_id IS NOT NULL)            AS paid_orders_after_a_click,
    (SELECT COUNT(*) FROM orders WHERE status = 'paid')                       AS paid_orders_all,
    (SELECT COUNT(*) FROM orders o JOIN simulation_truth t USING (visitor_id)
      WHERE t.caused AND o.status = 'paid')                                   AS caused_by_ads,
    (SELECT ROUND(SUM(cost_usd), 2) FROM ad_clicks)                           AS spend_usd;
