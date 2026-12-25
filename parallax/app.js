(()=>{
"use strict";
const raw=parallaxGames;
const dataset=raw.map(g=>({...g}));
const root=document.getElementById('plx'),$=id=>root.querySelector('#'+id),main=$('pxmain')
const {G,A,C,score,solve,sweep,guess,colors,buckets,vector,dot,count,skip,presets}=build(dataset)
const f=x=>x.toLocaleString('en-US'),pct=x=>Math.round(100*x)+'%',str=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const tiny=g=>g.i===87?'Vampire Crawlers':g.i===22?'Golden Idol':g.i===72?'Oceanhorn 2':g.i===48?'TOEM':g.i===64?'Spiritfarer':g.name
const glyph=g=>'<span class="dot" style="--tone:'+colors[g.k]+'"></span>'
const btn=(label,act,cls='ctl',p='')=>'<button type="button" class="'+cls+'" data-action="'+act+'" '+p+'>'+label+'</button>'
const href=(url,n)=>'<a target="_blank" rel="noopener noreferrer" href="'+str(url)+'">'+n+'</a>'
const steam=g=>'https://store.steampowered.com/app/'+g.id+'/'
const labels=['Well reviewed','Widely played','Easy on touch','New or familiar'],priorities=['Easy on touch','Like Arcade today','New to Arcade','Widely played']
let view='atlas',sel=26,group=-1,query='',kind=0,pins=[],bans=[13,22,37,33,23,64],budget=5,penalty=16,distinct=true,weights=presets[0].slice(),pager=0,sort=0,expanded=false,stopMap=()=>{},version=0,scanText='A relaxing city builder with puzzle elements, turn-based strategy, resource management and a cozy sandbox.',stress=null
const wscore=g=>score(g,weights)
const allBy=()=>C.slice().sort((a,b)=>wscore(b)-wscore(a))
const mark=(g,v)=>g.ref?'On Arcade':bans.includes(g.i)?'Set aside':pins.includes(g.i)?'Must have':v||'Candidate'
function match(g){return (group===-1||g.k===group)&&(!kind||(kind===1?!g.ref:!!g.ref))&&(!query.trim()||[g.name,g.dev,g.pub,...g.tags].join(' ').toLowerCase().includes(query.trim().toLowerCase()))}
const active=()=>G.filter(match)
const linkList=g=>'<div class="line mini mt">'+href(steam(g),'Steam page')+(g.ref?href(g.ref,'App Store page'):g.phone?href('https://apps.apple.com/us/app/id'+g.phone.a,'iPhone listing'):'')+(notes[g.i]?.[3]?href(notes[g.i][3],'More on this'):'')+'</div>'
function seeded(s){return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}}
const opacity=x=>Math.max(0,Math.min(1,x))
function art(canvas,id){
 if(!canvas||!canvas.getContext)return
 const g=G[id],k=g.k,r=seeded(id+479),w=420,h=138
 const c=canvas.getContext('2d');if(!c)return
 canvas.width=w*2;canvas.height=h*2;c.scale(2,2)
 const schemes=[['#463c8d','#fd957d','#ffd991','#336c78','#153f53','#10213d'],['#283776','#bb72bc','#ffbea0','#734789','#40306d','#191c44'],['#502d71','#f36d74','#ffe88f','#a2496c','#612e60','#231e41'],['#242963','#3f81b3','#7ef7ef','#31548e','#262d66','#131835'],['#310e52','#c12b68','#fe894e','#6e214f','#381d4c','#160f2d'],['#184274','#57cfd5','#fef399','#298c9c','#214775','#111a36']]
 const p=schemes[k],bg=c.createLinearGradient(0,0,0,116);[0,.59,1].forEach((t,j)=>bg.addColorStop(t,p[j]));c.fillStyle=bg;c.fillRect(0,0,w,h)
 const rect=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(a),Math.ceil(b))}
 for(let i=0;i<95;i++)rect(r()*w,r()*72,1,1,'#ffffff92')
 let sun=110+r()*200; c.shadowBlur=35;c.shadowColor=p[2];c.fillStyle='#fff4bf';c.beginPath();c.arc(sun,57,24,0,7);c.fill();c.shadowBlur=0
 for(let i=0;i<15;i++){let x=r()*w,y=r()*42+14;rect(x,y,15+r()*45,2,'#fffbea35');rect(x+7,y-3,12,3,'#fffbea26')}
 for(let z=0;z<3;z++){
 let phase=r()*6
 for(let x=0;x<w;x+=2){
 let y=78+z*22+Math.sin(x*.038+phase)*7+Math.sin(x*.013+2*z)*10+Math.sin(x*.115+z)*3+r()*3
 rect(x,y,2,h-y,p[3+z])
 if(z===0||r()>.18)continue
 if(k===3||k===4||k===1){
 let dh=6+r()*32,bw=4+r()*11;rect(x,y-dh,bw,dh+9,p[3+z]);if(r()>.55)rect(x+2,y-dh-6,1,7,p[3+z])
 for(let ty=4;ty<dh;ty+=5)if(r()>.46)rect(x+2,y-dh+ty,2,2,p[2])
 }else{
 let dh=3+r()*10*(z+.5);for(let row=0;row<dh;row+=2)rect(x-row*.26,y-dh+row,row*.55+1,3,p[3+z])
 if(k===0&&z===1&&r()<.17){rect(x,y-12,14,13,'#fdca8a');rect(x+4,y-8,4,7,p[5]);for(let q=0;q<7;q++)rect(x+6-q,y-19+q,q*2+2,2,'#b04759')}
 }
 }}
 for(let i=0;i<5;i++){let x=60+r()*300,y=16+r()*36;rect(x,y,3,1,p[5]);rect(x+3,y+1,2,1,p[5]);rect(x+5,y,3,1,p[5])}
}
function showArts(){root.querySelectorAll('canvas[data-art]').forEach(c=>art(c,+c.dataset.art))}
function drawArt(g){return '<canvas data-art="'+g.i+'" class="art" role="img" aria-label="Original procedural landscape for the '+buckets[g.k]+' group" style="object-fit:cover"></canvas>'}
function pinButtons(g){
 if(g.ref)return ''
 return '<div class="line mt">'+btn(pins.includes(g.i)?'Remove':'Must have','pin:'+g.i,'ctl '+(pins.includes(g.i)?'':'on'),pins.length>=3&&!pins.includes(g.i)?'disabled':'')+btn(bans.includes(g.i)?'Bring back':'Set aside','ban:'+g.i,'ctl')+'</div>'+(pins.length===3&&!pins.includes(g.i)?'<div class="mini mt2">You already have three. Remove one first.</div>':'')
}
const notes={
13:['Set aside','A mobile version is already on the way. Toukana announced it in May 2025 with Clockstone and Headup, and said in June 2026 it was still in the works. No release date yet.','Worth another look once it’s out on iPhone. It already lists Arabic on Steam.','https://www.gamespress.com/Dorfromantik-Coming-to-Mobile-and-Consoles'],
22:['Set aside','It left Netflix and went back on sale for phones in December 2026, so it’s an odd moment to put it in a subscription.','It’s rated 13+, which makes it harder to put in front of families.','https://playstack.zendesk.com/hc/en-us/articles/36000528158877-What-happened-to-Golden-Idol-on-Netflix'],
33:['Set aside','On phones it’s a Crunchyroll Game Vault exclusive, so you need a Crunchyroll membership to play it.','The iPhone version has 2.9 stars from 50 US ratings, far below its Steam score.','https://www.pocketgamer.com/crunchyroll-shogun-showdown/launch'],
23:['Set aside','On iPhone it’s a Netflix game, so you need a Netflix membership to play it.','Ask Subset Games when that deal ends before going further.','https://apps.apple.com/us/app/into-the-breach/id1616542180'],
64:['Set aside','On iPhone it’s Spiritfarer: Netflix Edition, so you need a Netflix membership to play it.','Ask Thunder Lotus when that deal ends before going further.','https://apps.apple.com/us/app/id1610577424'],
44:['Check first','Netflix took it out of its phone library in July 2025. Before that, Netflix was the only way to play it on iPhone.','Find out who holds the phone rights now.','https://gameinformer.com/2025/06/25/netflix-is-delisting-over-20-games-from-its-mobile-library-next-month-including-hades'],
37:['Set aside','Still in Early Access on Steam, so it’s still changing.','The first Slay the Spire is on Arcade. A finished sequel would make sense next to it.','https://store.steampowered.com/app/2868840/'],
26:['My pick','You work out five invented languages by watching the people who speak them. It’s already on iPhone, where it’s rated 9+ and has 4.8 stars.','Play the first level on a small phone and see if the glyphs are easy to read. It lists 12 languages and Arabic isn’t one of them.','https://apps.apple.com/us/app/chants-of-sennaar/id6566195667'],
16:['Already on iPhone','You solve each puzzle by rewriting its rules. It’s clever and very funny when it goes wrong.','It gets hard fast. Watch where new players stop.','https://apps.apple.com/us/app/baba-is-you/id1517281887'],
84:['Already on iPhone','You run a little bookshop by the sea and recommend books to strangers. It’s warm and easy to pick up.','Its iPhone version has 4.1 stars from 522 US ratings, lower than its Steam score. Read the reviews to see why before going further.','https://apps.apple.com/us/app/tiny-bookshop/id6766267906'],
46:['Already on iPhone','You dive for fish all day and run a sushi place at night.','Try both halves with your thumbs. Diving asks for more than serving does.','https://apps.apple.com/us/app/dave-the-diver/id6759962259'],
87:['Check the overlap','A card game from the Vampire Survivors studio.','Arcade already has Vampire Survivors+ and Balatro+, and its iPhone version has 3.6 stars from 123 ratings. It’s the weakest of my three.'],
57:['Wait and see','A cozy farm with a lot going on.','Stardew Valley+ is already on Arcade, so ask what this one adds.','https://www.fieldsofmistria.com/presskit'],
34:['Try it first','A deckbuilder where you move your ships as well as play your cards.','Check that you can read an enemy’s turn on a small screen.'],
55:['Try it first','Boxes inside boxes inside boxes.','Check that you can still see what’s going on at phone size.'],
50:['Small and lovely','You climb a mountain at your own pace. You can finish it in an evening.','Short games are easy to recommend to a friend.'],
24:['Try it first','You run a village by stacking cards on a table.','The table gets crowded. Check that the cards are big enough for thumbs.']
}
const probes=['Try a busy late-game screen and see if you tap the right thing.','See how easy it is to undo a move and come back later.','Play the opening on a phone, then close it and come back.','Check that the cards are readable at phone size.','Play a hard fight with touch controls and no gamepad.','See how fast a new group can join and start.']
const langs=g=>scoutLangs[g.id]
const langLine=g=>{let l=langs(g);return l?'Steam lists '+l[0]+' language'+(l[0]===1?'':'s')+(l[1]?', Arabic included.':'. No Arabic yet.'):''}
const phoneLine=g=>g.ref?'':g.phone?(g.phone.x?'On iPhone only through '+g.phone.x+'.':'On iPhone from '+g.phone.s+': '+g.phone.r+' stars from '+f(g.phone.c)+' US ratings.'):'Not checked on iPhone. The touch rating is my guess.'
function lineFor(g,value,note=''){return btn(glyph(g)+'<span><strong>'+str(tiny(g))+'</strong>'+(note?'<div class="mini">'+str(note)+'</div>':'')+'</span><span class="last">'+value+'</span>','show:'+g.i,'result')}
function profile(g){
 let noteset=notes[g.i],peer=g.ref?g.near.find(x=>!x.ref):g.comp[0],shared=g.tags.filter(t=>peer.vec[t]>0&&g.vec[t]>0)
 let out=drawArt(g)+'<div class="inside"><div class="spread mini"><span class="chip">'+glyph(g)+buckets[g.k]+'</span><span>'+mark(g,noteset?.[0])+'</span></div><h2 class="mt">'+str(g.name)+'</h2><div class="mini mt2">'+str(g.dev)+'</div><div class="statrow mt">'+[[g.pct+'%','liked it'],[g.n>9999?(g.n/1000).toFixed(1)+'k':f(g.n),'Reviews'],[g.ref?'On it':Math.round(wscore(g)),g.ref?'Arcade':'out of 100']].map(([v,l])=>'<div><div class="keyval">'+v+'</div><div class="mini">'+l+'</div></div>').join('')+'</div><div class="mini mt2">Steam · '+g.scope+' reviews</div>'
 out+='<div class="sep mini">'+(g.ref?'Closest candidate':'Closest game on Arcade')+'</div>'+lineFor(peer,pct(g.sim[peer.i]))+'<div class="mini">'+str(shared.slice(0,3).join(' · ')||'No tags in common')+'</div>'
 if(!g.ref)out+='<div class="mt">'+str(noteset?.[1]||probes[g.k])+'</div>'
 out+='<div class="mini mt2">'+langLine(g)+'</div><div class="mini mt2">'+phoneLine(g)+'</div>'
 out+=pinButtons(g)+'<div class="spread mt">'+btn('More about it','detail:'+g.i,'hl')+btn('Pick three','slate','mini')+'</div></div>'
 return out
}
function toolbar(){
return '<div class="toolbar"><label class="search"><i class="glass"></i><input aria-label="Find a game, tag or studio" type="search" id="pxq" placeholder="Game, studio or tag" value="'+str(query)+'"></label><select aria-label="Filter by status" id="pxkind">'+['All 100 games','70 candidates','30 on Arcade'].map((n,i)=>'<option value="'+i+'" '+(kind===i?'selected':'')+'>'+n+'</option>').join('')+'</select>'+btn('Clear','clear','mini')+'</div>'
}
const legend=()=>'<div class="leg">'+buckets.map((b,i)=>btn(glyph({k:i})+' '+b,'group:'+i,'chip '+(group>=0&&group!==i?'dim':''),'aria-pressed="'+(group===i)+'"')).join('')+'</div>'

function layout(){
 let r=seeded(120),a=G.map(g=>{let theta=[3.8,2.75,1.72,5.48,4.8,.38][g.k];let x=Math.cos(theta)*.58,y=Math.sin(theta)*.53;return{x:x+r()*.35-.175,y:y+r()*.35-.175,ax:x,ay:y}})
 for(let it=0;it<210;it++){
 let moves=a.map(p=>[(p.ax-p.x)*.04,(p.ay-p.y)*.04])
 for(let i=0;i<a.length;i++)for(let j=0;j<i;j++){
  let x=a[i].x-a[j].x,y=a[i].y-a[j].y,d=Math.hypot(x,y)||.001,s=G[i].sim[j]
  let force=.000082/(d*d+.00001)+Math.max(.116-d,0)*.52-(s>.14?s*s*.032*d:0)
  let v=Math.min(force,.095)/d
  moves[i][0]+=x*v;moves[j][0]-=x*v;moves[i][1]+=y*v;moves[j][1]-=y*v
 }
 a.forEach((p,i)=>{let rate=.7*(1-it/240);p.x+=moves[i][0]*rate;p.y+=moves[i][1]*rate})
 }
 for(let k of ['x','y']){let min=Math.min(...a.map(p=>p[k])),max=Math.max(...a.map(p=>p[k]));a.forEach(p=>p[k]=(p[k]-min)/(max-min))}
 return a
}
const pos=layout()
let zoom=1,dx=0,dy=0,redraw=()=>{}
function startMap(){
 const canvas=$('pxsky');if(!canvas||!canvas.getContext)return
 const c=canvas.getContext('2d');if(!c)return
 const tip=$('pxtip'),r=seeded(9311),stars=Array.from({length:490},()=>[r(),r(),r()])
 let W,H,points=[],hover=-1,drag=null
 function draw(){
 W=canvas.clientWidth;H=canvas.clientHeight
 if(!W||!H)return
 const scale=Math.min(window.devicePixelRatio||1,2)
 canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);c.setTransform(scale,0,0,scale,0,0)
 const shown=active(),allowed=new Set(shown.map(g=>g.i)),selection=G[sel]
 const nw=W-48,nh=H-116
 let boundX=Math.max(0,(zoom-1)*nw/2+12),boundY=Math.max(0,(zoom-1)*nh/2+12)
 dx=Math.min(boundX,Math.max(-boundX,dx));dy=Math.min(boundY,Math.max(-boundY,dy))
 points=pos.map((p,i)=>({x:W*.5+(p.x-.5)*nw*zoom+dx,y:H*.5+(p.y-.5)*nh*zoom+dy,g:G[i],r:2.4+Math.log10(G[i].n)*.85}))
 const lens=(x,y,r,color)=>{let t=c.createRadialGradient(x,y,0,x,y,r);t.addColorStop(0,color);t.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=t;c.fillRect(x-r,y-r,r*2,r*2)}
 for(let j=0;j<6;j++){let ps=points.filter(p=>p.g.k===j),avg=k=>ps.reduce((s,p)=>s+p[k],0)/ps.length;lens(avg('x'),avg('y'),Math.min(W,H)*.41*zoom,colors[j]+(group>=0&&group!==j?'09':'20'))}
 for(let [x,y,t] of stars){c.fillStyle='rgba(194,214,255,'+(.09+t*.4)+')';c.fillRect(x*W,y*H,t*1.5,t*1.5)}
 c.save();c.beginPath();c.rect(0,37,W,H-82);c.clip()
 const path=(p,q,stroke,thick,arc=false)=>{c.beginPath();c.moveTo(p.x,p.y);if(arc)c.quadraticCurveTo((p.x+q.x)*.5+(q.y-p.y)*.18,(p.y+q.y)*.5+(p.x-q.x)*.18,q.x,q.y);else c.lineTo(q.x,q.y);c.strokeStyle=stroke;c.lineWidth=thick;c.stroke()}
 for(let p of points)if(allowed.has(p.g.i))for(let g of p.g.near.slice(0,3))if(allowed.has(g.i)&&p.g.sim[g.i]>.12)path(p,points[g.i],colors[p.g.k]+'33',.85)
 const focus=points[hover<0?sel:hover],neighbors=focus.g.near.filter(g=>allowed.has(g.i)).slice(0,4)
 if(allowed.has(focus.g.i))for(let g of neighbors)path(focus,points[g.i],colors[focus.g.k]+'a0',1.25,true)
 function circ(p,r,color,fill){c.beginPath();c.arc(p.x,p.y,r,0,Math.PI*2);if(fill){c.fillStyle=color;c.fill()}else{c.strokeStyle=color;c.lineWidth=1.2;c.stroke()}}
 for(let p of points){
 let i=p.g.i,col=colors[p.g.k],a=allowed.has(i)
 if(!a){circ(p,2,'#a8b6d92a',true);continue}
 let radius=p.r*(i===sel?1.5:1)
 if(i===sel||i===hover){lens(p.x,p.y,38,col+'80');circ(p,radius+6,'#ffffffd9',false);circ(p,radius+10,col+'55',false)}
 if(pins.includes(i))circ(p,radius+3,'#fff',false)
 c.globalAlpha=bans.includes(i)?.32:1
 c.shadowColor=col;c.shadowBlur=10
 circ(p,radius,col,true);c.shadowBlur=0
 if(p.g.ref)circ(p,radius*.59,'#101529',true)
 c.globalAlpha=1
 }
 let boxes=points.filter(p=>allowed.has(p.g.i)&&p.g.i!==sel).map(p=>[p.x-p.r-1,p.y-p.r-1,p.x+p.r+1,p.y+p.r+1])
 let order=Array.from(new Set([sel,hover,...pins,...neighbors.map(g=>g.i),...shown.slice().sort((a,b)=>b.n-a.n).map(g=>g.i)]))
 let drawn=0
 for(let i of order){
 if(i<0||!allowed.has(i))continue
 let p=points[i],txt=tiny(p.g),hot=i===sel
 if(p.x<0||p.y<38||p.x>W||p.y>H-44)continue
 c.font=(hot?'600 13':'500 11.5')+'px system-ui'
 let tw=c.measureText(txt).width+12,th=hot?24:19
 if(tw>W-12)continue
 let offs=[[p.x-tw/2,p.y-p.r-th-8],[p.x-tw/2,p.y+p.r+7],[p.x+p.r+7,p.y-th/2],[p.x-tw-p.r-7,p.y-th/2]]
 for(let [xx,y] of offs){
 let x=Math.min(W-5-tw,Math.max(5,xx))
 if(y<39||y+th>H-46)continue
 if(!hot&&boxes.some(b=>x<b[2]+3&&x+tw>b[0]-3&&y<b[3]+3&&y+th>b[1]-3))continue
 c.fillStyle=hot?'#f8fbff':'#0b1120df';c.beginPath();if(c.roundRect)c.roundRect(x,y,tw,th,6);else c.rect(x,y,tw,th);c.fill()
 c.fillStyle=hot?'#0e1629':'#e0e9fc';c.textBaseline='middle';c.fillText(txt,x+6,y+th/2);boxes.push([x,y,x+tw,y+th]);drawn++;break
 }
 if(drawn>Math.max(7,W*H/19000)*zoom)break
 }
 c.restore()
 $('pxz').textContent=Math.round(zoom*100)+'%'
 }
 function nearest(e){let b=canvas.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top,best=21,id=-1;for(let p of points){if(!match(p.g)||p.y<37||p.y>H-45)continue;let d=Math.hypot(x-p.x,y-p.y);if(d<best){best=d;id=p.g.i}}return id}
 function hide(){hover=-1;tip.hidden=true}
 canvas.onpointerdown=e=>{canvas.setPointerCapture?.(e.pointerId);drag=[e.clientX,e.clientY,dx,dy];hide()}
 canvas.onpointermove=e=>{
 if(drag){dx=drag[2]+e.clientX-drag[0];dy=drag[3]+e.clientY-drag[1];draw();return}
 let id=nearest(e);if(hover===id)return;hover=id;tip.hidden=id<0
 if(id>=0){let p=points[id],g=p.g;tip.innerHTML='<b>'+str(g.name)+'</b><br>'+g.pct+'% · '+f(g.n)+' reviews';tip.style.left=Math.max(5,Math.min(W-tip.offsetWidth-5,p.x+10))+'px';tip.style.top=Math.max(5,p.y-tip.offsetHeight-16)+'px'}
 draw()
 }
 canvas.onpointerup=e=>{
 let tapped=drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<7;drag=null;hide()
 if(tapped){let id=nearest(e);if(id>=0){sel=id;let jump=$('pxjump');if(jump)jump.value=String(id);$('pxprofile').innerHTML=profile(G[id]);showArts()}}
 draw()
 }
 canvas.onpointercancel=()=>{drag=null;hide();draw()};canvas.onpointerleave=()=>{hide();draw()}
 let observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(draw):null;observer?.observe(canvas);draw();redraw=draw;stopMap=()=>{observer?.disconnect();redraw=()=>{}}
}
function atlas(){
 let list=active();if(list.length&&!list.some(g=>g.i===sel))sel=list[0].i
 main.innerHTML=toolbar()+'<div class="mapgrid"><div class="sky"><canvas id="pxsky" role="img" aria-label="Map of 100 games. Games that players describe the same way sit closer together. Use the game selector below for keyboard access."></canvas><div class="mapline"><span class="tag">'+list.length+' games</span><span class="mini" style="color:#d1dcf3">● Candidate &nbsp; ○ On Arcade</span></div><div class="status"><span>Drag to pan</span><div class="zoom">'+btn('−','out','','aria-label="Zoom out"')+btn('100%','home','','id="pxz" aria-label="Recenter"')+btn('+','in','','aria-label="Zoom in"')+'</div></div><div hidden class="floating" id="pxtip"></div></div><div class="cardx" id="pxprofile" aria-live="polite">'+(list.length?profile(G[sel]):'<div class="inside">No matching games. '+btn('Clear filters','clear','hl')+'</div>')+'</div></div>'+legend()+'<div class="toolbar"><select id="pxjump" aria-label="Inspect a game" '+(list.length?'':'disabled')+' style="flex:1;max-width:100%">'+list.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(g=>'<option value="'+g.i+'" '+(g.i===sel?'selected':'')+'>'+str(g.name)+'</option>').join('')+'</select><div class="mini">Bigger means more reviews. Lines join games that players describe the same way.</div></div>'
 startMap()
}

function detail(){
 let g=G[sel],arr=g.near.filter(o=>!!o.ref!==!!g.ref).slice(0,5),note=notes[g.i]
 main.innerHTML='<div class="inside"><div class="spread">'+btn('Back to the map','atlas','hl')+'<span class="tag">'+mark(g,note?.[0])+'</span></div><div class="half mt"><div class="cardx">'+drawArt(g)+'<div class="inside"><h2>'+str(g.name)+'</h2><p class="mini mt2">'+str(g.dev)+' · '+str(g.date)+'</p><div class="mini mt2">Publisher · '+str(g.pub)+'</div><div class="mt"><h4>What players think</h4><div class="keyval mt2">'+g.pct+'% <span>of '+f(g.n)+' '+(g.scope==='English'?'English':'')+' reviews are positive</span></div><div class="mini mt2">'+(g.rn?'Lately: '+g.rpct+'% of '+f(g.rn)+' reviews.<br>':'')+langLine(g)+'</div></div>'+linkList(g)+pinButtons(g)+'</div></div><div><h3>'+(g.ref?'On Arcade':'What I’d check')+'</h3><div class="mt2">'+str(note?.[1]||(g.ref?'One of the 30 I compared the others with.':probes[g.k]))+'</div><div class="mini mt">'+str(note?.[2]||(g.ref?'It was on Arcade when I looked. The catalog changes.':'I haven’t checked who holds the rights or whether a phone version is planned.'))+'</div><div class="sep spread"><h4>Score</h4><b>'+Math.round(wscore(g))+' out of 100</b></div>'+labels.map((l,i)=>'<div class="spread mini mt2"><span>'+(i===3?'Like a game on Arcade':l)+'</span><span>'+pct(g.parts[i])+'</span></div><div class="bar"><i style="width:'+pct(g.parts[i])+'"></i></div>').join('')+'<div class="mini mt">My guess at how hard it is to bring to touch: '+['','easy','some work','hard'][g.t]+'.</div></div></div><div class="sep half"><div><h3>'+(g.ref?'Candidates like it':'Games like it on Arcade')+'</h3>'+arr.map(o=>lineFor(o,pct(g.sim[o.i]),o.tags.filter(t=>g.vec[t]>0).slice(0,3).join(' · '))).join('')+'</div><div><h3>How players describe it</h3><div class="pills mt">'+g.tags.map((t,j)=>btn(str(t),'tag:'+j,'flag '+(arr[0].vec[t]&&g.vec[t]?'yes':''))).join('')+'</div><p class="mini mt">Highlighted words also describe the first game in that list. Pick one to search the map.</p></div></div><div class="spread sep">'+btn('Describe a game','pitch','ctl')+btn('Pick three','slate','ctl on')+'</div></div>'
}
function board(){
 let rows=active().sort([(a,b)=>wscore(b)-wscore(a),(a,b)=>b.n-a.n,(a,b)=>b.lo-a.lo,(a,b)=>b.match-a.match][sort])
 let start=10*pager
 if(start>=rows.length)pager=start=0
 main.innerHTML=toolbar()+legend()+'<div class="inside"><div class="spread"><h3>'+rows.length+' games</h3><select id="pxsort" aria-label="Rank games">'+['Score','Most reviews','Best reviewed','Most like Arcade'].map((v,i)=>'<option value="'+i+'" '+(i===sort?'selected':'')+'>'+v+'</option>').join('')+'</select></div><div class="axis mini"><span>Game</span><span>Reviews</span><span>Liked</span><span>Like Arcade</span><span>Score</span></div>'+rows.slice(start,start+10).map(g=>btn('<div><div class="chip">'+glyph(g)+' <b>'+str(tiny(g))+'</b></div><div class="mini">'+str(g.dev)+' · '+mark(g)+'</div></div><span>'+f(g.n)+'</span><span>'+g.pct+'%</span><span>'+pct(g.match)+'</span><b class="hl">'+Math.round(wscore(g))+'</b>','detail:'+g.i,'axis rankrow')).join('')+'<div class="sep spread">'+btn('Previous','prev','ctl',start?'':'disabled')+'<span class="mini">'+(rows.length?start+1:0)+'–'+Math.min(start+10,rows.length)+' of '+rows.length+'</span>'+btn('Next','next','ctl',start+10>=rows.length?'disabled':'')+'</div><div class="mini mt">Scores a few points apart are close enough to call a tie. Reviews are from Steam.</div></div>'
}
function scenarios(){
 return '<div class="line mt">'+priorities.map((s,i)=>btn(s,'preset:'+i,'ctl','aria-pressed="'+(String(weights)===String(presets[i]))+'"')).join('')+'</div>'
}
function slate(){
 main.innerHTML='<div class="inside"><div class="spread"><h2>Pick three</h2>'+btn('Start over','reset','mini')+'</div>'+scenarios()+'<div class="cardx inside mt"><div class="sliders">'+labels.map((l,i)=>'<label><div class="spread mini">'+(i===3?'<span>New</span><span>Familiar</span>':l)+'</div><input aria-label="'+(i===3?'New to Arcade or familiar':l)+'" type="range" min="'+(i===3?-60:0)+'" max="60" value="'+weights[i]+'" data-weight="'+i+'"></label>').join('')+'</div><div class="spread sep"><label class="line mini">Touch work, up to<select id="pxcap">'+[3,4,5,6,7,8,9].map(n=>'<option '+(n===budget?'selected':'')+' value="'+n+'">'+n+' of 9</option>').join('')+'</select></label><label class="switch mini"><input type="checkbox" id="pxunique" '+(distinct?'checked':'')+'>Three different kinds</label><label class="line mini">Avoid games that are alike<select id="pxpen">'+[[0,'no'],[16,'a little'],[50,'a lot']].map(([n,t])=>'<option value="'+n+'" '+(penalty===n?'selected':'')+'>'+t+'</option>').join('')+'</select></label></div><div class="line mt"><select style="flex:1;min-width:140px" id="pxpin" aria-label="Choose a game that must be in" '+(pins.length===3?'disabled':'')+'><option value="">Must include…</option>'+C.filter(g=>!pins.includes(g.i)).sort((a,b)=>a.name.localeCompare(b.name)).map(g=>'<option value="'+g.i+'">'+str(g.name)+'</option>').join('')+'</select>'+'</div><div class="mini mt2">Six games start out set aside: three with bad timing and three you can only play on iPhone through Netflix or Crunchyroll. Open each one to see why.</div>'+((pins.length||bans.length)?'<div class="line mt">'+pins.map(i=>btn('In: '+str(tiny(G[i]))+' ×','pin:'+i,'flag yes')).join('')+bans.map(i=>btn('Set aside: '+str(tiny(G[i]))+' ×','ban:'+i,'flag')).join('')+'</div>':'')+'</div><div aria-live="polite" id="pxslate"></div></div>'
 results()
}
function results(){
 let {checked,valid,best}=solve(weights,budget,pins,bans,penalty,distinct),top=best[0]
 let s='<div class="spread mt"><h3>My top three with these settings</h3><span class="mini">out of '+f(valid)+' that fit</span></div>'
 if(!top){$('pxslate').innerHTML=s+'<div class="call mt">Nothing fits. Allow more touch work, or drop one of your must-haves.</div>';return}
 s+='<div class="third mt">'+top.team.map(g=>'<div class="cardx">'+drawArt(g)+'<div class="inside"><div class="mini chip">'+glyph(g)+buckets[g.k]+'</div><h3 class="mt2">'+btn(str(tiny(g)),'detail:'+g.i,'')+'</h3><div class="mini mt2">'+str(g.dev)+'</div><div class="mt spread"><div class="keyval">'+Math.round(wscore(g))+'</div><span class="mini">'+(g.phone?'already on iPhone':['','easy on touch','some touch work','hard on touch'][g.t])+'</span></div><div class="mini mt2">'+(notes[g.i]?.[0]||'Not checked yet')+'</div><div class="spread mt">'+btn(pins.includes(g.i)?'Remove':'Must have','pin:'+g.i,'sidebtn')+btn('Set aside','ban:'+g.i,'mini')+'</div></div></div>').join('')+'</div>'
 s+='<div class="sep spread"><h3>Would the picks change?</h3>'+btn('Try 16 versions','sweep','ctl','id="pxrun"')+'</div><div class="mini mt2">Turns each of the four sliders up and down by a third, in every combination.</div><div id="pxstress"></div><div class="sep spread"><h3>What if my touch guesses are wrong?</h3>'+btn('Test my guesses','guess','ctl','id="pxrun2"')+'</div><div class="mini mt2">Moves each touch rating I guessed one step easier and one step harder, one game at a time. Games already on iPhone keep theirs.</div><div id="pxguess"></div>'
 s+='<div class="sep"><h3>Just as good, more or less</h3>'+best.slice(1).map(b=>'<div class="mt2">'+b.team.map(g=>btn(str(tiny(g)),'detail:'+g.i,'hl')).join(', ')+'</div>').join('')+(best.length===1?'<div class="mini mt2">Nothing else fits.</div>':'')+'</div><div class="mini mt">The score is a way to start a conversation. It can’t tell you if a game is fun on a phone. Playing it can.</div>'
 $('pxslate').innerHTML=s;showArts()
}
function test(mode){
 let two=mode==='guess',v=version,run=$(two?'pxrun2':'pxrun');run.disabled=true;run.textContent='Trying…'
 setTimeout(()=>{
 if(v!==version||view!=='slate')return
 let out=two?guess(weights,budget,pins,bans,penalty,distinct):sweep(weights,budget,pins,bans,penalty,distinct),freq=out.freq,valid=two?out.tests:out.valid
 $(two?'pxguess':'pxstress').innerHTML=C.filter(g=>freq[g.i]).sort((a,b)=>freq[b.i]-freq[a.i]).map(g=>'<div class="spread mt2">'+btn(str(tiny(g))+(pins.includes(g.i)?' (must have)':''),'detail:'+g.i,'mini')+'<span class="mini">'+freq[g.i]+' / '+valid+'</span></div><div class="bar"><i style="width:'+pct(freq[g.i]/valid)+'"></i></div>').join('')+'<div class="mini mt2">How often each game made the top three.</div>'
 run.textContent='Done'
 },30)
}
function parseText(input){
 const norm=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
 const txt=' '+norm(input)+' '
 const terms=Object.keys(count).filter(t=>!skip.includes(t)&&txt.includes(' '+norm(t)+' ')).sort((a,b)=>txt.indexOf(' '+norm(a)+' ')-txt.indexOf(' '+norm(b)+' ')||b.length-a.length)
 return terms.filter(t=>!terms.some(o=>o!==t&&norm(o).length>norm(t).length&&(' '+norm(o)+' ').includes(' '+norm(t)+' ')))
}
function pitch(){
 main.innerHTML='<div class="inside"><h2>Describe a game</h2><p class="summary mt2">Write what a game is like and see what it’s close to, on Arcade and off it.</p><textarea class="mt" id="pxtext" aria-label="Your description" maxlength="3000">'+str(scanText)+'</textarea><div class="line mt2">'+btn('Village builder','sample:0','sidebtn')+btn('Party game','sample:1','sidebtn')+btn('Space tactics','sample:2','sidebtn')+'</div><div id="pxhits" aria-live="polite"></div></div>'
 scan()
}
function scan(){
 let words=parseText(scanText),v=vector(words),matches=G.map(g=>({g,u:dot(v,g.vec)})).filter(x=>x.u>0).sort((a,b)=>b.u-a.u)
 let block=(t,b)=>'<div><h3>'+t+'</h3>'+matches.filter(x=>!!x.g.ref===b).slice(0,5).map(({g,u})=>lineFor(g,pct(u),words.filter(t=>g.vec[t]).join(' · '))).join('')+'</div>'
 $('pxhits').innerHTML='<div class="pills mt">'+words.map(t=>'<span class="flag yes">'+str(t)+'</span>').join('')+'</div>'+(words.length?'<div class="half mt">'+block('On Arcade',true)+block('Not on Arcade',false)+'</div>':'<div class="call mt">Nothing matched yet. Try “deckbuilding”, “puzzle”, “cozy” or “local co-op”.</div>')+'<div class="mini mt">It looks for the words players use as tags on Steam, so plain words like “puzzle” work best. What you type stays on your device.</div>'
}

function method(){
 const rows=[
 ['The games','I chose 100 games from Steam: 30 that have been on Arcade and 70 I was curious about. It’s my list, so it reflects my taste. I left out big licensed brands like LEGO and NBA on purpose, because those start with a brand deal. Arcade adds plenty of them.'],
 ['What makes two games alike','Players tag games on Steam with words like “cozy” or “deckbuilding”. Games that share unusual tags count as more alike than games that share common ones. On the map, closer means more alike, roughly.'],
 ['Well reviewed','The share of positive Steam reviews, marked down a little when there are only a few of them.'],
 ['Widely played','How many Steam reviews a game has. It hints at how many people played it on a computer. It says nothing about phones.'],
 ['Easy on touch','For 22 candidates already on iPhone, the touch version exists, and each one shows its App Store rating. For the rest it’s my guess: placing and tapping is easy, mixed controls are some work, and fast or precise games are hard. Change your mind about one game and its score can move a lot, so Pick three can test every guess one step either way.'],
 ['Set aside at the start','Six games start out set aside. Three have timing problems: a phone version on the way, a game that just left Netflix, and one still in Early Access. Three can only be played on iPhone through Netflix or Crunchyroll. You can bring any of them back.'],
 ['New or familiar','How close a game is to its nearest neighbor on Arcade. One slider covers both, because more of one is less of the other.'],
 ['Pick three','The tool tries every group of three that fits your settings and keeps the best ones. Groups within a point or two of each other are a tie.'],
 ['When','Reviews and tags are from December 22, 2026. Languages and the iPhone check are from December 25. Little landscapes are drawn by code.']]
 main.innerHTML='<div class="inside"><h2>How it works</h2>'+rows.map(([h,t])=>'<div class="sep"><h4>'+h+'</h4><p class="mt2 summary">'+str(t)+'</p></div>').join('')+'<div class="line mt">'+href('https://developer.apple.com/videos/play/meet-with-apple/244/','Apple’s talk on how Arcade works')+'</div><div class="line mt">'+btn('See all 100','board','ctl')+btn('Show the data','raw','ctl')+'</div><div id="pxraw"></div></div>'
}
function render(){
 version++;stopMap()
 $('pxnav').innerHTML=[['atlas','Map'],['board','List'],['slate','Pick three'],['pitch','Describe a game']].map(([v,n])=>btn(n,v,'','aria-pressed="'+(v===view)+'"')).join('')
 ;({atlas,detail,slate,pitch,board,method})[view]();showArts()
}
function center(){zoom=1;dx=0;dy=0}
function clear(){query='';group=-1;kind=0;pager=0;center()}
function handle(action){
 let [cmd,num]=action.split(':'),i=+num
 if(['atlas','board','slate','pitch','method'].includes(cmd)){view=cmd;if(cmd==='atlas'){clear()} }
 else if(cmd==='group'){group=group===i?-1:i;pager=0;center()}
 else if(cmd==='clear')clear()
 else if(cmd==='tag'){let t=G[sel].tags[i];clear();query=t;view='atlas'}
 else if(cmd==='detail'||cmd==='show'){sel=i;view=cmd==='detail'?'detail':'atlas';if(!match(G[i]))clear();center()}
 else if(cmd==='pin'){if(pins.includes(i))pins=pins.filter(j=>j!==i);else if(pins.length<3){pins.push(i);bans=bans.filter(j=>j!==i)}}
 else if(cmd==='ban'){if(bans.includes(i))bans=bans.filter(j=>j!==i);else{bans.push(i);pins=pins.filter(j=>j!==i)}}
 else if(cmd==='reset'){pins=[];bans=[13,22,37,33,23,64];budget=5;distinct=true;weights=presets[0].slice();penalty=16}
 else if(cmd==='preset')weights=presets[i].slice()
 else if(cmd==='prev')pager=Math.max(0,pager-1)
 else if(cmd==='next')pager++
 else if(cmd==='home'||cmd==='in'||cmd==='out'){
 if(cmd==='home')center();else{let old=zoom;zoom=Math.min(3.5,Math.max(1,zoom*(cmd==='in'?1.35:1/1.35)));dx*=zoom/old;dy*=zoom/old;if(zoom===1)center()}
 redraw();return
 }
 else if(cmd==='sample')scanText=['A relaxing city builder with puzzle elements, turn-based strategy, resource management and a cozy sandbox.','Local co-op, party game, family friendly, physics, funny, local multiplayer, casual.','Roguelike deckbuilder, sci-fi, turn-based tactics, card battler and space.'][i]
 else if(cmd==='sweep'){test();return}
 else if(cmd==='guess'){test('guess');return}
 else if(cmd==='raw'){$('pxraw').innerHTML='<textarea aria-label="Source dataset" readonly class="mt"></textarea>';$('pxraw').firstChild.value=JSON.stringify(raw,null,2);$('pxraw').firstChild.select();return}
 render()
}
root.addEventListener('click',e=>{let b=e.target.closest('button[data-action]');if(b&&root.contains(b))handle(b.dataset.action)})
root.addEventListener('input',e=>{
 let t=e.target
 if(t.id==='pxq'&&!e.isComposing){
 let end=t.selectionStart;query=t.value;pager=0;center();render();let q=$('pxq');q.focus({preventScroll:true});q.setSelectionRange(end,end)
 }else if(t.id==='pxtext'){scanText=t.value;scan()}
 else if(t.dataset.weight!==undefined){
 let j=+t.dataset.weight
 weights[j]=+t.value
 if(weights.every(w=>!w)){weights[j]=1;t.value='1'}
 version++
 root.querySelectorAll('[data-action^="preset:"]').forEach(b=>b.setAttribute('aria-pressed','false'));results()
 }
})
root.addEventListener('change',e=>{
 let t=e.target
 if(t.id==='pxjump'){sel=+t.value;center()}
 else if(t.id==='pxkind'){kind=+t.value;pager=0;center()}
 else if(t.id==='pxsort'){sort=+t.value;pager=0}
 else if(t.id==='pxcap')budget=+t.value
 else if(t.id==='pxunique')distinct=t.checked
 else if(t.id==='pxpen')penalty=+t.value
 else if(t.id==='pxpin'&&t.value!==''){handle('pin:'+t.value);return}
 else return
 render()
})
render()
})()
