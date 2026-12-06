# 테스트용 캡처 이미지 만들기 (무늬 있는 그림 — 단색은 그림 비교에서 모두 같게 나옴): python3 tests/make_fixtures.py
import os, random
from PIL import Image, ImageDraw
IMG, DUP = '/tmp/ssokimg', '/tmp/ssokdup'
def make():
    os.makedirs(IMG, exist_ok=True); os.makedirs(DUP, exist_ok=True)
    for n in range(3):
        r = random.Random(n); im = Image.new('RGB', (360, 640), (250, 250, 250)); d = ImageDraw.Draw(im)
        for _ in range(40):
            x, y = r.randrange(340), r.randrange(620)
            d.rectangle([x, y, x + r.randrange(20, 160), y + r.randrange(10, 120)], fill=tuple(r.randrange(256) for _ in range(3)))
        im.save(f'{IMG}/c{n}.png')
        if n == 0:
            im.putpixel((0, 0), (0, 0, 0)); im.save(f'{DUP}/같은캡처.png')  # 내용은 거의 같고 파일은 다름
    open(f'{IMG}/bad.png', 'wb').write(b'not an image')
    open(f'{DUP}/bad.ssok', 'wb').write(b'SSOK' + os.urandom(64))
if __name__ == '__main__' or not os.path.exists(IMG + '/c0.png'): make()
