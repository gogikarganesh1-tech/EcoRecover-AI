"""Run with a throwaway Playwright context, no modification to other users' data."""
import os,sys,tempfile,json,zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright
url=sys.argv[1].rstrip('/')+'/'
images=Path(sys.argv[2]) if len(sys.argv)>2 else None
out=Path(tempfile.mkdtemp())
print(out)
with sync_playwright() as pw:
    opts={}
    if os.getenv('CHROME_BIN'):opts['executable_path']=os.environ['CHROME_BIN']
    if os.getenv('ECO_PROXY'):opts['proxy']={'server':os.environ['ECO_PROXY']}
    b=pw.chromium.launch(**opts)
    context=b.new_context(is_mobile=True,has_touch=True,timezone_id='Asia/Kolkata',viewport={'width':390,'height':844})
    p=context.new_page()
    p.set_default_timeout(16000)
    # Exercise the lightweight layout separately from tests/scenes.py.
    p.add_init_script("localStorage.setItem('eco-ui-graphics','2D');localStorage.setItem('eco-ui-motion','yes')")
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('dialog',lambda d:d.accept())
    p.on('response',lambda r:print('HTTP',r.status,r.url) if r.status>=400 else None)
    p.goto(url,timeout=90000)
    click=p.click
    def act(a):click('[data-a="'+a+'"]')
    def nav(k):
        p.evaluate('s=>location.hash=s',k)
        p.wait_for_selector('#rail [aria-current=page].'+k.split('/')[0],state='attached')
    def run():
        p.wait_for_selector('.hero')
        p.wait_for_function('navigator.serviceWorker.controller!==null',timeout=100000)
        print('Service worker ready')
        for w in [320,360,375,390,393,412,414,430,768,1024,1366,1920]:
            p.set_viewport_size({'width':w,'height':844})
            for page in ['home','insights','scan','history','profile','rates','guide','centres','garden','explore']:
                nav(page)
                width=p.evaluate('document.documentElement.scrollWidth')
                assert width<=w,(w,page,width)
                if page=='home' and w in (390,1366):
                    p.wait_for_timeout(400)
                    p.screenshot(path=out/f'home-{w}.png')
        print('12 widths, 10 views each')
        p.set_viewport_size({'width':390,'height':844})
        nav('home')
        def entry(material,weight='1'):
            act('manual');p.select_option('#material',material);p.fill('#weight',weight);p.select_option('#condition','clean')
            click('#entry button[type=submit]');act('saveEntry');act('showHistory');p.wait_for_selector('#list .item')
        entry('Plastic');nav('home');entry('Mixed waste');nav('insights')
        assert '50 %' in p.inner_text('.metrics')
        nav('history');click('[data-a=detail]');act('delete');act('undo');assert p.locator('#list .item').count()==2
        p.fill('#query','Plastic');click('[data-a=detail]');act('confirm');act('fav');act('edit');p.fill('#weight','0.5');click('#entry button[type=submit]');act('saveEntry');act('showHistory')
        nav('rates');p.select_option('#quoteMaterial','Glass');p.fill('#quantity','2');p.fill('#factor0','15');p.fill('#source','Local test');click('#quoteForm .primary')
        nav('home');entry('Glass','2');nav('insights')
        assert '₹30' in p.inner_text('.metrics'),p.inner_text('.metrics')
        for ext in ['csv','xlsx']:
            act('export')
            with p.expect_download() as dl:act(ext)
            file=out/('test.'+ext);dl.value.save_as(file)
            if ext=='xlsx':assert zipfile.ZipFile(file).testzip() is None
        act('export');act('pdf');p.pdf(path=out/'report.pdf')
        nav('profile');act('auth');p.fill('#username','Test');p.fill('#password','ten-character-password');click('button[value=create]');p.wait_for_selector('[data-a=logout]')
        nav('home');assert p.locator('.item').count()==0
        entry('Paper');nav('profile');act('logout');p.wait_for_selector('[data-a=auth]',timeout=20000)
        act('auth');p.fill('#username','Test');p.fill('#password','ten-character-password');click('#unlock .primary');p.wait_for_selector('[data-a=logout]')
        nav('home');assert 'Paper' in p.inner_text('main')
        print('Entry, edits, stats, profile isolation, exports OK')
        p.select_option('#lang','te');assert p.locator('html').get_attribute('lang')=='te'
        p.select_option('#lang','hi');p.select_option('#lang','en')
        act('photo');p.set_input_files('#photo',dict(name='bad.jpg',mimeType='image/jpeg',buffer=b'bad'))
        p.wait_for_function("document.querySelector('#prediction').innerText.includes('Cannot')")
        if images:
            def scan(name):
                p.set_input_files('#photo',images/name)
                p.wait_for_function("document.querySelector('#prediction').children.length>1",timeout=160000)
                print(name,p.inner_text('#prediction')[:100])
            scan('glass/glass5.jpg')
            assert 'Glass' in p.inner_text('#prediction')
            p.screenshot(path=out/'scan.png',full_page=True)
        context.set_offline(True)
        p.reload();p.wait_for_selector('#photo',state='attached')
        if images:scan('paper/paper10.jpg')
        nav('home');entry('Glass')
        print('Offline and validation OK')
        assert not errors,errors
    try:run()
    finally:
        print('Page errors:',errors)
        p.screenshot(path=out/'last.png')
