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
    p.wait_for_selector("#aPrepare")
    p.screenshot(path="/tmp/autodesk.png")
    assert p.is_disabled("#aPrepare")
    p.evaluate("""()=>{
    window.now=0;Date.now=()=>now;
    window.writes=[];
    window.mock=()=>{port={writable:{getWriter(){return {write(a){writes.push([...a])},releaseLock(){}}}}}};
    mock();
    window.rx=(mode,phase,x,bits=0)=>{
      let a=new Uint8Array(48),v=new DataView(a.buffer);now+=40;
      v.setUint32(0,now,true);v.setUint16(44,fingerprint(c),true);
      a[46]=phase*16+mode;a[47]=bits;v.setFloat32(20,x,true);
      receive(frame(35,0,a));};
    rx(0,0,0,128);autoRefresh()
    }""")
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
    assert p.evaluate("c.forwardScale")==1
    p.evaluate("port=null;clearBench()")
    p.click("#aApply")
    assert p.evaluate("c.forwardScale")==1.02041
    p.click('[data-step="2"]')
    p.evaluate("mock();rx(0,0,0);autoRefresh()")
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
    p.set_viewport_size({"width":320,"height":840})
    for step in range(5):
        p.click(f'[data-step="{step}"]')
        assert p.evaluate("document.documentElement.scrollWidth")<=320,step
    assert not errors,errors
    browser.close()
    print("Guided AutoTune PASS")
