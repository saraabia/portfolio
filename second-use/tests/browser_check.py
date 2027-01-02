from pathlib import Path
import threading, http.server, functools
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
httpd=http.server.ThreadingHTTPServer(('127.0.0.1',18777),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=httpd.serve_forever,daemon=True).start()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--disable-gpu','--no-sandbox'])
 page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto('about:blank');page.set_content((root/'index.html').read_text(),wait_until='load')
 page.wait_for_timeout(500)
 print('title',page.title(), 'story cards',page.locator('.story-card').count(),'queue',page.locator('.queue-row').count())
 print('hero counts',[page.locator('#'+s).inner_text() for s in ['s1','s2','s3','s4']])
 before=page.locator('#s3').inner_text()
 page.locator('#fit').fill('5');after=page.locator('#s3').inner_text();print('changed',before,after)
 page.locator('[data-format="short"]').click();print('storyboard',page.locator('#post-copy').input_value()[:140])
 page.locator('#story-select').select_option('workflow');print('selected',page.locator('#preview-hook').inner_text())
 page.locator('#compile-recap').click();print('recap source check',page.locator('#recap-out').inner_text()[:100])
 page.locator('#export-calendar').click()
 print('errors',errors)
 page.goto('about:blank');page.set_content((root/'index.html').read_text());page.screenshot(path=str(root/'outputs/desktop.png'),full_page=True)
 page.set_viewport_size({'width':390,'height':844});page.set_content((root/'index.html').read_text());page.screenshot(path=str(root/'outputs/mobile.png'),full_page=True)
 # screenshot top hero crop + studio for preview thumbnail via screenshot selector
 page.set_viewport_size({'width':1440,'height':900});page.set_content((root/'index.html').read_text());page.locator('.hero').screenshot(path=str(root/'outputs/hero.png'))
 browser.close()
