"""Run against a local Flask instance using a new browser profile and simulated camera."""
import os,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv("CHROME_BIN"),args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    p=b.new_page(viewport=dict(width=390,height=844))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script("localStorage.setItem('eco-ui-graphics','2D');localStorage.setItem('eco-ui-motion','yes')")
    p.set_default_timeout(15000)
    p.goto(sys.argv[1],timeout=90000)
    p.evaluate("""async()=>{
      const workspace=JSON.stringify({entries:[{id:crypto.randomUUID(),time:Date.now(),material:'Paper & cardboard',condition:'clean',grams:1250,method:'manual',outcome:'Recyclable',recoverable:true}]});
      localStorage.setItem('ecorecover-workspace-v1',workspace);
      const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
      const enc=new TextEncoder();
      const base=await crypto.subtle.importKey('raw',enc.encode('testprofile123'),'PBKDF2',false,['deriveKey']);
      const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt']);
      const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(workspace));
      localStorage.setItem('eco-profile-legacy',JSON.stringify({salt:[...salt],iv:[...iv],data:[...new Uint8Array(data)]}));
    }""")
    p.reload()
    assert '1.25 kg' in p.inner_text('main')
    p.click('nav .profile');p.click('[data-a=auth]')
    p.fill('#username','legacy');p.fill('#password','testprofile123');p.click('#unlock .primary')
    p.wait_for_selector('[data-a=logout]')
    p.click('nav .history')
    assert '1.25 kg' in p.inner_text('#list')
    p.click('[data-a=calendar]');p.click('[data-a=selectDate]:enabled');p.wait_for_selector('#list .item')
    print("Guest and encrypted v2 migrations, calendar passed")
    p.click('nav .scan');p.click('[data-a=camera]')
    p.wait_for_function('document.querySelector("#live").videoWidth>0')
    p.evaluate('window.track=document.querySelector("#live").srcObject.getVideoTracks()[0]')
    p.click('[data-a=capture]')
    p.wait_for_selector('#preview')
    assert p.evaluate("window.track.readyState")=='ended'
    p.click('[data-a=rotate]');p.click('[data-a=crop]')
    p.click('nav .home');p.wait_for_selector('.hero')
    print('Camera simulation and cleanup passed')
    for l in ['hi','te','en']:
        p.set_viewport_size(dict(width=390,height=800))
        p.select_option('#lang',l)
        for w in [320,390,768,1100]:
            p.set_viewport_size(dict(width=w,height=800))
            for k in ['home','insights','profile','history','scan','guide','centres','rates','garden','explore']:
                p.evaluate('k=>location.hash=k',k)
                p.wait_for_selector('#rail [aria-current=page].'+k,state="attached")
                if p.evaluate('document.documentElement.scrollWidth')>w:errors.append(('OVERFLOW',l,w,k,p.evaluate('document.documentElement.scrollWidth')))
    assert not errors,errors
    print('Language layout sweep finished')
