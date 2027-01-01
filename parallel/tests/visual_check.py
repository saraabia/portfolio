from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
  browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--disable-web-security'])
  for name,w,h in [('desktop',1680,1020),('mobile',390,844)]:
    page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
    errs=[];logs=[]
    page.on('pageerror',lambda e:errs.append(str(e)))
    page.on('console',lambda c:logs.append(c.text) if c.type=='error' else None)
    page.set_content((root/'PARALLEL_Interactive_3D.html').read_text(),wait_until='load',timeout=30000)
    page.wait_for_timeout(2700)
    print(name,'errors',errs,'console',logs[:8],'delta',page.locator('#delta').inner_text(),'canvas',page.evaluate('!!window.ParallelApp.scene.gl'),'stage_labels',page.locator('.stage-pin').count(),'mesh vertices',page.evaluate('window.ParallelApp.scene.staticGeo.mesh.length/14'),flush=True)
    page.screenshot(path=str(root/'outputs'/f'{name}.png'),full_page=True,timeout=30000)
    if name=='desktop':
      page.locator('[data-preset="clicks"]').click();print('clicks net',page.locator('#delta').inner_text(),flush=True)
      page.locator('#optimizeBtn').click();page.wait_for_timeout(3800);print('optimized',page.locator('#delta').inner_text(),flush=True)
      page.locator('#geoBtn').click();print('modal',page.locator('#modalTitle').inner_text(),flush=True)
      page.locator('#modalDone').click()
      page.locator('#stressBtn').click();print('stress',page.locator('#modalTitle').inner_text(),flush=True)
      page.locator('#modalDone').click()
      page.locator('[data-camera="lab"]').click();page.wait_for_timeout(1250);page.screenshot(path=str(root/'outputs'/'lab.png'))
      page.locator('[data-mode="attribution"]').first.click();page.wait_for_timeout(500);page.screenshot(path=str(root/'outputs'/'attribution.png'))
    page.close()
  browser.close()
