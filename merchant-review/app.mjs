import {compare,merchantComparisons} from './engine.mjs';
const data=window.MERCHANT_REVIEW_DATA;
const $=id=>document.getElementById(id);
const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const n=new Intl.NumberFormat('en-US');
const money=v=>usd.format(v);
const signed=v=>(v>0?'+':'')+money(v);
const pct=v=>v===null?'N/A':(v*100).toFixed(1)+'%';
const change=v=>v===null?'No sales baseline':(v>0?'+':'')+(v*100).toFixed(1)+'%';
const pp=(a,b)=>(a-b>=0?'+':'')+((a-b)*100).toFixed(2)+' pp';
const tone=v=>v>0?'positive':v<0?'negative':'neutral';
const focus={M01:'Conversion + inventory',M02:'Traffic decline',M03:'Basket value',M04:'Validate growth',M05:'Refund exposure',M06:'Build a baseline'};
const merchantOptions=()=>{
  const cat=$('category').value;
  $('merchant').innerHTML='<option value="all">All merchants</option>'+data.merchants.filter(m=>cat==='all'||m.category===cat).map(m=>`<option value="${m.id}">${m.name}</option>`).join('');
};
function selected(){
  const cat=$('category').value, id=$('merchant').value;
  return merchantComparisons(data,cat).filter(m=>id==='all'||m.id===id);
}
function memo(m,list){
  let title,observed,check,next,owner;
  if(!m){
    const declining=list.filter(r=>r.delta<0);
    const loss=declining.reduce((s,r)=>s-r.delta,0);
    title='Start below the total.';
    observed=declining.length?`${declining.length} ${declining.length === 1 ? 'merchant' : 'merchants'} declined by a combined ${money(loss)} in gross merchandise value. The first review is ${declining[0].name}; examine the drivers before choosing an intervention.`:'No merchant in this view declined in gross merchandise value. Check whether the gains are repeatable and whether refunds change the picture.';
    check='Category totals can hide different merchant stories. Review traffic, conversion and basket value separately, then inspect SKU availability and the 28-day refund cohorts.';
    next='Choose a merchant above. Write down the metric, the evidence still needed, an owner and a decision rule before changing inventory, creative or promotion.';
    owner='Category manager + analytics';
  }else{
    const {before:b,after:a}=m;
    const cases={
      M01:{title:'Investigate the conversion break.',observed:`GMV changed ${signed(m.delta)}. Sessions increased ${change((a.sessions-b.sessions)/b.sessions)}, but conversion moved from ${pct(b.conversion)} to ${pct(a.conversion)}. Stockout exposure rose from ${pct(b.stockoutShare)} to ${pct(a.stockoutShare)}.`,check:'Availability is a hypothesis, not an explanation yet. Split conversion by SKU, traffic source and in-stock status. Check for changes in audience quality, pricing or listing content.',next:'Within two working days, reconcile SKU availability with order/session logs. If the decline concentrates on unavailable SKUs, agree an inventory or promotion adjustment and monitor conversion in a comparable follow-up week.',owner:'Category manager + merchant operations'},
      M02:{title:'Find the missing traffic.',observed:`Sessions fell ${pct((b.sessions-a.sessions)/b.sessions)}. Conversion stayed at ${pct(a.conversion)}, while basket value rose from ${money(b.aov)} to ${money(a.aov)}. GMV changed ${signed(m.delta)}.`,check:'Break traffic down by creator, placement and paid/organic source. The sample does not contain spend or exposure data, so it cannot identify why reach changed.',next:'Ask the channel owners for source-level traffic and campaign calendars. Identify whether one source explains the decline; test one agreed distribution change and compare matched observation windows.',owner:'Category manager + creator/channel operations'},
      M03:{title:'Explain the smaller basket.',observed:`Sessions grew ${change((a.sessions-b.sessions)/b.sessions)} and conversion stayed at ${pct(a.conversion)}. Basket value fell from ${money(b.aov)} to ${money(a.aov)}, leaving GMV ${money(-m.delta)} lower.`,check:'Separate price/discount effects from units per order and SKU mix. A lower basket can reflect a deliberate acquisition strategy; margin and repeat purchase are missing from this sample.',next:'Request an order-line bridge by SKU, units and discount. Compare contribution margin before proposing a bundle or promotion change; define the margin and conversion guardrails first.',owner:'Category manager + finance/merchandising'},
      M04:{title:'Validate the growth before scaling.',observed:`GMV increased ${money(m.delta)} as sessions rose ${change((a.sessions-b.sessions)/b.sessions)} and conversion improved ${pp(a.conversion,b.conversion)}. Basket value remained ${money(a.aov)}.`,check:'Confirm that traffic sources, paid support and product mix are comparable. The accounting bridge does not prove that a creative, creator or offer caused the gain.',next:'Review the source and SKU mix, then repeat the strongest comparable segment for another week. Set inventory and refund guardrails before increasing support.',owner:'Category manager + growth operations'},
      M05:{title:'Growth needs a refund check.',observed:`Gross GMV rose ${money(m.delta)}, but the 28-day refunded-order rate rose from ${pct(b.refundRate)} to ${pct(a.refundRate)}. Refund-adjusted merchandise value changed ${signed(a.refundAdjusted-b.refundAdjusted)}.`,check:'Inspect refund reasons and concentration by SKU, creator and fulfillment batch. The equal 28-day window makes cohorts comparable; it does not explain the increase.',next:'Have merchant operations reconcile refund records and identify the dominant reasons. Agree a focused listing, product or fulfillment check before committing to another promotion.',owner:'Merchant operations + customer experience'},
      M06:{title:'Build a usable baseline.',observed:`The baseline had ${n.format(b.sessions)} sessions and no orders. The current week recorded ${n.format(a.orders)} orders and ${money(a.gmv)} GMV. Percentage GMV growth and the basket-value bridge are unavailable.`,check:'Check whether launch timing, availability or traffic quality changed. A first selling week is insufficient evidence for a stable conversion or refund benchmark.',next:'Collect another matched week with SKU and traffic-source detail. Establish conversion, basket-value and refund guardrails before comparing this merchant with mature sellers.',owner:'Category manager + merchant onboarding'}
    };
    ({title,observed,check,next,owner}=cases[m.id]);
  }
  $('memo-title').textContent=title;
  $('memo-body').innerHTML=`<div class="memo-section"><h3>What changed</h3><p>${observed}</p></div><div class="memo-section"><h3>What to check</h3><p>${check}</p></div><div class="memo-section"><h3>Next action</h3><p>${next}</p></div><div class="owner"><span>Proposed owner</span><span>${owner}</span></div>`;
}
function render(){
  const list=selected(),ids=new Set(list.map(m=>m.id)),c=compare(data.weekly.filter(r=>ids.has(r.merchant_id))),b=c.before,a=c.after;
  const label=$('merchant').value==='all'?($('category').value==='all'?'All six merchants':$('category').value+' merchants'):list[0].name;
  $('kpis').innerHTML=[
    ['Current GMV',money(a.gmv),`${signed(c.delta)} · ${c.change===null?'No prior sales for percentage comparison':change(c.change)+' vs baseline'}`,tone(c.delta)],
    ['Placed orders',n.format(a.orders),`${n.format(b.orders)} in the baseline`, ''],
    ['Weighted conversion',pct(a.conversion),`${pct(b.conversion)} baseline · ${pp(a.conversion,b.conversion)}`,''],
    ['28-day refund rate',pct(a.refundRate),`${pct(b.refundRate)} baseline · same order cohorts`,'']
  ].map(([name,value,note,cls])=>`<div class="kpi"><div class="kpi-label">${name}</div><div class="kpi-value ${cls}">${value}</div><div class="kpi-note">${note}</div></div>`).join('');
  $('merchant-rows').innerHTML=list.map(m=>`<tr class="${$('merchant').value===m.id?'active-row':''}"><td><div class="merchant-name">${m.name}</div><div class="merchant-sub">${m.category} · fictional merchant</div></td><td>${money(m.after.gmv)}</td><td class="${tone(m.delta)}">${signed(m.delta)}<div class="cell-sub">${change(m.change)}</div></td><td>${pct(m.after.conversion)}<div class="cell-sub">${pct(m.before.conversion)} baseline</div></td><td><span class="tag ${m.delta<0||m.id==='M05'?'alert':''}">${focus[m.id]}</span></td><td><button class="inspect" data-merchant="${m.id}">Inspect ↗</button></td></tr>`).join('');
  $('bridge-scope').textContent=label+' · gross merchandise value';
  if(c.bridge){
    const max=Math.max(...c.bridge.map(v=>Math.abs(v.value)),1);
    $('bridge').innerHTML=`<div class="bridge-row"><span>Baseline GMV</span><span></span><span class="bridge-value">${money(b.gmv)}</span></div>`+c.bridge.map(v=>`<div class="bridge-row"><span>${v.name}</span><div class="bridge-track"><div class="bridge-bar ${v.value<0?'negative':''}" style="width:${Math.abs(v.value)/max*100}%"></div></div><span class="bridge-value ${tone(v.value)}">${signed(v.value)}</span></div>`).join('')+`<div class="bridge-row total"><span>Current GMV</span><span></span><span class="bridge-value">${money(a.gmv)}</span></div>`;
  }else $('bridge').innerHTML='<p class="bridge-unavailable">No comparable basket-value baseline. A week with zero orders has no observed average order value, so a three-factor bridge would imply information we do not have.</p>';
  memo($('merchant').value==='all'?null:list[0],list);
  document.querySelectorAll('[data-merchant]').forEach(button=>button.addEventListener('click',()=>{$('merchant').value=button.dataset.merchant;render();$('bridge-scope').scrollIntoView({behavior:'smooth',block:'center'});}));
}
$('category').addEventListener('change',()=>{merchantOptions();render();});
$('merchant').addEventListener('change',render);
$('reset').addEventListener('click',()=>{$('category').value='all';merchantOptions();render();});
$('export').addEventListener('click',()=>{
  const rows=[['fictional_merchant','category','baseline_gmv_usd','current_gmv_usd','gmv_delta_usd','gmv_change_rate','current_sessions','current_orders','current_conversion','current_aov_usd','refund_order_rate_28d','stockout_sku_day_share','review_focus'],...selected().map(m=>[m.name,m.category,m.before.gmv,m.after.gmv,m.delta,m.change??'',m.after.sessions,m.after.orders,m.after.conversion??'',m.after.aov??'',m.after.refundRate??'',m.after.stockoutShare??'',focus[m.id]])];
  const csv=rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download='fictional-merchant-review.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
merchantOptions();render();
