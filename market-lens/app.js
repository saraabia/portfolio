/* Market Lens interactive presentation. No remote tracking or external dependencies. */
(function(){
"use strict";
const L=window.Lens, $=id=>document.getElementById(id), E=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const number=x=>new Intl.NumberFormat("en-US",{maximumFractionDigits:0}).format(x);
const money=x=>x===null?"—":new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0}).format(x);
const pct=x=>Number(x).toFixed(1)+"%";const signed=(x,n=1)=>((x>0?"+":"")+Number(x).toFixed(n));const signedMoney=x=>(x>0?"+":x<0?"−":"")+money(Math.abs(x));
const sourceLink=(url,label="Source ↗")=>L.safeUrl(url)?'<a href="'+E(L.safeUrl(url))+'" target="_blank" rel="noopener noreferrer">'+E(label)+'</a>':"—";
const snapshot=L.marketData(window.MARKET_SNAPSHOT),data=snapshot.data.slice().sort((a,b)=>a.name.localeCompare(b.name)),by=new Map(data.map(r=>[r.state,r]));const states=data.map(r=>r.state);
const allGood=snapshot.checks.every(x=>x[1]);
const opt=(v,t)=>'<option value="'+E(v)+'">'+E(t)+'</option>';
function download(name,content,type="text/csv"){const b=new Blob([content],{type:type+";charset=utf-8"});const url=URL.createObjectURL(b);const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function metric(label,value,detail){return '<div class="metric"><span class="metric-label">'+E(label)+'</span><strong>'+E(value)+'</strong><small>'+E(detail)+'</small></div>';}
function bar(label,value,max,klass="",format=money){return '<div class="bar-set"><span>'+E(label)+'</span><div class="bar-bg"><div class="bar-fill '+klass+'" style="width:'+Math.max(0,Math.min(100,100*value/Math.max(max,1)))+'%"></div></div><span>'+E(format(value))+'</span></div>';}
function readFocus(){return by.get($("focus").value);}
function readPeer(){return by.get($("peer").value);}
for(const id of ["focus","peer","filing-state"])$(id).innerHTML=data.map(r=>opt(r.state,r.name)).join("");
$("focus").value="TX";$("peer").value="FL";$("filing-state").value="TX";
$("national").textContent=(snapshot.total/1e6).toFixed(1)+"M";
$("quality").innerHTML=snapshot.checks.map(x=>'<div class="quality-row"><span>'+E(x[0])+'</span><span class="'+(x[1]?"ok":"fail")+'">'+(x[1]?"Pass":"Review")+'</span></div>').join("");
function allowed(){const mode=$("universe").value;return data.filter(r=>mode==="all"||r.platform===mode||mode==="large"&&r.selections>=250000||mode==="loss"&&r.insurerChange<0);}
function ranked(){const key=$("rank").value,q=$("state-search").value.trim().toLowerCase();return allowed().filter(r=>!q||r.name.toLowerCase().includes(q)||r.state.toLowerCase().includes(q)).sort((a,b)=>(key==="insurerChange"?a[key]-b[key]:b[key]-a[key])||a.name.localeCompare(b.name));}
function brief(r,p){const growthGap=r.growth-p.growth,netGap=r.net-p.net;
 return [
 ["What's changed",r.name+"'s benchmark "+(r.growth<0?"fell by "+pct(Math.abs(r.growth)):r.growth>0?"rose by "+pct(r.growth):"was unchanged")+" versus 2025; parent-group insurer participation "+(r.insurerChange<0?"fell by "+Math.abs(r.insurerChange):r.insurerChange>0?"rose by "+r.insurerChange:"was unchanged")+". "+number(r.selections)+" selections during 2026 OEP."],
 ["Affordability lens","Observed average after-credit premium is "+money(r.net)+"/month, "+signedMoney(netGap)+" versus "+p.name+". "+pct(r.aptcPct)+" of selections received APTC. Differences include plan and enrollee mix."],
 ["Competitive read",signed(growthGap)+" percentage-point benchmark growth difference vs "+p.name+". "+(r.insurerChange<0?"Fewer state-level competitors warrant local plan/rating-area review.":"Review local price positioning and service areas before inferring competitive pressure.")],
 ["Next analytical request","Join 2027 rate and plan-attributes PUFs for matched local cohorts; review actual SERFF/DOI filing status, validate service areas, and reconcile to internal enrollment and medical economics with the Data team."]];
}
function renderMarket(){const previous=$("focus").value,p=readPeer(),u=allowed();$("focus").innerHTML=u.map(x=>opt(x.state,x.name)).join("");$("focus").value=u.some(x=>x.state===previous)?previous:u[0].state;const r=readFocus();
 $("notice").textContent=(allGood?"Snapshot checks passed. ":"Quality gate failed — review source data before relying on output. ")+u.length+" market"+(u.length===1?"":"s")+" in the selected universe. Focus: "+r.name+" • Comparison: "+p.name+".";
 $("metrics").innerHTML=[metric("Plan selections",number(r.selections),pct(100*r.selections/snapshot.total)+" of national selections"),metric("Benchmark YoY",signed(r.growth)+"%",money(r.bench25)+" → "+money(r.bench26)+"/mo"),metric("Participating insurers",number(r.insurers26),signed(r.insurerChange,0)+" vs 2025 • parent groups"),metric("Avg. after-credit premium",money(r.net)+"/mo",pct(r.aptcPct)+" receiving APTC")].join("");
 const max=Math.max(r.bench25,r.bench26,p.bench25,p.bench26);
 $("price-chart").innerHTML=[r,p].map((x,i)=>'<div class="price-group"><strong>'+E(x.name)+' <span class="muted">('+signed(x.growth)+'%)</span></strong>'+bar("2025",x.bench25,max,"old")+bar("2026",x.bench26,max,i?"peer":"")+'</div>').join("");
 $("brief-title").textContent=r.name+" / "+p.name;$("brief").innerHTML=brief(r,p).map(x=>'<div class="brief-line"><strong>'+E(x[0])+'</strong><p>'+E(x[1])+'</p></div>').join("");
 const list=ranked(),key=$("rank").value;const maxRank=Math.max(1,...list.map(x=>Math.abs(x[key])));
 const format=x=>key==="growth"?signed(x)+"%":key==="aptcPct"?pct(x):key==="net"?money(x):key==="insurerChange"?signed(x,0):number(x);
 $("rank-chart").innerHTML=list.slice(0,7).map(x=>'<button type="button" class="rank-row'+(r.state===x.state?" selected":"")+'" data-state="'+x.state+'"><strong>'+E(x.name)+'</strong><div class="bar-bg"><div class="bar-fill '+(x[key]<0?"peer":"")+'" style="width:'+100*Math.abs(x[key])/maxRank+'%"></div></div><span class="val">'+E(format(x[key]))+'</span></button>').join("");
 $("market-table").innerHTML=list.map(x=>'<tr class="'+(x.state===r.state?"selected":"")+'"><td><button class="table-button" data-state="'+x.state+'">'+E(x.name)+'</button><div class="muted">'+(x.platform==="H"?"HealthCare.gov":"State platform")+'</div></td><td>'+number(x.selections)+'</td><td>'+signed(x.growth)+'%</td><td>'+x.insurers26+' ('+signed(x.insurerChange,0)+')</td><td>'+money(x.net)+'</td><td>'+pct(x.aptcPct)+'</td></tr>').join("");
 $("table-count").textContent=list.length+" of "+u.length+" markets shown. Bars show magnitude; signed values identify direction. National denominator remains all 51 jurisdictions.";
 renderScenario();
}
for(const id of ["focus","peer","universe","rank"])$(id).addEventListener("change",renderMarket);$("state-search").addEventListener("input",renderMarket);
for(const id of ["rank-chart","market-table"])$(id).addEventListener("click",ev=>{const b=ev.target.closest("[data-state]");if(b){$("focus").value=b.dataset.state;renderMarket();}});
$("market-export").onclick=()=>{const fields=["state","name","platform","selections","newCount","returning","gross","net","aptc","bench25","bench26","growth","insurers25","insurers26","insurerChange","aptcPct","newPct"];download("market-lens-filtered-2026.csv",L.csv([fields,...ranked().map(r=>fields.map(f=>r[f]))]));};
$("brief-export").onclick=()=>{const r=readFocus(),p=readPeer();download("market-lens-"+r.state+"-brief.txt","MARKET LENS | Independent work sample\n2026 OEP snapshot; comparison "+p.name+"\n\n"+brief(r,p).map(x=>x[0]+"\n"+x[1]).join("\n\n")+"\n\nSource: CMS-derived state OEP table + KFF benchmark and insurer participation. See methodology. No internal Oscar data or causal inference.","text/plain");};
function renderScenario(){const r=readFocus(),rate=+$("rate").value,credit=+$("credit").value,raw=+$("exposed").value;const count=Number.isFinite(raw)?Math.min(r.selections,Math.max(0,Math.floor(raw))):0;$("exposed").max=r.selections;
 $("rate-out").textContent=signed(rate,0)+"%";$("credit-out").textContent=signedMoney(credit);const s=L.scenario(r,rate,credit,count);
 $("scenario-state").textContent=r.name+" · net monthly premium";$("scenario-net").textContent=money(s.net);
 $("scenario-delta").textContent=signedMoney(s.delta)+"/person/month • "+signedMoney(s.annual)+"/year over "+number(count)+" assumed exposures"+(raw!==count?" (count bounded to the focus state's selections)":"")+".";
 $("scenario-bars").innerHTML=bar("Baseline",r.net,Math.max(r.net,s.net),"old")+bar("Scenario",s.net,Math.max(r.net,s.net));
}
for(const id of ["rate","credit","exposed"])$(id).addEventListener("input",renderScenario);
let planRows=[],planKind="",planCohorts=new Map(),duplicates=0;
const demo=L.csv([L.keys, [2027,"Individual","TX","RA01","Silver",40,"Non-tobacco","Fictional issuer A","DEMO001","Example Silver A","HMO",510,3400,8000,"https://www.cms.gov/marketplace/resources/data/public-use-files"],[2027,"Individual","TX","RA01","Silver",40,"Non-tobacco","Fictional issuer B","DEMO002","Example Silver B","EPO",539,2900,8500,"https://www.cms.gov/marketplace/resources/data/public-use-files"],[2027,"Individual","TX","RA01","Silver",40,"Non-tobacco","Fictional issuer C","DEMO003","Example Silver C","HMO",490,4300,9000,"https://www.cms.gov/marketplace/resources/data/public-use-files"],[2027,"Individual","TX","RA02","Gold",40,"Non-tobacco","Fictional issuer A","DEMO004","Example Gold A","HMO",615,1000,6500,"https://www.cms.gov/marketplace/resources/data/public-use-files"],[2027,"Individual","TX","RA02","Gold",40,"Non-tobacco","Fictional issuer B","DEMO005","Example Gold B","PPO",665,1200,7000,"https://www.cms.gov/marketplace/resources/data/public-use-files"]]);
function resetPlans(){planRows=[];planCohorts=new Map();duplicates=0;planKind="";$("plan-workspace").hidden=true;$("plan-upload").value="";}
function loadPlans(text,kind){resetPlans();try{const out=L.normalizePlans(text,states);planRows=out.rows;duplicates=out.duplicates;planKind=kind;
 for(const r of planRows){const k=L.cohortKey(r);if(!planCohorts.has(k))planCohorts.set(k,[]);planCohorts.get(k).push(r);}
 $("cohort").innerHTML=[...planCohorts.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([k,v])=>opt(k,k+" ("+v.length+" plans)")).join("");
 $("plan-status").textContent=kind==="demo"?"FICTIONAL DEMO — invented premiums, plan names and issuer IDs; CMS link is only a workflow reference. Never cite as actual plan rates.":"USER-IMPORTED DATA — "+number(planRows.length)+" validated unique observations, "+duplicates+" exact duplicates removed. Source documents not independently verified.";
 $("plan-workspace").hidden=false;renderReference();}catch(e){$("plan-status").textContent="Import rejected. "+e.message;}}
function renderReference(){const cohort=planCohorts.get($("cohort").value)||[];$("reference").innerHTML=cohort.map((r,i)=>opt(i,r.issuer+" / "+r.plan_name)).join("");renderPlans();}
function renderPlans(){const cohort=planCohorts.get($("cohort").value)||[],r=cohort[+$("reference").value];if(!r)return;
 const others=cohort.filter(x=>x.issuer.trim().toLowerCase()!==r.issuer.trim().toLowerCase()),med=L.median(others.map(x=>x.premium)),lowest=Math.min(...cohort.map(x=>x.premium));const comparable=cohort.filter(x=>x.deductible!==null&&x.oop_max!==null).length;
 $("plan-kpis").innerHTML=[metric("Reference premium",money(r.premium),r.issuer),metric("Peer-plan median",med===null?"—":money(med),"Other issuers' plans; unweighted"),metric("Reference vs peer median",med===null?"—":signedMoney(r.premium-med),"Positive = reference is more expensive"),metric("Lowest cohort premium",money(lowest),cohort.length+" matched plans · "+new Set(cohort.map(x=>x.issuer.toLowerCase())).size+" issuer labels")].join("");
 $("plan-table").innerHTML=cohort.slice().sort((a,b)=>a.premium-b.premium||a.plan_id.localeCompare(b.plan_id)).map(x=>'<tr class="'+(x===r?"selected":"")+'"><td>'+E(x.issuer)+'</td><td>'+E(x.plan_name)+'<div class="muted">'+E(x.plan_id)+" · "+E(x.plan_type)+'</div></td><td>'+money(x.premium)+'</td><td>'+signedMoney(x.premium-r.premium)+'</td><td>'+money(x.deductible)+'</td><td>'+money(x.oop_max)+'</td><td>'+(planKind==="demo"?"Fictional":sourceLink(x.source_url))+'</td></tr>').join("");
 $("plan-notes").textContent=comparable+" of "+cohort.length+" plans provide both benefit cost fields. Matched on listed cohort dimensions; network breadth, cost-sharing variants, CSR and service area availability are not established. No enrollment weighting. "+(planKind==="demo"?"Fictional data only.":"Issuer labels are user supplied; verify parent grouping.");
}
$("plan-upload").addEventListener("change",async ev=>{const f=ev.target.files[0];if(!f)return;if(f.size>20*1024*1024){resetPlans();$("plan-status").textContent="Import rejected: max file size 20 MB.";return;}try{loadPlans(await f.text(),"import");}catch(e){$("plan-status").textContent="Unable to read file: "+e.message;}});
$("load-demo").onclick=()=>loadPlans(demo,"demo");$("clear-plan").onclick=()=>{resetPlans();$("plan-status").textContent="No plan-level records loaded.";};$("cohort").onchange=renderReference;$("reference").onchange=renderPlans;
$("plans-export").onclick=()=>{const cohort=planCohorts.get($("cohort").value)||[],r=cohort[+$("reference").value];if(r)download("market-lens-"+planKind+"-cohort.csv",L.csv([[...L.keys,"data_status","delta_vs_reference"],...cohort.map(x=>[...L.keys.map(k=>x[k]),planKind==="demo"?"FICTIONAL DEMO":"USER IMPORT UNVERIFIED",x.premium-r.premium])]));};
let filings=[];try{const stored=JSON.parse(localStorage.getItem("market-lens-filings-v1")||"[]");if(Array.isArray(stored))filings=stored.filter(f=>f&&states.includes(f.state)&&L.safeUrl(f.source)&&typeof f.id==="string"&&typeof f.issuer==="string");}catch(e){}
function saveFilings(){try{localStorage.setItem("market-lens-filings-v1",JSON.stringify(filings));return true;}catch(e){return false;}}
function renderFilings(){$("filing-table").innerHTML=filings.length?filings.map((f,i)=>'<tr><td>'+E(f.state)+" / "+E(f.year)+'</td><td>'+E(f.issuer)+'<div class="muted">'+E(f.id)+'</div></td><td>'+E(f.status)+'</td><td>'+E(f.change===""?"—":f.change+"%")+'</td><td>'+E(f.date)+'<div>'+sourceLink(f.source)+'</div></td><td>'+E(f.note)+'</td><td><button type="button" class="table-button danger" data-remove="'+i+'">Remove</button></td></tr>').join(""):'<tr><td colspan="7">No reviewed filing records yet.</td></tr>';}
$("filing-form").onsubmit=ev=>{ev.preventDefault();const value=k=>$("filing-"+k).value.trim();const f={state:value("state"),year:value("year"),issuer:value("issuer"),id:value("id"),status:value("status"),date:value("date"),change:value("change"),source:L.safeUrl(value("source")),note:value("note")};
 if(!f.source||!f.issuer||!f.id||!f.date||!states.includes(f.state)){$("filing-message").textContent="Enter issuer, filing ID, date and a valid HTTP(S) document URL.";return;}
 if(filings.some(x=>x.state===f.state&&x.year===f.year&&x.id.toLowerCase()===f.id.toLowerCase()&&x.status===f.status&&x.date===f.date)){$("filing-message").textContent="This filing version is already recorded.";return;}
 filings.unshift(f);const saved=saveFilings();renderFilings();$("filing-message").textContent=saved?"Review entry saved in this browser. No independent verification implied.":"Entry added for this session; browser storage unavailable. Export to preserve it.";for(const k of ["issuer","id","date","change","source","note"])$("filing-"+k).value="";
};
$("filing-table").onclick=ev=>{const b=ev.target.closest("[data-remove]");if(!b)return;filings.splice(+b.dataset.remove,1);saveFilings();renderFilings();$("filing-message").textContent="Entry removed.";};
$("filing-export").onclick=()=>{const keys=["state","year","issuer","id","status","date","change","source","note"];download("market-lens-filing-log.csv",L.csv([keys,...filings.map(r=>keys.map(k=>r[k]))]));};
$("alabama-focus").onclick=()=>{$("universe").value="all";renderMarket();$("focus").value="AL";$("peer").value="GA";renderMarket();$("focus").focus();};
renderFilings();renderMarket();
})();
