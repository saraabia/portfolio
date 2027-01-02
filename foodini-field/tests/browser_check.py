from pathlib import Path
from playwright.sync_api import sync_playwright
R=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-gpu'])
 page=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=1)
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto('about:blank');page.set_content((R/'index.html').read_text(),wait_until='load')
 print('title:',page.title(),'items:',page.locator('.dish').count(),'allergens:',page.locator('.chip').count(),'status:',page.locator('#decision h3').inner_text())
 # default rosemary potatoes + sesame -> unresolved. Execute review.
 page.locator('#ingredient-check').check();page.locator('#contact-check').check();page.locator('#staff-note').fill('Checked fictional recipe version 1 and separate prep risk for sesame.')
 page.locator('#save-review').click();print('after staff review:',page.locator('#decision h3').inner_text())
 assert 'Staff review' in page.locator('#decision h3').inner_text()
 page.locator('#simulate-change').click();print('after supplier change:',page.locator('#decision h3').inner_text())
 assert 'Cannot confirm' in page.locator('#decision h3').inner_text()
 page.locator('.dish').filter(has_text='Market bowl').click()
 assert 'Contains sesame' in page.locator('#decision h3').inner_text()
 print('known allergen status:',page.locator('#decision h3').inner_text())
 page.locator('#reset-demo').click();page.locator('#export-venue').click()
 print('console errors',errors)
 page.screenshot(path=str(R/'outputs/desktop.png'),full_page=True)
 page.locator('.hero').screenshot(path=str(R/'outputs/hero.png'))
 page.set_viewport_size({'width':390,'height':844});page.set_content((R/'index.html').read_text());page.screenshot(path=str(R/'outputs/mobile.png'),full_page=True)
 print('mobile width body',page.evaluate('document.documentElement.scrollWidth'),'viewport 390')
 b.close()
