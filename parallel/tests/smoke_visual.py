from pathlib import Path
from playwright.sync_api import sync_playwright
r=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader'])
 for name,w,h in [('desktop',1600,940),('mobile',390,844)]:
  page=b.new_page(viewport={'width':w,'height':h})
  errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
  page.set_content((r/'PARALLEL_Interactive_3D.html').read_text(),wait_until='load')
  page.wait_for_timeout(500)
  print('SCREEN',name,'canvas',page.evaluate('!!document.querySelector("#worldCanvas").width'),'fallback',page.evaluate('!!window.ParallelApp.scene.ctx2d'),'3Dtriangles',page.evaluate('window.ParallelApp.scene.staticGeo.mesh.length/42'), 'delta',page.locator('#delta').inner_text(),'errors',errs,flush=True)
  page.screenshot(path=str(r/'outputs'/f'{name}_v2.png'),timeout=16000)
  if name=='desktop':
   page.locator('#immersiveBtn').click();page.wait_for_timeout(600)
   print('immersive class',page.evaluate('document.querySelector("#app").classList.contains("immersive")'),flush=True)
   page.screenshot(path=str(r/'outputs'/'immersive.png'),timeout=16000)
   page.keyboard.press('Escape')
  else:
   page.locator('#mobileBudgetBtn').click();page.screenshot(path=str(r/'outputs'/'mobile_controls.png'),timeout=16000)
  page.close()
 b.close()
