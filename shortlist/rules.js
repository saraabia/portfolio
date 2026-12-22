import {DEMO_DATE,FRESHNESS_DAYS} from './data.js';

const labels={ready:'Ready to review',confirm:'Confirm first',blocked:'Outside your filters'};
export const DECISION_LABELS=Object.freeze(labels);
const levelNames={graduate:'graduate students',undergraduate:'undergraduate students',recent:'recent graduates'};
const stateNames={CA:'California',NY:'New York',MI:'Michigan',TX:'Texas'};

export function ageInDays(date, reference=DEMO_DATE) {
  if(!date) return Infinity;
  const a=Date.parse(date+'T00:00:00Z');
  const b=Date.parse(reference+'T00:00:00Z');
  if(!Number.isFinite(a)||!Number.isFinite(b)||a>b) return Infinity;
  return Math.floor((b-a)/86400000);
}

// Source authority precedes recency. A newer job-board badge cannot override
// an employer's application status. If the employer evidence is old, ask again.
export function authoritativeStatus(items=[]) {
  const ranked=[...items].sort((a,b)=>{
    const authority=(b.authority==='employer')-(a.authority==='employer');
    return authority || String(b.date||'').localeCompare(String(a.date||''));
  });
  return ranked[0]||null;
}

export function evaluate(job, profile, reference=DEMO_DATE) {
  const gates=[];
  const add=(key,label,state,reason,source,question)=>gates.push({key,label,state,reason,source,question});
  const status=authoritativeStatus(job.status);
  const statusAge=status?ageInDays(status.date,reference):Infinity;
  if(!status || status.authority!=='employer') {
    add('status','Open status','unknown','An employer application status has not been confirmed.',status,'Is this role currently accepting applications on the employer’s own site?');
  } else if(statusAge>FRESHNESS_DAYS) {
    add('status','Open status','unknown',`The employer status was checked ${Number.isFinite(statusAge)?statusAge+' days ago':'on an invalid date'}; it needs a fresh check.`,status,'Is the employer still accepting applications?');
  } else if(status.value==='closed'||status.value==='hold') {
    add('status','Open status','fail',status.value==='closed'?'The employer application is closed.':'The employer has paused applications.',status);
  } else if(status.value==='open') {
    add('status','Open status','pass','The example employer evidence says applications are open.',status);
  } else {
    add('status','Open status','unknown','The employer application status is unclear.',status,'Is the role open, paused or closed?');
  }

  if(profile.remote && job.mode==='onsite') add('location','Location','fail','This role requires in-person work; your filter is remote only.',job.sources.location);
  else if(job.states===null||job.mode===null) add('location','Location','unknown','“Remote” does not confirm that '+stateNames[profile.state]+' is eligible.',job.sources.location,'Can this role be performed from '+stateNames[profile.state]+'?');
  else if(Array.isArray(job.states)&&!job.states.includes(profile.state)) add('location','Location','fail','The stated location rule excludes '+stateNames[profile.state]+'.',job.sources.location);
  else add('location','Location','pass',job.mode==='onsite'?'The example role is in Los Angeles; confirm your ability to attend.':'The location rule includes '+stateNames[profile.state]+'.',job.sources.location);

  if(!Array.isArray(job.levels)) add('education','Education','unknown','The posting does not confirm eligible education levels.',job.sources.education,'Are '+levelNames[profile.level]+' eligible?');
  else if(!job.levels.includes(profile.level)) add('education','Education','fail','The stated education requirement does not include '+levelNames[profile.level]+'.',job.sources.education);
  else add('education','Education','pass','The education requirement includes '+levelNames[profile.level]+'.',job.sources.education);

  if(!job.term) add('term','Term','unknown','The internship term is not stated.',job.sources.term,'Does the role cover your requested term?');
  else if(job.term!==profile.term) add('term','Term','fail',`This is a ${job.term==='spring'?'Spring':'Summer'} role, outside your selected term.`,job.sources.term);
  else add('term','Term','pass','The role covers your selected term.',job.sources.term);

  if(!Number.isFinite(job.hours)) add('hours','Hours','unknown','The required weekly hours are not stated.',job.sources.hours,'How many hours per week are required?');
  else if(job.hours>Number(profile.hours)) add('hours','Hours','fail',`This role requires ${job.hours} hours; your maximum is ${profile.hours}.`,job.sources.hours);
  else add('hours','Hours','pass',`${job.hours} hours per week is within your availability.`,job.sources.hours);

  if(!profile.paid) add('pay','Pay','pass','No wages requirement is selected. '+job.payLabel+'.',job.sources.pay);
  else if(job.pay===null||job.pay==='unknown') add('pay','Pay','unknown','Wages or salary have not been confirmed.',job.sources.pay,'Does the role pay wages or a salary, separate from expense reimbursement?');
  else if(job.pay!=='wages') add('pay','Pay','fail','An expense allowance does not meet your wages or salary requirement.',job.sources.pay);
  else add('pay','Pay','pass','The example posting confirms wages. '+job.payLabel+'.',job.sources.pay);

  const failures=gates.filter(g=>g.state==='fail');
  const unknowns=gates.filter(g=>g.state==='unknown');
  const decision=failures.length?'blocked':unknowns.length?'confirm':'ready';
  const blockers=failures.length?failures:unknowns;
  const reason=decision==='ready'?'All six checks match your filters. Review the role and requirements next.':blockers[0].reason+(blockers.length>1?` ${blockers.length-1} more ${decision==='blocked'?'conflict'+(blockers.length>2?'s':''):'question'+(blockers.length>2?'s':'')} in the evidence card.`:'');
  return {job,gates,decision,label:labels[decision],reason,failures,unknowns,status,checkedAt:status?.date||'',statusAge};
}

export function sortResults(results, mode='decision') {
  const ranks={ready:0,confirm:1,blocked:2};
  return [...results].sort((a,b)=>{
    if(mode==='decision'&&a.decision!==b.decision) return ranks[a.decision]-ranks[b.decision];
    return String(b.checkedAt).localeCompare(String(a.checkedAt))||a.job.company.localeCompare(b.job.company);
  });
}

export function csvCell(value) {
  let text=String(value??'');
  // Defensive spreadsheet export: a title starting with a formula stays text.
  if(/^[=+@\-\t\r]/.test(text)) text="'"+text;
  return '"'+text.replaceAll('"','""')+'"';
}

export function exportCsv(results, profile) {
  const rows=[['Illustrative demo only — not live vacancies'],['Example reference date',DEMO_DATE],['Profile',`${profile.level}; ${profile.state}; ${profile.term}; max ${profile.hours}h; remote=${profile.remote}; wages=${profile.paid}`],[],['Employer (fictional)','Role','Decision','Reason','Employer-status evidence date','Unresolved questions']];
  for(const r of results) rows.push([r.job.company,r.job.title,r.label,r.reason,r.checkedAt,r.unknowns.map(g=>g.question).join(' | ')]);
  return rows.map(r=>r.map(csvCell).join(',')).join('\r\n');
}
