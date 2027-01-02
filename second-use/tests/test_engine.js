const assert=require('node:assert/strict');const E=require('../src/engine.js');const stories=require('../data/stories.json');
let n=0;function test(name,fn){fn();n++;console.log('PASS',name)}
test('deterministic simulation',()=>assert.deepEqual(E.simulate(3,3,3),E.simulate(3,3,3)));
test('population conservation',()=>{const r=E.simulate(1,5,2);assert(r.habits<=r.returns&&r.returns<=r.trials&&r.trials<=r.n)});
test('workflow fit increases returns',()=>assert(E.simulate(3,5,3,1200).returns>E.simulate(3,1,3,1200).returns));
test('practice increases habits',()=>assert(E.simulate(3,3,5,1200).habits>E.simulate(3,3,1,1200).habits));
test('clamping',()=>assert.equal(E.simulate(100,100,100,4).n,10));
test('12 scheduled posts',()=>assert.equal(E.calendar(stories).length,12));
test('weekday schedule',()=>assert.equal(E.calendar(stories)[0].date,'2027-01-04'));
test('source required in every story',()=>stories.forEach(s=>assert(s.source)));
test('linkedin posts available',()=>stories.forEach(s=>assert(E.postsFor(s,'linkedin').length>250)));
test('srt numbering',()=>assert(E.srt(stories[0].shorts).includes('00:00:20,000 --> 00:00:25,000')));
test('unsourced recap blocked',()=>assert.equal(E.recap('Event','Notes','').ok,false));
test('source-backed recap produced',()=>assert(E.recap('Event','A\nB','https://example.org').text.includes('verify every observation')));
test('unsupported number triggers review',()=>assert(!E.checkDraft(stories[0].linkedin+' Results improved 99%.',stories[0]).ok));
test('absolute wording flagged',()=>assert(!E.checkDraft(stories[0].linkedin+' This guarantees results.',stories[0]).ok));
test('posts are multi-format',()=>assert(E.postsFor(stories[2],'carousel').includes('1.')));
console.log(`${n} tests passed`);
