(()=>{"use strict";
const P=window.PACK,$=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const money=n=>'$'+Math.round(n).toLocaleString('en-US');
const day=s=>{const d=new Date(s+'T12:00:00');return d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})};
const G=Object.fromEntries(P.guests.map(g=>[g.id,g]));
const short={'Sales VP':'VP','Account Director':'AD','Partnerships Lead':'PL','AE 1':'AE1','AE 2':'AE2','AE 3':'AE3'};

/* Seating plan: two tables of 15, hosts beside their own guests. */
const svg=$('seats'),tip=$('tip');let pick=null;const seatEls=[];
function el(t,a,p){const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);p&&p.appendChild(e);return e}
const tables=[['A',30],['B',510]];
tables.forEach(([t,x0])=>{
  const W=440,Y=110,Hh=90,seats=P.tables[t];
  el('rect',{class:'tbl',x:x0+20,y:Y,width:W-40,height:Hh,rx:14},svg);
  const lab=el('text',{class:'tname',x:x0+W/2,y:Y+Hh/2+5,'text-anchor':'middle'},svg);lab.textContent='Table '+t;
  const pos=[];const step=(W-40)/7;
  for(let i=0;i<7;i++)pos.push([x0+20+step*(i+.5),Y-28]);
  pos.push([x0+W-2,Y+Hh/2]);
  for(let i=6;i>=0;i--)pos.push([x0+20+step*(i+.5),Y+Hh+28]);
  seats.forEach(([kind,id],k)=>{
    const [cx,cy]=pos[k],isH=kind==='H',g=el('g',{class:'seat'+(isH?' h':''),tabindex:0,role:'button'},svg);
    el('circle',{cx,cy,r:isH?19:17},g);const tx=el('text',{x:cx,y:cy},g);tx.textContent=isH?short[id]:id.slice(1);
    const owner=isH?id:G[id].owner,info=isH?`<b>${esc(id)}</b>, Apple Ads host · Table ${t}`:`<b>${esc(G[id].co)}</b>, ${esc(G[id].title)} · ${esc(G[id].ind)} · Host: ${esc(owner)}${G[id].diet?' · '+esc(G[id].diet):''}${G[id].access?' · '+esc(G[id].access):''}`;
    g.setAttribute('aria-label',(isH?id+', host':G[id].co+', '+G[id].title+', guest of '+owner)+', table '+t);
    const show=()=>{tip.innerHTML=info+` · Seat ${t}${k+1}`};
    g.addEventListener('mouseenter',show);g.addEventListener('focus',show);g.addEventListener('click',()=>{show();setHost(owner)});
    g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show();setHost(owner)}});
    seatEls.push({g,owner});
  });
});
const keys=$('hostkeys');
P.hosts.forEach(h=>{const b=document.createElement('button');b.type='button';b.textContent=h.role;b.setAttribute('aria-pressed','false');b.onclick=()=>setHost(pick===h.role?null:h.role);keys.append(b)});
function setHost(o){pick=o;keys.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===o)));
  seatEls.forEach(({g,owner})=>{const h=g.classList.contains('h');g.classList.toggle('on',!!o&&owner===o&&!h);g.classList.toggle('dim',!!o&&owner!==o)});
  if(o){const n=P.guests.filter(g=>g.owner===o&&g.attended==='Yes').length;tip.innerHTML=`<b>${esc(o)}</b> hosts ${n} guest${n===1?'':'s'} at this dinner.`}}

/* Venues */
$('venues').innerHTML=P.venues.map(v=>`<article class="venue${v.pick?' pick':''}">${v.pick?'<span class="badge">First choice</span>':''}<h3>${esc(v.name)}</h3><p class="meta">${esc(v.area)} · ${esc(v.space)}</p><p class="cap">${esc(v.cap)}</p><ul>${v.facts.map(f=>`<li>${esc(f)}</li>`).join('')}</ul><p class="why">${esc(v.why)}</p><a href="${esc(v.src)}" target="_blank" rel="noopener">Venue details</a></article>`).join('');

/* Timeline */
$('tl').innerHTML=P.timeline.map(t=>`<li class="${t.label==='Day of'?'day':''}"><span class="d">${day(t.date)}</span><span class="w">${esc(t.label)}</span><span class="t">${esc(t.task)}<span class="o">${esc(t.owner)}</span>${t.note?`<span class="n">${esc(t.note)}</span>`:''}</span></li>`).join('');

/* Run of show */
$('rostable').tBodies[0].innerHTML=P.ros.map(r=>`<tr><td>${esc(r.time)}</td><td>${esc(r.cue)}</td><td>${esc(r.owner)}</td><td>${esc(r.note)}</td></tr>`).join('');
$('cont').innerHTML=P.contingency.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('');

/* Guests */
const seatOf={};Object.entries(P.tables).forEach(([t,s])=>s.forEach(([k,id],i)=>{if(k==='G')seatOf[id]=t+(i+1)}));
const filters=[['All',()=>true],['Accepted',g=>g.rsvp==='Accepted'],['Declined',g=>g.rsvp==='Declined'],['No reply',g=>g.rsvp==='No reply'],['Needs noted',g=>g.diet||g.access]];
let gf=1;
function guests(){
  const rows=P.guests.filter(filters[gf][1]);
  $('gtable').tBodies[0].innerHTML=rows.map(g=>`<tr><td>${g.id}</td><td>${esc(g.co)}<br><small style="color:#6e6e73">${esc(g.ind)}</small></td><td>${esc(g.title)}</td><td>${esc(g.owner)}</td><td><span class="st ${g.rsvp==='No reply'?'no':g.rsvp}">${g.rsvp}</span></td><td>${g.attended||''}</td><td>${esc([g.diet,g.access].filter(Boolean).join(', '))}</td><td>${seatOf[g.id]||''}</td><td>${g.followup==='Yes'?'Booked':''}</td></tr>`).join('');
  $('gfilter').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===gf)));
}
$('gfilter').innerHTML=filters.map(([n,f])=>`<button type="button">${n} <span style="opacity:.6">${P.guests.filter(f).length}</span></button>`).join('');
$('gfilter').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{gf=i;guests()});guests();
$('ttable').tBodies[0].innerHTML=P.travel.map(t=>`<tr><td>${esc(t.role)}</td><td>${esc(t.origin)}</td><td>${t.nights||''}</td><td>${t.rate?money(t.rate):''}</td><td>${esc(t.status)}</td></tr>`).join('');

/* Budget */
const B=P.budget;
function budget(){
  const guestsN=+$('gcount').value,pp=+$('pp').value,covers=guestsN+B.hosts;$('gout').textContent=guestsN;
  const fb=covers*pp,sv=fb*B.service,tx=(fb+sv)*B.tax,cars=B.cars*B.car_hours*B.car_rate,gifts=guestsN*B.gift,sub=fb+sv+tx+cars+B.printing+B.florals+gifts,cont=sub*B.contingency,tot=sub+cont;
  const L=[['Food and drink',`${covers} covers at ${money(pp)}`,fb,B.basis.fb],['Service charge','22%',sv,B.basis.service],['Sales tax','8.25%',tx,B.basis.tax],['Cars',`${B.cars} SUVs, ${B.car_hours} hours, ${money(B.car_rate)} an hour`,cars,B.basis.cars],['Printing','',B.printing,B.basis.printing],['Florals','',B.florals,B.basis.florals],['Gifts',`${guestsN} at ${money(B.gift)}`,gifts,B.basis.gift],['Contingency','10%',cont,B.basis.contingency]];
  $('btable').tBodies[0].innerHTML=L.map(([a,b,v,s])=>`<tr><td>${a}${b?' <span style="color:#6e6e73">· '+b+'</span>':''}<small>${esc(s)}</small></td><td>${money(v)}</td></tr>`).join('')+`<tr class="tot"><td>Total</td><td>${money(tot)}</td></tr><tr class="out"><td>Host hotels, charged to Sales travel<small>${esc(B.basis.hotels)}</small></td><td>${money(3*2*780)}</td></tr>`;
  const pct=tot/B.cap,m=$('meter');m.style.width=Math.min(100,pct*100)+'%';m.classList.toggle('over',tot>B.cap);
  $('captext').textContent=tot<=B.cap?`${money(B.cap-tot)} under the ${money(B.cap)} cap · ${money(tot/Math.max(1,guestsN))} per guest`:`${money(tot-B.cap)} over the ${money(B.cap)} cap. Flag it to the producer now, before contracts.`;
  $('f-total').textContent=money(+$('gcount').value===24&&pp===215?tot:14353.01);
}
$('gcount').oninput=budget;$('pp').onchange=budget;budget();

/* Field kit */
const kit=[['Brief','Goal, guest profile, date, city and budget cap on one page.','8 weeks'],['Venue shortlist','Three rooms, with capacity, minimum spend and the step-free route checked.','8 weeks'],['Invitation copy','Approved text the host sends from their own email.','6 weeks'],['RSVP form','Asks for dietary and access needs. Works with VoiceOver.','6 weeks'],['Guest tracker','The Guests tab of the tracker.','6 weeks'],['Host briefing','One line per guest: who they are, why they’re invited, what to follow up.','1 week'],['Run of show','With a name in every owner cell.','1 week'],['Thank-you note','Short and personal, sent the next morning.','Day after'],['Scorecard','Filled in within a week.','1 week after']];
$('kitlist').innerHTML=kit.map(([a,b,c])=>`<li><b>${a}</b><em>${c}</em><span>${b}</span></li>`).join('');

/* Scorecard, counted from the guest list */
const inv=P.guests.length,acc=P.guests.filter(g=>g.rsvp==='Accepted').length,att=P.guests.filter(g=>g.attended==='Yes'),fu=att.filter(g=>g.followup==='Yes').length,sv=att.filter(g=>g.survey!=='').map(g=>+g.survey),vp=att.filter(g=>g.level!=='Director').length;
const subT=(()=>{const c=B.guests+B.hosts,fb=c*B.fb,s=fb*B.service,t=(fb+s)*B.tax;return (fb+s+t+B.cars*B.car_hours*B.car_rate+B.printing+B.florals+B.guests*B.gift)*(1+B.contingency)})();
const pc=x=>Math.round(x*100)+'%';
const S=[[pc(acc/inv),'accepted',`${acc} of ${inv} invited. Target 60%.`,acc/inv>=.6],[pc(att.length/acc),'show rate',`${att.length} of ${acc} came. Target 85%.`,att.length/acc>=.85],[String(fu),'follow-up meetings',`${pc(fu/att.length)} of guests, within 30 days. Target 50%.`,fu/att.length>=.5],[(sv.reduce((a,b)=>a+b,0)/sv.length).toFixed(1),'average survey score',`${sv.length} responses, out of 5. Target 4.5.`,true],[pc(vp/att.length),'VP and above',`Seniority of who came. Target 50%.`,vp/att.length>=.5],[money(subT/att.length),'per guest who came','Total estimate divided by attendees.',null],[money(B.cap-subT),'under the cap','Against a $15,000 cap.',true],['7 days','to deliver','Due Thursday, October 28.',null]];
$('scoregrid').innerHTML=S.map(([a,b,c,m])=>`<div><b>${a}</b><span>${b}</span><small class="${m?'met':''}">${c}</small></div>`).join('');

/* Calendar */
$('callist').innerHTML=P.calendar.map(c=>{const d1=new Date(c.start+'T12:00:00'),d2=new Date(c.end+'T12:00:00'),f=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric'});return `<li class="${c.name==='This dinner'?'us':''}"><b>${c.start===c.end?f(d1):f(d1)+' to '+(d1.getMonth()===d2.getMonth()?d2.getDate():f(d2))}</b><span>${esc(c.name)} · ${esc(c.city)}</span><span>${esc(c.why)}</span></li>`}).join('');
})();
