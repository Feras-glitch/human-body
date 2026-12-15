"""أيقونات «أنا وجسمي» من صورة الوجه المولَّدة.
python3 tools/nursery-icons.py  (من جذر المستودع)"""
from PIL import Image, ImageDraw
import os
R = os.path.join(os.path.dirname(__file__), '..')
N = os.path.join(R, 'nursery')
P = os.path.join(R, 'packaging', 'nursery')
ORANGE, CREAM = (255, 184, 77, 255), (255, 248, 236, 255)
face = Image.open(os.path.join(N, 'img', 'n-face-b.webp')).convert('RGBA')
CX, CY, CR = 512, 455, 330          # دائرة الوجه مع الشعر في صورة 1024

def disc(size):
    crop = face.crop((CX - CR, CY - CR, CX + CR, CY + CR)).resize((size, size), Image.LANCZOS)
    m = Image.new('L', (size * 4, size * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
    out = Image.new('RGBA', (size, size), (0, 0, 0, 0)); out.paste(crop, (0, 0), m.resize((size, size), Image.LANCZOS))
    return out

def icon(S, rounded=True, inner=0.80):
    big = S * 4
    im = Image.new('RGBA', (big, big), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if rounded: d.rounded_rectangle((0, 0, big - 1, big - 1), radius=int(big * 0.22), fill=ORANGE)
    else: d.rectangle((0, 0, big, big), fill=ORANGE)
    c = int(big * inner); o = (big - c) // 2
    d.ellipse((o, o, o + c, o + c), fill=CREAM)
    f = int(c * 0.94); fo = (big - f) // 2
    im.alpha_composite(disc(f), (fo, fo))
    return im.resize((S, S), Image.LANCZOS)

icon(512).save(os.path.join(N, 'icons', 'icon-512.png'))
icon(192).save(os.path.join(N, 'icons', 'icon-192.png'))
icon(512, rounded=False, inner=0.66).save(os.path.join(N, 'icons', 'icon-512-maskable.png'))
icon(180, rounded=False).convert('RGB').save(os.path.join(N, 'icons', 'apple-touch-icon.png'))
big = icon(1024); big.save(os.path.join(P, 'icon', 'icon-1024.png'))
big.save(os.path.join(P, 'icon', 'app.ico'), sizes=[(s, s) for s in (16, 24, 32, 48, 64, 128, 256)])
for d, s in {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}.items():
    icon(s).save(os.path.join(P, 'res', f'mipmap-{d}', 'ic_launcher.png'))
print('تمت الأيقونات')
