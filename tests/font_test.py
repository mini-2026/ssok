"""글꼴 테스트: 여러 화면을 눌러 보며 폰 글꼴로 나오는 글자·기호·이모지가 하나도 없는지, 글자가 잘리지 않는지 확인해요.
python3 tests/font_test.py [화면 파일 폴더] [스크린샷 폴더]   (playwright·크롬 필요, 인터넷은 막고 돌려요)"""
import functools, http.server, json, os, random, re, sys, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'android', 'assets')
SHOT = sys.argv[2] if len(sys.argv) > 2 else ''
SIZES, STEPS = ((360, 740), (320, 640)), int(os.environ.get('STEPS', 60))
FILE = os.environ.get('FILE')   # 앱이 file:// 로 여는지 흉내
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'file://' + ROOT + '/index.html' if FILE else f'http://127.0.0.1:{srv.server_port}/index.html'
# 보이는 버튼 목록 (정보 창처럼 그림자 안에 있는 것도)
JS = """()=>{const all=[];(function w(r){for(const e of r.querySelectorAll('*')){all.push(e);if(e.shadowRoot)w(e.shadowRoot)}})(document);window.__a=all;
const vis=e=>{const b=e.getBoundingClientRect();if(b.width<4||b.height<4||b.bottom<0||b.top>innerHeight||b.right<=0||b.left>=innerWidth)return 0;const s=getComputedStyle(e);return s.visibility!='hidden'&&s.display!='none'&&+s.opacity>0};
const own=e=>[...e.childNodes].filter(n=>n.nodeType==3).map(n=>n.data).join('').trim();
window.__b=all.filter(e=>/^(BUTTON|SUMMARY)$/.test(e.tagName)||e.getAttribute('role')=='button'||e.getAttribute('role')=='tab').filter(e=>{if(!vis(e)||e.disabled)return 0;const b=e.getBoundingClientRect(),x=Math.min(innerWidth-1,Math.max(0,b.x+b.width/2)),y=Math.min(innerHeight-1,Math.max(0,b.y+b.height/2));let t=document.elementFromPoint(x,y);while(t&&t.shadowRoot&&t.shadowRoot.elementFromPoint(x,y)&&t.shadowRoot.elementFromPoint(x,y)!=t)t=t.shadowRoot.elementFromPoint(x,y);return t&&(e.contains(t)||t.contains(e))});
const cut=[];for(const e of all){const t=own(e);if(!t||!vis(e)||/^(SCRIPT|STYLE|OPTION|TEXTAREA)$/.test(e.tagName))continue;const s=getComputedStyle(e);if(s.overflowX!='visible'&&s.overflowX!='auto'&&s.overflowX!='scroll'&&e.scrollWidth>e.clientWidth+1)cut.push('잘림 '+t.slice(0,24));const b=e.getBoundingClientRect();if(b.right>innerWidth+1&&!(function p(x){for(;x&&x.nodeType==1;x=x.parentNode||x.host){const o=getComputedStyle(x).overflowX;if(o=='auto'||o=='scroll'||o=='hidden')return 1}return 0})(e.parentElement))cut.push('화면 밖 '+t.slice(0,24))}
return{n:__b.length,l:__b.map(e=>(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,20)),cut:[...new Set(cut)]}}"""
OUTER = re.compile('[\u0370-\u1dff\u2e80-\u2fdf\u3040-\u30ff\u3400-\u9fff]')   # 외국 글자는 폰 글꼴이 맞아요
bad, cuts, errs, seen, n = {}, set(), set(), set(), 0
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'))
    for si, (w, h) in enumerate(SIZES):
        for seed in range(3):
            c = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR', timezone_id='Asia/Seoul', service_workers='block', has_touch=True)
            c.route(re.compile('^https?://(?!127\\.0\\.0\\.1)'), lambda r: r.abort())
            pg = c.new_page(); pg.set_default_timeout(4000); pg.on('dialog', lambda d: d.dismiss()); c.on('page', lambda q: q != pg and q.close())
            pg.on('pageerror', lambda e: errs.add(str(e)[:160])); pg.on('console', lambda m: errs.add(m.text[:200]) if re.search('font|Content Security', m.text, re.I) and m.type == 'error' else None)
            pg.goto(URL, timeout=60000); pg.wait_for_timeout(700); d = c.new_cdp_session(pg); d.send('DOM.enable'); d.send('CSS.enable'); rnd = random.Random(seed)
            for step in range(STEPS):
                if step and step % 20 == 0: pg.goto(URL, timeout=60000); pg.wait_for_timeout(500)
                if seed and step % 2: pg.evaluate('k=>{const s=[document.scrollingElement];(function w(r){for(const e of r.querySelectorAll("*")){if(e.scrollHeight>e.clientHeight+20&&/auto|scroll/.test(getComputedStyle(e).overflowY))s.push(e);if(e.shadowRoot)w(e.shadowRoot)}})(document);for(const e of s)e.scrollTop=k*(e.scrollHeight-e.clientHeight)}', rnd.random())
                try: r = pg.evaluate(JS)
                except Exception: pg.goto(URL, timeout=60000); pg.wait_for_timeout(500); continue
                cuts |= {f'{w} {x}' for x in r['cut']}
                key = (w, tuple(r['l']))
                if key not in seen:
                    seen.add(key); n += 1; pg.wait_for_timeout(150)
                    nodes = []
                    def walk(x):
                        if x.get('nodeName') in ('SCRIPT', 'STYLE', 'HEAD', 'OPTION', 'TITLE'): return
                        k = (x.get('children') or []); t = ''.join(y['nodeValue'] for y in k if y['nodeType'] == 3).strip()
                        if t and not OUTER.search(t): nodes.append((x['nodeId'], t))
                        for y in k + (x.get('shadowRoots') or []) + (x.get('pseudoElements') or []): walk(y)
                    walk(d.send('DOM.getDocument', {'depth': -1, 'pierce': True})['root'])
                    for i, t in nodes:
                        try: fs = d.send('CSS.getPlatformFontsForNode', {'nodeId': i})['fonts']
                        except Exception: continue
                        for f in fs:
                            if not f['isCustomFont']: bad.setdefault(t[:30], f['familyName'])
                    if SHOT and si == 0 and seed == 0 and n <= 6: pg.screenshot(path=f'{SHOT}/{n}.png')
                demo = [i for i, x in enumerate(r['l']) if '둘러보기' in x]
                if not r['n']: pg.keyboard.press('Escape'); pg.goto(URL, timeout=60000); pg.wait_for_timeout(400); continue
                i = demo[0] if demo and step < 4 else rnd.randrange(r['n'])
                try: pg.evaluate('i=>{const e=__b[i];e&&e.click()}', i)
                except Exception: pass
                pg.wait_for_timeout(130)
            c.close()
    b.close()
json.dump(sorted(cuts), open(os.environ['CUTS'], 'w'), ensure_ascii=False) if os.environ.get('CUTS') else None
print(f'화면 {n}개를 봤어요')
for t, f in list(bad.items())[:25]: print(f'❌ 폰 글꼴로 나옴({f}): {t!r}')
for e in list(errs)[:8]: print('❌ 오류', e)
if not bad and not errs: print('✅ 모든 글자·기호·이모지가 앱 글꼴로 나와요')
sys.exit(bool(bad or errs))
