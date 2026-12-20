from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch()
 p=b.new_page(is_mobile=True, has_touch=True)
 p.set_default_timeout(18000)
 p.on('pageerror',lambda e:print('ERROR',e))
 p.on('dialog',lambda d:d.accept())
 p.goto(sys.argv[1])
 for w in [320,360,412,390]:
  p.set_viewport_size(dict(width=w,height=900))
  print(w,p.evaluate('document.documentElement.scrollWidth'))
  p.screenshot(path='./%s.png'%w,full_page=True)
 def add(m):
  p.select_option('#material',m);p.fill('#weight','1');p.select_option('#condition','clean');p.click('.analyze-button')
 def login(btn):
  p.click('#account');p.fill('#username','Tester');p.fill('#password','test12345678');p.click('#unlock '+btn)
 add('Plastic');add('Mixed waste')
 assert p.inner_text('#recovery-rate')=='50'
 p.click('[data-remove]');assert p.inner_text('#recovery-rate')=='100'
 login('[value=create]');p.wait_for_selector('#login',state='hidden')
 assert p.inner_text('#total-weight')=='0'
 add('Metal');p.wait_for_timeout(150);p.reload();login('.primary');p.wait_for_selector('#login',state='hidden')
 assert 'Metal' in p.inner_text('#history-content')
 p.click('[data-mode=image]');p.set_input_files('#photo',dict(name='bad.jpg',mimeType='image/jpeg',buffer=b'wrong'))
 p.wait_for_selector('#photo-error')
 p.set_input_files('#photo','./390.png');p.wait_for_selector('#photo-preview')
 p.wait_for_function('!document.querySelector("#prediction").textContent.startsWith("Loading")',timeout=35000);print(p.inner_text('#prediction'));add('Glass')
 p.pdf(path='./report.pdf')
 print('OK')
