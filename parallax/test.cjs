// Run with Node 18 or newer: node test.cjs && node scout/test.cjs
const assert=require('node:assert/strict'),fs=require('fs'),{CATALOG,TWELVE,COUNTRIES}=require('./data.js');
const has=(l,f=()=>1)=>CATALOG.filter(g=>g[2].split(' ').includes(l)&&f(g)).length;
assert.equal(CATALOG.length,284);assert.equal(new Set(CATALOG.map(g=>g[1])).size,284);
assert.equal(CATALOG.filter(g=>g[3]).length,150);
assert.equal(has('AR'),133);assert.equal(has('AR',g=>g[3]),26);assert.equal(has('AR',g=>!g[3]),107);assert.equal(has('FR'),240);
assert.equal(TWELVE.length,12);
assert.equal(TWELVE.reduce((n,t)=>n+t.s.length-t.a.length,0),182);
for(const t of TWELVE){assert.ok(t.a.every(l=>t.s.includes(l)),t.n);assert.equal(new Set(t.s).size,t.s.length)}
const row=n=>TWELVE.find(t=>t.n===n);
assert.deepEqual([row('Lost in Play').s.length,row('Lost in Play').a.length],[27,1]);
assert.equal(row('Return to Monkey Island').a.includes('EN'),false);
assert.ok(COUNTRIES.length>100&&COUNTRIES.every(c=>c[1].length));
assert.equal(fs.readFileSync(__dirname+'/twelve-games.csv','utf8').trim().split('\n').length,13);
const words=fs.readFileSync(__dirname+'/words.js','utf8');for(const t of TWELVE)for(const l of t.s)assert.ok(words.includes(`"${l}":[`),l);
console.log('Passed: 284 games, 12 pairs, 182 missing languages, '+COUNTRIES.length+' countries.');
