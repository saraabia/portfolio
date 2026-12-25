/* Pure analytics and CSV validation, usable in browser or Node. */
(function(root){
"use strict";
const keys=["year","market","state","rating_area","metal","age","tobacco","issuer","plan_id","plan_name","plan_type","premium","deductible","oop_max","source_url"];
function parseCSV(text){
 text=String(text).replace(/^\uFEFF/,"");
 const rows=[];let row=[],field="",quoted=false,closed=false;
 for(let i=0;i<text.length;i++){const c=text[i];
 if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=c;continue;}
 if(closed&&c!==","&&c!=="\n"&&c!=="\r"&&c!==" "&&c!=="\t")throw Error("Unexpected text after closing CSV quote.");
 if(c==='"'){if(field.trim()||closed)throw Error("Unexpected quote in CSV.");field="";quoted=true;}
 else if(c===","){row.push(field.trim());field="";closed=false;}
 else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(field.trim());if(row.some(Boolean))rows.push(row);row=[];field="";closed=false;}
 else if(!closed)field+=c;
 }if(quoted)throw Error("Unclosed CSV quote.");row.push(field.trim());if(row.some(Boolean))rows.push(row);return rows;
}
function marketData(snap){
 const raw=parseCSV(snap.cms),other=parseCSV(snap.kff);
 if(raw.some(r=>r.length!==8)||other.some(r=>r.length!==6))throw Error("Source shape mismatch");
 const by=new Map(other.map(r=>[r[0],r]));
 const data=raw.filter(r=>by.has(r[0])).map(r=>{const k=by.get(r[0]);const [state,platform,selections,newCount,returning,gross,net,aptc]=r;const [_,name,b25,b26,i25,i26]=k;
 return {state,platform,name,selections:+selections,newCount:+newCount,returning:+returning,gross:+gross,net:+net,aptc:+aptc,bench25:+b25,bench26:+b26,insurers25:+i25,insurers26:+i26,growth:100*(+b26/+b25-1),insurerChange:+i26-+i25,aptcPct:100*+aptc/+selections,newPct:100*+newCount/+selections};});
 const total=raw.reduce((s,r)=>s+Number(r[2]),0);
 const checks=[
 ["Source coverage: 51 jurisdictions each",raw.length===51&&other.length===51],
 ["Unique state keys in both inputs",new Set(raw.map(r=>r[0])).size===raw.length&&by.size===other.length],
 ["Complete one-to-one join",data.length===51&&data.length===raw.length&&data.length===other.length],
 ["Selections = new + returning",data.every(r=>r.selections===r.newCount+r.returning)],
 ["Nonnegative metrics and valid denominators",data.every(r=>[r.selections,r.newCount,r.returning,r.gross,r.net,r.aptc,r.bench25,r.bench26,r.insurers25,r.insurers26].every(Number.isFinite)&&r.selections>0&&r.newCount>=0&&r.returning>=0&&r.gross>=r.net&&r.net>=0&&r.aptc>=0&&r.aptc<=r.selections&&r.bench25>0&&r.bench26>0&&r.insurers25>=1&&r.insurers26>=1&&["H","S"].includes(r.platform))],
 ["National selections reconcile to CMS rounded total",total>=23050000&&total<23150000]];
 return {data,total,checks};
}
function scenario(row,rate,credit,count){
 const gross=Math.max(0,row.gross*(1+rate/100)),baseCredit=row.gross-row.net;
 const adjustedCredit=Math.min(gross,Math.max(0,baseCredit+credit));
 const net=gross-adjustedCredit,delta=net-row.net;
 return {gross,adjustedCredit,net,delta,annual:delta*12*count};
}
function cohortKey(r){return [r.year,r.market,r.state,r.rating_area,r.metal,r.age,r.tobacco].join(" | ");}
function safeUrl(v){try{const u=new URL(v);return ["https:","http:"].includes(u.protocol)&&u.hostname?u.href:"";}catch(e){return "";}}
function normalizePlans(text,states){
 const parsed=parseCSV(text);if(parsed.length<2)throw Error("CSV has no plan records.");
 const header=parsed.shift().map(s=>s.toLowerCase());
 if(new Set(header).size!==header.length)throw Error("Duplicate column names.");
 const missing=keys.filter(k=>!header.includes(k));if(missing.length)throw Error("Missing columns: "+missing.join(", "));
 if(parsed.length>100000)throw Error("Limit: 100,000 normalized observations per import.");
 const seen=new Map();let duplicates=0;
 for(let i=0;i<parsed.length;i++){const fields=parsed[i];const rowNo=i+2;const err=m=>{throw Error("Record "+rowNo+": "+m);};
 if(fields.length!==header.length)err("column count mismatch");
 const r=Object.fromEntries(keys.map(k=>[k,fields[header.indexOf(k)]]));
 r.state=r.state.toUpperCase();r.rating_area=r.rating_area.toUpperCase();r.market=r.market.toLowerCase();r.metal=r.metal.toLowerCase();r.tobacco=r.tobacco.toLowerCase();r.plan_id=r.plan_id.toUpperCase();r.plan_type=r.plan_type.toUpperCase();
 for(const k of keys)if(!["deductible","oop_max"].includes(k)&&!r[k])err(k+" is required");
 if(!/^\d{4}$/.test(r.year)||+r.year<2014||+r.year>2030)err("invalid plan year");
 if(r.market!=="individual")err("market must be individual");
 if(!states.includes(r.state))err("unrecognized state");
 if(!/^[a-zA-Z0-9_-]{1,32}$/.test(r.rating_area))err("invalid rating area");
 if(!["bronze","expanded bronze","silver","gold","platinum","catastrophic"].includes(r.metal))err("unsupported metal tier");
 if(!/^\d{1,2}$/.test(r.age)||+r.age<0||+r.age>64)err("age must be an integer 0–64");
 if(!["non-tobacco","tobacco"].includes(r.tobacco))err("tobacco must be Non-tobacco or Tobacco");
 for(const k of ["premium","deductible","oop_max"]){if(r[k]===""&&k!=="premium"){r[k]=null;continue;}if(!/^\d+(\.\d{1,2})?$/.test(r[k])||+r[k]>1000000||(k==="premium"&&+r[k]<=0))err("invalid "+k);r[k]=+r[k];}
 if(r.deductible!==null&&r.oop_max!==null&&r.deductible>r.oop_max)err("deductible exceeds out-of-pocket max; inspect definitions");
 r.year=+r.year;r.age=+r.age;r.source_url=safeUrl(r.source_url);if(!r.source_url)err("valid HTTP(S) source URL required");
 const key=cohortKey(r)+" | "+r.plan_id;const serialized=JSON.stringify(r);
 if(seen.has(key)){if(seen.get(key).serial!==serialized)err("conflicting duplicate plan/cohort");duplicates++;continue;}
 seen.set(key,{serial:serialized,row:r});
 }
 return {rows:[...seen.values()].map(x=>x.row),duplicates};
}
function median(values){const a=values.slice().sort((x,y)=>x-y),n=a.length;return n?(a[(n-1)>>1]+a[n>>1])/2:null;}
function csv(rows){return rows.map(r=>r.map(v=>{if(v===null||v===undefined)return "";let s=String(v);if(typeof v==="string"&&/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}).join(",")).join("\r\n");}
const api={parseCSV,marketData,scenario,cohortKey,safeUrl,normalizePlans,median,csv,keys};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.Lens=api;
})(typeof window==="undefined"?globalThis:window);
