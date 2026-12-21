# 59개 전후 비교: 전(각 묶음 -before.png) | 후(이번 최종 올린 주소 1440) 나란히, 모아 보기 시트
import sys, os, glob
from PIL import Image, ImageDraw, ImageFont
root = sys.argv[1]            # shots/t304
after_dir = os.path.join(root, 'final')
out = os.path.join(root, 'compare'); os.makedirs(out, exist_ok=True)
ids = sorted({os.path.basename(p)[:-len('-up-1440.png')] for p in glob.glob(os.path.join(after_dir, '*-up-1440.png'))})
def font(sz):
    for f in ['/System/Library/Fonts/AppleSDGothicNeo.ttc', '/System/Library/Fonts/Supplemental/AppleGothic.ttf']:
        if os.path.exists(f): return ImageFont.truetype(f, sz)
    return ImageFont.load_default()
def before_of(i):
    c = [p for p in glob.glob(os.path.join(root, '*', f'{i}-before.png')) if '/compare/' not in p]
    return c[0] if c else None
def pair(i, w):
    b, a = before_of(i), os.path.join(after_dir, f'{i}-up-1440.png')
    ims = []
    for p in (b, a):
        if p and os.path.exists(p):
            im = Image.open(p).convert('RGB'); ims.append(im.resize((w, max(1, round(im.height * w / im.width)))))
        else: ims.append(None)
    h = max(im.height for im in ims if im) + 40
    canvas = Image.new('RGB', (w * 2 + 12, h), (245, 245, 245)); d = ImageDraw.Draw(canvas); f = font(max(14, w // 28))
    for k, (im, lab) in enumerate(zip(ims, (f'{i}  전', '후 (최종)'))):
        d.text((k * (w + 12) + 6, 8), lab if im else lab + ' — 전 캡처 없음', fill=(20, 20, 20), font=f)
        if im: canvas.paste(im, (k * (w + 12), 36))
    return canvas, bool(ims[0])
missing = []
for i in ids:
    c, ok = pair(i, 720); c.save(os.path.join(out, f'{i}.jpg'), quality=85)
    if not ok: missing.append(i)
# 모아 보기 시트: 한 장에 6개 (3열 x 2행)
per = 6; W = 330
for n in range(0, len(ids), per):
    chunk = ids[n:n + per]; cells = [pair(i, W)[0] for i in chunk]
    cw = cells[0].width + 16; rows = [cells[r:r + 3] for r in range(0, len(cells), 3)]
    rh = [max(c.height for c in r) + 16 for r in rows]
    sheet = Image.new('RGB', (cw * 3, sum(rh)), (255, 255, 255)); y = 0
    for r, h in zip(rows, rh):
        for k, c in enumerate(r): sheet.paste(c, (k * cw + 8, y + 8))
        y += h
    sheet.save(os.path.join(out, f'sheet-{n // per + 1:02d}.jpg'), quality=85)
print(len(ids), 'designs; no-before:', missing)
