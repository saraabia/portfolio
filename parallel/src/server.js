/* Optional local aggregate-only HTTP service (no external API keys and no dependencies).
   Usage: node src/server.js. Localhost by default. DO NOT bind to a public host without auth. */
'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const E=require('./engine.js');
const ROOT=path.resolve(__dirname,'..');
const PORT=Number(process.env.PORT||8088),HOST=process.env.HOST||'127.0.0.1';
const allowed=new Set(['/','/index.html','/PARALLEL_Interactive_3D.html','/api/health']);
const send=(res,status,data,type='application/json')=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self' 'unsafe-inline' data:; connect-src 'self'"});res.end(type.includes('json')?JSON.stringify(data):data);};
function validateBudgets(v){if(!Array.isArray(v)||v.length!==4||v.some(x=>!Number.isFinite(x)||x<0||x>100000))throw new Error('budgets must be an array of 4 nonnegative finite numbers');const sum=v.reduce((a,b)=>a+b,0);if(Math.abs(sum-E.TOTAL)>.1)throw new Error('Budget must remain $43,000 per month');return v;}
function clean(r){const {purchaseByGeo,organicByGeo,attributedChannel,...other}=r;return other;}
const server=http.createServer((req,res)=>{
 const url=(req.url||'/').split('?')[0];
 if(req.method==='GET'&&(url==='/'||url==='/index.html'||url==='/PARALLEL_Interactive_3D.html')){
  return send(res,200,fs.readFileSync(path.join(ROOT,'app/index.html'),'utf8'),'text/html; charset=utf-8');
 }
 if(req.method==='GET'&&url==='/api/health')return send(res,200,{status:'ok',model:'synthetic',persons:E.N,channels:E.CHANNELS.map(c=>c.id)});
 if(req.method==='POST'&&['/api/simulate','/api/optimize','/api/geo-test'].includes(url)){
  let raw='';req.on('data',chunk=>{raw+=chunk;if(raw.length>16384)req.destroy()});req.on('end',()=>{
   try{
    const body=JSON.parse(raw||'{}');
    if(Object.keys(body).some(k=>!['budgets','capacity'].includes(k)))throw new Error('No customer-level or health fields accepted');
    const budgets=validateBudgets(body.budgets||E.DEFAULT_BUDGETS);
    const capacity=Number(body.capacity||820);if(!Number.isFinite(capacity)||capacity<10||capacity>100000)throw new Error('Invalid capacity');
    const baseline=E.simulate(E.DEFAULT_BUDGETS,{capacity});
    if(url==='/api/simulate')return send(res,200,{baseline:clean(baseline),intervention:clean(E.simulate(budgets,{capacity}))});
    if(url==='/api/optimize'){let o=E.optimize(capacity,budgets);return send(res,200,{budgets:o.budgets,model:clean(o.report),trajectory:o.trajectory});}
    const intervention=E.simulate(budgets,{capacity});return send(res,200,E.geoHoldout(baseline,intervention));
   }catch(e){return send(res,400,{error:String(e.message)});}
  });return;
 }
 send(res,404,{error:'not found'});
});
if(require.main===module)server.listen(PORT,HOST,()=>console.log(`PARALLEL local API at http://${HOST}:${PORT}`));
module.exports={server,validateBudgets};
