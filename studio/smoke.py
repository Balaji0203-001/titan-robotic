import os
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox'])
 page=b.new_page(viewport=dict(width=1280,height=890));errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto((Path(__file__).parent/'dist/RoboPathStudio.html').resolve().as_uri()+'#studio')
 page.click('#preset')
 page.wait_for_selector('#bot',timeout=3000)
 page.screenshot(path='/tmp/studio.png')
 full=page.locator('#arena').get_attribute('viewBox')
 page.click('#focus')
 assert page.locator('#arena').get_attribute('viewBox')!=full
 page.click('#focus')
 assert page.locator('#arena').get_attribute('viewBox')==full
 assert page.locator('#stop').is_hidden()
 page.get_by_role('button',name='Rules',exact=True).click()
 page.fill('#lookup','11.19')
 assert 'start switch' in page.locator('#rulesText').text_content()
 page.get_by_role('button',name='Solo',exact=True).click()
 page.select_option('#team','Blue')
 assert page.evaluate('c.points[0][0]')==9.85
 page.select_option('#team','Red')
 page.get_by_role('button',name='Score',exact=True).click()
 for name in ['R1','S1']:
  for layer in ['Earth base','Earth middle','Sky']:
   page.select_option('[title="'+name+' '+layer+'"]','R')
 page.select_option('#mission','R')
 assert 'Red 390' in page.locator('.scores').inner_text()
 page.get_by_role('button',name='Paths',exact=True).click()
 def click(id):page.locator('#'+id).click(timeout=3000)
 box=page.locator('[data-i="1"]').bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2
 before=page.locator('[data-i="1"]').get_attribute('cx')
 page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+25,y+25,steps=5);page.mouse.up()
 assert before!=page.locator('[data-i="1"]').get_attribute('cx')
 click('undo');click('redo');click('undo');click('add');click('remove');click('play');page.wait_for_function("Number(document.querySelector('#time').value)>0",timeout=5000);click('play')
 assert float(page.locator('#time').input_value())>0
 for btn in page.locator('nav button').all():btn.click()
 with page.expect_download() as d:click('export')
 assert d.value.suggested_filename=='StudioRun.ino'
 page.set_viewport_size(dict(width=390,height=840))
 assert page.evaluate('document.body.scrollWidth')<=390
 page.get_by_role('button',name='Tuning',exact=True).click()
 page.click('#stage1')
 page.click('#backField')
 assert page.locator('#arena').bounding_box()['y']<200
 assert not errors,errors
 print('Browser smoke PASS')
 b.close()
