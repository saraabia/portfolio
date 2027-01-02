from pathlib import Path
import json
ROOT=Path(__file__).resolve().parent
html=(ROOT/'src/template.html').read_text()
for k,v in {
  '__STORIES__':json.dumps(json.loads((ROOT/'data/stories.json').read_text()),ensure_ascii=False),
  '__SOURCES__':json.dumps(json.loads((ROOT/'data/sources.json').read_text()),ensure_ascii=False),
  '__ENGINE__':(ROOT/'src/engine.js').read_text(),
  '__APP__':(ROOT/'src/app.js').read_text(),
}.items():html=html.replace(k,v)
(ROOT/'index.html').write_text(html)
print('Bundled',ROOT/'index.html','bytes',len(html.encode('utf8')))
