'use strict';const assert=require('node:assert/strict');const E=require('../src/engine');const {proposal}=require('../src/bid_policy');
for(const start of [E.DEFAULT_BUDGETS,[13500,10400,9900,9200],[4800,23600,8800,5800]]){
  const p=proposal(start);
  assert.equal(p.proposed_total_usd,43000);assert.equal(p.suggested.length,4);assert.ok(p.modeled_net_change_usd>=0);
  p.suggested.forEach((x,j)=>assert.ok(Math.abs(x.next_budget_usd/start[j]-1)<=.12+1e-9));
  assert.equal(p.risks.liveBidsAuthorized,false);assert.ok(p.suggested.every(x=>x.status==='EXPERIMENT_ONLY'));
}
assert.throws(()=>proposal([100,100,100,100]));
console.log('PASS budget moves spend exactly $43,000, stay within 12% per channel and never lower modeled contribution');
const m=E.marginals(E.DEFAULT_BUDGETS);assert.ok(m.every(x=>x.nextCAC>x.averageCAC));
console.log('PASS the next member always costs more than the average one when returns diminish');
const r=E.geoReliability(E.simulate(E.DEFAULT_BUDGETS),E.simulate([13500,10400,9900,9200]));
assert.ok(r.chance<.25&&r.sizeWhenFound>r.truth*1.5);
console.log(`PASS eight-pair geo test finds the effect ${Math.round(r.chance*100)}% of the time and overstates it ${(r.sizeWhenFound/r.truth).toFixed(1)}x`);
