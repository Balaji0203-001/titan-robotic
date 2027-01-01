import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=["--no-sandbox"])
    p=b.new_page(viewport={"width":1360,"height":960})
    p.set_default_timeout(4000)
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.goto((Path(__file__).parent/'dist/RoboPathStudio.html').resolve().as_uri()+'#studio')
    p.click('#preset')
    p.get_by_role('button',name='Tuning',exact=True).click()
    assert p.is_disabled('#trial')
    p.screenshot(path='/tmp/wizard.png')
    p.click('#stage1')
    assert "800 forward" in p.inner_text('#podCounts')
    p.select_option('#podMode','1')
    assert "400 forward" in p.inner_text('#podCounts')
    p.select_option('#podMode','2')
    p.fill('#reported','800')
    p.click('#applyScale')
    assert p.evaluate('c.forwardScale')==1.25
    p.click('#stage2')
    p.fill('#cutoff','0.20')
    p.fill('#drift','0.048')
    p.click('#braking')
    assert p.evaluate('c.forwardBrake')==.5
    with p.expect_download() as dl:p.click('#getBench')
    assert 'profile.forwardBrake=0.5;' in dl.value.path().read_text()
    with p.expect_download() as dl:p.click('#export')
    source=dl.value.path().read_text()
    assert 'profile.forwardScale=1.25;' in source and 'Bench.h' not in source
    p.evaluate("""()=>{
      // Advance the fake USB clock with the packets, independent of UI scrolling.
      window.usbTime=0; Date.now=()=>window.usbTime;
      window.writes=[];port={writable:{getWriter(){return {write(a){writes.push(Array.from(a))},releaseLock(){}}}}}
      window.inject=(tag,ms,x,h=0,da=0,db=0,bits=0)=>{let a=new Uint8Array(48),v=new DataView(a.buffer)
      v.setUint16(44,tag,true);v.setUint32(0,ms,true);v.setFloat32(20,x,true)
      v.setFloat32(28,h,true);v.setInt32(4,da,true);v.setInt32(8,db,true);a[47]=bits
      window.usbTime=ms; receive(frame(35,0,a));benchReadout()}
      inject(0,40,0)
    }""")
    p.check('#confirmTrial')
    assert p.is_disabled('#trial')
    p.evaluate('inject(fingerprint(c),80,0)')
    assert not p.is_disabled('#trial')
    p.evaluate('usbTime+=451;benchReadout()')
    assert p.is_disabled('#trial')
    p.evaluate('inject(fingerprint(c),550,0)')
    assert not p.is_disabled('#trial')
    p.click('#trial')
    assert p.evaluate('writes[0][1]')==32
    p.click('#abort')
    assert p.evaluate('writes.at(-1)[1]')==34
    p.click('#stage1')
    p.evaluate('inject(fingerprint(c),600,0);baseline=latest;inject(fingerprint(c),650,.75)')
    p.click('#takePose')
    assert float(p.input_value('#reported'))==750
    p.evaluate("inject(fingerprint(c),700,0);baseline=latest;inject(fingerprint(c),6700,0,Math.PI/60,0,0,128)")
    p.click('#bias')
    assert abs(p.evaluate('c.bias')-.5)<.0001
    p.evaluate("inject(fingerprint(c),6800,0);baseline=latest;inject(fingerprint(c),8800,0,Math.PI/2,-640,400,128)")
    p.click('#offsets')
    assert p.evaluate('[c.parallelY,c.lateralX]')==[100,50]
    assert not errors,errors
    b.close()
    print('Tuning flow PASS')
