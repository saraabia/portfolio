"""Make an offline, zero-dependency WebGL experience. Also includes CPU 3D fallback."""
from pathlib import Path
root=Path(__file__).resolve().parent
page=(root/'app/index.template.html').read_text()
for name,relative in [('CSS','app/style.css'),('ENGINE','src/engine.js'),('RENDERER','app/renderer.js'),('APP','app/app.js')]:
    source=(root/relative).read_text()
    page=page.replace(f'/*INLINE_{name}*/',source)
ltv=(root/'outputs/ltv_validation.json').read_text()
page=page.replace('/*INLINE_LTV_JSON*/',ltv.replace('</','<\\/'))
assert '/*INLINE' not in page
(root/'PARALLEL_Interactive_3D.html').write_text(page)
(root/'app/index.html').write_text(page)
print(f'Built 100% offline PARALLEL — {len(page):,} characters')
