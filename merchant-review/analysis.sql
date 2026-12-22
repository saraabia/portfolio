-- Synthetic merchant case. Amounts are stored as integer cents.
-- Equal 7-day order cohorts: Nov 2–8 and Nov 9–15, 2026.
-- Refunds are measured within 28 days of each order cohort.
WITH daily AS (
  SELECT d.*, m.merchant_name, m.category,
         CASE WHEN date < '2026-11-09' THEN 'baseline' ELSE 'current' END AS period
  FROM merchant_daily AS d
  JOIN merchants AS m USING (merchant_id)
), weekly AS (
  SELECT merchant_id, merchant_name, category, period,
         COUNT(*) AS days,
         SUM(sessions) AS sessions,
         SUM(orders) AS orders,
         SUM(gross_sales_cents) AS gross_sales_cents,
         SUM(refunded_orders_28d) AS refunded_orders_28d,
         SUM(refund_value_28d_cents) AS refund_value_28d_cents,
         SUM(stockout_sku_days) AS stockout_sku_days,
         SUM(tracked_sku_days) AS tracked_sku_days
  FROM daily
  GROUP BY merchant_id, merchant_name, category, period
), rates AS (
  SELECT *,
         1.0 * orders / NULLIF(sessions, 0) AS conversion_rate,
         1.0 * gross_sales_cents / NULLIF(orders, 0) AS aov_cents,
         1.0 * refunded_orders_28d / NULLIF(orders, 0) AS refund_order_rate_28d,
         1.0 * stockout_sku_days / NULLIF(tracked_sku_days, 0) AS stockout_share
  FROM weekly
), previous AS (
  SELECT *,
         LAG(gross_sales_cents) OVER (
           PARTITION BY merchant_id ORDER BY period
         ) AS baseline_gross_sales_cents
  FROM rates
)
SELECT *,
       gross_sales_cents - baseline_gross_sales_cents AS gross_delta_cents,
       1.0 * (gross_sales_cents - baseline_gross_sales_cents)
           / NULLIF(baseline_gross_sales_cents, 0) AS gross_change_rate,
       CASE WHEN period = 'current' THEN
         ROW_NUMBER() OVER (
           PARTITION BY period
           ORDER BY gross_sales_cents - baseline_gross_sales_cents, merchant_id
         )
       END AS review_order
FROM previous
ORDER BY merchant_id, period;
