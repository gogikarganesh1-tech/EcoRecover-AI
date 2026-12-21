"""Mobile WebKit layout, entry, history, fallback and optional image scan."""
import os
import sys
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    params = dict(executable_path=os.getenv("WEBKIT_BIN"))
    if os.getenv("ECO_PROXY"):
        params["proxy"] = {"server":os.environ["ECO_PROXY"]}
    b = pw.webkit.launch(**params)
    p = b.new_page(**pw.devices["iPhone 14"])
    errors = []
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.on("response",lambda r:print("HTTP",r.status,r.url) if r.status>=400 else None)
    p.set_default_timeout(16000)
    out = Path(tempfile.mkdtemp())
    print("WebKit",b.version,out)
    p.goto(sys.argv[1],timeout=100000)
    p.wait_for_selector('.hero')
    if p.locator(".start3d").count():
        p.tap(".start3d")
    p.wait_for_selector('html.flat .world img, .world.ready canvas', timeout=70000)
    p.wait_for_timeout(1400)
    print("Renderer",p.locator(".world").get_attribute("class"))
    p.screenshot(path=out/'phone.png')
    def tap(a):
        p.locator('[data-a='+a+']:visible').first.tap()
    def nav(k):
        p.evaluate('k=>location.hash=k',k)
        p.wait_for_selector('#rail [aria-current=page].'+k,state='attached')
    try:
        tap("manual")
        p.select_option("#material","Paper")
        p.select_option("#condition","clean")
        p.fill("#weight","0.075")
        p.select_option("#unit","g")
        assert p.input_value("#weight")=="75"
        p.tap("#entry button[type=submit]")
        tap("saveEntry")
        tap("showHistory")
        tap("detail")
        tap("confirm")
        p.tap('dialog a[href="#garden"]')
        p.wait_for_selector(".orchard")
        assert "0.075 kg" in p.inner_text(".orchard")
        print("Entry, unit conversion, confirmation and garden passed")
        nav("profile")
        p.select_option("#graphics","2D")
        for width,height in [(320,568),(390,844),(430,932),(844,390),(768,1024)]:
            p.set_viewport_size(dict(width=width,height=height))
            for k in ['home','insights','scan','history','profile','guide','centres','rates','garden','explore']:
                nav(k)
                w=p.evaluate("document.documentElement.scrollWidth")
                assert w<=width,(width,k,w)
        print("WebKit layout checks passed")
        if len(sys.argv)>2:
            nav("scan")
            p.set_input_files("#photo",Path(sys.argv[2])/"glass/glass5.jpg")
            p.wait_for_function("document.querySelector('#prediction').children.length>1 || document.querySelector('#prediction').innerText.includes('unavailable')",timeout=150000)
            text=p.inner_text("#prediction")
            print("Scanner",text[:60])
            assert "Glass" in text
        assert not errors, errors
    finally:
        print("Page errors",errors)
        p.screenshot(path=out/"end.png")
        b.close()
