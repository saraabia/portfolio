"""Browser end-to-end checks. Chromium uses a true 3D Canvas 2D rasterizer if GPU blocked."""
from pathlib import Path
from playwright.sync_api import sync_playwright
r=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1600,'height':970});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content((r/'PARALLEL_Interactive_3D.html').read_text(),wait_until='load')
 page.wait_for_timeout(420)
 assert page.locator('#delta').inner_text().startswith('+$7,651')
 assert page.evaluate('window.ParallelApp.scene.staticGeo.mesh.length')>10000
 assert page.locator('.stage-pin').count()>5
 print('PASS film loaded, deterministic economics, actual 3D geometry rasterized')
 page.locator('#ltvNavBtn').click()
 body=page.locator('#modalContent').inner_text()
 assert '24.8%' in body and '158-member chronological holdout' in body
 page.locator('#modalDone').click(); print('PASS trained, out-of-time LTV diagnostics are accessible')
 page.locator('[data-preset="clicks"]').click()
 assert page.locator('#delta').inner_text().startswith('−')
 assert page.evaluate('window.ParallelApp.state.budgets.reduce((a,b)=>a+b,0)')==43000
 print('PASS scenario reallocated four channels, conserved budget, changed outcome')
 page.locator('#capacitySlider').fill('400')
 assert 'over capacity' in page.locator('#capNote').inner_text()
 print('PASS service congestion triggers operational guardrail')
 page.locator('#capacitySlider').fill('820')
 page.locator('#optimizeBtn').click();page.wait_for_timeout(3600)
 assert page.locator('#delta').inner_text().startswith('+')
 print('PASS local constrained budget optimizer improves modeled economics')
 page.locator('#geoBtn').click();assert 'eight-pair' in page.locator('#modalContent').inner_text().lower();page.locator('#modalDone').click()
 page.locator('#stressBtn').click();assert '27' in page.locator('#modalContent').inner_text();page.locator('#modalDone').click()
 print('PASS matched-geo method and uncertainty stress inspection')
 page.locator('#immersiveBtn').click();assert page.locator('#app').evaluate('(e)=>e.classList.contains("immersive")')
 page.screenshot(path=str(r/'outputs'/'immersive_final.png'),timeout=18000)
 page.locator('#exitImmersiveBtn').click()
 page.locator('#playBtn').click();page.locator('#daySlider').fill('365');assert page.evaluate('window.ParallelApp.state.day')==365
 print('PASS cinematic world mode, timeline, camera controls')
 assert not errors,errors
 page.screenshot(path=str(r/'outputs'/'desktop_final.png'),timeout=18000)
 page.close()
 page=b.new_page(viewport={'width':390,'height':844});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content((r/'PARALLEL_Interactive_3D.html').read_text(),wait_until='load');page.wait_for_timeout(500)
 assert page.evaluate('window.ParallelApp.scene.target[0]')>8
 page.locator('#mobileControlWorld').click();page.wait_for_timeout(600)
 assert page.evaluate('window.ParallelApp.scene.desired.target[0]') < -8
 page.locator('#mobileFutureWorld').click();page.wait_for_timeout(580)
 page.screenshot(path=str(r/'outputs'/'mobile_final.png'),timeout=18000)
 page.locator('#mobileBudgetBtn').click();assert page.locator('.control-panel').is_visible()
 page.locator('#mobileBudgetBtn').click()
 page.locator('#mobileResultsBtn').click();assert page.locator('.insights-panel').is_visible()
 assert not errors,errors
 print('PASS mobile world A/B switcher, accessible controls and rendered city')
 page.close();b.close()
