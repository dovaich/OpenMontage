# Pixel-art characters drawn from code (no engine, no GPU): Youssef + Mariam.
# Each character is built from parts (head, hair/hijab, shirt, arms, legs...) on a tiny grid, so poses are just numbers.
# The test clip: the characters' pixels fly in and assemble, then they idle, talk, point and facepalm.
# usage: python3 pixel_chars.py <out_dir>      -> frames/ + sheet.png + pixel_test.mp4 (needs ffmpeg)
import sys, os, math, random, subprocess, wave
import numpy as np
from PIL import Image, ImageDraw

OUT = sys.argv[1] if len(sys.argv) > 1 else "pixel_out"
os.makedirs(f"{OUT}/frames", exist_ok=True)
LW, LH, S = 135, 240, 8            # low-res canvas, scaled x8 -> 1080x1920
FPS, DUR = 30, 9.0

def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
OUTLINE = hexc('#1d1a24')

# ------------------------------------------------------------------ drawing helpers (on a sprite grid)
class Grid:
    def __init__(s, w, h): s.w, s.h = w, h; s.c = np.zeros((h, w, 3), np.uint8); s.a = np.zeros((h, w), bool)
    def px(s, x, y, col):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < s.w and 0 <= y < s.h: s.c[y, x] = col; s.a[y, x] = True
    def rect(s, x0, y0, x1, y1, col):              # inclusive
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): s.px(x, y, col)
    def line(s, x0, y0, x1, y1, col, th=3):
        n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
        for i in range(n + 1):
            t = i / n; x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            r = th // 2
            for dy in range(-r, th - r):
                for dx in range(-r, th - r): s.px(x + dx, y + dy, col)
    def ellipse(s, cx, cy, rx, ry, col):
        for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
            for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0: s.px(x, y, col)
    def outline(s):
        a = s.a; d = a.copy()
        d[1:] |= a[:-1]; d[:-1] |= a[1:]; d[:, 1:] |= a[:, :-1]; d[:, :-1] |= a[:, 1:]
        edge = d & ~a; s.c[edge] = OUTLINE; s.a = d

def shade(c, k): return tuple(max(0, min(255, int(v * k))) for v in c)

# ------------------------------------------------------------------ characters
YOUSSEF = dict(skin=hexc('#c98f62'), hair=hexc('#1b1513'), shirt=hexc('#3f63a8'), pants=hexc('#2c3e66'), shoes=hexc('#eeeeee'),
               beard=hexc('#7a5238'), hijab=None, skirt=None, h=0)
MARIAM = dict(skin=hexc('#f3d2bf'), hair=None, shirt=hexc('#efe3cc'), pants=None, shoes=hexc('#2b3a66'),
              beard=None, hijab=hexc('#a8707b'), skirt=hexc('#2f3a5e'), h=2)

W, H = 26, 52                                  # sprite grid

def arm_points(pose, side, sx, sy, t):
    """side: -1 left (viewer's left), +1 right. returns elbow, hand"""
    if pose == 'down':
        sw = math.sin(t * 2.2 + side) * 0.4
        return (sx + side * 0.5, sy + 7), (sx + side * 0.6 + sw, sy + 13)
    if pose == 'hip':
        return (sx + side * 3.5, sy + 6), (sx + side * 0.5, sy + 11)
    if pose == 'point':          # towards the other character (side gives direction)
        wob = math.sin(t * 9) * 0.6
        return (sx + side * 4, sy + 4), (sx + side * 9, sy + 2 + wob)
    if pose == 'talk':           # hand gesture going up and down
        k = (math.sin(t * 6) + 1) / 2
        return (sx + side * 2.5, sy + 7), (sx + side * 5, sy + 7 - 4 * k)
    if pose == 'face':           # hand to the face (facepalm)
        return (sx + side * 3, sy + 7), (W / 2 + side * 1.0, 7)
    return (sx, sy + 7), (sx, sy + 13)

def draw_char(ch, pose=None, t=0.0, mouth=0, blink=False, walk=0.0):
    pose = pose or {}
    g = Grid(W, H); o = ch['h']               # o: shorter character drawn a bit lower
    sk, skd = ch['skin'], shade(ch['skin'], 0.82)
    bob = 1 if (math.sin(t * 2.0) > 0.6) else 0   # breathing: shoulders/head go down 1 px now and then
    top = 3 + o + bob
    # ---- legs / skirt + shoes
    lp = math.sin(walk) * 2
    if ch['skirt']:
        for y in range(30 + o, 47):
            k = (y - 30 - o) / 17; half = int(6 + k * 4)
            for x in range(W // 2 - half, W // 2 + half):
                col = ch['skirt'] if (x - (W // 2 - half)) % 4 else shade(ch['skirt'], 0.78)   # pleats
                g.px(x, y, col)
        g.rect(8, 47, 11, 48, ch['shoes']); g.rect(14, 47, 17, 48, ch['shoes'])
    else:
        g.rect(8, 31, 12, 46 - int(max(0, lp)), ch['pants']); g.rect(13, 31, 17, 46 - int(max(0, -lp)), shade(ch['pants'], 0.85))
        g.rect(12, 31, 13, 36, shade(ch['pants'], 0.7))
        g.rect(7, 46 - int(max(0, lp)), 12, 48 - int(max(0, lp)), ch['shoes']); g.rect(13, 46 - int(max(0, -lp)), 18, 48 - int(max(0, -lp)), ch['shoes'])
        g.rect(7, 48 - int(max(0, lp)), 12, 48 - int(max(0, lp)), shade(ch['shoes'], 0.7)); g.rect(13, 48 - int(max(0, -lp)), 18, 48 - int(max(0, -lp)), shade(ch['shoes'], 0.7))
    # ---- torso
    ty0 = 17 + o + bob
    g.rect(7, ty0, 18, 31 + o, ch['shirt'])
    g.rect(15, ty0 + 1, 18, 31 + o, shade(ch['shirt'], 0.86))       # side shade
    if ch['pants']:
        g.rect(7, 30 + o, 18, 30 + o, hexc('#2a2220')); g.px(12, 30 + o, hexc('#c8a050'))   # belt + buckle
        g.px(12, ty0 + 3, shade(ch['shirt'], 0.7)); g.px(12, ty0 + 6, shade(ch['shirt'], 0.7)); g.px(12, ty0 + 9, shade(ch['shirt'], 0.7))  # buttons
        g.px(11, ty0, sk); g.px(12, ty0, sk); g.px(12, ty0 + 1, sk)                         # open collar
        g.px(9, ty0, shade(ch['shirt'], 1.2)); g.px(15, ty0, shade(ch['shirt'], 1.2))
    else:
        for y in range(ty0 + 2, 31 + o, 2): g.px(9, y, shade(ch['shirt'], 0.9)); g.px(13, y, shade(ch['shirt'], 0.9))  # knit ribs
    # ---- arms (sleeve + hand), drawn after torso; 'face' pose arm drawn after the head
    later = []
    for side, sx in ((-1, 6), (1, 19)):
        e, hnd = arm_points(pose.get(side, 'down'), side, sx, ty0 + 1, t)
        if pose.get(side) == 'face': later.append((sx, e, hnd)); continue
        g.line(sx, ty0 + 1, e[0], e[1], ch['shirt']); g.line(e[0], e[1], hnd[0], hnd[1], shade(ch['shirt'], 0.92))
        g.rect(int(round(hnd[0])) - 1, int(round(hnd[1])), int(round(hnd[0])) + 1, int(round(hnd[1])) + 2, sk)
    # ---- neck + head
    g.rect(11, top + 12, 14, ty0, skd)
    hx0, hx1, hy0, hy1 = 7, 18, top, top + 13
    if ch['hijab']:
        hj, hjd = ch['hijab'], shade(ch['hijab'], 0.8)
        for y in range(top + 13, ty0 + 6):                                      # drape over shoulders
            half = 4.5 + (y - top - 13) * 0.55
            for x in range(int(W / 2 - half), int(W / 2 + half) + 1): g.px(x, y, hj if x < W / 2 + 2 else hjd)
        g.ellipse(12.5, top + 7, 7, 8, hj)                                     # around the head
        g.rect(19, top + 4, 20, top + 11, hjd)
        g.ellipse(12.5, top + 7.5, 4.6, 5.6, sk)                               # face opening
        g.rect(9, top + 3, 16, top + 3, shade(hj, 1.12))                       # front fold highlight
    else:
        g.rect(hx0, hy0 + 2, hx1, hy1, sk); g.rect(hx0 + 1, hy0 + 1, hx1 - 1, hy0 + 1, sk)
        g.rect(hx1 - 1, hy0 + 3, hx1, hy1, skd)                                # shadow side
        g.rect(hx0 - 1, top + 7, hx0 - 1, top + 9, sk); g.rect(hx1 + 1, top + 7, hx1 + 1, top + 9, skd)   # ears
        hr = ch['hair']
        g.rect(hx0, hy0 - 1, hx1, hy0 + 2, hr); g.rect(hx0 + 1, hy0 - 2, hx1 - 1, hy0 - 2, hr)
        g.rect(hx0, hy0 + 3, hx0, hy0 + 5, hr); g.rect(hx1, hy0 + 3, hx1, hy0 + 5, hr)
        g.px(hx0 + 3, hy0 + 3, hr); g.px(hx0 + 4, hy0 + 3, hr); g.px(hx1 - 2, hy0 + 3, hr)     # fringe
        g.px(hx0 + 5, hy0 - 3, hr); g.px(hx0 + 7, hy0 - 3, hr)                                 # messy top
    # face
    ey = top + 6
    brow = hexc('#2a1d18') if not ch['hijab'] else hexc('#4a3428')
    g.rect(9, ey - 1, 10, ey - 1, brow); g.rect(14, ey - 1, 15, ey - 1, brow)
    if blink:
        g.rect(9, ey + 1, 10, ey + 1, hexc('#3a2a24')); g.rect(14, ey + 1, 15, ey + 1, hexc('#3a2a24'))
    else:
        for ex in (9, 14):
            g.px(ex, ey, (250, 250, 250)); g.px(ex + 1, ey, hexc('#2a1a12')); g.px(ex, ey + 1, (250, 250, 250)); g.px(ex + 1, ey + 1, hexc('#2a1a12'))
    g.px(12, ey + 3, skd); g.px(12, ey + 4, skd)                               # nose
    my = ey + 6
    if ch['beard']:
        bd = tuple(int(a * 0.55 + b * 0.45) for a, b in zip(sk, ch['beard']))     # stubble = skin darkened toward the beard colour
        bdd = shade(bd, 0.88)
        for y in range(ey + 2, top + 14):                                         # sideburns down to the jaw
            g.px(7, y, bd); g.px(18, y, bdd)
        for y in range(my - 1, top + 14):
            for x in range(8, 18):
                if y >= my + 2 or x in (8, 9, 16, 17): g.px(x, y, bd if x < 16 else bdd)
        g.rect(10, my - 1, 15, my - 1, bd)                                        # light moustache
    lip = hexc('#9c4f45') if ch['beard'] else hexc('#c9666a')
    if mouth == 0: g.rect(11, my, 14, my, lip)
    elif mouth == 1: g.rect(11, my, 14, my + 1, hexc('#5a1f22')); g.rect(11, my, 14, my, lip)
    else: g.rect(11, my - 1, 14, my + 1, hexc('#4a1518')); g.rect(11, my + 1, 14, my + 1, lip)
    if ch['hijab']: g.px(8, ey + 4, hexc('#f0b0a8')); g.px(16, ey + 4, hexc('#f0b0a8'))      # blush
    for sx, e, hnd in later:
        g.line(sx, ty0 + 1, e[0], e[1], ch['shirt']); g.line(e[0], e[1], hnd[0], hnd[1], shade(ch['shirt'], 0.92))
        g.rect(int(round(hnd[0])) - 2, int(round(hnd[1])) - 1, int(round(hnd[0])) + 1, int(round(hnd[1])) + 1, sk)
    g.outline()
    return g

# ------------------------------------------------------------------ background (low-res, drawn once)
def background():
    im = Image.new('RGB', (LW, LH)); d = ImageDraw.Draw(im)
    sky = [hexc('#6fb3e8'), hexc('#86c1ec'), hexc('#9fcff0'), hexc('#b9dcf2'), hexc('#d3e8f3')]
    for y in range(0, 140):
        k = y / 140 * (len(sky) - 1); i = int(k); f = k - i
        col = sky[i] if (f < 0.5 or (y % 2 == 0 and f < 0.75)) else sky[min(i + 1, len(sky) - 1)]   # dithered bands
        d.line([(0, y), (LW, y)], fill=col)
    for cx, cy, w in [(22, 30, 22), (95, 18, 28), (118, 48, 16)]:                                 # clouds
        for k in range(w):
            hgt = int(4 + 4 * math.sin(k / w * math.pi) + (2 if k % 7 < 3 else 0))
            d.line([(cx + k, cy - hgt), (cx + k, cy)], fill=(255, 255, 255))
        d.line([(cx, cy + 1), (cx + w, cy + 1)], fill=hexc('#dfeef7'))
    # house
    d.rectangle([10, 92, 124, 160], fill=hexc('#eef0f2'))
    for y in range(94, 160, 4): d.line([(10, y), (124, y)], fill=hexc('#c9cdd3'))
    d.polygon([(4, 94), (67, 62), (130, 94)], fill=hexc('#5a5f68'))
    for y in range(70, 94, 3): d.line([(67 - (y - 62) * 2, y), (67 + (y - 62) * 2, y)], fill=hexc('#4a4f58'))
    d.line([(4, 94), (130, 94)], fill=hexc('#f6f6f6'), width=2)
    for wx in (22, 96):
        d.rectangle([wx, 104, wx + 16, 124], fill=hexc('#f4f4f4')); d.rectangle([wx + 2, 106, wx + 14, 122], fill=hexc('#2c3846'))
        d.line([(wx + 8, 106), (wx + 8, 122)], fill=hexc('#f4f4f4')); d.line([(wx + 2, 114), (wx + 14, 114)], fill=hexc('#f4f4f4'))
        d.rectangle([wx + 3, 107, wx + 6, 110], fill=hexc('#5f7590'))
        d.rectangle([wx - 4, 104, wx - 1, 124], fill=hexc('#3c4652')); d.rectangle([wx + 17, 104, wx + 20, 124], fill=hexc('#3c4652'))
    d.rectangle([58, 116, 76, 150], fill=hexc('#2f3b48')); d.rectangle([56, 114, 78, 115], fill=hexc('#f4f4f4')); d.point((73, 134), fill=hexc('#d0aa50'))
    d.rectangle([40, 150, 94, 156], fill=hexc('#8a4e34')); d.line([(40, 150), (94, 150)], fill=hexc('#a8634a'))
    for x in range(42, 94, 4): d.line([(x, 152), (x + 2, 156)], fill=hexc('#efeeea'))
    for i in range(3): d.rectangle([60 - i * 2, 157 + i * 3, 74 + i * 2, 158 + i * 3], fill=hexc('#8a4e34'))
    # fence + tree + grass
    for x in range(0, LW, 4):
        if 10 <= x <= 124: continue
        d.rectangle([x, 140, x + 2, 162], fill=hexc('#9a7255')); d.point((x + 1, 139), fill=hexc('#9a7255'))
    d.rectangle([116, 100, 122, 162], fill=hexc('#5a3f2c'))
    for cx, cy, r in [(119, 92, 16), (106, 100, 11), (130, 102, 12), (120, 78, 12)]:
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=hexc('#3f7a35'))
        d.ellipse([cx - r + 3, cy - r + 2, cx + r - 6, cy + r - 7], fill=hexc('#55943f'))
    rng = random.Random(4)
    d.rectangle([0, 160, LW, LH], fill=hexc('#5e9a3e'))
    for _ in range(900):
        x, y = rng.randrange(LW), rng.randrange(160, LH)
        d.point((x, y), fill=hexc('#4e8834') if rng.random() < 0.6 else hexc('#73b04a'))
    for x in range(0, LW, 2): d.point((x, 160), fill=hexc('#73b04a'))
    d.polygon([(50, 160), (84, 160), (96, LH), (38, LH)], fill=hexc('#c8bfae'))                  # path
    for y in range(166, LH, 12): d.line([(44 - (y - 160) // 7, y), (90 + (y - 160) // 7, y)], fill=hexc('#b0a796'))
    for cx in (8, 26, 112, 128):                                                                    # bushes
        d.ellipse([cx - 9, 152, cx + 9, 168], fill=hexc('#3f7a35')); d.ellipse([cx - 6, 153, cx + 5, 162], fill=hexc('#55943f'))
    return im

# ------------------------------------------------------------------ tiny pixel font for the name tags
FONT = {'Y': ["101", "101", "010", "010", "010"], 'O': ["111", "101", "101", "101", "111"], 'U': ["101", "101", "101", "101", "111"],
        'S': ["111", "100", "111", "001", "111"], 'E': ["111", "100", "110", "100", "111"], 'F': ["111", "100", "110", "100", "100"],
        'M': ["101", "111", "111", "101", "101"], 'A': ["010", "101", "111", "101", "101"], 'R': ["110", "101", "110", "101", "101"],
        'I': ["111", "010", "010", "010", "111"], 'P': ["110", "101", "110", "100", "100"], '1': ["010", "110", "010", "010", "111"],
        '2': ["110", "001", "010", "100", "111"], 'L': ["100", "100", "100", "100", "111"], ' ': ["000"] * 5}
def text(d, x, y, s, col, sc=1):
    for ch in s:
        for r, row in enumerate(FONT[ch]):
            for c, v in enumerate(row):
                if v == '1': d.rectangle([x + c * sc, y + r * sc, x + c * sc + sc - 1, y + r * sc + sc - 1], fill=col)
        x += 4 * sc

# ------------------------------------------------------------------ timeline
BG = background()
SP = 2                                                        # each sprite pixel = 2x2 background pixels (characters read bigger)
POS = {'Y': (69, 214 - 49 * SP), 'M': (12, 214 - 49 * SP)}   # sprite top-left on the low-res canvas
ASM = {'Y': 0.3, 'M': 1.4}                                    # assembly start times
ASM_DUR = 2.4

def poses(t):
    """per character: pose dict, mouth, blink"""
    bl = lambda off: (t + off) % 3.1 < 0.12
    m = {'M': ({}, 0, bl(0.7)), 'Y': ({}, 0, bl(1.9))}
    if 4.3 <= t < 6.6:                      # Mariam talks + points at Youssef
        talk = int((t * 9) % 3) if (t % 1.2) < 0.95 else 0
        m['M'] = ({1: 'point', -1: 'hip'}, talk, bl(0.7))
    if 6.6 <= t:
        m['M'] = ({-1: 'hip', 1: 'hip'}, 0, bl(0.7))
    if 5.2 <= t < 6.8: m['Y'] = ({}, 0 if t < 6.4 else 1, bl(1.9))
    if 6.8 <= t: m['Y'] = ({-1: 'face'}, 0, t > 7.2)
    return m

def particles_for(spr, key):
    """one particle per sprite pixel: target, random start, delay"""
    rng = random.Random(7 if key == 'Y' else 11)
    ys, xs = np.nonzero(spr.a); P = []
    px0, py0 = POS[key]
    for x, y in zip(xs, ys):
        tx, ty = px0 + x * SP, py0 + y * SP
        ang = rng.random() * math.tau; r = 60 + rng.random() * 120
        sx, sy = tx + math.cos(ang) * r, ty + math.sin(ang) * r - 40
        delay = (H - y) / H * 0.9 * 0 + y / H * 0.8 + rng.random() * 0.6     # top first, with jitter
        P.append((sx, sy, tx, ty, delay, tuple(int(v) for v in spr.c[y, x])))
    return P

def ease_out_back(k): c1 = 1.5; return 1 + (c1 + 1) * (k - 1) ** 3 + c1 * (k - 1) ** 2
FINAL = {'Y': draw_char(YOUSSEF, t=0), 'M': draw_char(MARIAM, t=0)}
PART = {k: particles_for(v, k) for k, v in FINAL.items()}

def frame(t):
    big = BG.resize((LW * S, LH * S), Image.NEAREST); d = ImageDraw.Draw(big)
    ps = poses(t)
    for key, ch in (('M', MARIAM), ('Y', YOUSSEF)):
        t0 = ASM[key]; k = (t - t0) / ASM_DUR
        px0, py0 = POS[key]
        if k >= 1.0:                                                   # assembled: draw the live sprite
            pose, mouth, blink = ps[key]
            g = draw_char(ch, pose, t, mouth, blink)
            # soft pixel shadow on the grass
            d.ellipse([(px0 + 6 * SP) * S, (py0 + 48 * SP) * S, (px0 + 20 * SP) * S, (py0 + 50 * SP) * S], fill=hexc('#4b7f31') if py0 + 48 * SP < 0 else (40, 60, 30))
            ys, xs = np.nonzero(g.a)
            for x, y in zip(xs, ys):
                X, Y = (px0 + x * SP) * S, (py0 + y * SP) * S
                d.rectangle([X, Y, X + S * SP - 1, Y + S * SP - 1], fill=tuple(int(v) for v in g.c[y, x]))
            # flash right after the last pixel lands
            fl = 1 - min(1, (t - t0 - ASM_DUR) / 0.25)
            if fl > 0:
                for x, y in zip(xs, ys):
                    if (x + y) % 3 == 0:
                        X, Y = (px0 + x * SP) * S, (py0 + y * SP) * S; d.rectangle([X, Y, X + S * SP - 1, Y + S * SP - 1], fill=(255, 255, 255))
        elif k > 0:
            for sx, sy, tx, ty, delay, col in PART[key]:
                kk = (t - t0 - delay) / (ASM_DUR - 1.45)
                if kk <= 0:
                    if kk > -0.35:                                      # twinkle before it starts moving
                        X, Y = sx * S, sy * S; d.rectangle([X, Y, X + 3, Y + 3], fill=(255, 255, 255))
                    continue
                kk = min(1, kk); e = ease_out_back(kk)
                x = sx + (tx - sx) * e + math.sin(kk * math.pi) * 6 * math.sin(tx * 1.7)
                y = sy + (ty - sy) * e
                sz = int(S * SP * (0.4 + 0.6 * kk))
                X, Y = int(x * S), int(y * S); d.rectangle([X, Y, X + sz - 1, Y + sz - 1], fill=col)
    # name tags (retro HUD) once assembled
    for key, name, col in (('M', 'MARIAM', hexc('#ffd1dc')), ('Y', 'YOUSSEF', hexc('#cfe3ff'))):
        if t > ASM[key] + ASM_DUR + 0.2:
            px0, py0 = POS[key]; sc = 7; w = len(name) * 4 * sc - sc
            x = int((px0 + W * SP / 2) * S - w / 2); y = (py0 - 4) * S
            d.rectangle([x - 16, y - 14, x + w + 16, y + 5 * sc + 14], fill=OUTLINE)
            text(d, x, y, name, col, sc=sc)
    d.rectangle([24, 24, 24 + 380, 24 + 64], fill=OUTLINE); text(d, 44, 36, "2 PLAYER", hexc('#ffe066'), sc=8)
    return big

# ------------------------------------------------------------------ sound: chiptune blips while assembling + a small loop
def sound(path):
    SR = 44100; n = int(SR * DUR); out = np.zeros(n)
    def sq(f, st, du, amp, duty=0.5):
        i0 = int(st * SR); m = int(du * SR); tt = np.arange(m) / SR
        w = np.where((tt * f) % 1 < duty, 1.0, -1.0) * amp * np.exp(-tt * 6)
        e = min(n, i0 + m); out[i0:e] += w[:e - i0]
    for key in ('Y', 'M'):
        t0 = ASM[key]
        for i in range(24):
            sq(440 * 2 ** ((i % 12) / 12) * (1 if key == 'Y' else 1.25), t0 + 0.2 + i * 0.085, 0.07, 0.05, 0.25)
        for j, f in enumerate((523, 659, 784, 1047)): sq(f, t0 + ASM_DUR + j * 0.06, 0.18, 0.07)
    bass = [131, 131, 165, 196, 175, 175, 147, 196]; mel = [523, 0, 659, 784, 698, 0, 587, 523]
    for b in range(int((DUR - 4.1) / 0.25)):
        st = 4.1 + b * 0.25
        sq(bass[b % 8], st, 0.22, 0.05)
        if mel[b % 8] and b % 2 == 0: sq(mel[b % 8], st, 0.2, 0.035, 0.125)
    for i in range(5): sq(392 - i * 40, 6.85 + i * 0.07, 0.08, 0.06)            # facepalm "wah wah"
    out[-int(0.3 * SR):] *= np.linspace(1, 0, int(0.3 * SR))
    out = out / max(1e-6, np.abs(out).max()) * 0.8
    w = wave.open(path, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes()); w.close()

if __name__ == "__main__":
    # character sheet: both characters, a few poses, big
    sheet = Image.new('RGB', (W * 6 * 6 + 60, H * 6 + 40), hexc('#b9dcf2')); sd = ImageDraw.Draw(sheet)
    variants = [(MARIAM, {}, 0, False), (MARIAM, {1: 'point', -1: 'hip'}, 2, False), (MARIAM, {-1: 'talk'}, 1, False),
                (YOUSSEF, {}, 0, False), (YOUSSEF, {1: 'talk'}, 1, False), (YOUSSEF, {-1: 'face'}, 0, True)]
    for i, (ch, p, m, b) in enumerate(variants):
        g = draw_char(ch, p, 1.0, m, b)
        img = Image.fromarray(g.c); img.putalpha(Image.fromarray((g.a * 255).astype(np.uint8)))
        sheet.paste(img.resize((W * 6, H * 6), Image.NEAREST), (10 + i * (W * 6 + 8), 20), img.resize((W * 6, H * 6), Image.NEAREST))
    sheet.save(f"{OUT}/sheet.png")
    if os.environ.get("SHEET_ONLY"): sys.exit(0)
    nf = int(DUR * FPS)
    for i in range(nf):
        frame(i / FPS).save(f"{OUT}/frames/f{i:04d}.png")
    sound(f"{OUT}/chip.wav")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(FPS), "-i", f"{OUT}/frames/f%04d.png", "-i", f"{OUT}/chip.wav",
                    "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart",
                    f"{OUT}/pixel_test.mp4"], check=True)
    print("done", nf, "frames")
