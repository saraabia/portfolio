const assert=require('node:assert/strict'),E=require('../src/engine.js'),items=require('../data/menu.json');let passed=0;
function test(name,fn){fn();passed++;console.log('PASS',name);}
test('nine major US allergens',()=>assert.equal(E.ALLERGENS.length,9));
test('declared sesame never marked clear',()=>assert.equal(E.status(items[0],'sesame').code,'contains'));
test('declared wheat flagged',()=>assert.equal(E.status(items[0],'wheat').code,'contains'));
test('unreviewed dish stays unknown',()=>assert.equal(E.status(items[3],'milk').code,'unknown'));
test('incomplete review blocked',()=>assert.throws(()=>E.reviewDish(items[3],'milk','short',true,true)));
test('two reviews required',()=>assert.throws(()=>E.reviewDish(items[3],'milk','ingredient checked from recipe',true,false)));
test('known allergen cannot be cleared',()=>assert.throws(()=>E.reviewDish(items[0],'sesame','checked long source statement',true,true)));
test('review is scoped to selected allergen',()=>{const r=E.reviewDish(items[3],'milk','Sample checks complete for milk only',true,true);assert.equal(E.status(items[3],'milk',r).code,'reviewed');assert.equal(E.status(items[3],'sesame',r).code,'unknown')});
test('version change invalidates',()=>{const r=E.reviewDish(items[3],'milk','Sample checks complete for milk only',true,true);assert.equal(E.status({...items[3],version:2},'milk',r).code,'unknown')});
test('export contains five rows',()=>assert.equal(E.exportRows(items,'milk',{}).length,5));
test('csv headers present',()=>assert(E.csv(E.exportRows(items,'milk',{})).startsWith('dish,venue')));
console.log(passed+' tests passed');
