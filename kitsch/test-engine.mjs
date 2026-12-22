import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseCSV,rate,eligibility,rankPosts,exportCSV,csvCell} from './engine.mjs';
const posts=parseCSV(readFileSync(new URL('./demo.csv',import.meta.url),'utf8'));
const cases=[];
function test(name,fn){fn();cases.push(name);}
test('Explicit zero remains a valid zero rate',()=>assert.equal(rate({views:1000,saves:0},'saves'),0));
test('Missing action count is not silently converted to zero',()=>assert.equal(rate({views:1000,saves:null},'saves'),null));
test('Zero and missing views never divide',()=>{assert.equal(rate({views:0,saves:3},'saves'),null);assert.equal(rate({views:null,saves:3},'saves'),null);});
test('Correct actions per thousand calculation',()=>assert.equal(rate({views:18000,saves:324},'saves'),18));
test('Highest low-view rate is excluded from ranking',()=>{const ranked=rankPosts(posts,'TikTok','saves',5000);assert.equal(ranked.length,3);assert.equal(ranked[0].title,'First wrap clearly');assert.ok(!ranked.some(p=>p.title==='Quick reveal'));});
test('Ranking never mixes platforms',()=>assert.ok(rankPosts(posts,'Instagram','shares',5000).every(p=>p.platform==='Instagram')));
test('Changing objective changes the leading post',()=>assert.equal(rankPosts(posts,'TikTok','shares',5000)[0].title,'Overnight setup'));
test('Minimum boundary is inclusive',()=>assert.equal(eligibility({views:5000,saves:5},'saves',5000),'Eligible'));
test('Quoted commas and escaped quotes parse',()=>{const p=parseCSV('title,platform,views,saves,shares,comments\n"A, ""good"" post",TikTok,10,0,,1');assert.equal(p[0].title,'A, "good" post');assert.equal(p[0].saves,0);assert.equal(p[0].shares,null);});
test('Malformed or negative counts are rejected',()=>{assert.throws(()=>parseCSV('title,platform,views,saves,shares,comments\nA,TikTok,-1,0,0,0'));assert.throws(()=>parseCSV('title,platform,views,saves,shares,comments\n"A,TikTok,1,0,0,0'));});
test('Export keeps missing values empty and labels eligibility',()=>{const out=exportCSV(posts,'saves',5000);assert.match(out,/Texture diary,TikTok,Diary,9200,,46,28,saves,,Metric missing/);});
test('Spreadsheet formula-like text is neutralized in CSV export',()=>{assert.equal(csvCell('=HYPERLINK("x")'),'"\'=HYPERLINK(""x"")"');assert.equal(csvCell(0),'0');});
console.log(JSON.stringify({passed:cases.length,tests:cases},null,2));
