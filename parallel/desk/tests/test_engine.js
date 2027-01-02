'use strict';
// Run: node desk/tests/test_engine.js
const assert = require('node:assert/strict'), D = require('../src/engine.js'), S = require('../outputs/sample.json');
const base = { price: 199, renewalPrice: 199, refund: 0, cardPct: .029, cardFixed: .3, labs: 77, care: 17, r1: .631, r2: .742, discount: .1, keep: .35 };

assert.equal(D.memberWorth(base, 1).toFixed(2), '98.93');
assert.ok(D.memberWorth(base, 3) > D.memberWorth(base, 2) && D.memberWorth(base, 2) > D.memberWorth(base, 1));
assert.equal(D.mostToPay({ ...base, labs: 400 }, 1), 0);
console.log('PASS member value adds up by hand and never goes below zero');

const share = () => .8, rows = D.decide(S.google, 64.3, share);
for (const r of rows) {
  assert.ok(r.low <= r.mid * 1.02 && r.mid <= r.high * 1.02);
  assert.ok(r.next >= Math.floor(r.cpc * 80) / 100 - .01 && r.next <= r.cpc * 1.2 + .01);
  if (r.verdict === 'unclear') assert.equal(r.next, Math.round(r.cpc * 100) / 100);
}
assert.ok(rows.filter(r => r.pause).every(r => r.verdict === 'above' && r.canPay < r.cpc / 2) && rows.some(r => r.pause));
console.log('PASS no bid moves more than 20%, and thin data never moves a bid');

const brand = D.decide(S.google, 64.3, r => r.campaign === 'Brand' ? .16 : .8).filter(r => r.campaign === 'Brand');
assert.ok(brand.every(r => r.next <= Math.round(r.cpc * 100) / 100 + 1e-9));
console.log('PASS cheap brand members do not push brand bids up');

const ui = 'Search keyword report\n"October 1, 2026 - December 29, 2026"\nKeyword status,Keyword,Match type,Campaign,Ad group,Currency code,Clicks,Impr.,Cost,Conversions\nEnabled,"[full body, blood test]",Exact match,Tests,Body,USD,"1,204",9000,"3,371.20",41.50\nEnabled,"""quoted phrase""",Phrase match,Tests,Body,USD,90,400,120.00,0\nTotal: Account,--,--,--,--,USD,"1,294",9400,"3,491.20",41.50\n';
let got = D.readReport(ui);
assert.equal(got.platform, 'google'); assert.equal(got.rows.length, 2);
assert.deepEqual([got.rows[0].name, got.rows[0].match, got.rows[0].clicks, got.rows[0].cost, got.rows[0].members], ['full body, blood test', 'Exact', 1204, 3371.2, 41.5]);
assert.equal(got.rows[1].name, 'quoted phrase');
got = D.readReport(ui.replace(/"([^"]*)"/g, (m, x) => x.replace(/,/g, '')).replace(/,/g, '\t'));
assert.equal(got.rows[0].clicks, 1204);
got = D.readReport('Campaign name,Ad set name,Ad set budget,Results,Amount spent (USD),Link clicks\nProspecting,"Broad, 25+",150,40,2100.5,1800\n');
assert.equal(got.platform, 'meta'); assert.equal(got.rows[0].budget, 150);
assert.throws(() => D.readReport('a,b\n1,2'), /missing-columns/);
console.log('PASS reads Google Ads and Meta exports, including title lines, totals, tabs and commas in numbers');

const file = D.bidFile(rows, 'google');
assert.ok(file.text.startsWith('Campaign,Ad group,Keyword,Criterion type,Max CPC,Status\r\n'));
assert.equal(file.text.trim().split('\r\n').length - 1, file.count);
assert.ok(D.bidFile([{ ...rows[0], name: '=cmd()' }], 'google').text.includes("'=cmd()"));
console.log('PASS change file has one line per changed bid and cannot carry a spreadsheet formula');

const few = D.planTest({ membersPerWeek: 250, pairs: 8, weeks: 4, lift: .1 }), many = D.planTest({ membersPerWeek: 250, pairs: 8, weeks: 12, lift: .1 });
assert.ok(many.chance > few.chance && many.smallest < few.smallest);
console.log('PASS longer market tests see smaller changes');
