import {JOBS,DEFAULT_PROFILE,DEMO_DATE,FRESHNESS_DAYS} from './data.js';
import {evaluate,sortResults,exportCsv} from './rules.js';

const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateLabel=d=>d?new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z')):'No date recorded';
let profile={...DEFAULT_PROFILE};
let view='all';
let sort='decision';
let saved=new Set();
let results=[];
let activeId=null;
let toastTimer;
let lastFocused;

const bookmark='<svg viewBox="0 0 16 18" fill="none" aria-hidden="true"><path d="M3 2h10v14l-5-3-5 3V2Z" stroke="currentColor" stroke-width="1.3"/></svg>';
const stateSymbol={pass:'✓',unknown:'?',fail:'×'};
const stateLabel={pass:'Matches',unknown:'Confirm',fail:'Conflict'};

function readProfile(){
  return {level:$('#level').value,state:$('#state').value,term:$('#term').value,hours:Number($('#hours').value),remote:$('#remote').checked,paid:$('#paid').checked};
}
function setProfile(next){
  profile={...next};
  for(const name of ['level','state','term','hours']) $('#'+name).value=String(profile[name]);
  for(const name of ['remote','paid']) $('#'+name).checked=profile[name];
  render();
}
function notify(message){
  clearTimeout(toastTimer);$('#toast').textContent=message;$('#toast').hidden=false;
  toastTimer=setTimeout(()=>{$('#toast').hidden=true},3500);
}
function saveButton(id,large=false){
  return `<button class="${large?'secondary-button':'save-button'}" data-save="${id}" aria-pressed="${saved.has(id)}" aria-label="${saved.has(id)?'Remove':'Save'} ${escapeHtml(JOBS.find(j=>j.id===id).title)} ${saved.has(id)?'from':'to'} shortlist">${large?'':bookmark}<span>${saved.has(id)?'Saved':'Save'+(large?' to shortlist':'')}</span></button>`;
}
function card(result){
  const {job,decision,label,reason,gates,checkedAt}=result;
  return `<article class="job-card" aria-labelledby="title-${job.id}"><div class="card-main"><div class="card-top"><div><div class="company-row"><span class="company-icon" aria-hidden="true">${job.letter}</span><span class="company">${escapeHtml(job.company)}</span><span class="sample-tag">FICTIONAL</span></div><h3 id="title-${job.id}">${escapeHtml(job.title)}</h3><p class="job-meta"><span>${escapeHtml(job.locationLabel)}</span><span>${job.hours}h/week</span><span>${escapeHtml(job.payLabel)}</span></p></div>${saveButton(job.id)}</div><div class="status-line"><span class="badge ${decision}">${decision==='ready'?'✓':decision==='confirm'?'?':'×'} ${label}</span><p class="status-reason">${escapeHtml(reason)}</p></div><div class="gates" aria-label="Requirement checks">${gates.map(g=>`<span class="gate-chip ${g.state}" title="${escapeHtml(g.reason)}"><span aria-hidden="true">${stateSymbol[g.state]}</span><span>${g.label}<span class="sr-only">: ${stateLabel[g.state]}</span></span></span>`).join('')}</div></div><div class="card-footer"><button class="evidence-button" data-evidence="${job.id}" aria-label="See evidence for ${escapeHtml(job.title)} at ${escapeHtml(job.company)}">See evidence &amp; next step</button><span class="evidence-date">Example check: ${dateLabel(checkedAt)}</span></div></article>`;
}
function render(){
  results=sortResults(JOBS.map(j=>evaluate(j,profile)),sort);
  for(const key of ['ready','confirm','blocked']) $('#'+key+'-count').textContent=results.filter(r=>r.decision===key).length;
  $('#saved-count').textContent=saved.size;$('#export-count').textContent=saved.size;$('#export').disabled=saved.size===0;
  const shown=results.filter(r=>view==='all'||(view==='saved'?saved.has(r.job.id):r.decision===view));
  $('#job-list').innerHTML=shown.map(card).join('');
  $('#empty').hidden=shown.length>0;
  $('#empty-message').textContent=view==='saved'?'Save a role to keep its evidence and next questions together.':'Try changing your sample profile or return to all roles.';
  $('#results-description').textContent=`${shown.length} of ${JOBS.length} illustrative roles · ${view==='saved'?'Your saved selection':sort==='decision'?'Sorted by decision, then evidence date':'Sorted by employer-status evidence date'}`;
  $$('.view').forEach(b=>{const active=b.dataset.view===view;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
  if(activeId && $('#evidence-dialog').open) renderEvidence(activeId);
}
function renderEvidence(id){
  const r=results.find(x=>x.job.id===id),j=r.job;
  const conflicts=j.status.length>1 && new Set(j.status.map(s=>s.value)).size>1;
  $('#evidence-content').innerHTML=`<div class="evidence-header"><div class="company">${escapeHtml(j.company)} · Fictional employer</div><h2 id="evidence-title">${escapeHtml(j.title)}</h2><span class="badge ${r.decision}">${r.label}</span></div><p class="evidence-banner"><strong>${r.decision==='ready'?'Next step: review the full role.':r.decision==='confirm'?'Next step: resolve the open question.':'Next step: review the requirement conflict.'}</strong> ${escapeHtml(r.reason)}</p><div class="evidence-list">${r.gates.map(g=>`<section class="evidence-row"><div class="evidence-row-top"><h3>${g.label}</h3><span class="gate-result ${g.state}">${stateSymbol[g.state]} ${stateLabel[g.state]}</span></div><p>${escapeHtml(g.reason)}</p>${g.source?`<blockquote>${escapeHtml(g.source.text)}</blockquote><p class="source-line">ILLUSTRATIVE ${escapeHtml(g.source.type).toUpperCase()} · Checked ${dateLabel(g.source.date)}</p>`:'<p class="source-line">NO EXAMPLE EVIDENCE AVAILABLE</p>'}${g.key==='status'&&conflicts?`<p class="question">Source conflict: a job-board card says “open.” The newer board badge does not override the employer’s closed application page.</p>`:''}${g.question?`<p class="question"><strong>Question to resolve:</strong> ${escapeHtml(g.question)}</p>`:''}</section>`).join('')}</div><div class="evidence-bottom"><p>Illustrative evidence as of ${dateLabel(DEMO_DATE)}. This concept requests a status recheck after ${FRESHNESS_DAYS} days; that threshold is a testable product assumption.</p>${saveButton(id,true)}</div>`;
}
function showDialog(dialog){lastFocused=document.activeElement;dialog.showModal()}
function closeDialog(dialog){const evidenceId=activeId;dialog.close();if(dialog.id==='evidence-dialog')activeId=null;const target=lastFocused?.isConnected?lastFocused:(evidenceId?document.querySelector(`[data-evidence="${evidenceId}"]`):null);(target||$('.view.active')).focus()}

$('#profile-form').addEventListener('change',()=>{profile=readProfile();render()});
$('#profile-form').addEventListener('submit',e=>e.preventDefault());
$('#reset').addEventListener('click',()=>{view='all';sort='decision';$('#sort').value=sort;setProfile(DEFAULT_PROFILE);notify('Sample profile reset. Your saved roles are kept.')});
$('#scenario').addEventListener('click',()=>{view='all';setProfile({...DEFAULT_PROFILE,level:'undergraduate',state:'MI'});notify('Try the Michigan profile: location and education decisions have changed.')});
$('#sort').addEventListener('change',e=>{sort=e.target.value;render()});
$$('.view').forEach(b=>b.addEventListener('click',()=>{view=b.dataset.view;render()}));
$('#show-all').addEventListener('click',()=>{view='all';render();$('.view[data-view="all"]').focus()});
document.addEventListener('click',e=>{
  const save=e.target.closest('[data-save]');
  if(save){const id=save.dataset.save;const wasSaved=saved.has(id);if(wasSaved)saved.delete(id);else saved.add(id);render();notify(wasSaved?'Removed from your shortlist.':'Saved to your shortlist.');const replacement=document.querySelector(`#${activeId?'evidence-content':'job-list'} [data-save="${id}"]`);(replacement||$('.view.active')).focus();return}
  const evidence=e.target.closest('[data-evidence]');
  if(evidence){activeId=evidence.dataset.evidence;renderEvidence(activeId);showDialog($('#evidence-dialog'));return}
  const close=e.target.closest('[data-close]');if(close)closeDialog(close.closest('dialog'));
});
for(const id of ['brief-open','brief-open-bottom']) $('#'+id).addEventListener('click',()=>showDialog($('#brief-dialog')));
$$('dialog').forEach(d=>{
  d.addEventListener('cancel',e=>{e.preventDefault();closeDialog(d)});
  d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog(d)}});
});
$('#export').addEventListener('click',()=>{
  const csv=exportCsv(results.filter(r=>saved.has(r.job.id)),profile);
  const blob=new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8;'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='shortlist-illustrative-roles.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('Illustrative shortlist exported.');
});
render();
