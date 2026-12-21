"""Exercise real WebGL, the mobile controls and the lightweight fallback in isolated contexts."""
import os
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

url = sys.argv[1].rstrip("/") + "/"
out = Path(tempfile.mkdtemp())
print(out)
phone = dict(is_mobile=True, has_touch=True, timezone_id="Asia/Kolkata",
             viewport={"width": 390, "height": 844})
errors = []

with sync_playwright() as pw:
    launch = dict(executable_path=os.getenv("CHROME_BIN"), args=["--enable-unsafe-swiftshader"])
    if os.getenv("ECO_PROXY"):
        launch["proxy"] = {"server": os.environ["ECO_PROXY"]}
    b = pw.chromium.launch(**launch)
    context = b.new_context(**phone)
    p = context.new_page()
    p.set_default_timeout(24000)
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("response", lambda r: print("HTTP",r.status,r.url) if r.status>=400 else None)

    def nav(path):
        p.evaluate("k=>location.hash=k",path)
        p.wait_for_selector("#rail ."+path.split("/")[0]+"[aria-current=page]",state="attached")

    def tap(action):
        p.locator("[data-a="+action+"]:visible").first.tap()

    def ready(kind):
        p.wait_for_selector('.world.ready[data-world="'+kind+'"] canvas')
        assert p.locator(".world canvas").count() == 1
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert not errors, errors

    def size(w, h):
        p.set_viewport_size(dict(width=w, height=h))
        p.wait_for_timeout(320)
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")

    try:
        p.goto(url, timeout=120000, wait_until="domcontentloaded")
        p.wait_for_selector(".hero")
        if p.locator(".skipIntro").count():
            p.locator(".skipIntro").evaluate("e=>e.click()")
            assert not p.locator(".opening").count()
        if p.locator(".start3d").count():
            tap("load3d")
        ready("island")
        p.wait_for_function("navigator.serviceWorker.controller!==null",timeout=120000)
        p.wait_for_timeout(550)
        p.screenshot(path=out/"mobile.png")
        tap("theme")
        ready("island")
        assert p.locator("html").get_attribute("data-sky")=="night"
        tap("theme")
        p.emulate_media(reduced_motion="reduce")
        ready("island")
        tap("enlarge")
        p.wait_for_selector("dialog .world.ready")
        p.wait_for_timeout(450)
        cdp = context.new_cdp_session(p)
        view = p.locator("dialog .world")
        def touch(t, *points):
            cdp.send("Input.dispatchTouchEvent",dict(type=t,touchPoints=[
                dict(x=x,y=y,id=i+1) for i,(x,y) in enumerate(points)]))
        def still_frame():
            p.wait_for_timeout(320)
            return view.screenshot()
        start=still_frame()
        touch("touchStart",(120,405))
        touch("touchMove",(218,411))
        touch("touchEnd")
        drag=still_frame()
        assert start!=drag, "Drag did not change the rendering"
        touch("touchStart",(145,407),(210,407))
        touch("touchMove",(110,407),(245,407))
        touch("touchEnd")
        assert still_frame()!=drag,"Pinch did not change the rendering"
        tap("resetView")
        tap("magnify")
        tap("shrink")
        size(844,390)
        tap("close")
        size(390,844)
        ready("island")
        print("Island, theme, touch drag, pinch, zoom, landscape and close passed")
        nav("explore")
        ready("litter")
        for kind in ["bottle","sorting","process","island","garden"]:
            tap("nextStep")
            ready(kind)
        tap("backStep")
        ready("island")
        nav("guide")
        ready("bottle")
        for kind in ["jar","can","paper","box","apple","fabric","tyre","wood","device","battery","glass"]:
            tap("nextItem")
            ready(kind)
        tap("lookupItem")
        assert "Broken glass" in p.inner_text("#guides")
        print("All journey stages, library objects and lookup passed")
        nav("scan/manual")
        p.select_option("#material","PET")
        p.fill("#weight","1.234")
        p.select_option("#unit","g")
        assert p.input_value("#weight")=="1234"
        p.select_option("#unit","kg")
        assert p.input_value("#weight")=="1.234"
        p.select_option("#condition","clean")
        p.tap("#entry button[type=submit]")
        ready("bottle")
        tap("saveEntry")
        tap("showHistory")
        tap("detail")
        tap("confirm")
        p.wait_for_selector('dialog a[href="#garden"]')
        p.tap('dialog a[href="#garden"]')
        ready("garden")
        assert p.locator('[data-world=garden]').get_attribute('data-stage')=="1"
        assert "1.234 kg" in p.inner_text(".orchard")
        nav("history")
        tap("detail")
        tap("confirm")
        p.wait_for_selector('[aria-label="Confirm recovery"]')
        tap("close")
        nav("garden")
        ready("garden")
        assert p.locator('[data-world=garden]').get_attribute('data-stage')=="0"
        print("Unit conversion, material review, save, confirm and garden rollback passed")
        for tier in ["Low","Medium","High","Ultra","2D"]:
            nav("profile")
            p.select_option("#graphics",tier)
            nav("guide")
            if tier=="2D":
                p.wait_for_timeout(450)
                assert not p.locator(".world canvas").count()
                assert p.evaluate("document.querySelector('.world img').naturalWidth>0")
            else:
                ready("glass")
        nav("profile")
        p.select_option('#lighting','Dusk')
        p.select_option('#graphics','Low')
        nav('home')
        ready('island')
        assert p.locator('html').get_attribute('data-sky') == 'dusk'
        context.set_offline(True)
        p.reload()
        ready('island')
        nav('scan')
        p.wait_for_timeout(1100)
        assert not p.locator(".world canvas").count()
        assert not errors,errors
        print("All graphics settings, reduced motion, offline WebGL and GPU cleanup passed")
    finally:
        print("Page errors:", errors)
        p.screenshot(path=out/"last.png")
        context.close()
    fallback = b.new_page(**phone)
    fallback.add_init_script("""const ctx=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(t,...a){
        return t==='webgl2'?null:ctx.call(this,t,...a)};""")
    fallback.on("pageerror",lambda e:errors.append(str(e)))
    fallback.goto(url, timeout=120000)
    fallback.wait_for_selector("html.flat .world img",timeout=60000)
    assert fallback.evaluate("document.querySelector('.world img').naturalWidth>0")
    fallback.tap('[data-a=manual]')
    fallback.wait_for_selector('#entry')
    assert not errors,errors
    print("No-WebGL fallback and manual entry passed")
    b.close()
