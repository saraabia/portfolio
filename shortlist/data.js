// All employers, roles, source excerpts and evidence dates below are fictional.
// These examples illustrate patterns observed during a real internship search.
export const DEMO_DATE = '2026-12-22';
export const FRESHNESS_DAYS = 7;
export const DEFAULT_PROFILE = Object.freeze({level:'graduate', state:'CA', term:'spring', hours:20, remote:true, paid:true});

const evidence = (text, type='Employer listing', date='2026-12-21') => ({text,type,date});
const base = {
  term:'spring', termLabel:'January–May 2027', hours:20,
  levels:['undergraduate','graduate','recent'],
  mode:'remote', states:'all', pay:'wages', payLabel:'$24/hour',
  status:[{authority:'employer',value:'open',...evidence('Applications are open for this role.')}],
  sources:{
    location:evidence('Remote. Candidates may work from any U.S. state.'),
    education:evidence('Open to undergraduate and graduate students, and recent graduates.'),
    term:evidence('The internship runs from January through May 2027.'),
    hours:evidence('The internship requires 20 hours per week.'),
    pay:evidence('Compensation is $24 per hour.')
  }
};

function job(changes) {
  return {...base,...changes,sources:{...base.sources,...changes.sources}};
}

export const JOBS = [
  job({id:'lumen-product',company:'Lumen',title:'Product Management Intern',letter:'L',
    summary:'Turn student feedback into a scoped product improvement.',
    locationLabel:'Remote · United States'}),
  job({id:'juniper-growth',company:'Juniper Studio',title:'Growth Analytics Intern',letter:'J',
    summary:'Explore funnel performance and design a small experiment.',
    hours:15,payLabel:'$22/hour',locationLabel:'Remote · United States',
    sources:{hours:evidence('A commitment of 15 hours per week is required.'),pay:evidence('Compensation is $22 per hour.')}}),
  job({id:'harbor-research',company:'Harbor Data',title:'Product Research Intern',letter:'H',
    summary:'Synthesize research into requirements for a B2B workflow.',states:null,locationLabel:'Remote · State rules unclear',
    sources:{location:evidence('This position is remote. The posting does not specify eligible states.')}}),
  job({id:'fieldwork-insights',company:'Fieldwork',title:'Customer Insights Intern',letter:'F',
    summary:'Connect customer feedback with product adoption data.',locationLabel:'Remote · United States',
    status:[{authority:'employer',value:'open',...evidence('Applications are open for the Spring 2027 program.','Employer listing','2026-11-30')}] }),
  job({id:'maple-strategy',company:'Maple Works',title:'AI Product Strategy Intern',letter:'M',
    summary:'Evaluate practical AI use cases and support product planning.',states:['MI'],locationLabel:'Remote · Michigan only',
    sources:{location:evidence('This role is fully remote. Applicants must reside and work in Michigan.')}}),
  job({id:'canvas-brand',company:'Canvas Lab',title:'Brand Analytics Intern',letter:'C',
    summary:'Translate campaign data into a weekly decision brief.',levels:['undergraduate'],locationLabel:'Remote · United States',
    sources:{education:evidence('Applicants must be currently enrolled in a bachelor’s degree program. Graduate students are not eligible.')}}),
  job({id:'signal-marketing',company:'Signal House',title:'Marketing Operations Intern',letter:'S',
    summary:'Support campaign operations and measurement.',locationLabel:'Remote · United States',
    status:[
      {authority:'board',value:'open',...evidence('Actively recruiting. Apply now.','Job-board card','2026-12-22')},
      {authority:'employer',value:'closed',...evidence('This position is no longer accepting applications.','Employer application page','2026-12-21')}
    ]}),
  job({id:'cedar-community',company:'Cedar Collective',title:'Community Research Intern',letter:'C',
    summary:'Support community research and a small program evaluation.',term:'summer',termLabel:'June–August 2027',hours:25,
    mode:'onsite',states:['CA'],locationLabel:'In person · Los Angeles',pay:'expenses',payLabel:'$25/day expenses · no wages',
    sources:{location:evidence('Work is performed in person in Los Angeles, California.'),term:evidence('The program runs June through August 2027.'),hours:evidence('Interns commit to 25 hours per week.'),pay:evidence('This is an unpaid internship. A $25 daily allowance covers travel and meals; it is not an hourly wage.')}})
];
