import assert from 'node:assert/strict';
import {JOBS,DEFAULT_PROFILE} from '../data.js';
import {evaluate,authoritativeStatus,ageInDays,sortResults,exportCsv,csvCell} from '../rules.js';

let count=0;
const test=(name,fn)=>{fn();count++;console.log('PASS '+name)};
const get=id=>structuredClone(JOBS.find(j=>j.id===id));
const gate=(r,key)=>r.gates.find(g=>g.key===key);

test('Default graduate / CA sample has 2 ready, 2 confirm, 4 outside',()=>{
  const r=JOBS.map(j=>evaluate(j,DEFAULT_PROFILE));
  assert.deepEqual(['ready','confirm','blocked'].map(s=>r.filter(x=>x.decision===s).length),[2,2,4]);
});
test('Michigan undergraduate profile changes two real constraints, not skill scores',()=>{
  const p={...DEFAULT_PROFILE,level:'undergraduate',state:'MI'};
  const r=JOBS.map(j=>evaluate(j,p));
  assert.deepEqual(['ready','confirm','blocked'].map(s=>r.filter(x=>x.decision===s).length),[4,2,2]);
});
test('Employer closure overrides newer open job-board badge',()=>{
  const j=get('signal-marketing');
  assert.equal(authoritativeStatus(j.status).value,'closed');
  assert.equal(gate(evaluate(j,DEFAULT_PROFILE),'status').state,'fail');
});
test('Missing state eligibility stays unknown rather than rejected or accepted',()=>{
  const r=evaluate(get('harbor-research'),DEFAULT_PROFILE);
  assert.equal(r.decision,'confirm');assert.equal(gate(r,'location').state,'unknown');
  assert.match(gate(r,'location').question,/California/);
});
test('Stale open and stale closed statuses both require rechecking',()=>{
  const j=get('fieldwork-insights');
  assert.equal(evaluate(j,DEFAULT_PROFILE).decision,'confirm');
  j.status[0].value='closed';
  assert.equal(gate(evaluate(j,DEFAULT_PROFILE),'status').state,'unknown');
});
test('Freshness boundary is explicit: 7 days valid, 8 stale; future date unknown',()=>{
  const j=get('lumen-product');
  j.status[0].date='2026-12-15';assert.equal(evaluate(j,DEFAULT_PROFILE).decision,'ready');
  j.status[0].date='2026-12-14';assert.equal(evaluate(j,DEFAULT_PROFILE).decision,'confirm');
  j.status[0].date='2026-12-23';assert.equal(evaluate(j,DEFAULT_PROFILE).decision,'confirm');
  assert.equal(ageInDays('not-a-date'),Infinity);
});
test('Board-only open status cannot satisfy employer confirmation',()=>{
  const j=get('lumen-product');j.status[0].authority='board';
  assert.equal(gate(evaluate(j,DEFAULT_PROFILE),'status').state,'unknown');
});
test('Unknown education and hours do not become automatic exclusions',()=>{
  const j=get('lumen-product');j.levels=null;j.hours=null;
  const r=evaluate(j,DEFAULT_PROFILE);assert.equal(r.decision,'confirm');
  assert.equal(r.unknowns.length,2);assert.equal(r.failures.length,0);
});
test('An explicit conflict does not hide another unresolved requirement',()=>{
  const j=get('harbor-research');j.levels=['undergraduate'];
  const r=evaluate(j,DEFAULT_PROFILE);assert.equal(r.decision,'blocked');
  assert.equal(r.failures.length,1);assert.equal(r.unknowns.length,1);
});
test('Daily expense allowance is not converted into paid wages',()=>{
  const j=get('cedar-community'),p={...DEFAULT_PROFILE,term:'summer',hours:40,remote:false};
  assert.equal(gate(evaluate(j,p),'pay').state,'fail');
  assert.equal(evaluate(j,{...p,paid:false}).decision,'ready');
});
test('Changing hours can create a conflict without changing other gates',()=>{
  const r=evaluate(get('lumen-product'),{...DEFAULT_PROFILE,hours:15});
  assert.equal(r.failures.length,1);assert.equal(r.failures[0].key,'hours');
});
test('Decision sort is stable by evidence date and does not mutate original results',()=>{
  const r=JOBS.map(j=>evaluate(j,DEFAULT_PROFILE));const first=r[0];
  const sorted=sortResults(r);assert.equal(sorted[0].decision,'ready');assert.equal(sorted.at(-1).decision,'blocked');
  assert.equal(r[0],first);assert.notEqual(r,sorted);
});
test('CSV labels illustrative data, keeps unknown questions and quotes fields safely',()=>{
  const r=evaluate(get('harbor-research'),DEFAULT_PROFILE),csv=exportCsv([r],DEFAULT_PROFILE);
  assert.match(csv,/Illustrative demo only/);assert.match(csv,/Can this role be performed from California/);
  assert.equal(csvCell('a,"b"'),'"a,""b"""');
  assert.equal(csvCell('=HYPERLINK("example")'),'"\'=HYPERLINK(""example"")"');
});
console.log(`\n${count} tests passed.`);
