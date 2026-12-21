"""Generate transparent 2D fallback views from the same scene geometry in a local browser."""
from playwright.sync_api import sync_playwright
import os,sys,base64
from pathlib import Path
out=Path('docs/static/assets/models')
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1300,'height':1060})
 p.on('pageerror',lambda e:print('ERROR',e))
 p.on('console',lambda e:print(e.text[:500]) if e.type!='warning' or 'WebGL' in e.text else None)
 p.route('**/painter',lambda r:r.fulfill(content_type='text/html',body='<style>body{margin:0;background:linear-gradient(160deg,#c1e6ea,#e6ffd0)}canvas{height:100%;width:100%}</style><div id="mount"></div>'))
 p.goto('http://127.0.0.1:5104/painter')
 p.evaluate("async()=>{window.world=await import('./static/js/world.js')}")
 for name in sys.argv[1:]:
  kind='island' if name=='night' else 'garden' if name.startswith('garden') else name
  w,h=(1140,940) if kind in ['island','litter'] else (500,400) if kind=='garden' else (340,310)
  stage=int(name[-1]) if kind=='garden' else 0
  p.evaluate("""([kind,stage,w,h,night])=>{
    window.view?.dispose();
    const el=document.querySelector('#mount');
    el.style.width=w+'px';el.style.height=h+'px';
    window.view=world.mount(el,{kind,stage,night,level:2,still:true,phase:'day'});
  }""",[kind,stage,w,h,name=='night'])
  p.wait_for_selector('.ready canvas',timeout=30000)
  # Read the newly rendered frame in the same animation callback before the drawing buffer clears.
  data=p.evaluate("""()=>new Promise(resolve=>{
    window.view.reset();
    requestAnimationFrame(()=>resolve(document.querySelector('canvas').toDataURL('image/webp',.92).split(',')[1]))
  })""")
  raw=base64.b64decode(data);print(name,len(raw))
  (out/(name+'.webp')).write_bytes(raw)
  if name in ['island','night']:p.screenshot(path='/tmp/'+name+'.png',clip={'x':0,'y':0,'width':w,'height':h})
 b.close()
