function build(G){
const buckets=['Worldbuilding','Puzzles','Adventures','Tactics','Action','Party play']
const colors=['#7cf6c1','#b5a0ff','#ffc478','#77cfff','#ff8d9f','#e2ee72']
const groups=[
 [2,8,10,11,12,13,14,15,17,27,56,57,58,60,61,62,63,67,73,76,81,84],
 [7,16,18,20,21,22,26,38,52,53,55,59,66,68,71,74,75,79],
 [6,19,46,47,48,49,50,51,54,64,69,70,72,77,85],
 [0,3,23,24,25,28,29,30,31,32,33,34,35,36,37,40,41,42,78,80,82,87],
 [1,4,5,9,39,43,44,45,65,83,86],
 [88,89,90,91,92,93,94,95,96,97,98,99]]
const tap=[10,11,12,13,15,16,17,20,21,22,23,24,25,26,28,29,30,31,32,33,34,35,37,40,41,42,52,53,55,59,66,68,71,76,79,80,81,82,84,87]
const high=[19,39,43,44,45,47,49,51,56,61,83,85,86,88,89,90,91,92,93,94,95,96,97,98,99]
const skip=['Singleplayer','Indie','2D','3D','Great Soundtrack','Controller','Early Access','Multiplayer']
const count={},A=[],C=[]
for(let [i,g] of G.entries()){
 g.i=i;g.k=groups.findIndex(arr=>arr.includes(i));g.t=tap.includes(i)?1:high.includes(i)?3:2;
 g.tags.forEach(t=>count[t]=(count[t]||0)+1)
 ;(g.ref?A:C).push(g)
}
const weight=t=>skip.includes(t)?0:1+Math.log((G.length+1)/(1+(count[t]||0)))
function vector(tags){let entries=tags.map((t,j)=>[t,weight(t)/Math.sqrt(1+j/6)]),n=Math.hypot(...entries.map(v=>v[1]))||1;return Object.fromEntries(entries.map(([t,v])=>[t,v/n]))}
function dot(v,w){let s=0;for(let k in v)s+=v[k]*(w[k]||0);return s}
function wilson(n,p){let z=1.96,f=p/100;return (f+z*z/(2*n)-z*Math.sqrt((f*(1-f)+z*z/(4*n))/n))/(1+z*z/n)}
const clamp=x=>Math.max(0,Math.min(1,x))
for(let g of G){g.vec=vector(g.tags);g.lo=wilson(g.n,g.pct)}
for(let g of G){
 g.sim=G.map(o=>dot(g.vec,o.vec))
 g.near=G.filter(o=>o!==g).sort((a,b)=>g.sim[b.i]-g.sim[a.i])
 g.comp=g.near.filter(o=>o.ref)
 g.match=g.sim[g.comp[0].i]
 g.parts=[clamp((g.lo-.75)/.25),clamp((Math.log10(g.n)-2)/3),[0,1,.58,.18][g.t],clamp(g.match/.60)]
}
// The fourth weight runs from -60 (prefer games unlike today's Arcade) to 60 (prefer games like it).
const presets=[[32,13,32,-5],[30,15,12,41],[24,10,18,-48],[25,50,12,3]]
function score(g,w){return g.parts.reduce((a,p,i)=>a+(w[i]<0?1-p:p)*Math.abs(w[i]),0)*100/Math.max(1,w.reduce((a,b)=>a+Math.abs(b),0))}
function solve(w,lim,pins=[],bans=[],pen=16,unique=true){
 let rows=C.filter(g=>!bans.includes(g.i)),pool=rows.filter(g=>!pins.includes(g.i)),base=pins.map(i=>G[i]),s=G.map(g=>score(g,w)),best=[],checked=0,valid=0
 function visit(idx,slate,cost,total,overlap){
  if(slate.length===3){
    checked++
    if(cost>lim||unique&&new Set(slate.map(g=>g.k)).size<3)return
    valid++
    let val=(total-pen*overlap)/3
    if(best.length<4||val>best[3].val){
     best.push({team:slate.slice().sort((a,b)=>s[b.i]-s[a.i]),val,cost,overlap:overlap/3,avg:total/3})
     best.sort((a,b)=>b.val-a.val);best.length=Math.min(4,best.length)
    }
    return
  }
  for(let j=idx;j<=pool.length-(3-slate.length);j++){
    let g=pool[j],o=0;for(let a of slate)o+=a.sim[g.i]
    slate.push(g);visit(j+1,slate,cost+g.t,total+s[g.i],overlap+o);slate.pop()
  }
 }
 let o=0;for(let i=0;i<base.length;i++)for(let j=0;j<i;j++)o+=base[i].sim[base[j].i]
 visit(0,base,base.reduce((a,g)=>a+g.t,0),base.reduce((a,g)=>a+s[g.i],0),o)
 return {best,checked,valid}
}
function sweep(w,lim,pins,bans,pen,unique){
 let freq=G.map(()=>0),valid=0
 for(let bit=0;bit<16;bit++){
 let next=w.map((x,j)=>x*(bit&(1<<j)?1.35:.65)),team=solve(next,lim,pins,bans,pen,unique).best[0]
 if(team){valid++;for(let g of team.team)freq[g.i]++}
 }
 return {freq,valid}
}
// Moves each touch rating I guessed one step easier and one step harder, one game at a time.
// Games already on iPhone keep theirs, since their touch version already exists.
function guess(w,lim,pins=[],bans=[],pen=16,unique=true){
 let freq=G.map(()=>0),tests=0
 for(let g of C){
  if(bans.includes(g.i)||g.phone)continue
  for(let d of [-1,1]){
   let t=g.t+d;if(t<1||t>3)continue
   let keep=[g.t,g.parts[2]];g.t=t;g.parts[2]=[0,1,.58,.18][t]
   let top=solve(w,lim,pins,bans,pen,unique).best[0]
   g.t=keep[0];g.parts[2]=keep[1];tests++
   if(top)for(let x of top.team)freq[x.i]++
  }
 }
 return {freq,tests}
}
return {G,A,C,presets,score,solve,sweep,guess,buckets,colors,vector,dot,count,skip}
}

if (typeof module !== "undefined") module.exports = build;
