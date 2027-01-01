/* Conservative dry-run bid & budget suggestions on synthetic model economics.
   Not an Ads API request; no ability to spend money. Role-specific decision logic. */
'use strict';
const E=require('./engine');
const FMT=n=>Math.round(n*100)/100;
function proposal(budgets=E.DEFAULT_BUDGETS,{capacity=820,riskReserve=.35,changeCap=.12}={}){
  if(!Array.isArray(budgets)||budgets.length!==4||Math.abs(budgets.reduce((a,b)=>a+b,0)-E.TOTAL)>.01)throw Error('fixed budget integrity');
  const control=E.simulate(E.DEFAULT_BUDGETS,{capacity});const result=E.simulate(budgets,{capacity});
  const risks={simulationOnly:true,realGeoHoldoutAvailable:false,liveBidsAuthorized:false,sensitiveDataUploadsEnabled:false};
  const suggested=E.CHANNELS.map((c,j)=>{
    const causal=result.channelLift[j],avgValue=causal>0?result.channelContribution[j]/causal:0;
    const currentIncrementalCAC=causal>0?budgets[j]/causal:0;
    const hypotheticalAllowableCAC=Math.max(0,avgValue*(1-riskReserve));
    const margin=hypotheticalAllowableCAC-currentIncrementalCAC;
    const nextBudget=causal>0&&margin>0?Math.min(budgets[j]*(1+changeCap),budgets[j]+900):Math.max(budgets[j]*(1-changeCap),budgets[j]-900);
    return {channel:c.name,observed:false,budget_usd:FMT(budgets[j]),modeled_incremental_customers:FMT(causal),modeled_contribution_per_customer_usd:FMT(avgValue),modeled_incremental_cac_usd:FMT(currentIncrementalCAC),dry_run_cac_ceiling_usd:FMT(hypotheticalAllowableCAC),suggested_bounded_budget_usd:FMT(nextBudget),status:'EXPERIMENT_ONLY',reason:'No independently verified per-channel incrementality or ad account consent; simulation-only economic ceiling.'};
  });
  return {source:'PARALLEL synthetic model v1',budget_locked_usd:E.TOTAL,modeled_net_change_usd:FMT(result.netContribution-control.netContribution),risks,suggested,disclaimer:'This is a sensitivity-based decision illustration. No live bid recommendations can be validated without observed conversion rates, incrementality experiments and finance costs.'};
}
module.exports={proposal};
if(require.main===module){const fs=require('node:fs'),path=require('node:path');let out=proposal([13500,10400,9900,9200]);let dir=path.join(__dirname,'../outputs');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'bid_policy_DRY_RUN.json'),JSON.stringify(out,null,2));console.log('Wrote synthetic, experiment-only policy audit');}
