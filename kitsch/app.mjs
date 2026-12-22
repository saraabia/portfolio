import {parseCSV, rate, eligibility, rankPosts, exportCSV} from './engine.mjs';
const $ = id => document.getElementById(id);
let posts = [], demoText = '', isDemo = true, selectedId = null, minimum = 5000;
const names = {saves:'saves',shares:'shares',comments:'comments'};
const formats = new Intl.NumberFormat('en-US');
const templates = {
  tutorial: {
    hook:'Your first wrap, one step at a time.',
    shots:'Show the ribbon position, then one section being wrapped in a continuous close-up. Label the step before moving to the other side. Follow the current product instructions; the creator should demonstrate rather than promise a result.',
    hypothesis:'A clear, continuous view of the wrapping step may make the tutorial more useful to revisit than a reveal-led opening.',
    cta:'Save the steps for your next try.'
  },
  routine: {
    hook:'The setup and the take-down, in one place.',
    shots:'Show the setup and removal in a simple sequence. State the actual conditions and elapsed time shown. Make cuts obvious, and keep the product and lighting consistent. Do not imply every viewer will get the same result.',
    hypothesis:'Showing both setup and removal may answer more practical questions than showing the finished style alone.',
    cta:'Which step would you want to see closer?'
  },
  kit: {
    hook:'Here is what comes in the set—and what does not.',
    shots:'Lay out the curling ribbon and two scrunchies, then show where each is used. If a claw clip is used, identify it as a separate accessory. Check the exact product version and current contents before recording.',
    hypothesis:'A clear view of the set and separate accessories may reduce uncertainty about what is needed to try the routine.',
    cta:'Save this setup checklist.'
  }
};

function announce(text) { $('liveMessage').textContent = text; }
function number(n) { return n == null ? '—' : formats.format(n); }
function score(n) { return n == null ? '—' : n.toFixed(1); }
function append(el,tag,text,cls) { const c=document.createElement(tag); c.textContent=text; if(cls)c.className=cls;el.append(c);return c; }

function selected() { return posts.find(p=>p.id===selectedId); }
function currentMetric() { return $('metric').value; }
function evaluationText() {
  const metric=currentMetric();
  return `Primary signal: ${metric} per 1,000 views on ${$('platform').value}. Compare posts with the same observation window, format, audience and paid-support conditions. Change one creative variable at a time. Use ${formats.format(minimum)} views only as a screening rule, not proof of significance. Check qualitative comments and brand fit before a production decision.`;
}
function useTemplate() {
  const t=templates[$('angle').value];
  for(const id of ['hook','shots','hypothesis','cta']) $(id).value=t[id];
  $('evaluation').value=evaluationText();
  $('workflow').selectedIndex=0;
}
function renderEvidence() {
  const p=selected(); if(!p)return;
  const metric=currentMetric(), result=rate(p,metric), state=eligibility(p,metric,minimum);
  $('selectedTitle').textContent=p.title;
  $('selectedRate').textContent=result==null ? 'Rate unavailable' : `${score(result)} ${metric} / 1,000 views`;
  $('selectedStatus').textContent=`${p.platform} · ${number(p.views)} views · ${state}${state==='Eligible'?' for descriptive comparison':''}. ${isDemo?'Fictional example.':'Imported counts; not independently verified.'}`;
  const meaning={saves:'A higher save rate may suggest material people want to revisit. Review what was actually shown before choosing a follow-up.',shares:'A higher share rate may suggest a reason to pass the post along. Inspect context and comments; sharing is not always endorsement.',comments:'A higher comment rate may suggest a question, debate or confusion. Read the comments before treating more conversation as a good result.'};
  $('signalMeaning').textContent=meaning[metric];
}
function choosePost(id) {
  selectedId=id;
  const p=selected();
  const lower=p.title.toLowerCase();
  $('angle').value=/set|inside|detail|closer/.test(lower)?'kit':/routine|overnight|setup|diary/.test(lower)?'routine':'tutorial';
  renderReview(false);useTemplate();
  announce(`Selected ${p.title}. A proposed brief is ready below.`);
}
function renderReview(resetBrief=true) {
  const platform=$('platform').value, metric=currentMetric();
  const visible=posts.filter(p=>p.platform===platform);
  const ranked=rankPosts(posts,platform,metric,minimum);
  if(!visible.some(p=>p.id===selectedId))selectedId=(ranked[0]||visible[0])?.id||null;
  $('eligibleCount').textContent=String(ranked.length);
  $('topRate').textContent=ranked.length?score(rate(ranked[0],metric)):'—';
  $('rateLabel').textContent=`${metric} per 1,000 views · highest eligible`;
  $('metricHeader').textContent=`${metric} / 1k`;
  $('recommendation').textContent=ranked.length>1?`Start with “${ranked[0].title}” and compare it with “${ranked.at(-1).title}”. What changed in the idea, execution or distribution?`:ranked.length===1?'Only one post meets this review rule. Collect a comparable observation before interpreting a pattern.':'No posts meet this review rule. Check missing counts or the minimum-view setting; do not treat missing results as zero.';
  const body=$('postRows');body.replaceChildren();
  const order=[...ranked,...visible.filter(p=>!ranked.some(r=>r.id===p.id))];
  for(const p of order){
    const tr=document.createElement('tr');if(p.id===selectedId)tr.className='selected';
    let td=append(tr,'td','');append(td,'strong',p.title);append(td,'small',p.format);
    append(tr,'td',number(p.views));
    append(tr,'td',score(rate(p,metric)),'metric-cell');
    const state=eligibility(p,metric,minimum);td=append(tr,'td','');append(td,'span',state,'status'+(state==='Eligible'?' eligible':''));
    td=append(tr,'td','');const button=append(td,'button',p.id===selectedId?'Selected':'Use signal →','post-select');
    button.type='button';button.setAttribute('aria-pressed',String(p.id===selectedId));button.setAttribute('aria-label',`Use ${p.title} in a proposed brief`);button.addEventListener('click',()=>choosePost(p.id));body.append(tr);
  }
  renderEvidence();
  if(resetBrief){$('evaluation').value=evaluationText();}
}
function download(text,filename,type='text/plain;charset=utf-8') {
  const blob=new Blob([text],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);announce(`Downloaded ${filename}.`);
}
function buildBrief() {
  const p=selected(), metric=currentMetric();
  return `KITSCH CREATIVE REVIEW — PROPOSED CREATOR BRIEF\nIndependent application work sample by Sara Abia\n\nDATA CONTEXT\n${isDemo?'Fictional demonstration data; not Kitsch results.':'User-imported data; not independently verified.'}\nSource concept: ${p.title}\nPlatform: ${p.platform}\nViews: ${number(p.views)}\nSignal: ${score(rate(p,metric))} ${metric} per 1,000 views\nReview status: ${eligibility(p,metric,minimum)}\nMinimum-view screening rule: ${minimum}\n\nOPENING HOOK\n${$('hook').value}\n\nWHAT TO SHOW\n${$('shots').value}\n\nQUESTION TO TEST\n${$('hypothesis').value}\n\nCALL TO ACTION\n${$('cta').value}\n\nWORKFLOW\n${$('workflow').value}\n\nEVALUATION PLAN\n${$('evaluation').value}\n\nBEFORE PRODUCTION\nConfirm creator agreement, usage rights, current product instructions and claims. This is a proposed experiment, not produced content or a proven campaign. Engagement rates do not establish sales, causal impact or statistical significance.\n\nSOURCE\nhttps://www.mykitsch.com/products/satin-heatless-curling-set-charcoal\n`;
}
function loadPosts(text,demo) {
  const parsed=parseCSV(text);posts=parsed;isDemo=demo;selectedId=null;
  $('downloadBrief').disabled=false;$('exportReview').disabled=false;
  const platforms=[...new Set(posts.map(p=>p.platform))];
  $('platform').replaceChildren(...platforms.map(name=>{const o=document.createElement('option');o.value=name;o.textContent=name;return o;}));
  $('datasetNotice').replaceChildren();
  append($('datasetNotice'),'strong',demo?'Fictional demo data. ':'Your imported data. ');
  $('datasetNotice').append(document.createTextNode(demo?'These are invented posts and metrics, not Kitsch’s results.':'Counts are processed in this page and are not independently verified.'));
  renderReview();choosePost(selectedId);
}

$('platform').addEventListener('change',()=>{selectedId=null;renderReview();useTemplate();});
$('metric').addEventListener('change',()=>renderReview());
$('minimum').addEventListener('change',()=>{const value=Number($('minimum').value);if(!Number.isSafeInteger(value)||value<0||$('minimum').value===''){$('minimum').setCustomValidity('Enter a non-negative whole number.');$('minimum').reportValidity();return;}$('minimum').setCustomValidity('');minimum=value;renderReview();});
$('angle').addEventListener('change',useTemplate);
$('briefForm').addEventListener('submit',e=>e.preventDefault());
$('openImport').addEventListener('click',()=>{$('importError').textContent='';$('importDialog').showModal();});
$('importCsv').addEventListener('click',()=>{try{loadPosts($('csvInput').value,false);$('importDialog').close();announce(`Loaded ${posts.length} posts.`);}catch(e){$('importError').textContent=e.message;}});
$('downloadTemplate').addEventListener('click',()=>download('title,platform,format,views,saves,shares,comments\r\nYour post,TikTok,Tutorial,10000,100,30,20\r\nAnother post,Instagram,Routine,15000,,45,15','creative-review-template.csv','text/csv;charset=utf-8'));
$('resetDemo').addEventListener('click',()=>{minimum=5000;$('minimum').value='5000';$('metric').value='saves';loadPosts(demoText,true);announce('Fictional demo restored. Brief edits were reset.');});
$('exportReview').addEventListener('click',()=>download(exportCSV(posts.filter(p=>p.platform===$('platform').value),currentMetric(),minimum),`creative-review-${isDemo?'fictional-demo':'imported'}-${$('platform').value.toLowerCase()}.csv`,'text/csv;charset=utf-8'));
$('downloadBrief').addEventListener('click',()=>download(buildBrief(),'kitsch-proposed-creator-brief.txt'));
try{const response=await fetch('./demo.csv');if(!response.ok)throw new Error();demoText=await response.text();loadPosts(demoText,true);}catch{$('datasetNotice').textContent='Demo could not load. You can still import a CSV using the template.';$('resetDemo').disabled=true;$('downloadBrief').disabled=true;$('exportReview').disabled=true;}
