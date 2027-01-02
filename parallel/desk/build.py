"""Pack the bid desk into one file that needs no server and calls no other site.

Run: python desk/build.py
"""
import base64
import json
from pathlib import Path

here = Path(__file__).resolve().parent
read = lambda p: (here / p).read_text()
data = dict(sample=json.loads(read("outputs/sample.json")), renewals=json.loads(read("outputs/renewals.json")), clicks=json.loads(read("outputs/click_prices.json")))
css = read("src/style.css").replace("/*FONT*/", base64.b64encode((here / "src/font.woff2").read_bytes()).decode())
page = read("src/template.html").replace("/*CSS*/", css).replace("/*ENGINE*/", read("src/engine.js"))
page = page.replace("/*DATA*/", json.dumps(data, separators=(",", ":")).replace("</", "<\\/")).replace("/*APP*/", read("src/app.js"))
(here / "index.html").write_text(page)
print(f"desk/index.html, {len(page) / 1024:.0f} KB")
