/* Recreate the example CSV and geo study without running a browser. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),E=require('./engine.js');
const out=path.resolve(__dirname,'../outputs');fs.mkdirSync(out,{recursive:true});
const baseline=E.simulate(E.DEFAULT_BUDGETS),proposed=E.simulate([13500,10400,9900,9200]);
const opt=E.optimize();const geo=E.geoHoldout(baseline,proposed);
const result={generated:'deterministic simulator - no timestamp dependency',assumption:'entirely synthetic, not Superpower internal data',population:E.N,monthly_spend:E.TOTAL,
 base_budgets:E.DEFAULT_BUDGETS,optimized_budgets:opt.budgets,
 baseline:{purchases:baseline.purchases,incremental:baseline.incremental,netContribution:baseline.netContribution,attributed:baseline.attributed,drawn:baseline.drawn,capacityUtil:baseline.capacityUtil},
 proposed:{purchases:proposed.purchases,incremental:proposed.incremental,netContribution:proposed.netContribution,attributed:proposed.attributed,drawn:proposed.drawn,capacityUtil:proposed.capacityUtil},
 geoHoldout:{estimate:geo.estimate,ci95:geo.ci95,simulatedTruth:geo.simulatedTruth,intervalExcludesZero:geo.intervalExcludesZero,reliability:E.geoReliability(baseline,proposed)},
 nextMemberCost:{baseline:E.marginals(E.DEFAULT_BUDGETS),proposed:E.marginals([13500,10400,9900,9200])}};
fs.writeFileSync(path.join(out,'model_audit.json'),JSON.stringify(result,null,2));
fs.writeFileSync(path.join(out,'decision_audit.csv'),E.csv(baseline,proposed));
fs.writeFileSync(path.join(out,'geo_pair_study.csv'),['pair,control_geo,treatment_geo,did_effect,control_post,treatment_post',...geo.pairs.map(p=>[p.pair,p.control_geo,p.treatment_geo,p.estimate,p.control_post,p.treatment_post].map(x=>typeof x==='number'?x.toFixed(6):x).join(','))].join('\n'));
fs.writeFileSync(path.join(out,'channel_marginals.csv'),[
 'scenario,month,channel_id,channel_name,spend_usd,platform_attributed,incremental_members,incremental_contribution_usd',
 ...[['control',baseline],['intervention',proposed]].flatMap(([scenario,r])=>E.CHANNELS.map((c,j)=>[
   scenario,'2026-12',c.id,'"'+c.name+'"',r.budgets[j].toFixed(2),r.attributedChannel[j].toFixed(6),r.channelLift[j].toFixed(6),r.channelContribution[j].toFixed(6)
 ].join(',')))].join('\n'));
console.log(`Model reproducibility artifact created. Optimizer traversed ${opt.trajectory.length} states; simulated improvement $${Math.round(proposed.netContribution-baseline.netContribution)}.`);
