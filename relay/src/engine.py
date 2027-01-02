"""RELAY: evidence & workflow controls for independent drug-licensing BD operations.

Public transactions are observed announcements, NEVER internal deal records.
Workflow cases are fiction and may be advanced only in a sandbox.
"""
from __future__ import annotations
from dataclasses import dataclass
from datetime import datetime, date
from hashlib import sha256
import csv, io, json, pathlib, sqlite3, re

ROOT=pathlib.Path(__file__).resolve().parents[1]
STAGES=('sourcing','diligence','negotiation','contracting','closed')
REQUIRED={
    'diligence': {'owner','source','rights_scope'},
    'negotiation': {'owner','source','rights_scope','clinical_review','decision_record'},
    'contracting': {'owner','source','rights_scope','clinical_review','decision_record','deal_terms','legal_review'},
    'closed': {'owner','source','rights_scope','clinical_review','decision_record','deal_terms','legal_review','signing_authority'}
}


def load_json(path):return json.loads((ROOT/path).read_text(encoding='utf-8'))

def validation_errors(deals):
    errors=[]; seen=set()
    for d in deals:
        if d['id'] in seen: errors.append(f'duplicate asset id: {d["id"]}')
        seen.add(d['id'])
        if not d.get('source','').startswith('https://www.formation.bio/'):
            errors.append(f'{d["id"]}: missing official source URL')
        if d.get('upfront_musd') is not None and d['upfront_musd']<0:
            errors.append(f'{d["id"]}: negative upfront')
        if d.get('total_potential_musd') is not None and d.get('upfront_musd') is not None and d['total_potential_musd']<d['upfront_musd']:
            errors.append(f'{d["id"]}: total less than upfront')
        if d.get('total_potential_musd') is None and d.get('upfront_musd') is not None:
            errors.append(f'{d["id"]}: amount without disclosed consideration ceiling')
        if d['id']=='MIV711' and d.get('total_potential_musd') is not None:
            if round(d['total_potential_musd']-(d['upfront_musd']+d['max_milestone_musd']),3)!=0:
                errors.append('MIV711 arithmetic mismatch')
        if not re.match(r'^\d{4}-\d{2}-\d{2}$',d['date']):errors.append(f'{d["id"]}: invalid date')
    return errors


def calc_exposure(deals):
    """Never sum contingent headline values as actual cash; report columns separately."""
    upfront=sum(d['upfront_musd'] for d in deals if d['upfront_musd'] is not None)
    all_ceiling=sum(d['total_potential_musd'] for d in deals if d['total_potential_musd'] is not None)
    unknown=sum(d['total_potential_musd'] is None for d in deals)
    return {'disclosed_upfront_musd':upfront,'sum_disclosed_ceilings_musd':all_ceiling,
            'upfront_disclosure_count':sum(d['upfront_musd'] is not None for d in deals),
            'ceiling_disclosure_count':sum(d['total_potential_musd'] is not None for d in deals),
            'transactions_with_no_ceiling':unknown,
            'warning':'Ceilings are contingent, partial and are NOT committed cash, forecasts or aggregate deal valuation.'}


def simulate_transition(stage, target, evidence):
    if stage not in STAGES or target not in STAGES: return {'allowed':False,'why':['unrecognized stage']}
    si,ti=STAGES.index(stage),STAGES.index(target)
    if ti<=si or ti>si+1:return {'allowed':False,'why':['Only one forward stage at a time; no skipping or backdating.']}
    missing=sorted(REQUIRED.get(target,set())-set(evidence))
    return {'allowed':not missing,'why':([] if not missing else [f'Missing verified gate: {x}' for x in missing])}


def deduplicate(records):
    """Keep strongest evidence for asset + rights scope, but never merge unrelated scopes."""
    result={}
    for row in records:
        key=(row.get('asset','').lower().strip(),row.get('rights','').lower().strip())
        if key not in result or int(row.get('evidence',0))>int(result[key].get('evidence',0)):
            result[key]=row
    return list(result.values())


def handoff_packet(case, evidence_keys, created_at='2027-01-02'):
    evidence=set(evidence_keys)
    next_stage=STAGES[min(STAGES.index(case['stage'])+1,len(STAGES)-1)]
    state=simulate_transition(case['stage'],next_stage,evidence) if case['stage']!='closed' else {'allowed':False,'why':['Already closed']}
    return {'case':case['id'],'title':case['name'],'next_stage':next_stage,
            'ready':state['allowed'],'blockers':state['why'],'owner':case['owner'],
            'next_due':case['next_due'],'action':case['next_action'],
            'disclaimer':'Entirely fictional process record. Do not confuse with public announcement data.',
            'generated_on':created_at}


def audit_hash(entry):return sha256(json.dumps(entry,sort_keys=True,separators=(',',':')).encode()).hexdigest()

def chain_events(entries):
    prev='GENESIS';result=[]
    for i,e in enumerate(entries):
        packet={'n':i+1,'prev':prev,'event':e}
        packet['hash']=audit_hash(packet);result.append(packet);prev=packet['hash']
    return result

def verify_events(events):
    prev='GENESIS'
    for e in events:
        if e['prev']!=prev:return False
        if audit_hash({k:v for k,v in e.items() if k!='hash'})!=e['hash']:return False
        prev=e['hash']
    return True


def init_db(db_path=':memory:'):
    db=sqlite3.connect(db_path)
    db.executescript('''
    PRAGMA foreign_keys=ON;
    CREATE TABLE public_assets(
      asset_id TEXT PRIMARY KEY, asset TEXT NOT NULL, licensor TEXT NOT NULL,
      newco TEXT NOT NULL, publication_date TEXT NOT NULL, rights_scope TEXT,
      upfront_musd REAL, potential_ceiling_musd REAL, source_url TEXT NOT NULL,
      source_class TEXT DEFAULT 'PUBLIC_ANNOUNCEMENT',
      CHECK(source_class='PUBLIC_ANNOUNCEMENT'));
    CREATE TABLE synthetic_cases(
      case_id TEXT PRIMARY KEY, name TEXT NOT NULL, stage TEXT NOT NULL,
      owner TEXT NOT NULL, next_due TEXT, next_action TEXT NOT NULL,
      data_class TEXT DEFAULT 'SYNTHETIC_SANDBOX',
      CHECK(data_class='SYNTHETIC_SANDBOX'));
    CREATE TABLE source_checks(
      check_id INTEGER PRIMARY KEY, asset_id TEXT NOT NULL, field TEXT NOT NULL,
      checked_at TEXT NOT NULL, status TEXT NOT NULL,
      FOREIGN KEY(asset_id) REFERENCES public_assets(asset_id));
    ''')
    for a in load_json('data/public_deals.json'):
        db.execute('INSERT INTO public_assets (asset_id,asset,licensor,newco,publication_date,rights_scope,upfront_musd,potential_ceiling_musd,source_url) VALUES (?,?,?,?,?,?,?,?,?)',
          (a['id'],a['asset'],a['company'],a['newco'],a['date'],a['rights'],a['upfront_musd'],a['total_potential_musd'],a['source']))
        for field in a['verified_fields']:
            db.execute('INSERT INTO source_checks (asset_id,field,checked_at,status) VALUES (?,?,?,?)',
                       (a['id'],field,'2027-01-02','SOURCE_LINK_PRESENT'))
    for c in load_json('data/operating_cases.json'):
        db.execute('INSERT INTO synthetic_cases (case_id,name,stage,owner,next_due,next_action) VALUES (?,?,?,?,?,?)',
                   (c['id'],c['name'],c['stage'],c['owner'],c['next_due'],c['next_action']))
    db.commit();return db


def metrics(db):
    res={}
    for q,key in [('SELECT COUNT(*) FROM public_assets','public_assets'),
       ('SELECT COUNT(*) FROM synthetic_cases','sandbox_cases'),
       ('SELECT COUNT(*) FROM source_checks','field_source_links'),
       ('SELECT COUNT(*) FROM public_assets WHERE potential_ceiling_musd IS NULL','undisclosed_ceiling')]:
        res[key]=db.execute(q).fetchone()[0]
    return res


def export():
    deals=load_json('data/public_deals.json');cases=load_json('data/operating_cases.json')
    errs=validation_errors(deals)
    if errs:raise ValueError(errs)
    out=ROOT/'outputs';out.mkdir(exist_ok=True)
    db=init_db();numbers=metrics(db)
    with open(out/'public_asset_index.csv','w',newline='',encoding='utf-8') as f:
        w=csv.writer(f);w.writerow(['asset','license_date','partner','newco','public_rights','upfront_musd','up_to_total_musd','official_source'])
        for d in deals:w.writerow([d['asset'],d['date'],d['company'],d['newco'],d['rights'],d['upfront_musd'],d['total_potential_musd'],d['source']])
    with open(out/'sandbox_handoff_packets.json','w',encoding='utf-8') as f:
        json.dump([handoff_packet(c,['owner']) for c in cases],f,indent=2)
    report={'as_of':'2027-01-02','subject':'Public licensing transaction evidence + wholly separate fictional BD operations sandbox',
            'metrics':numbers,'economics':calc_exposure(deals),'evidence_errors':errs,
            'changes_tested':len(cases),'source_urls':[x['source'] for x in deals]}
    (out/'report.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
    (out/'governance.sql').write_text('''-- One-row-per-asset index; never mix public deals with fictional workflow stages.
SELECT newco, COUNT(*) AS announced_assets FROM public_assets GROUP BY newco;
SELECT asset_id, upfront_musd, potential_ceiling_musd,
  CASE WHEN upfront_musd IS NULL THEN 'UNDISCLOSED' ELSE 'DISCLOSED' END AS upfront_status
FROM public_assets;
SELECT stage, COUNT(*) AS fictional_cases FROM synthetic_cases GROUP BY stage;
''',encoding='utf-8')
    print(json.dumps(report,indent=2))

if __name__=='__main__':export()
