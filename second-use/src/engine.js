(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SecondUseEngine=api;})(typeof self!=='undefined'?self:this,function(){
'use strict';
function clamp(x,lo,hi){return Math.max(lo,Math.min(hi,Number(x)||0));}
function seeded(i,k){let n=(i+1)*2654435761^(k+17)*2246822519;n=(n^(n>>>16))>>>0;n=Math.imul(n,3266489917)>>>0;return ((n^(n>>>13))>>>0)/4294967296;}
function simulate(support,fit,practice,n=240){support=clamp(support,1,5);fit=clamp(fit,1,5);practice=clamp(practice,1,5);n=Math.max(10,Math.min(5000,Math.floor(n)));
// Deliberately illustrative transition probabilities; NOT calibrated to published studies.
const p1=.64,p2=.21+fit*.085+support*.016,p3=.13+practice*.095+support*.025;
const rows=[];let trials=0,returns=0,habits=0;
for(let i=0;i<n;i++){let phase=0;if(seeded(i,1)<p1){phase=1;trials++;if(seeded(i,2)<p2){phase=2;returns++;if(seeded(i,3)<p3){phase=3;habits++;}}}rows.push(phase);}
return{n,licenses:n,trials,returns,habits,phases:rows,assumptions:{p1,p2,p3},warning:'Illustrative behavioral mechanism only; not a measured or calibrated adoption forecast.'};}
function checkDraft(body,story){let notes=[];const text=String(body||'').trim();if(text.length<50)notes.push('Add a concrete point; the draft is too short.');const tokens=text.match(/\b\d+(?:\.\d+)?%?\b/g)||[];
const original=story.linkedin+' '+story.x+' '+story.shortTitle+' '+story.carousel.join(' ')+' '+story.shorts.join(' ');
for(const n of [...new Set(tokens)]){if(!original.includes(n)&&n!=='2027')notes.push('New numeric claim '+n+' needs its own verified source.');}
if(/guarantee|every company|proves that|causes all|eliminates all/i.test(text))notes.push('Absolute or causal language needs verification.');if(!story.source)notes.push('Missing primary source.');return{ok:notes.length===0,notes,wordCount:text.split(/\s+/).filter(Boolean).length,characters:text.length};}
function postsFor(story,format){if(format==='linkedin')return story.linkedin;if(format==='x')return story.x;if(format==='short')return story.shorts.map((x,i)=>('0:'+String(i*5).padStart(2,'0')+' – '+x)).join('\n');if(format==='carousel')return story.carousel.map((x,i)=>`${i+1}. ${x}`).join('\n');throw new Error('Unknown channel');}
function srt(lines,seconds=5){const ts=s=>{let h=Math.floor(s/3600),m=Math.floor(s%3600/60),q=Math.floor(s%60);return [h,m,q].map(x=>String(x).padStart(2,'0')).join(':')+',000'};return lines.map((t,i)=>`${i+1}\n${ts(i*seconds)} --> ${ts((i+1)*seconds)}\n${t}\n`).join('\n');}
function calendar(stories){const schedule=[];let day=4;for(let week=0;week<4;week++){let a=stories[(week*2)%stories.length],b=stories[(week*2+1)%stories.length];for(const [n,format,story] of [[0,'linkedin',a],[2,'x',b],[4,week%2?'short':'carousel',a]]){let date=new Date(Date.UTC(2027,0,day+n));schedule.push({id:'w'+week+'-'+n,date:date.toISOString().slice(0,10),format,story:story.id,status:'Draft',owner:'Editorial review',metric:story.metric});}day+=7;}return schedule;}
function recap(event,notes,link){event=String(event||'').trim();notes=String(notes||'').trim();link=String(link||'').trim();if(!event||!notes)return{ok:false,text:'',reason:'Event and verified notes are required.'};if(!/^https?:\/\//.test(link))return{ok:false,text:'',reason:'Add the primary event/source URL before exporting.'};return{ok:true,text:`${event}\n\nThree things from the source:\n${notes.split('\n').filter(Boolean).slice(0,3).map((s,i)=>`${i+1}. ${s.replace(/^[-•\d.\s]+/,'')}`).join('\n')}\n\nWhat might this change about how teams practice AI at work?\n\nSource: ${link}\n\nEditorial review required: verify every observation against the linked source before posting.`};}
return{simulate,checkDraft,postsFor,srt,calendar,recap};
});
