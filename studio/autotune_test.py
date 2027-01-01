"""End-to-end Mega packet tests for the guided chassis dashboard."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=["--no-sandbox"])
    p=browser.new_page(viewport={"width":1366,"height":900})
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.set_default_timeout(5000)
    p.goto((Path(__file__).parent/"dist/RoboPathStudio.html").resolve().as_uri()+"#autotune")
    p.wait_for_selector("#gateUsb")
    p.screenshot(path="/tmp/autodesk.png")
    assert not p.locator("#aPrepare").count()
    p.evaluate("""()=>{
    window.now=0;Date.now=()=>now;
    window.writes=[];
    window.mock=()=>{reader={};port={writable:{getWriter(){return {write(a){writes.push([...a])},releaseLock(){}}}}}};
    mock();
    window.rx=(mode,phase,x,bits=0,y=0,h=0,nx=0,ny=0,src=reader)=>{
      let a=new Uint8Array(48),v=new DataView(a.buffer);now+=40;
      v.setUint32(0,now,true);v.setUint16(44,fingerprint(c),true);
      a[46]=phase*16+mode;a[47]=bits;v.setFloat32(20,x,true);
      v.setFloat32(24,y,true);v.setFloat32(28,h,true);
      v.setInt32(4,nx,true);v.setInt32(8,ny,true);v.setUint32(16,0x55052,true);
      receive(frame(35,0,a),src);};
    rx(0,0,0,128,0,0,0,0,null);autoRefresh()
    }""")
    assert not p.locator("#aPrepare").count()
    p.evaluate("rx(0,0,0,128);autoRefresh()")
    p.check("#aSafe")
    assert p.is_disabled("#aPrepare")
    p.evaluate("rx(0,0,0);autoRefresh()")
    p.click("#aPrepare")
    p.click("#aAbort")
    assert p.evaluate("writes.at(-1)[1]")==34
    p.click('[data-step="1"]')
    p.click("#aZero")
    p.evaluate("rx(0,0,.98,128);autoRefresh()")
    p.click("#aMeasure")
    assert p.evaluate("pending.forwardScale")==1.02041
    p.click("#aReview")
    p.click("#aApply")
    assert p.evaluate("c.forwardScale")==1.02041
    assert p.is_visible("#gateUsb")
    p.evaluate("port=null;reader=null;clearBench();mock();rx(0,0,0);autoRefresh()")
    p.click('[data-step="2"]')
    for level in [60,80,100]:
        p.check("#aSafe")
        p.click("#aPrepare")
        assert p.evaluate("writes.findLast(w=>w[1]===32)[3]")==(4 if level<100 else 3)
        if level<100:
            assert p.evaluate("writes.findLast(w=>w[1]===32)[7]")==level
        p.evaluate("""level=>{
          let s=level*.0015;
          rx(5,1,0);
          for(let i=0;i<=20;i++)rx(5,2,i*.04*s,64);
          for(let i=0;i<31;i++)rx(5,3,.84*s+Math.min(1,i/10)*(s*.04+s*s));
          autoRefresh()
        }""",level)
        assert p.evaluate("runs[0].length")==[60,80,100].index(level)+1,p.inner_text("#aResult")
    assert abs(p.evaluate("pending.forwardBrake")-.5)<.001
    assert p.is_disabled("#aPrepare")
    p.screenshot(path="/tmp/autofit.png")
    p.click("#aReview")
    p.click("#aApply")
    p.evaluate("rx(0,0,0);autoRefresh()")
    p.click('[data-step="4"]')
    p.click('#podZero')
    p.evaluate("rx(0,0,1,128,0,0,4159);autoRefresh()")
    p.click('#podX')
    assert "Within limits" in p.inner_text("#aResult"),p.inner_text("#aResult")
    p.click('#podZero')
    p.evaluate("rx(0,0,1,128,.75,0,4159,3183);autoRefresh()")
    p.click('#podY')
    assert "Check direction" in p.inner_text("#aResult")
    p.evaluate("rx(0,0,0);autoRefresh()")
    for index in [1,2]:
        p.click(f'[data-part="{index}"]')
        p.check("#aSafe")
        p.click("#aPrepare")
        p.evaluate("rx(testMode,1,0);rx(testMode,2,0,64);autoRefresh()")
        p.keyboard.down("w")
        assert p.evaluate("writes.findLast(w=>w[1]===36).slice(6,8)")==[index+8,1]
        p.keyboard.up("w")
        assert p.evaluate("writes.findLast(w=>w[1]===36)[7]")==0
        p.click("#aAbort")
        p.evaluate("rx(testMode,4,0);autoRefresh()")
    p.click('[data-part="3"]')
    p.check("#aSafe")
    p.click("#aPrepare")
    p.evaluate("""()=>{
      rx(11,1,0);
      for(let i=0;i<150;i++)rx(11,2,.05,64,0,Math.PI/36);
      for(let i=0;i<31;i++)rx(11,3,.05,0,0,Math.PI/36);
      autoRefresh()
    }""")
    assert "Within estimated limits" in p.inner_text("#aResult"),p.inner_text("#aResult")
    p.screenshot(path='/tmp/hold5.png')
    p.evaluate("now+=500;autoRefresh()")
    assert p.is_visible("#gateUsb") and not p.locator("#aPrepare").count()
    p.evaluate("rx(0,0,0);autoRefresh()")
    p.set_viewport_size({"width":320,"height":840})
    for step in range(5):
        p.click(f'[data-step="{step}"]')
        assert p.evaluate("document.documentElement.scrollWidth")<=320,step
    assert not errors,errors
    browser.close()
    print("Guided AutoTune PASS")
