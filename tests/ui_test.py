# 쏙 자동 테스트: python3 tests/ui_test.py [이미지폴더]  → 통과/실패 목록만 출력
import sys, os, threading, http.server, functools, glob
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import make_fixtures  # 테스트 이미지가 없으면 만들기

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'android', 'assets')
IMG = sys.argv[1] if len(sys.argv) > 1 else '/tmp/ssokimg'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/index.html'
R = []
def ok(name, cond, extra=''): R.append(('✅' if cond else '❌') + ' ' + name + ('' if cond else ' — ' + str(extra)))

LAYOUT = """() => { const bad=[]; const vw=document.documentElement.clientWidth;
 if (document.documentElement.scrollWidth > vw+1) bad.push('가로 넘침 '+document.documentElement.scrollWidth);
 for (const b of document.querySelectorAll('button,input,textarea,[role=button]')) { const r=b.getBoundingClientRect(); if(!r.width||getComputedStyle(b).visibility==='hidden') continue;
  if (b.id!=='ver' && b.getAttribute('aria-label')!=='새 버전 확인' && (r.height<44||r.width<44)) bad.push('작은 버튼 '+(b.getAttribute('aria-label')||b.textContent.trim()).slice(0,12)+' '+Math.round(r.width)+'x'+Math.round(r.height));
  if (r.right>vw+1) bad.push('잘림 '+b.textContent.trim().slice(0,12)); }
 for (const e of document.querySelectorAll('p,small,span,b,h1,h2,h3,button,.tip')) { if(!e.offsetParent||!e.textContent.trim()||/^v[0-9.]+$/.test(e.textContent.trim())) continue; const f=parseFloat(getComputedStyle(e).fontSize); if(f<13) bad.push('작은 글씨 '+f+'px '+e.textContent.trim().slice(0,10)); }
 return [...new Set(bad)].slice(0,8); }"""

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for W in (360, 320):
        for dark in (False, True):
            ctx = br.new_context(viewport={'width': W, 'height': 740}, color_scheme='dark' if dark else 'light', is_mobile=True, has_touch=True)
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(URL); pg.wait_for_timeout(600)
            tag = f'{W}px{" 다크" if dark else ""}'
            if W == 360 and not dark:
                ok('빈 화면에서 시작', pg.locator('.empty').count() == 1 and pg.locator('.fd,.sh').count() == 0)
                ok('버전 표시 왼쪽 아래', pg.evaluate("(()=>{const r=document.getElementById('ver').getBoundingClientRect();return r.left<60&&r.bottom>innerHeight-80})()"))
            ok(f'빈 화면 레이아웃 {tag}', not (b := pg.evaluate(LAYOUT)), b)
            # 가져오기
            pg.set_input_files('#file', sorted(glob.glob(IMG + '/c*.png')) + [IMG + '/bad.png'])
            pg.wait_for_selector('.chip', timeout=5000)
            ok(f'폴더 고르기 창 레이아웃 {tag}', not (b := pg.evaluate(LAYOUT)), b)
            if W == 360 and not dark:
                pg.click('text=+ 새 폴더'); pg.fill('#nm', '<img src=x onerror=alert(1)>요리'); pg.click('[data-ok]')
                pg.wait_for_timeout(500)
                ok('XSS 이름 안전하게 표시', pg.evaluate("!document.querySelector('img[src=x]')"))
                txt = pg.inner_text('body')
                ok('가져온 뒤 안내', '넣었어요' in txt, txt[:120])
                ok('깨진 파일 안내', '열 수 없는' in txt, '깨진 파일 안내 없음')
                pg.wait_for_timeout(500)
                pg.goto(URL); pg.wait_for_timeout(700)
                ok('다시 열어도 폴더 유지', pg.locator('.fd').count() >= 1)
                pg.click('.fd'); pg.wait_for_timeout(300)
                ok('폴더 안 캡처 3장', pg.locator('.sh').count() == 3, pg.locator('.sh').count())
                ok(f'폴더 화면 레이아웃 {tag}', not (b := pg.evaluate(LAYOUT)), b)
                pg.click('.sh >> nth=0'); pg.wait_for_timeout(300)
                pg.fill('textarea', '다음 주 🍲 만들기'); pg.keyboard.press('Tab'); pg.wait_for_timeout(300)
                ok(f'크게 보기 레이아웃 {tag}', not (b := pg.evaluate(LAYOUT)), b)
                pg.go_back(); pg.wait_for_timeout(400)
                ok('뒤로 가기로 크게 보기만 닫힘(앱에 남음)', pg.locator('textarea').count() == 0 and pg.locator('.sh').count() == 3)
                ok('메모 표시', '🍲' in pg.inner_text('main'))
                pg.go_back(); pg.wait_for_timeout(300)
                ok('뒤로 가기로 첫 화면', pg.locator('.fd').count() >= 1)
                pg.click('.fd'); pg.click('.sh >> nth=1'); pg.fill('textarea', '안 닫고 끔'); pg.wait_for_timeout(1200)
                pg.goto(URL); pg.wait_for_timeout(600)
                pg.click('.fd'); pg.wait_for_timeout(300)
                ok('창을 안 닫고 꺼도 메모 남음', '안 닫고 끔' in pg.inner_text('main'))
                pg.goto(URL); pg.wait_for_timeout(600)
                pg.click('[data-a=search]'); pg.wait_for_timeout(200)
                pg.keyboard.type('만들기'); pg.wait_for_timeout(500)
                ok('메모로 찾기', pg.locator('.sh').count() == 1, pg.locator('.sh').count())
                ok(f'찾기 레이아웃 {tag}', not (b := pg.evaluate(LAYOUT)), b)
                pg.goto(URL); pg.wait_for_timeout(500)
                pg.set_input_files('#file', [IMG + '/c0.png']); pg.wait_for_timeout(800)
                ok('같은 캡처 중복 건너뜀', '이미 가져온' in pg.inner_text('body'))
                pg.click('#ver'); pg.wait_for_timeout(300)
                t = pg.inner_text('body')
                ok('버전 정보 창', all(k in t for k in ['쏙', 'v', '새 버전', '개인정보', '업데이트 내용']) , t[-200:])
                ok(f'정보 창 레이아웃 {tag}', not (b := pg.evaluate(LAYOUT)), b)
            ok(f'스크립트 오류 없음 {tag}', not errs, errs[:2])
            ctx.close()
    br.close()
print('\n'.join(R))
