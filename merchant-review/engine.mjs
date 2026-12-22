const totals = rows => rows.reduce((a,r) => {
  for (const key of ['sessions','orders','gross_sales_cents','refunded_orders_28d','refund_value_28d_cents','stockout_sku_days','tracked_sku_days']) a[key] += r[key];
  return a;
}, {sessions:0,orders:0,gross_sales_cents:0,refunded_orders_28d:0,refund_value_28d_cents:0,stockout_sku_days:0,tracked_sku_days:0});
export const ratio = (n,d) => d > 0 ? n/d : null;
export function periodMetrics(rows) {
  const t = totals(rows);
  return {...t, gmv:t.gross_sales_cents/100, conversion:ratio(t.orders,t.sessions),
    aov:ratio(t.gross_sales_cents/100,t.orders), refundRate:ratio(t.refunded_orders_28d,t.orders),
    stockoutShare:ratio(t.stockout_sku_days,t.tracked_sku_days),
    refundAdjusted:(t.gross_sales_cents-t.refund_value_28d_cents)/100};
}
export function compare(rows) {
  const before = periodMetrics(rows.filter(r=>r.period==='baseline'));
  const after = periodMetrics(rows.filter(r=>r.period==='current'));
  const delta = after.gmv-before.gmv;
  let bridge = null;
  if(before.sessions>0 && after.sessions>0 && before.orders>0 && after.orders>0) {
    bridge = [
      {name:'Traffic',value:(after.sessions-before.sessions)*before.conversion*before.aov},
      {name:'Conversion',value:after.sessions*(after.conversion-before.conversion)*before.aov},
      {name:'Basket value',value:after.sessions*after.conversion*(after.aov-before.aov)}
    ];
  }
  return {before,after,delta,change:ratio(delta,before.gmv),bridge};
}
export function merchantComparisons(data, category='all') {
  return data.merchants.filter(m=>category==='all'||m.category===category).map(m=>({
    ...m,...compare(data.weekly.filter(r=>r.merchant_id===m.id))
  })).sort((a,b)=>a.delta-b.delta||a.id.localeCompare(b.id));
}
