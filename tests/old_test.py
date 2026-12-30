# 쏙 오래된 캡처 정리 테스트: python3 tests/old_test.py
import os, threading, http.server, functools
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'android', 'assets')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/index.html'
R = []
def ok(name, cond, extra=''): R.append(('✅' if cond else '❌') + ' ' + name + ('' if cond else ' — ' + str(extra)[:200]))
LAYOUT = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ui_test.py'), encoding='utf-8').read().split('LAYOUT = """')[1].split('"""')[0]
def lay(pg, name): b = pg.evaluate(LAYOUT); ok('레이아웃 ' + name, not b, b)

# 오래된 캡처 12장(메모 없음) + 오래됐지만 메모 있는 1장 + 최근 2장을 IndexedDB에 미리 넣기
SEED = """async()=>{const D=864e5,now=Date.now();
 const img=async n=>{const c=document.createElement('canvas');c.width=90;c.height=160;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,90,160);x.fillStyle='hsl('+n*25+',60%,45%)';for(let k=0;k<=n;k++)x.fillRect(5+k*6,10+k*9,30,6);return new Promise(r=>c.toBlob(r,'image/png'))};
 const db=await new Promise((ok,no)=>{const r=indexedDB.open('ssok',1);r.onupgradeneeded=()=>{r.result.createObjectStore('folders',{keyPath:'id'});r.result.createObjectStore('items',{keyPath:'id'})};r.onsuccess=()=>ok(r.result);r.onerror=no});
 const its=[];for(let n=0;n<15;n++){const b=await img(n);its.push({id:'t'+n,key:'k'+n,memo:n===12?'꼭 남길 것':'',folderId:null,added:n<13?now-(100+n)*D:now-D,w:90,h:160,full:b,thumb:b,text:null})}
 await new Promise(ok=>{const t=db.transaction('items','readwrite');its.forEach(i=>t.objectStore('items').put(i));t.oncomplete=ok});db.close()}"""

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 320, 'height': 700}, is_mobile=True, has_touch=True)
    pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.evaluate("localStorage.setItem('ssok_tip','1')"); pg.evaluate(SEED)
    pg.goto(URL); pg.wait_for_timeout(600)
    ok('배너: 메모 없는 오래된 캡처만 셈', '90일 넘게 안 본 캡처 12장' in pg.inner_text('main'), pg.inner_text('main')[:120])
    lay(pg, '홈 배너 320px')
    pg.click('[data-a=oldNow]'); pg.wait_for_timeout(300)
    ok('정리 창: 아무것도 안 고른 채 시작', pg.locator('.sheet .sh').count() == 12 and pg.locator('.sheet .sh.sel').count() == 0 and pg.is_disabled('.sheet [data-ok]'))
    pg.click('.sheet [data-all]'); ok('모두 고르기', pg.locator('.sheet .sh.sel').count() == 12 and '12장 지우기' in pg.inner_text('.sheet'))
    ok('정리 창: 메모 있는 캡처 없음', pg.locator('.sheet [data-o=t12]').count() == 0)
    lay(pg, '정리 창 320px')
    pg.click('.sheet [data-o=t0]'); pg.click('.sheet [data-o=t1]')
    ok('누르면 체크 빠짐', '10장 지우기' in pg.inner_text('.sheet') and pg.locator('.sheet .sh.sel').count() == 10)
    pg.click('.sheet [data-ok]'); pg.wait_for_timeout(300)
    ok('지우기 + 되돌리기 알림', '캡처 10장을 지웠어요' in pg.inner_text('body') and pg.locator('.toast button').count() == 1)
    pg.click('.toast button'); pg.wait_for_timeout(300)
    pg.click('[data-a=open]'); pg.wait_for_timeout(200)
    ok('되돌리기로 다시 15장', pg.locator('.sh').count() == 15, pg.locator('.sh').count())
    pg.click('[data-a=home]'); pg.wait_for_timeout(200)
    ok('남긴 2장은 다시 안 물음', '90일 넘게 안 본 캡처 10장' in pg.inner_text('main'), pg.inner_text('main')[:80])
    # 지우고 다시 열어도 지워진 채로
    pg.click('[data-a=oldNow]'); pg.wait_for_timeout(200); pg.click('.sheet [data-all]'); pg.click('.sheet [data-ok]'); pg.wait_for_timeout(7000)
    pg.goto(URL); pg.wait_for_timeout(600)
    pg.click('[data-a=open]'); pg.wait_for_timeout(200)
    ok('다시 열어도 5장 남음', pg.locator('.sh').count() == 5, pg.locator('.sh').count())
    pg.click('[data-a=home]'); pg.wait_for_timeout(200)
    ok('10장 미만이면 배너 없음', pg.locator('[data-a=oldNow]').count() == 0)
    pg.click('[data-a=hmenu]'); pg.click('[data-m=old]'); pg.wait_for_timeout(200)
    ok('메뉴에서 열기 (남긴 것도 최근에 본 걸로)', '오래된 캡처가 없어요' in pg.inner_text('.sheet'), pg.inner_text('.sheet')[:60])
    pg.click('.sheet [data-x]')
    # 크게 보면 '본 날'이 바뀜 → 나중에(30일)
    pg.evaluate(SEED); pg.goto(URL); pg.wait_for_timeout(600)
    pg.click('[data-a=open]'); pg.click('.sh >> nth=-2'); pg.wait_for_timeout(200); pg.click('[data-v=close]'); pg.click('[data-a=home]'); pg.wait_for_timeout(200)
    ok('크게 본 캡처는 빠짐', '90일 넘게 안 본 캡처 11장' in pg.inner_text('main'), pg.inner_text('main')[:80])
    pg.click('[data-a=oldLater]'); pg.goto(URL); pg.wait_for_timeout(500)
    ok('나중에 → 다시 열어도 안 보임', pg.locator('[data-a=oldNow]').count() == 0)
    ok('스크립트 오류 없음', not errs, errs[:2])
    br.close()
print('\n'.join(R))
