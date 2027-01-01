'use strict';const assert=require('node:assert/strict');const E=require('../src/engine');const {proposal}=require('../src/bid_policy');
const p=proposal([13500,10400,9900,9200]);
assert.equal(p.budget_locked_usd,43000);assert.equal(p.suggested.length,4);
assert.equal(p.risks.liveBidsAuthorized,false);assert.equal(p.risks.sensitiveDataUploadsEnabled,false);
assert.ok(p.suggested.every(x=>x.status==='EXPERIMENT_ONLY'));
assert.ok(p.suggested.every(x=>x.dry_run_cac_ceiling_usd>=0&&x.modeled_incremental_customers>=0));
assert.throws(()=>proposal([100,100,100,100]));
console.log('PASS 4 channel bid policy estimates, no live writes, fixed budget enforcement, experimental warnings');
