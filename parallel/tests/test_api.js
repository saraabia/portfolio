'use strict';
const assert=require('node:assert/strict');
const {server}=require('../src/server');
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url=`http://127.0.0.1:${server.address().port}`;
 const post=(route,body)=>fetch(url+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 try{
  let r=await fetch(url+'/api/health'),a=await r.json();assert.equal(r.status,200);assert.equal(a.model,'synthetic');console.log('PASS local API health is clearly simulated');
  r=await fetch(url+'/');let text=await r.text();assert.equal(r.status,200);assert.ok(text.includes('What if the next dollar'));console.log('PASS serves the functioning offline studio');
  r=await post('/api/simulate',{budgets:[13500,10400,9900,9200]});a=await r.json();assert.equal(r.status,200);assert.ok(a.intervention.netContribution>a.baseline.netContribution);console.log('PASS two-policy economics respond to aggregate budgets');
  r=await post('/api/simulate',{budgets:[1,2,3,4]});assert.equal(r.status,400);console.log('PASS rejects incorrect budget totals');
  r=await post('/api/simulate',{budgets:[13500,10400,9900,9200],diagnosis:'never-accept'});assert.equal(r.status,400);console.log('PASS refuses extra PII/medical payload keys');
  r=await post('/api/geo-test',{budgets:[13500,10400,9900,9200]});a=await r.json();assert.equal(r.status,200);assert.equal(a.pairs.length,8);console.log('PASS geo trial has 8 reproducible matched pairs');
  r=await post('/api/optimize',{budgets:[11000,19500,9000,3500]});a=await r.json();assert.equal(r.status,200);assert.equal(a.budgets.reduce((s,x)=>s+x,0),43000);console.log('PASS optimizer API conserves the budget');
  console.log('ALL 7 API TESTS PASSED');
 }finally{await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
