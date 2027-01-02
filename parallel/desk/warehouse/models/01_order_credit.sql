-- One paid order gets credit from one click: the last paid click in the 30 days before it.
-- QUALIFY keeps exactly one row per order, so no order can be counted twice.
CREATE OR REPLACE VIEW order_credit AS
SELECT
    o.order_id,
    o.ordered_at,
    o.state_group,
    o.price_usd,
    c.click_id,
    c.platform,
    c.campaign,
    c.ad_group,
    c.unit,
    c.match_type
FROM orders o
LEFT JOIN ad_clicks c
       ON c.visitor_id = o.visitor_id
      AND c.clicked_at <= o.ordered_at
      AND c.clicked_at >  o.ordered_at - INTERVAL 30 DAY
WHERE o.status = 'paid'
QUALIFY ROW_NUMBER() OVER (PARTITION BY o.order_id ORDER BY c.clicked_at DESC NULLS LAST) = 1;
