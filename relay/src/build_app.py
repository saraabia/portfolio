from pathlib import Path
import json,re
ROOT=Path(__file__).resolve().parents[1]
contents=(ROOT/'src'/'app_template.html').read_text(encoding='utf-8')
for marker,filename in [('PUBLIC_DEALS','data/public_deals.json'),('OPERATING_CASES','data/operating_cases.json'),('SOURCES','data/sources.json')]:
    jsontext=(ROOT/filename).read_text(encoding='utf-8').replace('</','<\\/')
    contents=contents.replace('{{'+marker+'}}',jsontext)
assert all(('{{'+x+'}}') not in contents for x in ('PUBLIC_DEALS','OPERATING_CASES','SOURCES'))
(ROOT/'RELAY_Interactive.html').write_text(contents,encoding='utf-8')
print('built',ROOT/'RELAY_Interactive.html','bytes',len(contents.encode()))
