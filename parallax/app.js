(()=>{
"use strict";
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
const calm=matchMedia('(prefers-reduced-motion: reduce)');
const RED='#ff4b3e',CYAN='#19b7d9',INK='#193635';
const el=(t,a={},p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);p&&p.appendChild(e);return e};
const label=k=>LANG[k]||k;
const words=['no','one','two','three','four','five','six','seven','eight','nine'];
const num=n=>words[n]||String(n);
const line=l=>l.length===1?label(l[0]):l.length===2?label(l[0])+' and '+label(l[1]):label(l[0])+' and '+(l.length-1)+' more';

/* The wordmark, printed in the two inks. */
{const [,b,d]=WORDS._P,m=$('mark'),w=b[2]-b[0],h=b[3]-b[1];m.setAttribute('viewBox',`${b[0]-60} ${b[1]} ${w+120} ${h}`);
 el('path',{d,fill:CYAN,transform:'translate(-38 0)'},m);el('path',{d,fill:RED,transform:'translate(38 0)',style:'mix-blend-mode:multiply'},m)}

/* Fit words into full-width rows. Every word is scaled to its row's height. */
function pack(keys,W,target,gap=0){
  const a=keys.map(k=>{const b=WORDS[k][1];return (b[2]-b[0])/(b[3]-b[1])}),n=keys.length,sum=[0];a.forEach((v,i)=>sum.push(sum[i]+v));
  const gx=gap||Math.max(8,W*.013),gy=gap||Math.max(7,W*.0105);let best=null;
  for(let r=1;r<=n;r++){
    const goal=sum[n]/r,cost=[0],cut=[[]];
    const T=Array.from({length:r+1},()=>Array(n+1).fill(1e9)),B=Array.from({length:r+1},()=>Array(n+1).fill(0));T[0][0]=0;
    for(let i=1;i<=r;i++)for(let j=i;j<=n;j++)for(let k=i-1;k<j;k++){const c=T[i-1][k]+((sum[j]-sum[k]-goal)/goal)**2;if(c<T[i][j]){T[i][j]=c;B[i][j]=k}}
    const rows=[];for(let i=r,j=n;i;i--){const k=B[i][j];rows.unshift([k,j]);j=k}
    const hs=rows.map(([s,e])=>(W-gx*(e-s-1))/(sum[e]-sum[s])),H=hs.reduce((x,y)=>x+y,0)+gy*(r-1),miss=Math.abs(H-target)/target+T[r][n]*.12;
    if(!best||miss<best.miss)best={miss,rows,hs,H};
  }
  const out={};let y=0;
  best.rows.forEach(([s,e],i)=>{let x=0;const h=best.hs[i];for(let j=s;j<e;j++){const b=WORDS[keys[j]][1],k=h/(b[3]-b[1]);out[keys[j]]={x:x-b[0]*k,y:y-b[1]*k,k,w:a[j]*h,h,cx:x+a[j]*h/2,cy:y+h/2};x+=a[j]*h+gx}y+=h+gy});
  return {at:out,H:best.H};
}
/* Mix scripts through the wall and keep the words both pages share near the middle. */
function order(t){
  const wide=new Set(['AR','HE','FA','UR','HI','MR','NE','PI','GU','PA','TA','TE','KN','ML','SI','TH','LO','KM','AM','JA','KO','ZHS','ZHT','RU','UK','BG','EL']);
  const rest=t.s.filter(k=>k!=='EN'),A=rest.filter(k=>wide.has(k)),B=rest.filter(k=>!wide.has(k)),o=[];
  const step=B.length/Math.max(1,A.length);let j=0;
  A.forEach((k,i)=>{o.push(k);while(j<Math.round((i+1)*step))o.push(B[j++])});while(j<B.length)o.push(B[j++]);
  return o;
}
/* Try a few spots for English and keep the one closest to the middle of the wall. */
function compose(t,W,target){
  const o=order(t),n=o.length;let best=null;
  for(let i=Math.floor(n*.3);i<=Math.ceil(n*.7);i++){const k=o.slice();k.splice(i,0,'EN');const p=pack(k,W,target),e=p.at.EN,d=Math.abs(e.cx/W-.56)+Math.abs(e.cy/p.H-.5)*.7+Math.abs(p.H-target)/target*.5;if(!best||d<best.d)best={...p,d}}
  return best;
}

const wall=$('wall'),ink=$('ink'),lens=$('lens');
const defs=el('defs',{},ink),clip=el('clipPath',{id:'hole'},defs),hole=el('circle',{},clip);
const cy=el('g',{class:'L'},ink),re=el('g',{class:'L r'},ink),glass=el('g',{'clip-path':'url(#hole)'},ink),disc=el('rect',{fill:'#f5f7f9',x:-9,y:-9},glass),seen=el('g',{class:'L'},glass);
const pool={cy:{},re:{},seen:{}};
const lim=(v,a,b)=>Math.min(b,Math.max(a,v));
let home={x:.5,y:.5},moved=false,game=0,W=0,H=0,side=0,R=120,pos={x:.7,y:.42},r=0,tilt={x:.6,y:.15},goal={x:.6,y:.15};
function put(layer,name,k,p,fill,first){
  let g=pool[name][k];const fresh=!g;
  if(fresh){g=pool[name][k]=el('g',{class:'g'},layer);el('path',{d:WORDS[k][2],fill},g);g.style.opacity=0;g.style.transition='none'}
  g.style.transform=`translate(${p.x}px,${p.y}px) scale(${p.k})`;
  if(fresh){g.getBoundingClientRect();g.style.transition=first?'none':''}
  g.style.opacity=1;
}
function drop(name,keep){for(const k in pool[name])if(!keep.has(k))pool[name][k].style.opacity=0}
function layout(first){
  const t=TWELVE[game];W=wall.clientWidth;if(!W)return;
  const target=W>680?Math.min(W*.46,Math.max(330,innerHeight*.56)):W*1.28,p=compose(t,W,target*(t.s.length<12?.78:1));H=p.H;
  ink.setAttribute('viewBox',`0 0 ${W} ${H}`);ink.setAttribute('height',H);
  disc.setAttribute('width',W+18);disc.setAttribute('height',H+18);
  const S=new Set(t.s),A=new Set(t.a);
  for(const k of t.s)put(re,'re',k,p.at[k],RED,first);
  for(const k of t.a){put(cy,'cy',k,p.at[k],CYAN,first);put(seen,'seen',k,p.at[k],INK,first)}
  drop('re',S);drop('cy',A);drop('seen',A);
  R=Math.max(62,Math.min(W*.135,H*.36,185));lens.style.width=lens.style.height=2*R+'px';
  const e=p.at.EN;home={x:lim(e.cx+R*.12,R*.8,W-R*.8)/W,y:lim(e.cy,R*.8,H-R*.75)/H};
  if(!moved&&!first){const a={...pos};if(!side)r=R;ease(600,u=>{pos.x=a.x+(home.x-a.x)*u;pos.y=a.y+(home.y-a.y)*u;if(side)r=far();paint()})}
  if(!side)r=R;paint();
}
function paint(){
  const x=pos.x*W,y=pos.y*H;hole.setAttribute('cx',x);hole.setAttribute('cy',y);hole.setAttribute('r',Math.max(0,r));
  lens.style.transform=`translate(${x-R}px,${y-R}px)`;
  const d=Math.max(1.6,W*.0026);cy.style.transform=`translate(${-tilt.x*d}px,${-tilt.y*d}px)`;re.style.transform=`translate(${tilt.x*d}px,${tilt.y*d}px)`;
}
const far=()=>{const x=pos.x*W,y=pos.y*H;return Math.hypot(Math.max(x,W-x),Math.max(y,H-y))+20};
let run=0;
function ease(ms,fn,done){const id=++run;if(calm.matches){fn(1);done&&done();return}const t0=performance.now();const f=t=>{if(id!==run)return;const u=Math.min(1,Math.max(0,(t-t0)/ms)),e=1-(1-u)**3;fn(e);if(u<1)requestAnimationFrame(f);else done&&done()};requestAnimationFrame(f)}
function flip(s){side=s;document.querySelectorAll('.switch button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.side===s)));lens.classList.toggle('flood',!!s);lens.tabIndex=s?-1:0;const a=r,b=s?far():R;ease(620,e=>{r=a+(b-a)*e;paint()})}
document.querySelectorAll('.switch button').forEach(b=>b.onclick=()=>flip(+b.dataset.side));
let drag=null;
function move(x,y){pos.x=lim(x,.02,.98);pos.y=lim(y,.02,.98);paint()}
lens.onpointerdown=e=>{run++;moved=true;r=R;lens.setPointerCapture(e.pointerId);drag=[e.clientX-pos.x*W,e.clientY-pos.y*H]};
lens.onpointermove=e=>{if(drag)move((e.clientX-drag[0])/W,(e.clientY-drag[1])/H)};
lens.onpointerup=lens.onpointercancel=()=>{drag=null};
lens.onkeydown=e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d){e.preventDefault();run++;moved=true;move(pos.x+d[0]*.05,pos.y+d[1]*.08)}};
/* The two inks slide apart a little as you move, like closing one eye and then the other. */
let ticking=false;function drift(){const a=goal.x-tilt.x,b=goal.y-tilt.y;tilt.x+=a*.14;tilt.y+=b*.14;paint();if(Math.abs(a)+Math.abs(b)>.01)requestAnimationFrame(drift);else ticking=false}
if(!calm.matches&&matchMedia('(hover:hover)').matches)addEventListener('pointermove',e=>{goal.x=(e.clientX/innerWidth-.5)*2.4;goal.y=(e.clientY/innerHeight-.5)*1.6;if(!ticking&&scrollY<innerHeight){ticking=true;requestAnimationFrame(drift)}},{passive:true});

function pick(i,first){
  game=i;const t=TWELVE[i],s=t.s.length,a=t.a.length;
  const tail=t.a.includes('EN')?(a===1?'its page lists one.':`its page lists ${num(a)}.`):`its page lists ${num(a)}, and English isn’t one of them.`;
  $('say').textContent=`On the App Store, ${t.n} lists ${num(s)} languages. On Apple Arcade, ${tail}`;
  const first1=t.a.includes('EN')?['EN',...t.a.filter(k=>k!=='EN')]:t.a.slice().sort((x,y)=>label(x)<label(y)?-1:1);
  $('ls').textContent=line(['EN',...t.s.filter(k=>k!=='EN')]);$('la').textContent=line(first1);
  $('us').href=t.us;$('ua').href=t.ua;
  ink.setAttribute('aria-label',`${t.n}. The App Store page lists ${t.s.map(label).join(', ')}. The Arcade page lists ${t.a.map(label).join(', ')}.`);
  document.querySelectorAll('#picks button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
  layout(first);if(side){r=far();paint()}
}
TWELVE.forEach((t,i)=>{const b=document.createElement('button');b.type='button';b.textContent=t.n;b.onclick=()=>pick(i);$('picks').append(b)});

/* Twelve rows, widest gap first. */
TWELVE.slice().sort((x,y)=>(y.s.length-y.a.length)-(x.s.length-x.a.length)).forEach(t=>{
  const miss=t.s.filter(k=>!t.a.includes(k)).sort((a,b)=>label(a)<label(b)?-1:1),li=document.createElement('li'),n=miss.length;
  const bits=[...t.a,...miss].map(k=>`<i class="${t.a.includes(k)?'on':''}" title="${label(k)}"></i>`).join('');
  const names=n<4?`<p class="n">Missing ${miss.map(label).join(n===2?' and ':', ')}</p>`:`<details><summary>${n} missing${miss.includes('AR')?', Arabic included':''}</summary><p>${miss.map(label).join(', ')}</p></details>`;
  li.innerHTML=`<b>${t.an}</b><div class="mid"><div class="bits" role="img" aria-label="${t.a.length} on both pages, ${n} only on the App Store page">${bits}</div>${names}</div><span class="go"><a href="${t.us}" target="_blank" rel="noopener" aria-label="${t.n} on the App Store">App Store</a><a href="${t.ua}" target="_blank" rel="noopener" aria-label="${t.an} on Arcade">Arcade</a></span>`;
  $('rows').append(li)});

/* Pick a country. */
let lang='AR',country='Morocco',kid=false;const made=[];
COUNTRIES.forEach(([n])=>{const o=document.createElement('option');o.textContent=n;$('cty').append(o)});$('cty').value=country;
CATALOG.forEach(g=>{const a=document.createElement('a');a.href='https://apps.apple.com/us/app/id'+g[1];a.target='_blank';a.rel='noopener';a.textContent=g[0];(g[3]?$('np'):$('no')).append(a);made.push([a,g,new Set(g[2].split(' ')),new Set(g[5]?g[5].split(' '):[])])});
function chips(){
  const c=COUNTRIES.find(c=>c[0]===country)[1];if(!c.some(l=>l[1]===(LANG[lang]||lang)))lang=c[0][0]==='-'?c[0][1]:c[0][0];
  $('chips').replaceChildren(...c.map(([k,n])=>{const id=k==='-'?n:k,b=document.createElement('button');b.type='button';b.textContent=n;b.setAttribute('aria-pressed',String(id===lang));b.onclick=()=>{lang=id;chips()};return b}));seat();
}
function seat(){
  let y=[0,0],n=[0,0],m=0;
  for(const [a,g,L,X] of made){const show=!kid||g[4];a.hidden=!show;if(!show)continue;const i=g[3],has=L.has(lang),fix=!has&&X.has(lang);n[i]++;y[i]+=has;m+=fix;a.className=has?'y':fix?'m':'';a.title=`${has?'Lists':'Doesn’t list'} ${name()}${fix?', but its App Store page does':''}. ${L.size} language${L.size===1?'':'s'} in all.`}
  $('count').textContent=`${y[0]+y[1]||'None'} of ${kid?'the ':''}${n[0]+n[1]} games${kid?' rated 4+':''} list${y[0]+y[1]===1?'s':''} ${name()}.`;
  $('cp').textContent=`${y[1]} of ${n[1]}`;$('co').textContent=`${y[0]} of ${n[0]}`;$('kred').hidden=!m;
}
const name=()=>LANG[lang]||(COUNTRIES.find(c=>c[0]===country)[1].find(l=>l[0]===lang||l[1]===lang)||[])[1]||lang;
$('cty').onchange=e=>{country=e.target.value;const c=COUNTRIES.find(c=>c[0]===country)[1];lang=c[0][0]==='-'?c[0][1]:c[0][0];chips()};
$('kid').onchange=e=>{kid=e.target.checked;seat()};
chips();

/* Chants of Sennaar: twelve languages in ink, Arabic still an outline. */
function chants(){
  const s=$('chants'),W=s.clientWidth||520,k=['FR','JA','DE','RU','ES','KO','AR','EN','PL','ZHS','IT','CS','PT'],p=pack(k,W,W*.78,Math.max(9,W*.022));s.replaceChildren();s.setAttribute('viewBox',`-3 -3 ${W+6} ${p.H+6}`);
  for(const w of k){const q=p.at[w],g=el('g',{transform:`translate(${q.x} ${q.y}) scale(${q.k})`},s);el('path',w==='AR'?{d:WORDS[w][2],fill:'none',stroke:RED,'stroke-width':2.4/q.k,'stroke-linejoin':'round'}:{d:WORDS[w][2],fill:INK},g)}
}
chants();pick(0,true);
if(!calm.matches){pos={x:.1,y:.24};paint();setTimeout(()=>{if(!moved&&!side){const a={...pos};ease(2000,u=>{pos.x=a.x+(home.x-a.x)*u;pos.y=a.y+(home.y-a.y)*u*u;paint()})}},500)}else{pos={...home};paint()}
let last=wall.clientWidth;addEventListener('resize',()=>{if(wall.clientWidth!==last){last=wall.clientWidth;layout();if(side){r=far();paint()}chants()}});
})();
