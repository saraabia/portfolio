/* Dry-run budget moves on the synthetic model. Cannot reach an ad account.
   Moves money from the channel whose next dollar earns least to the one whose next dollar earns most,
   and always spends exactly the monthly budget. Keyword and ad set bids live in ../desk. */
'use strict';
const E=require('./engine');
const round=n=>Math.round(n*100)/100;
function proposal(budgets=E.DEFAULT_BUDGETS,{capacity=820,changeCap=.12,step=100}={}){
  if(!Array.isArray(budgets)||budgets.length!==4||Math.abs(budgets.reduce((a,b)=>a+b,0)-E.TOTAL)>.01)throw Error('fixed budget integrity');
  const now=E.simulate(budgets,{capacity}),start=E.marginals(budgets,{capacity});
  const next=budgets.slice();
  for(let guard=0;guard<400;guard++){
    const m=E.marginals(next,{capacity});
    const canGive=j=>next[j]-step>=budgets[j]*(1-changeCap)-1e-9,canTake=j=>next[j]+step<=budgets[j]*(1+changeCap)+1e-9;
    let from=-1,to=-1;
    for(let j=0;j<4;j++){if(canGive(j)&&(from<0||m[j].returnPerDollar<m[from].returnPerDollar))from=j;if(canTake(j)&&(to<0||m[j].returnPerDollar>m[to].returnPerDollar))to=j;}
    if(from<0||to<0||from===to)break;
    const trial=next.slice();trial[from]-=step;trial[to]+=step;
    const before=E.simulate(next,{capacity}),after=E.simulate(trial,{capacity});
    if(after.netContribution<=before.netContribution+.5||after.capacityUtil>1)break;
    next[from]-=step;next[to]+=step;
  }
  const end=E.simulate(next,{capacity});
  return {source:'PARALLEL synthetic model v2',budget_locked_usd:E.TOTAL,proposed_total_usd:round(next.reduce((a,b)=>a+b,0)),
    modeled_net_change_usd:round(end.netContribution-now.netContribution),
    risks:{simulationOnly:true,realGeoHoldoutAvailable:false,liveBidsAuthorized:false,sensitiveDataUploadsEnabled:false},
    suggested:E.CHANNELS.map((c,j)=>({channel:c.name,budget_usd:round(budgets[j]),next_budget_usd:round(next[j]),average_cac_usd:round(start[j].averageCAC),next_member_cac_usd:round(start[j].nextCAC),return_on_next_dollar:round(start[j].returnPerDollar),status:'EXPERIMENT_ONLY'})),
    disclaimer:'Invented response curves. Use measured lift before moving real money.'};
}
module.exports={proposal};
if(require.main===module){const fs=require('node:fs'),path=require('node:path'),dir=path.join(__dirname,'../outputs');fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'bid_policy_DRY_RUN.json'),JSON.stringify(proposal(),null,2));console.log('Wrote dry-run budget moves');}
