# 쏙 v2.0.12 기능 테스트 (확대·넘기기, 한 장씩 정리, 휴지통, 글자 복사, 비밀번호 보기): python3 tests/view_test.py
import os, sys, threading, http.server, functools, tempfile, random
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'android', 'assets')
CHROME = next((c for c in ('/usr/bin/google-chrome', '/opt/pw-browsers/chromium') if os.path.exists(c)), None)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):  # 공유받은 파일 흉내: ok 는 되고 no 는 없음
        if self.path.startswith('/shared/ok'):
            b = open(CAPS[5], 'rb').read(); self.send_response(200); self.send_header('Content-Type', 'image/png'); self.end_headers(); self.wfile.write(b)
        else: super().do_GET()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/index.html'
D = tempfile.mkdtemp(); R = []
def ok(n, c, x=''): R.append(('✅ ' if c else '❌ ') + n + ('' if c else ' — ' + str(x)[:200]))
def bank(name, amount, clock='09:00', fmt='png'):  # 틀이 같고 금액만 다른 이체 화면
    im = Image.new('RGB', (1080, 2340), 'white'); d = ImageDraw.Draw(im); t = lambda x, y, s, z: d.text((x, y), s, fill='#222', font_size=z)
    t(60, 30, clock, 40); t(300, 700, amount, 90); t(80, 1100, 'Transfer complete', 50); t(80, 1300, 'From 110-222-333', 44); t(80, 1400, 'Memo', 44)
    d.rounded_rectangle([60, 2050, 1020, 2220], 40, fill='#2f6fed'); f = f'{D}/{name}.{fmt}'; im.save(f, quality=80); return f
def cap(n):
    r = random.Random(n + 50); im = Image.new('RGB', (540, 1170), 'white'); d = ImageDraw.Draw(im)
    for _ in range(30): x, y = r.randrange(500), r.randrange(1100); d.rectangle([x, y, x + r.randrange(30, 300), y + r.randrange(20, 200)], fill=tuple(r.randrange(256) for _ in range(3)))
    f = f'{D}/cap{n}.png'; im.save(f); return f
CAPS = [cap(n) for n in range(26)]
BAD = D + '/bad.png'; open(BAD, 'wb').write(b'nope')
BRIDGE = """window.__c=[];window.Bridge={isApp:()=>true,keepOn(){},canDelete:()=>true,deleteOriginals(){__c.push('del')},shareImages(j){__c.push('share'+JSON.parse(j).length)},openUrl(u){__c.push(u)},clearSharedFile(n){__c.push('clr'+n)}};
localStorage.setItem('ssok_tip','1');localStorage.setItem('bak:mini-2026/ssok:snz',String(Date.now()))"""
FULL = "window.__full=0;const P=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(v){if(window.__full&&this.name==='items')throw new DOMException('x','QuotaExceededError');return P.call(this,v)}"
with sync_playwright() as p:
    br = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox']); errs = []
    def new(extra='', w=360, h=740):
        c = br.new_context(viewport={'width': w, 'height': h}, is_mobile=True, has_touch=True); c.add_init_script(BRIDGE); c.add_init_script(FULL + ';' + extra)
        g = c.new_page(); g.set_default_timeout(6000); g.on('pageerror', lambda e: errs.append(str(e))); g.goto(URL); g.wait_for_timeout(300); return g
    def imp(g, fs, later=True):
        g.set_input_files('#file', fs)
        if later: g.click('text=나중에 정리하기'); g.wait_for_timeout(250)
    cnt = lambda g: g.evaluate("new Promise(ok=>{const r=indexedDB.open('ssok');r.onsuccess=()=>{const q=r.result.transaction('items').objectStore('items').getAll();q.onsuccess=()=>ok(q.result.length)}})")
    tb = lambda g: g.locator('.toast button').all_inner_texts()
    tt = lambda g: g.locator('.toast').inner_text() if g.locator('.toast').count() else ''
    cdp = {}
    def touch(g, typ, pts): cdp.setdefault(g, None) or cdp.update({g: g.context.new_cdp_session(g)}); cdp[g].send('Input.dispatchTouchEvent', {'type': typ, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in enumerate(pts)]})
    def swipe(g, a, b, y=350):
        touch(g, 'touchStart', [(a, y)]); [touch(g, 'touchMove', [(a + (b - a) * k / 5, y)]) for k in range(1, 6)]; touch(g, 'touchEnd', []); g.wait_for_timeout(250)
    ti = lambda g: g.inner_text('.viewer .ti'); iw = lambda g: g.evaluate("document.querySelector('.viewer .img img').getBoundingClientRect().width")
    def lay(g, n):
        b = g.evaluate("(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth+1)o.push('가로 넘침');for(const b of document.querySelectorAll('.viewer .top button,.viewer .bot button,.sheet button')){const r=b.getBoundingClientRect();if(!r.width)continue;if(r.right>innerWidth+1||r.left<-1||r.height<47)o.push(b.textContent.trim()+[r.left,r.right,r.height].map(Math.round))}return o})()"); ok('레이아웃 ' + n, not b, b)
    for w, h, z in ((360, 740, 1), (320, 640, 1.3)):
        g = new("localStorage.getItem('ssok_view')||localStorage.setItem('ssok_view',JSON.stringify({theme:'light',thLight2:1,size:%s}))" % z, w, h); t = f' {w}px×{z}'
        g.click('[data-n=요리법]'); g.click('[data-a=newFolder]'); g.fill('#nm', '우리 가족 여름 제주도 여행 계획'); g.click('[data-ok]'); g.wait_for_timeout(200); imp(g, CAPS[:5])
        g.click('.inbox'); g.click('.sh >> nth=1'); g.wait_for_timeout(300); ok('몇 번째인지 보임' + t, '2/5' in ti(g), ti(g)); lay(g, '크게 보기' + t)
        swipe(g, w - 60, 60); ok('왼쪽으로 밀면 다음' + t, '3/5' in ti(g), ti(g)); swipe(g, 60, w - 60); swipe(g, 60, w - 60); ok('오른쪽으로 밀면 앞' + t, '1/5' in ti(g), ti(g)); swipe(g, 60, w - 60); ok('첫 장에서 더 밀어도 그대로' + t, '1/5' in ti(g))
        w0 = iw(g); touch(g, 'touchStart', [(120, 300), (200, 300)]); [touch(g, 'touchMove', [(120 - k * 8, 300), (200 + k * 8, 300)]) for k in range(1, 6)]; touch(g, 'touchEnd', []); g.wait_for_timeout(100); ok('두 손가락 확대' + t, abs(iw(g) / w0 - 2) < .15, iw(g) / w0)
        swipe(g, w - 60, 60); ok('키운 상태에서 밀면 안 넘어감' + t, '1/5' in ti(g)); g.click('[data-v=zoom]'); ok('버튼으로 원래 크기' + t, abs(iw(g) - w0) < 1, iw(g))
        for _ in range(2): g.touchscreen.tap(w / 2, 250)
        g.wait_for_timeout(100); ok('두 번 눌러 확대' + t, iw(g) / w0 > 2.4, iw(g) / w0); g.click('[data-v=zoom]')
        g.fill('textarea', '넘겨도 남는 메모'); g.click('[data-v=next]'); g.wait_for_timeout(200); g.click('[data-v=prev]'); g.wait_for_timeout(200); ok('메모 쓰고 넘겨도 저장' + t, g.input_value('textarea') == '넘겨도 남는 메모'); g.click('[data-v=close]')
        # 한 장씩 정리
        g.click('[data-a=tri]'); g.wait_for_timeout(200); lay(g, '한 장씩 정리' + t); g.click('.tris >> text=요리법'); g.wait_for_timeout(300); ok('폴더 누르면 다음 장' + t, g.locator('.viewer').count() == 1 and tb(g) == ['되돌리기'], tb(g))
        o = g.evaluate("(()=>{const r=document.querySelector('.toast').getBoundingClientRect();return[...document.querySelectorAll('.viewer .top button,.viewer .tris button,.viewer .bot button')].some(b=>{const q=b.getBoundingClientRect();return q.top<r.bottom&&q.bottom>r.top})})()"); ok('정리 중 알림이 버튼을 안 가림' + t, not o)
        g.click('[data-v=skip]'); g.wait_for_timeout(200); g.click('[data-v=del]'); g.wait_for_timeout(300); g.click('[data-v=tonew]'); g.fill('#nm', '새것'); g.click('.sheet [data-ok]'); g.wait_for_timeout(300); g.click('.tris >> text=새것'); g.wait_for_timeout(400)
        ok('끝까지 가면 닫힘, 건너뛴 1장만 남음' + t, g.locator('.viewer').count() == 0 and g.locator('.sh').count() == 1, (g.locator('.viewer').count(), g.locator('.sh').count()))
        # 휴지통
        g.goto(URL); g.wait_for_timeout(400); ok('다시 열면 지운 캡처 안 보임, 저장소에는 있음' + t, cnt(g) == 5 and '정리 안 한 캡처 1장' in g.inner_text('main'), cnt(g))
        g.click('[data-a=hmenu]'); g.click('[data-m=trash]'); g.wait_for_timeout(200); ok('휴지통 1장, 30일 남음' + t, '휴지통 1장' in g.inner_text('.sheet') and 'D-30' in g.inner_text('.sheet')); lay(g, '휴지통' + t)
        g.click('.sheet .sh'); g.click('.sheet [data-ok]'); g.wait_for_timeout(300); ok('되살리기' + t, '정리 안 한 캡처 2장' in g.inner_text('main'))
        g.click('.inbox'); g.click('.sh >> nth=0'); g.click('[data-v=del]'); g.wait_for_timeout(200); g.goto(URL); g.wait_for_timeout(300); g.click('[data-a=hmenu]'); g.click('[data-m=trash]'); g.click('.sheet .sh'); g.click('.sheet [data-k]'); g.wait_for_timeout(200); g.click('[data-y]'); g.wait_for_timeout(300); ok('완전히 지우기' + t, cnt(g) == 4, cnt(g))
    # 30일 지난 것은 열 때 지워짐
    AGE = "new Promise(ok=>{const r=indexedDB.open('ssok');r.onsuccess=()=>{const t=r.result.transaction('items','readwrite'),s=t.objectStore('items');s.getAll().onsuccess=e=>{const i=e.target.result.find(x=>x.del);i.del-=31*864e5;s.put(i)};t.oncomplete=()=>{r.result.close();ok()}}})"
    g.click('.inbox'); g.click('.sh >> nth=0'); g.click('[data-v=del]'); g.wait_for_timeout(300); n0 = cnt(g); g.evaluate(AGE); g.goto(URL); g.wait_for_timeout(500); ok('30일 지나면 저절로 지워짐', (n0, cnt(g)) == (4, 3), (n0, cnt(g)))
    # 휴지통에 있는 캡처를 백업에서 다시 불러오기
    g = new("delete window.Bridge"); g.click('[data-n=쇼핑]'); imp(g, CAPS[:2]); g.click('[data-a=hmenu]'); g.click('[data-m=bak]'); g.fill('#bpw', 'test-pw-1234'); g.click('[data-pw=bpw]'); ok('비밀번호 보기', g.get_attribute('#bpw', 'type') == 'text' and g.locator('#bpw').count() == 1)
    with g.expect_download() as d: g.click('.sheet [data-ok]')
    d.value.save_as(D + '/b.ssok'); g.click('.inbox'); g.click('.sh >> nth=0'); g.click('[data-v=del]'); g.wait_for_timeout(200); g.click('[data-a=home]')
    with g.expect_file_chooser() as f: g.click('[data-a=hmenu]'); g.click('[data-m=res]')
    f.value.set_files(D + '/b.ssok'); g.fill('#rpw', 'test-pw-1234'); g.click('[data-pw=rpw]'); ok('불러오기 비밀번호 보기 (창 안 닫힘)', g.get_attribute('#rpw', 'type') == 'text'); g.click('.sheet [data-ok]'); g.click('.sheet >> text=불러오기 >> nth=-1'); g.wait_for_timeout(700)
    g.goto(URL); g.wait_for_timeout(400); ok('휴지통에 있던 것도 불러오면 되살아남', '정리 안 한 캡처 2장' in g.inner_text('main') and cnt(g) == 2, cnt(g))
    # 글자 보기·복사 (앱)
    g = new("setTimeout(()=>{Bridge.ocr=(id)=>setTimeout(()=>onOcr(id,'김치찌개 <b>레시피</b>\\nwww.example.com/a, 끝'),20)});window.Bridge.ocr=(id)=>setTimeout(()=>onOcr(id,'김치찌개 <b>레시피</b>\\nwww.example.com/a, 끝'),20)"); g.context.grant_permissions(['clipboard-read', 'clipboard-write']); g.click('[data-n=요리법]'); g.set_input_files('#file', CAPS[:1]); g.wait_for_selector('.sheet'); g.wait_for_timeout(300); g.click('text=나중에 정리하기'); g.click('.inbox'); g.click('[data-a=tri]'); g.wait_for_timeout(200)
    ok('정리 중 추천 폴더 표시', g.locator('.tris .chip').first.inner_text() == '요리법'); g.click('[data-v=text]'); g.wait_for_timeout(200); ok('글자는 글자로만 보임', '<b>레시피</b>' in g.inner_text('.ocr') and g.locator('.ocr b').count() == 0)
    g.click('[data-l]'); ok('주소 열기', g.evaluate("__c.includes('https://www.example.com/a')"), g.evaluate('__c')); g.click('[data-c]'); g.wait_for_timeout(200); ok('모두 복사', '김치찌개' in g.evaluate('navigator.clipboard.readText()'))
    ok('스크립트 오류 없음', not errs, errs[:2]); br.close()
print('\n'.join(R)); sys.exit(any(x.startswith('❌') for x in R))
