/* Firstlight Field Lab smoke tests. Run with: npm install --no-save jsdom@26 && node firstlight/smoke.test.cjs */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {JSDOM,VirtualConsole}=require('jsdom');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const homepage=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const virtualConsole=new VirtualConsole();
const errors=[];
virtualConsole.on('jsdomError',e=>errors.push(e.message));
const dom=new JSDOM(html,{
  url:'https://saraabia.com/firstlight/',
  runScripts:'dangerously',
  pretendToBeVisual:true,
  virtualConsole,
  beforeParse(win){
    win.scrollTo=()=>{};
    win.URL.createObjectURL=()=> 'blob:fake';
    win.URL.revokeObjectURL=()=>{};
    const originalAnchorClick=win.HTMLAnchorElement.prototype.click;
    win.HTMLAnchorElement.prototype.click=function(){
      if(this.hasAttribute('download')){win.__lastDownload=this.download;return;}
      return originalAnchorClick.call(this);
    };
  }
});
const {window}=dom;
const doc=window.document;
function click(sel){const el=doc.querySelector(sel);assert.ok(el,'Missing: '+sel);el.click();return el}
function input(sel,val){const el=doc.querySelector(sel);assert.ok(el,'Missing: '+sel);el.value=val;el.dispatchEvent(new window.Event('input',{bubbles:true}));return el}
function change(sel,val){const el=doc.querySelector(sel);assert.ok(el,'Missing: '+sel);el.value=val;el.dispatchEvent(new window.Event('change',{bubbles:true}));return el}
assert.match(doc.title,/Firstlight/);
assert.match(doc.querySelector('#main').textContent,/From signal/);
assert.match(homepage,/href="firstlight\/"/);
assert.ok(fs.existsSync(path.join(__dirname,'preview.svg')));
// Queue, score change, and search.
click('[data-go="queue"]');
assert.match(doc.querySelector('#main').textContent,/Infisical/);
assert.match(doc.querySelector('#main').textContent,/Footprint/);
assert.match(doc.querySelector('#main').textContent,/Augment/);
input('#search','Infisical');
assert.equal(doc.querySelectorAll('.account-row').length,1);
input('#search','');
input('[data-weight="0"]','0');
assert.ok(doc.querySelectorAll('.account-row').length===3);
click('[data-action="reset-weights"]');
// Account detail.
click('[data-choose="footprint"]');
assert.match(doc.querySelector('#main').textContent,/Unverified|UNVERIFIED/);
assert.match(doc.querySelector('#main').textContent,/25M/);
// Outreach editing and persistence.
click('[data-action="go-studio"]');
const original=doc.querySelector('#message').value;
assert.ok(original.length>30);
input('#message','Footprint finance team — how are expense approvals changing with your West Coast expansion?');
click('[data-channel="call"]');
click('[data-channel="email"]');
assert.match(doc.querySelector('#message').value,/West Coast expansion/);
click('[data-action="reset-draft"]');
assert.equal(doc.querySelector('#message').value,original);
// Coaching save and export availability.
click('[data-action="go-coach"]');
input('#revision','Footprint, congratulations on the new funding. Has the expansion changed how finance manages employee spend, or is your current setup working well?');
input('#feedback-note','The original draft assumed too much.');
input('#feedback-change','Replaced the assertion with a question.');
click('[data-action="save-feedback"]');
assert.match(doc.querySelector('#log-list').textContent,/Replaced the assertion/);
click('[data-go="readout"]');
assert.match(doc.querySelector('#main').textContent,/one-minute readout/i);
assert.ok(doc.querySelector('[data-action="export"]'));
click('[data-action="export"]');
assert.equal(window.__lastDownload,'Firstlight_Sara_Abia_Manager_Brief.md');
click('[data-go="coach"]');
click('[data-action="export-log"]');
assert.equal(window.__lastDownload,'Firstlight_Coaching_Log.json');
assert.equal(errors.length,0,'JavaScript errors: '+errors.join('; '));
console.log('PASS: navigation, account queue, weighting, search, source details, editing, reset, coaching log, portfolio link, readout, Markdown/JSON export, and JavaScript runtime');
dom.window.close();
