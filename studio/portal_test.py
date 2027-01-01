"""Exercise the first-use guide without connecting any hardware."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"), args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 1366, "height": 900})
    page.set_default_timeout(7000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    url = (Path(__file__).parent/"dist/RoboPathStudio.html").resolve().as_uri()
    page.goto(url)
    page.wait_for_selector(".hero")
    page.screenshot(path="/tmp/homepg.png")
    page.click(".hero a[href='#start']")
    page.fill("#findPage","installation")
    page.press("#findPage","Enter")
    with page.expect_download() as dl:
        page.click("#sketchDown")
    sketch = dl.value.path().read_text()
    assert "parallelY=300/1000" in sketch and "pods.parallel.radius=60/2000" in sketch
    page.click("article a[href='#live']")
    page.wait_for_selector("#meter0")
    assert page.inner_text("#meter0")=="—" and page.is_disabled("#readGuide")
    page.screenshot(path="/tmp/livepg.png")
    page.evaluate("""()=>{
      port={};window.t=0;Date.now=()=>window.t
      window.packet=(ms,tag,x,n)=>{
        window.t=ms;const a=new Uint8Array(48),v=new DataView(a.buffer)
        v.setUint16(44,tag,true);v.setUint32(0,ms,true);v.setFloat32(20,x,true)
        v.setInt32(4,n,true);a[47]=128;receive(frame(35,0,a));guideData()
      }
      packet(1,fingerprint(c)^1,0,0)
    }""")
    assert page.is_disabled("#zeroGuide")
    page.evaluate("packet(40,fingerprint(c),0,0)")
    page.click("#zeroGuide")
    page.evaluate("packet(80,fingerprint(c),1,4244)")
    assert page.inner_text("#meter3")=="4244"
    page.click("#readGuide")
    assert "1000.0 mm" in page.inner_text("#outcome")
    assert "Forward ticks 4244" in page.inner_text("#outcome")
    with page.expect_download() as dl:
        page.click("#getLog")
    assert "4244" in dl.value.path().read_text()
    page.click("#zeroGuide")
    page.evaluate("window.t+=600;guideData()")
    assert page.is_disabled("#readGuide") and page.inner_text("#meter0")=="—"
    page.evaluate("port=null;clearBench()")
    page.click(".docLinks a[href='#tuning']")
    page.screenshot(path="/tmp/tuningpg.png")
    page.click(".steps a[href='#localization']")
    page.click("article a[href='#loc-tools']")
    page.wait_for_selector("#applyScale")
    for width in [390,320]:
        page.set_viewport_size({"width":width,"height":844})
        for hash_ in ["home","live","constants","tuning","install","wiring","studio"]:
            page.goto(url+"#"+hash_)
            page.wait_for_function("() => !document.getElementById(location.hash==='#studio'?'editor':'portal').hidden")
            page.wait_for_selector('.hero' if hash_=='home' else '#arena' if hash_=='studio' else 'article')
            assert page.evaluate("document.documentElement.scrollWidth") <= width,(width,hash_)
            if width==390 and hash_=='home':page.screenshot(path="/tmp/mobilepg.png")
    assert not errors,errors
    print("Portal and USB measurement flow PASS")
    browser.close()
