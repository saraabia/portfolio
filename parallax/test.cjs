// Run locally with Node 18 or newer. No packages or network connection required.
const assert = require('node:assert/strict')
const build = require('./model.js')
const data = require('./games.js')
const {G, A, C, score, solve, sweep, guess, presets} = build(data.map(g => ({...g})))
assert.equal(G.length,100)
assert.equal(new Set(G.map(g => g.id)).size,100)
assert.equal(A.length,30)
assert.equal(C.length,70)
assert.equal(G.flatMap(g=>g.tags).length,1972)
for (const game of G) {
  assert.ok(game.k>=0 && game.k<6)
  assert.ok(game.n>0 && game.pct<=100 && game.pct>=0)
  assert.ok(Math.abs(game.sim[game.i]-1)<1e-8)
  assert.ok(game.parts.every(p=>Number.isFinite(p) && p>=0 && p<=1))
  for(const other of G) assert.ok(Math.abs(game.sim[other.i]-other.sim[game.i])<1e-8)
}
const w=presets[0]
const initial=solve(w,5)
assert.equal(initial.checked,54740)
assert.equal(initial.valid,10926)
// The six games set aside at the start, and the pick that follows.
const aside=[13,22,37,33,23,64]
assert.deepEqual(aside.map(i=>G[i].id),[1455840,1677770,2868840,2084000,590380,972660])
// Three of them are on iPhone only through another subscription.
assert.deepEqual([33,23,64].map(i=>G[i].phone.x),['Crunchyroll Game Vault','Netflix','Netflix'])
assert.equal(G.filter(g=>g.phone).length,22)
assert.ok(G[26].phone && !G[26].phone.x)
const first=solve(w,5,[],aside)
assert.ok(first.best[0].team.some(g=>g.id===1931770))
const ranked=C.filter(g=>!aside.includes(g.i)).sort((a,b)=>score(b,w)-score(a,w))
assert.equal(ranked[0].name,'Chants of Sennaar')
assert.equal(G[13].comp[0].name,'Mini Motorways')
assert.equal(solve(w,5,[13,14]).valid,0)
const test=sweep(w,5,[],aside,16,true)
assert.equal(test.valid,16)
assert.equal(test.freq[26],16)
assert.equal(test.freq.reduce((a,b)=>a+b,0),48)
// Every guessed touch rating one step either way. Chants keeps its place in all of them.
const guesses=guess(w,5,[],aside,16,true)
assert.equal(guesses.tests,58)
assert.equal(guesses.freq[26],58)
// Ratings go back to where they were after the test.
assert.equal(ranked[0].name,C.filter(g=>!aside.includes(g.i)).sort((a,b)=>score(b,w)-score(a,w))[0].name)
console.log('Passed: 100 games, 54,740 groups of three, 16 versions of the scoring, 58 touch-guess tests.')
