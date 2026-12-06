# 쏙 v1.1 기능 테스트 (백업·되살리기, 폴더 고정·순서, 똑같은 캡처, PDF): python3 tests/feature_test.py
import re, os, sys, threading, http.server, functools, glob, subprocess, shutil
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import make_fixtures  # 테스트 이미지가 없으면 만들기

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'android', 'assets')
IMG, DUP, OUT = '/tmp/ssokimg', '/tmp/ssokdup', '/tmp/ssokout'
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/index.html'
R = []
def ok(name, cond, extra=''): R.append(('✅' if cond else '❌') + ' ' + name + ('' if cond else ' — ' + str(extra)[:200]))
LAYOUT = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ui_test.py'), encoding='utf-8').read().split('LAYOUT = """')[1].split('"""')[0]
def lay(pg, name): b = pg.evaluate(LAYOUT); ok('레이아웃 ' + name, not b, b)
def body(pg): return pg.inner_text('body')

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 320, 'height': 700}, is_mobile=True, has_touch=True, accept_downloads=True)
    pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.evaluate("localStorage.setItem('ssok_tip','1')"); pg.wait_for_timeout(300)
    # 가져오기: 요리법 폴더
    pg.set_input_files('#file', sorted(glob.glob(IMG + '/c*.png'))); pg.wait_for_selector('.chip')
    ok('서로 다른 캡처는 똑같다고 안 함', '똑같아 보여요' not in body(pg))
    pg.click('text=+ 새 폴더'); pg.fill('#nm', '요리법'); pg.click('[data-ok]'); pg.wait_for_timeout(400)
    # 똑같은 캡처 (이름만 다름)
    pg.set_input_files('#file', [DUP + '/같은캡처.png']); pg.wait_for_timeout(800)
    ok('똑같은 캡처 비교 창', '똑같아 보여요' in body(pg) and pg.locator('.pair img').count() == 2)
    lay(pg, '비교 창 320px')
    pg.click('[data-r]'); pg.wait_for_timeout(500)
    ok('똑같은 캡처 빼기', '가져오지 않았어요' in body(pg) and pg.evaluate("document.querySelectorAll('.inbox').length") == 0)
    # 두 번째 폴더 + 고정 + 순서
    pg.click('[data-a=newFolder]'); pg.fill('#nm', '쇼핑'); pg.click('[data-ok]'); pg.wait_for_timeout(300)
    names = lambda: pg.eval_on_selector_all('.fd .nm b', 'e=>e.map(x=>x.textContent)')
    ok('새 폴더는 뒤에', names() == ['요리법', '쇼핑'], names())
    pg.click('.fd >> nth=1'); pg.click('[data-a=fmenu]'); pg.wait_for_timeout(200); lay(pg, '폴더 메뉴 320px')
    pg.click('[data-m=pin]'); pg.click('[data-a=home]'); pg.wait_for_timeout(200)
    ok('고정한 폴더가 맨 앞', names() == ['쇼핑', '요리법'] and pg.locator('.fd .pin').count() == 1, names())
    pg.click('[data-a=newFolder]'); pg.fill('#nm', '여행'); pg.click('[data-ok]'); pg.wait_for_timeout(300)
    pg.click('[data-a=hmenu]'); pg.wait_for_timeout(200); lay(pg, '메뉴 320px')
    pg.click('[data-m=order]'); pg.wait_for_timeout(200); lay(pg, '순서 창 320px')
    ok('고정 폴더와 일반 폴더 사이는 못 옮김', pg.is_disabled('[data-d="0"]') and pg.is_disabled('[data-u="1"]'))
    pg.click('[data-u="2"]'); pg.wait_for_timeout(300); pg.click('text=완료')
    ok('순서 바꾸기', names() == ['쇼핑', '여행', '요리법'], names())
    pg.goto(URL); pg.wait_for_timeout(500)
    ok('다시 열어도 순서·고정 유지', names() == ['쇼핑', '여행', '요리법'], names())
    # 메모 + PDF
    pg.click('text=요리법'); pg.click('.sh >> nth=0'); pg.fill('textarea', '김치찌개 메모'); pg.click('[data-v=close]'); pg.wait_for_timeout(300)
    pg.click('[data-a=selOn]'); pg.click('.sh >> nth=0'); pg.click('.sh >> nth=1'); lay(pg, '고르기 막대 320px')
    with pg.expect_download() as d: pg.click('[data-a=pdfSel]')
    d.value.save_as(OUT + '/a.pdf')
    info = subprocess.run(['pdfinfo', OUT + '/a.pdf'], capture_output=True, text=True).stdout
    chk = subprocess.run(['qpdf', '--check', OUT + '/a.pdf'], capture_output=True, text=True)
    ok('PDF 2쪽', re.search(r'Pages:\s+2\b', info) is not None, info[-200:])
    ok('PDF 구조 정상', chk.returncode == 0, chk.stdout[-200:] + chk.stderr[-200:])
    subprocess.run(['pdftoppm', '-r', '20', '-png', '-f', '1', '-l', '1', OUT + '/a.pdf', OUT + '/pg'])
    ok('PDF 그림 보임', any(os.path.getsize(f) > 300 for f in glob.glob(OUT + '/pg*.png')))
    # 백업
    pg.click('[data-a=home]') if pg.locator('[data-a=home]').count() else None
    pg.goto(URL); pg.wait_for_timeout(400)
    pg.click('[data-a=hmenu]'); pg.click('[data-m=bak]'); pg.wait_for_timeout(200); lay(pg, '백업 창 320px')
    ok('백업 크기 안내', '캡처 3장' in body(pg) and 'MB' in body(pg))
    with pg.expect_download() as d: pg.click('[data-ok]')
    d.value.save_as(OUT + '/b.ssok'); pg.wait_for_timeout(300)
    ok('백업 저장 안내', '백업 파일을 저장했어요' in body(pg))
    pg.click('[data-a=hmenu]'); ok('마지막 백업 날짜 표시', '마지막 백업' in body(pg)); pg.keyboard.press('Escape')
    pg.click('#ver'); pg.wait_for_timeout(300)
    ok('버전 정보 창에 백업 버튼', '내 기록 백업' in body(pg) and '백업 불러오기' in body(pg))
    pg.click('text=백업 파일로 저장'); pg.wait_for_timeout(300)
    ok('정보 창 백업 버튼이 백업 창을 엶', '캡처 3장' in body(pg)); pg.keyboard.press('Escape')
    ok('스크립트 오류 없음(1)', not errs, errs[:2])
    ctx.close()

    # 새 휴대폰처럼 빈 상태에서 되살리기
    ctx = br.new_context(viewport={'width': 360, 'height': 740}, is_mobile=True, has_touch=True)
    pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(500)
    with pg.expect_file_chooser() as fc: pg.click('[data-a=restore]')
    fc.value.set_files(DUP + '/bad.ssok'); pg.wait_for_timeout(400)
    ok('망가진 백업 안내', '망가진 파일' in body(pg))
    with pg.expect_file_chooser() as fc: pg.click('[data-a=restore]')
    fc.value.set_files(OUT + '/b.ssok'); pg.wait_for_timeout(500)
    ok('되살리기 확인 창', '캡처 3장' in body(pg) and '폴더 3개' in body(pg), body(pg)[-200:])
    pg.click('[data-ok]'); pg.wait_for_timeout(1500)
    names = lambda: pg.eval_on_selector_all('.fd .nm b', 'e=>e.map(x=>x.textContent)')
    ok('폴더·순서·고정 되살림', names() == ['쇼핑', '여행', '요리법'] and pg.locator('.fd .pin').count() == 1, names())
    pg.goto(URL); pg.wait_for_timeout(600)
    pg.click('text=요리법'); pg.wait_for_timeout(300)
    ok('캡처·메모 되살림 (다시 열어도)', pg.locator('.sh').count() == 3 and '김치찌개 메모' in pg.inner_text('main'), pg.locator('.sh').count())
    ok('되살린 그림 보임', pg.evaluate("[...document.querySelectorAll('.sh img')].every(i=>i.naturalWidth>0)"))
    pg.click('[data-a=home]')
    with pg.expect_file_chooser() as fc: pg.click('[data-a=hmenu]'); pg.click('[data-m=res]')
    fc.value.set_files(OUT + '/b.ssok'); pg.wait_for_timeout(500)
    ok('같은 백업 두 번은 건너뜀', '이미 모두 있어요' in body(pg))
    ok('스크립트 오류 없음(2)', not errs, errs[:2])
    br.close()
print('\n'.join(R))
