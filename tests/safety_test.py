# 쏙 데이터 안전 테스트 (원본 지우기·저장 실패·똑같은 캡처·찾기 고르기): python3 tests/safety_test.py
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
BRIDGE = """window.__c=[];window.Bridge={isApp:()=>true,keepOn(){},canDelete:()=>true,deleteOriginals(){__c.push('del')},shareImages(j){__c.push('share'+JSON.parse(j).length)},clearSharedFile(n){__c.push('clr'+n)}};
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
    # 원본 지우기
    g = new(); imp(g, CAPS[:2]); ok('모두 저장되면 원본 지우기', tb(g) == ['원본 지우기'], tb(g))
    imp(g, [CAPS[2], BAD]); ok('못 연 장이 있으면 원본 지우기 없음', tb(g) == [] and '열 수 없는 1장' in tt(g), tt(g))
    imp(g, [bank('a', '50,000')]); imp(g, [bank('b', '80,000')], False); g.wait_for_selector('.sheet')
    ok('금액만 다른 이체 화면은 안 물음', '똑같아' not in g.inner_text('.sheet')); g.click('text=나중에 정리하기'); g.wait_for_timeout(200)
    imp(g, [bank('a2', '50,000', '10:37', 'jpg')], False); g.wait_for_selector('.sheet')
    ok('시각만 다르고 다시 저장한 같은 화면은 물음', '똑같아' in g.inner_text('.sheet')); g.click('[data-r]'); g.wait_for_timeout(300)
    ok('뺀 뒤 원본 지우기 없음', tb(g) == [] and cnt(g) == 5, (tb(g), cnt(g)))
    g.evaluate("onSharedImages([{f:'ok1.png',n:'s1.png',m:'image/png'},{f:'no2.png',n:'s2.png',m:'image/png'}])"); g.click('text=나중에 정리하기'); g.wait_for_timeout(200)
    ok('공유받은 것 중 못 읽은 장을 알리고 원본 지우기 없음', tb(g) == [] and '열 수 없는 1장' in tt(g), tt(g))
    ok('읽은 공유 파일만 지움', g.evaluate("__c.filter(x=>x.startsWith('clr')).join()") == 'clrok1.png,clrno2.png')
    # 이름·크기가 같은 다른 이미지, 겹친 가져오기
    g = new(); a = D + '/x'; os.makedirs(a, exist_ok=True); os.makedirs(a + '2', exist_ok=True)
    x, y = open(CAPS[8], 'rb').read(), open(CAPS[9], 'rb').read(); n = max(len(x), len(y)); open(a + '/s.png', 'wb').write(x.ljust(n, b'\0')); open(a + '2/s.png', 'wb').write(y.ljust(n, b'\0'))
    imp(g, [a + '/s.png']); imp(g, [a + '2/s.png']); ok('이름·크기가 같아도 내용이 다르면 넣음', cnt(g) == 2, cnt(g))
    g.set_input_files('#file', CAPS[10:16]); g.set_input_files('#file', CAPS[12:18]); g.wait_for_selector('.sheet'); g.wait_for_timeout(1200)
    ok('겹친 가져오기: 창은 하나씩', g.locator('.sheet').count() == 1); g.click('text=나중에 정리하기'); g.wait_for_timeout(50); first = tb(g)
    g.wait_for_selector('.sheet'); g.click('text=나중에 정리하기'); g.wait_for_timeout(200)
    ok('겹친 가져오기: 두 번 저장 안 함', cnt(g) == 10, cnt(g)); ok('앞 묶음에는 원본 지우기 없음', first == [], first)
    # 가져오는 중 새로고침
    g = new(); g.set_input_files('#file', CAPS); g.wait_for_timeout(500); g.goto(URL); g.wait_for_timeout(300); k = cnt(g); ok('가져오다 닫아도 넣은 만큼 남음', k > 0, k)
    # 저장 공간 부족
    g = new(); imp(g, CAPS[:2]); g.evaluate('__full=1'); g.set_input_files('#file', [CAPS[3]]); g.wait_for_timeout(500)
    ok('저장 실패: 넣지 못했다고 알림', '넣지 못했어요' in tt(g) and tb(g) == [], tt(g))
    g.click('[data-a=open]'); g.click('.sh >> nth=0'); g.fill('textarea', '메모'); g.wait_for_timeout(1000); g.click('[data-v=close]'); g.wait_for_timeout(200)
    ok('저장 실패: 메모', '메모를 저장하지 못했어요' in tt(g), tt(g))
    # 저장소를 못 열 때
    g = new("indexedDB.open=()=>{throw 1}"); imp(g, [CAPS[0]]); ok('저장소 못 열면 경고, 원본 지우기 없음', '저장소를 열 수 없어요' in g.inner_text('main') and tb(g) == [], tb(g))
    # 메모 쓰고 바로 지우기, 폴더 안에서 가져오기, 찾기 고르기, 20장 넘게 공유
    g = new(); g.click('[data-n=요리법]'); g.click('.fd >> nth=0'); g.set_input_files('#file', CAPS[:3]); g.wait_for_timeout(900)
    ok('폴더 안에서 가져오면 바로 그 폴더에', g.locator('.sheet').count() == 0 and g.locator('.sh').count() == 3)
    g.click('.sh >> nth=0'); g.fill('textarea', '김치 찌개'); g.click('[data-v=del]'); g.wait_for_timeout(300); ok('메모 쓰고 바로 지워도 되돌리기 보임', tb(g) == ['되돌리기'], tt(g))
    g.click('.toast button'); g.wait_for_timeout(200); g.click('[data-a=home]'); g.click('[data-a=search]'); g.keyboard.type('찌개 요리'); g.wait_for_timeout(200); ok('두 단어로 찾기', g.locator('.sh').count() == 1, g.locator('.sh').count())
    g.fill('#q', '요리법'); g.wait_for_timeout(200); g.click('#qsel'); g.click('[data-a=selAll]'); g.wait_for_timeout(100); ok('찾은 캡처 모두 고르기', g.locator('.sh.sel').count() == 3 and g.locator('#selbar').count() == 1)
    g.click('[data-a=selOff]'); ok('고르기 끝내면 찾던 말 그대로', g.input_value('#q') == '요리법'); g.click('[data-a=home]')
    g.click('.fd >> nth=0'); g.set_input_files('#file', CAPS[3:]); g.locator('.sh >> nth=25').wait_for(state='attached', timeout=15000); g.wait_for_timeout(300); g.click('[data-a=selOn]'); g.click('[data-a=selAll]'); g.click('[data-a=shareSel]'); g.wait_for_timeout(300)
    ok('20장 넘게 공유하면 안내', '20장까지' in tt(g) and not g.evaluate("__c.some(x=>x.startsWith('share'))"), tt(g))
    # 알림이 창 버튼을 안 가림 + 아주 크게
    g = new("localStorage.setItem('ssok_view',JSON.stringify({theme:'light',thLight2:1,size:1.3}))", 320, 640); g.click('[data-n=쇼핑]'); imp(g, CAPS[:2])
    b = g.evaluate("(()=>{const r=document.querySelector('.toast').getBoundingClientRect();return[r.left,r.right,innerWidth]})()"); ok('아주 크게 320px: 알림이 안 잘림', b[0] >= 0 and b[1] <= b[2] + 1, b)
    g.click('[data-a=hmenu]'); g.wait_for_timeout(300); o = g.evaluate("(()=>{const t=document.querySelector('.toast').getBoundingClientRect();return[...document.querySelectorAll('.sheet button')].some(b=>{const r=b.getBoundingClientRect();return r.top<t.bottom&&r.bottom>t.top})})()"); ok('열린 창 버튼을 알림이 안 가림', not o)
    ok('스크립트 오류 없음', not errs, errs[:2]); br.close()
print('\n'.join(R)); sys.exit(any(x.startswith('❌') for x in R))
