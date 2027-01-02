from pathlib import Path
import json
R=Path(__file__).parent
s=(R/'src/template.html').read_text()
for tag,data in {'__MENU__':json.dumps(json.loads((R/'data/menu.json').read_text())), '__SOURCES__':json.dumps(json.loads((R/'data/sources.json').read_text())), '__ENGINE__':(R/'src/engine.js').read_text(),'__APP__':(R/'src/app.js').read_text()}.items():s=s.replace(tag,data)
(R/'index.html').write_text(s)
print('Built',R/'index.html',len(s.encode()))
