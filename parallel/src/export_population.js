/* Export the *same* 24,000 fictional population records used by the 3D world.
   No real people, personal identifiers, or health fields. */
'use strict';
const fs=require('node:fs'),path=require('node:path');const E=require('./engine');
const out=path.join(__dirname,'../outputs/synthetic_population.json');
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out,JSON.stringify({description:'GENERATED FICTIONAL RESEARCH POPULATION. NOT SUPERPOWER DATA',seed:'parallel-v1',persons:E.people.map((p,i)=>{
  let survival=1;E.CHANNELS.forEach((c,j)=>{
    const exposure=Math.max(0,Math.min(.95,c.reach*(1-Math.exp(-E.DEFAULT_BUDGETS[j]/c.tau))*c.intent[p.type]));
    survival*=1-exposure*c.lift[p.type];
  });
  return {pseudo_id:i,type:p.type,premium:p.premium,organic:p.organic,geo:p.geo,purchase_probability_base:p.organic+(1-p.organic)*(1-survival)};
})}));
console.log(`Exported ${E.people.length} fictional economic profiles to ${out}`);
