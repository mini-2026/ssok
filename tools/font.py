"""앱 전용 글꼴을 만들어 android/assets/fonts에 넣어요. 어떤 폰을 써도 글자·기호·이모지가 똑같아요.
- noto-400/700: Noto Sans KR(자주 쓰는 한글 2,350자·영문·숫자) · noto-rest: 나머지 한글 전부(사용자가 적는 드문 글자)
- sym: DejaVu Sans(✓ ✕ ▴ ▾ 같은 기호) · emoji: Noto Color Emoji(앱에 쓰는 이모지만)
문구를 바꾼 뒤: python3 tools/font.py          (fonttools·Pillow·node와 위 글꼴이 있어야 해요)
빠진 글자 확인: python3 tools/font.py --check   (빠진 글자가 있을 때만 출력)"""
import glob, io, os, re, subprocess, sys, types
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
A, D, L = 'android/assets', 'android/assets/fonts', 'tools/font-chars.txt'
SRC, SYM = '/usr/share/fonts/opentype/noto/NotoSansCJK-%s.ttc', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
FILES = ['noto-400', 'noto-700', 'noto-rest', 'sym', 'emoji']
SKIP = set('\ufeff\ufe0f\u200d\u2066\u2069\u200b\u2060\xad\u20e3')
IGNORE = ('qrcode.js', 'pics.js')   # 라이브러리·그림 데이터
DROP = ''   # 화면에 안 나오는 이모지 목록은 용량을 아끼려고 빼요
# 글자처럼 생긴 기호 중 원래부터 색 이모지로 나오는 것 (나머지는 뒤에 U+FE0F가 붙을 때만 이모지)
COLOR = set('⌚⌛⏩⏪⏫⏬⏰⏳◽◾☔☕♈♉♊♋♌♍♎♏♐♑♒♓♿⚓⚡⚪⚫⚽⚾⛄⛅⛎⛔⛪⛲⛳⛵⛺⛽✅✊✋✨❌❎❓❔❕❗➕➖➗➰➿⬛⬜⭐⭕')
def text(): return '\n'.join(re.sub(DROP, '', open(f, encoding='utf8').read()) if DROP else open(f, encoding='utf8').read() for x in ('js', 'html', 'css') for f in sorted(glob.glob(f'{A}/*.{x}')) if os.path.basename(f) not in IGNORE)
T = text()
T += ' ' + ' '.join(chr(int(h, 16)) for h in re.findall(r'\\(?:u\{?)?([0-9a-fA-F]{4,5})(?![0-9a-fA-F])', T) if 0x2010 <= int(h, 16) < 0x20000 and not 0xd800 <= int(h, 16) < 0xf900)   # "\25B6"처럼 번호로 적은 기호도
HAN = {chr(c) for c in range(0xac00, 0xd7a4)}
KS = {c for a in range(0xb0, 0xc9) for b in range(0xa1, 0xff) for c in bytes([a, b]).decode('euc-kr', 'ignore')}
def foreign(c): return c > '\u024f' and not (c in HAN or '\u1e00' <= c <= '\u1eff' or '\u2000' <= c <= '\u303f' or '\u3131' <= c <= '\u318e' or '\ufe30' <= c <= '\ufe4f' or '\u3200' <= c <= '\u33ff' or '\uff01' <= c <= '\uffee' or c >= '\U0001f000')
# 외국 글자(한자·일본어·태국어 등)는 그 나라 말 모양대로 나오게 폰 글꼴에 맡겨요
used = {c for c in T if c >= ' ' and not foreign(c)}
if '--check' in sys.argv:
    miss = sorted(used - set(open(L, encoding='utf8').read()) - SKIP - HAN)
    if miss: print(f'글꼴에 없는 글자 {len(miss)}개: ' + ' '.join(miss) + ' → python3 tools/font.py')
    for f in FILES:
        if f'fonts/{f}.woff2' in T and not os.path.exists(f'{D}/{f}.woff2'): print('글꼴 파일 없음', f)
    sys.exit()
try: import brotli
except ImportError:   # 파이썬 brotli가 없으면 node에 들어 있는 것을 써요
    def _z(js, d): return subprocess.run(['node', '-e', "const z=require('zlib');let b=[];process.stdin.on('data',x=>b.push(x)).on('end',()=>{b=Buffer.concat(b);process.stdout.write(" + js + ")})"], input=d, stdout=subprocess.PIPE, check=True).stdout
    b = types.ModuleType('brotli'); b.__version__ = b.version = '1.1.0'; b.error = Exception; b.MODE_GENERIC, b.MODE_TEXT, b.MODE_FONT = 0, 1, 2
    b.compress = lambda d, **k: _z('z.brotliCompressSync(b,{params:{[z.constants.BROTLI_PARAM_MODE]:2,[z.constants.BROTLI_PARAM_QUALITY]:11,[z.constants.BROTLI_PARAM_LGWIN]:22}})', d); b.decompress = lambda d: _z('z.brotliDecompressSync(b)', d)
    sys.modules['brotli'] = b
from fontTools import subset
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables.sbixGlyph import Glyph as SG
from fontTools.ttLib.tables.sbixStrike import Strike
from fontTools.ttLib.ttCollection import TTCollection
from PIL import Image
def sub(f, cs, feats=('kern',), **kw):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = list(feats); o.hinting = False; o.name_IDs = [0, 1, 2, 13, 14]
    for k, v in kw.items(): setattr(o, k, v)
    s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in cs]); s.subset(f); return f, o
def save(f, o, n): subset.save_font(f, f'{D}/{n}.woff2', o)
EF = TTFont(glob.glob('/usr/share/fonts/**/NotoColorEmoji.ttf', recursive=True)[0]); emo = {chr(c) for c in EF.getBestCmap() if c > 0xff}
vs = {c for c in emo if c + '\ufe0f' in T}   # 이모지로 쓰라고 적은 기호
_t = set(TTFont(SYM).getBestCmap()) | set(TTFont(SRC % 'Regular', fontNumber=0).getBestCmap())
plain = {c for c in emo & used if c < '\U0001f000' and c not in COLOR and ord(c) in _t and (c not in vs or re.search(re.escape(c) + '(?!\ufe0f)', T))}
def noto(n):
    i = next(i for i, f in enumerate(TTCollection(SRC % n).fonts) if f['name'].getDebugName(1).startswith('Noto Sans CJK KR')); return TTFont(SRC % n, fontNumber=i)
LATIN = {chr(c) for r in ((0x20, 0x7f), (0xa0, 0x250), (0x1e00, 0x1f00), (0x2010, 0x2060), (0x20a0, 0x20c0), (0x2190, 0x2194), (0x2460, 0x2474), (0x3000, 0x3020), (0x3131, 0x318f), (0xff01, 0xff5f)) for c in range(*r)}
os.makedirs(D, exist_ok=True); done = set()
want = (used - HAN) | (used & HAN) | KS | LATIN
for w, n in ((400, 'Regular'), (700, 'Bold')):
    f = noto(n); cm = f.getBestCmap(); cs = {c for c in want if ord(c) in cm and (c not in emo or c in plain or c < '\u0100')}
    save(*sub(f, cs), f'noto-{w}'); done |= cs
save(*sub(noto('Regular'), HAN - done), 'noto-rest')
rest = used - done - SKIP; ec = {c for c in rest if c in emo and c not in plain} | (vs & used)
f = TTFont(SYM); cs = {c for c in rest - ec | (plain - done) if ord(c) in f.getBestCmap()}; done |= cs | ec
if cs:
    f, o = sub(f, cs)
    for r in f['name'].names:   # DejaVu 라이선스: 고친 글꼴은 이름을 바꿔요
        if r.nameID == 1: r.string = 'AppSym'
    save(f, o, 'sym')
if ec:
    # 국기·가족처럼 여러 이모지를 합친 그림은 앱에 쓰는 것만 남겨요
    rev = {}; [rev.setdefault(g, chr(c)) for c, g in EF.getBestCmap().items()]; TT = T.replace('\ufe0f', '')
    for lk in EF['GSUB'].table.LookupList.Lookup:
        for st in lk.SubTable:
            st = getattr(st, 'ExtSubTable', st)
            if hasattr(st, 'ligatures'):
                for a in list(st.ligatures):
                    st.ligatures[a] = [l for l in st.ligatures[a] if ''.join(rev.get(x, '?') for x in [a] + l.Component).replace('\ufe0f', '') in TT]
                    if not st.ligatures[a]: del st.ligatures[a]
    f, o = sub(EF, ec | {'\u200d', '\ufe0f'}, ('*',), glyph_names=False)
    # 안드로이드·아이폰이 모두 지원하는 형식(sbix)으로 바꿔 담아요. 80 크기로 줄이고 색 수를 줄여 용량을 아껴요
    k, u = 80 / 109, f['head'].unitsPerEm / 80; gl = f.getGlyphOrder(); pics = {}
    for lo in f['CBDT'].strikeData:
        for n, x in lo.items():
            im = Image.open(io.BytesIO(x.imageData)).convert('RGBA'); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
            z = io.BytesIO(); im.quantize(128, method=Image.Quantize.FASTOCTREE).save(z, 'PNG', optimize=True)
            pics[n] = (z.getvalue(), round(x.metrics.BearingX * k), round(x.metrics.BearingY * k) - im.height, im.width, im.height)
    del f['CBDT'], f['CBLC']
    st = Strike(ppem=80, resolution=72); g = {}
    for n in gl:
        pen = TTGlyphPen(None)
        if n in pics:   # 왼쪽 아래가 (0,0)인 네모: 그림 자리만 알려 주고 화면에는 안 나와요
            d, bx, by, w, h = pics[n]; x1, y1 = round((bx + w) * u), round((by + h) * u)
            pen.moveTo((0, 0)); pen.lineTo((0, y1)); pen.lineTo((x1, y1)); pen.lineTo((x1, 0)); pen.closePath()
            st.glyphs[n] = SG(glyphName=n, graphicType='png ', originOffsetX=bx, originOffsetY=by, imageData=d)
        else: st.glyphs[n] = SG(glyphName=n)
        g[n] = pen.glyph()
    f['loca'] = newTable('loca'); t = f['glyf'] = newTable('glyf'); t.glyphOrder = gl; t.glyphs = g
    m = f['maxp']; m.tableVersion = 0x00010000
    for a in ('maxZones maxTwilightPoints maxStorage maxFunctionDefs maxInstructionDefs maxStackElements maxSizeOfInstructions maxComponentElements maxPoints maxContours maxCompositePoints maxCompositeContours maxComponentDepth').split(): setattr(m, a, 1 if a == 'maxZones' else 0)
    for n in gl: g[n].recalcBounds(t); f['hmtx'][n] = (f['hmtx'][n][0], 0)
    sb = f['sbix'] = newTable('sbix'); sb.version, sb.flags = 1, 1; sb.strikes = {80: st}
    f['post'].formatType = 3.0
    save(f, o, 'emoji')
miss = used - done - SKIP - HAN
if miss: print('못 넣은 글자:', sorted(miss))
open(L, 'w', encoding='utf8').write(''.join(sorted(done - KS)))
print(len(ec), '이모지,', {x: f'{os.path.getsize(D + "/" + x + ".woff2") // 1024}KB' for x in FILES if os.path.exists(f'{D}/{x}.woff2')})
