"""
pixmesh.py - HD pixel-art portrait of the Youssef / Mariam 3D models, rendered by our own numpy rasterizer
(no Blender, no engine, no image conversion). The mesh only gives real human anatomy; every pixel colour
is decided here: per-material hand-picked ramps, posterized light bands, cool shadows, rim light, outline.

usage (from the repo root):
  python3 .claude/skills/pixel-portrait/pixmesh.py out.png                      # Mariam + Youssef presets
  python3 .claude/skills/pixel-portrait/pixmesh.py out.png --glb man.glb --skin skin_tan --cloth denim --yaw 0.3 --beard "#2a1c16"
"""
import json, struct, sys, math, os, argparse
import numpy as np
from PIL import Image

MODELS = os.environ.get('PIXMESH_MODELS', 'docs/briefs/characters/youssef-mariam/')

def hexs(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)
def ramp(*hs): return np.array([hexs(h) for h in hs])

# darkest -> brightest. Shadows lean cool/violet, lights lean warm (like the reference portraits)
R = dict(
    skin_tan=ramp('#2a1418', '#4a2422', '#6b3628', '#8a4a30', '#a6603c', '#bc764c', '#cc8c5e', '#daa274', '#e6b88e'),
    skin_fair=ramp('#3a2128', '#5e3636', '#83504a', '#a3685c', '#bd8170', '#d29a86', '#e2b19c', '#edc5b2', '#f6dacb'),
    hair=ramp('#08060a', '#120d10', '#1c1417', '#281c1e', '#382826', '#4c3830', '#62483a'),
    brow=ramp('#0c0809', '#1a1112', '#2a1c1a'),
    jeans=ramp('#090e1a', '#101a2e', '#182640', '#213352', '#2b4166', '#38517a', '#48648f'),
    sky=ramp('#0d1626', '#1a2a44', '#284062', '#365680', '#476c9c', '#5c84b4', '#7a9fca', '#9dbcdc', '#c2d6ea'),
    denim=ramp('#0a0f1e', '#131c36', '#1d2a4e', '#283a68', '#344b80', '#435e98', '#5674ae', '#7290c6'),
    cream=ramp('#2a2228', '#4a3e40', '#6c5e58', '#8e7e72', '#ad9c8a', '#c6b4a0', '#d9c9b4', '#e8dcc8', '#f4ecdc'),
    mauve=ramp('#1a0b15', '#2f1424', '#462034', '#5d2d44', '#743c54', '#8a4c64', '#a05f75', '#b67688', '#ca90a0'),
    navy=ramp('#07090f', '#0e121e', '#161c2e', '#20283f', '#2c3652'),
    teeth=ramp('#6a5a52', '#b8aa9c', '#e8ded2'),
)

def load_glb(path):
    b = open(path, 'rb').read()
    L = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + L])
    bin0 = 20 + L + 8
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']]
        off = bin0 + v.get('byteOffset', 0) + a.get('byteOffset', 0)
        stride = v.get('byteStride', 0)
        if stride and stride != n * np.dtype(dt).itemsize:
            raw = np.frombuffer(b, np.uint8, a['count'] * stride, off).reshape(a['count'], stride)
            return raw[:, :n * np.dtype(dt).itemsize].copy().view(dt).reshape(a['count'], n)
        return np.frombuffer(b, dt, a['count'] * n, off).reshape(a['count'], n).astype(np.float64 if dt == np.float32 else np.int64)
    parts = []
    for node in j['nodes']:
        if 'mesh' not in node: continue
        for p in j['meshes'][node['mesh']]['primitives']:
            name = j['materials'][p['material']]['name'].split('.')[-1]
            P = acc(p['attributes']['POSITION']); N = acc(p['attributes']['NORMAL'])
            I = acc(p['indices']).reshape(-1, 3)
            parts.append((name, P, N, I))
    return parts

def kind(name):
    n = name.lower()
    if n == 'body': return 'skin'
    if 'eyebrow' in n: return 'brow'
    if 'eyelash' in n: return None
    if 'high-poly' in n: return 'eye'
    if 'hijab' in n: return 'hijab'
    if 'short' in n or 'hair' in n: return 'hair'
    if 'teeth' in n or 'tongue' in n or 'shoe' in n or 'skirt' in n: return None
    return 'cloth'

try:
    import numba

    @numba.njit(cache=True)
    def _tri_fill(T, sx, sy, cz, N, Pr, mi, Z, NRM, MID, POS):
        H, W = Z.shape
        for t in range(T.shape[0]):
            a, b, c = T[t, 0], T[t, 1], T[t, 2]
            x0, x1, x2 = sx[a], sx[b], sx[c]; y0, y1, y2 = sy[a], sy[b], sy[c]
            xa = max(int(math.floor(min(x0, x1, x2))), 0); xb = min(int(math.ceil(max(x0, x1, x2))), W - 1)
            ya = max(int(math.floor(min(y0, y1, y2))), 0); yb = min(int(math.ceil(max(y0, y1, y2))), H - 1)
            if xa > xb or ya > yb: continue
            den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
            if abs(den) < 1e-12: continue
            for py in range(ya, yb + 1):
                gy = py + 0.5
                for px in range(xa, xb + 1):
                    gx = px + 0.5
                    w0 = ((y1 - y2) * (gx - x2) + (x2 - x1) * (gy - y2)) / den
                    w1 = ((y2 - y0) * (gx - x2) + (x0 - x2) * (gy - y2)) / den
                    w2 = 1.0 - w0 - w1
                    if w0 < -1e-6 or w1 < -1e-6 or w2 < -1e-6: continue
                    z = w0 * cz[a] + w1 * cz[b] + w2 * cz[c]
                    if z >= Z[py, px]: continue
                    Z[py, px] = z; MID[py, px] = mi
                    for k in range(3):
                        NRM[py, px, k] = w0 * N[a, k] + w1 * N[b, k] + w2 * N[c, k]
                        POS[py, px, k] = w0 * Pr[a, k] + w1 * Pr[b, k] + w2 * Pr[c, k]
except ImportError:      # pure numpy fallback (slow but identical)
    _tri_fill = None

def raster(parts, W, H, cam, look, fov):
    """z-buffer rasterizer -> per pixel: depth, normal, material id, world position"""
    fwd = look - cam; fwd /= np.linalg.norm(fwd)
    right = np.cross(fwd, [0, 1, 0]); right /= np.linalg.norm(right); up = np.cross(right, fwd)
    f = 1 / math.tan(fov / 2)
    Z = np.full((H, W), np.inf); NRM = np.zeros((H, W, 3)); MID = np.full((H, W), -1); POS = np.zeros((H, W, 3))
    for mi, part in enumerate(parts):
        name, P, N, I = part[:4]; Pr = part[4] if len(part) > 4 else P
        rel = P - cam
        cx, cy, cz = rel @ right, rel @ up, rel @ fwd
        sx = (cx / cz * f * 0.5 + 0.5 * W / H) * H; sy = (0.5 - cy / cz * f * 0.5) * H
        tri = I
        x0, x1, x2 = sx[tri[:, 0]], sx[tri[:, 1]], sx[tri[:, 2]]
        y0, y1, y2 = sy[tri[:, 0]], sy[tri[:, 1]], sy[tri[:, 2]]
        keep = (np.minimum(np.minimum(cz[tri[:, 0]], cz[tri[:, 1]]), cz[tri[:, 2]]) > 0.05) & \
               (np.maximum(np.maximum(x0, x1), x2) >= 0) & (np.minimum(np.minimum(x0, x1), x2) < W) & \
               (np.maximum(np.maximum(y0, y1), y2) >= 0) & (np.minimum(np.minimum(y0, y1), y2) < H)
        if _tri_fill is not None:     # compiled path (numba): same maths, about 50x faster
            _tri_fill(np.ascontiguousarray(tri[keep]).astype(np.int64), sx, sy, cz, np.ascontiguousarray(N, dtype=np.float64),
                      np.ascontiguousarray(Pr, dtype=np.float64), mi, Z, NRM, MID, POS)
            continue
        for t in np.nonzero(keep)[0]:
            a, b_, c = tri[t]
            xs = np.array([sx[a], sx[b_], sx[c]]); ys = np.array([sy[a], sy[b_], sy[c]])
            xa, xb = max(int(math.floor(xs.min())), 0), min(int(math.ceil(xs.max())), W - 1)
            ya, yb = max(int(math.floor(ys.min())), 0), min(int(math.ceil(ys.max())), H - 1)
            if xa > xb or ya > yb: continue
            den = (ys[1] - ys[2]) * (xs[0] - xs[2]) + (xs[2] - xs[1]) * (ys[0] - ys[2])
            if abs(den) < 1e-12: continue
            gx, gy = np.meshgrid(np.arange(xa, xb + 1) + 0.5, np.arange(ya, yb + 1) + 0.5)
            w0 = ((ys[1] - ys[2]) * (gx - xs[2]) + (xs[2] - xs[1]) * (gy - ys[2])) / den
            w1 = ((ys[2] - ys[0]) * (gx - xs[2]) + (xs[0] - xs[2]) * (gy - ys[2])) / den
            w2 = 1 - w0 - w1
            ins = (w0 >= -1e-6) & (w1 >= -1e-6) & (w2 >= -1e-6)
            if not ins.any(): continue
            z = w0 * cz[a] + w1 * cz[b_] + w2 * cz[c]
            sub = Z[ya:yb + 1, xa:xb + 1]
            win = ins & (z < sub)
            if not win.any(): continue
            sub[win] = z[win]
            n = w0[..., None] * N[a] + w1[..., None] * N[b_] + w2[..., None] * N[c]
            NRM[ya:yb + 1, xa:xb + 1][win] = n[win]
            MID[ya:yb + 1, xa:xb + 1][win] = mi
            POS[ya:yb + 1, xa:xb + 1][win] = (w0[..., None] * Pr[a] + w1[..., None] * Pr[b_] + w2[..., None] * Pr[c])[win]
    NRM /= np.linalg.norm(NRM, axis=-1, keepdims=True) + 1e-9
    return Z, NRM, MID, POS, (right, up, fwd)

def box(a, r):
    pa = np.pad(a, r, mode='edge'); o = np.zeros_like(a)
    for dy in range(2 * r + 1):
        for dx in range(2 * r + 1): o += pa[dy:dy + a.shape[0], dx:dx + a.shape[1]]
    return o / (2 * r + 1) ** 2

DITHER = 0.35          # ordered-dither strength; lower it for smoother motion in video (less shimmer)
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - 0.5

def shade(ch, parts, Z, NRM, MID, POS, basis):
    H, W = Z.shape
    kinds = np.array([kind(p[0]) or '' for p in parts] + [''])
    K = kinds[MID]; K[MID < 0] = ''
    right, up, fwd = basis
    L = np.array(ch.get('L', [-0.55, 0.55, 0.62]), float); L /= np.linalg.norm(L)        # warm key (default front-left-top)
    rimL = np.array(ch.get('rimL', [0.8, 0.25, -0.55]), float); rimL /= np.linalg.norm(rimL)   # cool rim (default back-right)
    V0 = -fwd
    two = np.isin(K, ['hijab', 'cloth']) & ((NRM @ V0) < 0)     # cloth seen from inside / folded: light it two-sided
    NRM = np.where(two[..., None], -NRM, NRM)
    ndl = (NRM @ L)
    lam = np.clip(ndl * 0.62 + 0.38, 0, 1) ** 1.25                             # wrapped lambert
    V = -fwd
    hv = (L + V); hv /= np.linalg.norm(hv)
    spec = np.clip(NRM @ hv, 0, 1)
    rim = np.clip(1 - np.abs(NRM @ V), 0, 1) ** 3 * np.clip(NRM @ rimL + 0.3, 0, 1)
    # cheap ambient occlusion from depth: pixels sunk relative to neighbours get darker
    zf = np.where(np.isfinite(Z), Z, np.nan)
    zz = np.nan_to_num(zf, nan=np.nanmax(zf))
    ao = np.clip(1 - np.clip(zz - box(zz, 3), 0, None) * 40, 0.55, 1)
    img = np.zeros((H, W, 3)); out = np.zeros((H, W), bool)
    rp = dict(skin=R[ch['skin']], hair=R['hair'], brow=R['brow'], lash=R['brow'], cloth=R[ch['cloth']],
              hijab=R['mauve'], eye=R['cream'])
    for k, ramp_ in rp.items():
        m = K == k
        if not m.any(): continue
        v = lam[m] * ao[m]
        if k == 'skin': v = v + spec[m] ** 24 * 0.25
        if k == 'hair': v = v * 0.85 + spec[m] ** 12 * 0.35
        if k == 'hijab':
            Pm = POS[m]; t = np.clip((ch['lm']['neck'] - Pm[:, 1]) / 0.14, 0, 1)
            fold = np.sin(np.arctan2(Pm[:, 0], Pm[:, 2] + 0.05) * 13 + Pm[:, 1] * 18)
            v = v * (1 + 0.16 * fold * t) * 0.97 + spec[m] ** 6 * 0.08
        if k in ('brow', 'lash'): v = v * 0.6
        yy, xx = np.nonzero(m)
        n = len(ramp_)
        idx = np.clip(np.floor(v * (n - 0.01) + BAYER[yy % 4, xx % 4] * DITHER), 0, n - 1).astype(int)
        img[m] = ramp_[idx]
        out |= m
    # trousers + belt below the waist (one-piece MPFB outfits read as shirt and jeans)
    if ch.get('waist') is not None:
        cm = (K == 'cloth') & (POS[..., 1] < ch['waist']) & ~((np.abs(POS[..., 0]) > 0.19) & (POS[..., 1] > ch['waist'] - 0.3))
        if cm.any():
            yy0, xx0 = np.nonzero(cm); jr = R['jeans']
            v = (lam[cm] * ao[cm])
            img[cm] = jr[np.clip(np.floor(v * (len(jr) - 0.01) + BAYER[yy0 % 4, xx0 % 4] * DITHER), 0, len(jr) - 1).astype(int)]
        belt = (K == 'cloth') & (np.abs(POS[..., 1] - ch['waist'] - 0.004) < 0.011) & (np.abs(POS[..., 0]) < 0.19)
        img[belt] = hexs('#2a1a14') * (0.6 + 0.6 * lam[belt][:, None])
    # eyes: white of eye with iris/pupil where the eye surface faces forward along the head
    e = K == 'eye'
    yy, xx = np.mgrid[0:H, 0:W]
    for side, front in ch.get('eye_fronts_posed', ch['eye_fronts']):
        m = e & ((POS[..., 0] < 0) if side < 0 else (POS[..., 0] >= 0))
        if not m.any(): continue
        # widen the opening by one pixel left/right so the eye reads at this size (pixel artists do the same)
        if np.ptp(np.nonzero(m)[1]) < 6:
            m = m | ((np.roll(m, 1, 1) | np.roll(m, -1, 1)) & (K == 'skin') & (np.roll(m, 1, 0) | np.roll(m, -1, 0) | m))
        m = m | (np.roll(m, 1, 0) & (K == 'skin') & np.roll(np.roll(m, 1, 0), 1, 1) & np.roll(np.roll(m, 1, 0), -1, 1))   # one more row below
        bl = ch.get('blink', 0)
        if bl > 0.3:     # eyelid comes down: skin colour taken from the lid just above the eye
            ring = (np.roll(m, -1, 0) | np.roll(m, -2, 0)) & ~m & (K == 'skin')
            lidc = img[ring].mean(0) if ring.any() else hexs('#a06040')
            ys0 = np.nonzero(m)[0]
            cut = ys0.max() + 1 if bl > 0.7 else (ys0.min() + ys0.max() + 1) / 2
            cover = m & (yy < cut)
            img[cover] = lidc * 0.9
            lash = cover & ~np.roll(cover, -1, 0)                    # lash line along the lid edge
            img[lash] = hexs('#1a1010')
            img[m & ~cover] = hexs('#6e5f58')
            out |= m; K[m] = 'eye'; e = e & ~m
            continue
        ys, xs_ = np.nonzero(m)
        ew, eh = xs_.max() - xs_.min() + 1, ys.max() - ys.min() + 1
        cx, cy = ch['proj'](front)
        cy = min(max(cy, ys.min() + 0.5), ys.max() + 0.5)
        white_l, white_d = hexs('#c9bdb4'), hexs('#8f827b')
        img[m] = np.where((lam[m] > 0.5)[:, None], white_l, white_d)
        topm = m & ~np.roll(m, 1, 0)
        img[topm] = white_d * 0.85                                                    # upper lid casts a shadow on the eye
        iris = hexs(ch['iris'])
        if ew <= 7:     # small eye: a 2 px iris, the way pixel artists draw far/medium faces
            ic = int(cx)
            col = m & (np.abs(xx - ic + 0.5) < 1.0)
            img[col] = iris
            ys_ = np.nonzero(col)[0]
            if len(ys_):
                img[col & (yy == ys_.max())] = iris * 1.5
                img[col & (yy == ys_.min()) & (xx == ic)] = hexs('#0b0707')
                img[col & (yy == ys_.min()) & (xx == ic - 1)] = hexs('#efe6de')
        else:           # close-up: round iris partly under the upper lid, pupil, ring, catch light
            ri = max(1.6, 0.23 * ew)
            icy = ys.min() + 0.42 * eh + 0.3
            dd = np.sqrt((xx + 0.5 - cx) ** 2 + (yy + 0.5 - icy) ** 2)
            ir = m & (dd < ri)
            img[ir] = iris * (0.75 + 0.6 * np.clip((yy[ir] + 0.5 - icy) / ri, 0, 1))[:, None]   # lighter at the bottom
            img[ir & (dd > ri - 1)] = iris * 0.55                                     # limbal ring
            img[m & (dd < ri * 0.42)] = hexs('#0b0707')                               # pupil
            img[ir & topm] = iris * 0.5                                               # lid shadow on the iris
            hlx, hly = int(cx - ri * 0.4), int(icy - ri * 0.35)
            if 0 <= hly < H and 0 <= hlx < W and m[hly, hlx]: img[hly, hlx] = hexs('#f3ece6')
        top = np.roll(m, -1, 0) & ~m                                                  # lid line sits just above the opening
        img[top] = hexs('#140b0b'); out |= top
        ox = xs_.min() if side < 0 else xs_.max()                                     # outer corner
        oy = ys[xs_ == ox].min()
        if 0 <= oy - 1 < H and 0 <= ox + side < W: img[oy - 1, ox + side] = hexs('#140b0b')   # lash flick
        if ch.get('female') and ew > 7:                                               # thicker lash line on the outer half
            outer = top & ((xx - cx) * side > 0)
            img[np.roll(outer, -1, 0) & ~m] = hexs('#140b0b')
        e = e & ~m; K[m] = 'eye'; out |= m
    inner = (K == 'skin') & ((NRM @ V) < -0.15)              # inside of the mouth when the jaw opens
    img[inner] = hexs('#2a0f12')
    # open mouth, drawn the way a pixel artist does: a dark opening between the projected lip corners,
    # upper teeth on its first row. The 3D jaw only moves the chin a little.
    if ch.get('jaw_open', 0) > 0.015 and 'mouth_pts_posed' in ch:
        (lx, ly), (rx, ry), (mx, my) = [ch['proj'](q) for q in ch['mouth_pts_posed']]
        if lx > rx: lx, ly, rx, ry = rx, ry, lx, ly
        hw = max((rx - lx) / 2, 1.0); xc = (lx + rx) / 2
        h = min(ch['jaw_open'] / 0.1 * hw * 0.8, hw * 1.1)
        for x in range(int(np.floor(lx + 0.5)), int(np.ceil(rx - 0.5)) + 1):
            u = (x + 0.5 - xc) / hw
            if abs(u) >= 1: continue
            yl = ly + (ry - ly) * (x + 0.5 - lx) / max(rx - lx, 1e-6) + (my - (ly + ry) / 2) * (1 - u * u)
            d = h * math.sqrt(1 - u * u)
            if d < 0.5: continue
            y0 = int(round(yl)); y1 = int(round(yl + d))
            for y in range(y0, max(y1, y0 + 1)):
                if 0 <= y < H and 0 <= x < W and K[y, x] == 'skin':
                    img[y, x] = hexs('#cdbfb4') if (y == y0 and d >= 1.6 and abs(u) < 0.65) else hexs('#2a0f12') if y < y1 - 1 or d < 1.6 else hexs('#5a2226')
    # feminine face details: thinner softer brows, lip colour, blush
    if ch.get('female'):
        lm = ch['lm']; X, Y, Zw = POS[..., 0], POS[..., 1], POS[..., 2]
        br = K == 'brow'
        bottom = br & ~np.roll(br, -1, 0)                            # drop the lowest row -> thinner brow
        img[bottom] = np.roll(img, 2, 0)[bottom]
        thin = br & ~bottom
        img[thin] = img[thin] * 0.2 + hexs(ch['brow']) * 0.8
        sk = K == 'skin'
        lipz = sk & ((X / 0.023) ** 2 + ((Y - lm['mouth'] - 0.001) / 0.0125) ** 2 < 1) & (Zw > lm['face_z'] - 0.04)
        img[lipz] = img[lipz] * 0.55 + hexs(ch['lips']) * 0.45 * (0.6 + 0.6 * lam[lipz][:, None])
        for sd in (-1, 1):
            bl = sk & (((X - sd * 0.038) / 0.02) ** 2 + ((Y - lm['mouth'] - 0.03) / 0.014) ** 2 < 1) & (Zw > lm['face_z'] - 0.07)
            img[bl] = img[bl] * 0.85 + hexs(ch['blush']) * 0.15
    # light stubble beard (world-space zones from face landmarks)
    if ch.get('beard'):
        lm = ch['lm']; X, Y, Zw = POS[..., 0], POS[..., 1], POS[..., 2]
        sk = K == 'skin'
        ax_ = np.abs(X)
        lips = ((X / 0.024) ** 2 + ((Y - lm['mouth'] - 0.001) / 0.011) ** 2 < 1) & (Zw > lm['face_z'] - 0.04)
        # upper edge of the beard: from the mouth corner up to the sideburn, then the sideburn to the ear
        yb = lm['mouth'] + 0.013 + np.clip((ax_ - 0.03) / 0.035, 0, 1) * 0.022             # cheek line, low and soft
        burn = (ax_ > 0.058) & (Zw < lm['face_z'] - 0.08)                                   # narrow sideburn by the ear
        yb = np.where(burn, lm['eye'] - 0.012, yb)
        nrm_y = NRM[..., 1]
        zone = sk & ~lips & (Y < yb) & (Y > lm['chin'] - 0.02) & (nrm_y > -0.55) & (Zw > -0.03)
        yjaw = lm['chin'] + np.clip((lm['face_z'] - 0.02 - Zw) / 0.08, 0, 1) * (lm['mouth'] - 0.02 - lm['chin'])
        zone &= Y > yjaw - 0.006                                                          # stops at the jaw line: neck stays clean
        q_ = np.floor(POS * 450)                                                          # hairs stick to the skin, not the screen
        rnd = (np.sin(q_[..., 0] * 12.9898 + q_[..., 1] * 78.233 + q_[..., 2] * 37.719) * 43758.5453) % 1
        img[zone] = img[zone] * 0.66 + hexs(ch['beard']) * 0.34                          # beard shadow tone
        st = zone & (rnd < 0.38)                                                          # sparse darker hairs
        img[st] = img[st] * 0.78 + hexs(ch['beard']) * 0.22
    # rim light tint
    img = np.clip(img + rim[..., None] * hexs('#6fb6ff') * 0.45 * out[..., None], 0, 255)
    # selective outline: dark line on the silhouette + where depth jumps (jaw over neck, hair over forehead)
    a = out
    edge = np.zeros_like(a)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        sh = np.roll(np.roll(a, dy, 0), dx, 1); edge |= sh & ~a
    img[edge] = hexs('#0d0a10')
    zj = np.zeros_like(a)
    for dy, dx in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        zs = np.roll(np.roll(zz, dy, 0), dx, 1); zj |= (zs - zz < -0.035) & a
    img[zj & ~edge] = img[zj & ~edge] * 0.5
    return img, a | edge

CHARS = dict(
    youssef=dict(file='youssef.glb', skin='skin_tan', cloth='sky', waist_drop=0.78, iris='#4a2c1c', yaw=0.32, beard='#2a1c16'),
    mariam=dict(file='mariam.glb', skin='skin_fair', cloth='cream', iris='#3e2416', yaw=-0.32, female=True,
                lips='#c06f72', blush='#e8908c', brow='#5e3c30'),
)

def prepare(key):
    """load a character once: landmarks, scarf reshaping, culling. Reuse the result for every frame."""
    ch = dict(CHARS[key]) if isinstance(key, str) else dict(key)
    allparts = load_glb(ch['file'] if os.path.exists(ch['file']) else os.path.join(MODELS, ch['file']))
    eye = [p[1] for p in allparts if 'high-poly' in p[0]][0]
    teeth = [p[1] for p in allparts if 'teeth' in p[0]][0]
    body = [p[1] for p in allparts if p[0] == 'body'][0]
    mouth = teeth[:, 1].mean() - 0.003                       # lip line (measured on the midline profile)
    lm = dict(eye=eye[:, 1].mean(), mouth=mouth, chin=mouth - 0.058, neck=mouth - 0.09,
              face_z=body[(body[:, 1] > mouth - 0.1) & (body[:, 1] < mouth + 0.15), 2].max())
    ch['lm'] = lm
    if ch.get('waist_drop'): ch['waist'] = body[:, 1].max() - ch['waist_drop']
    mz = body[(np.abs(body[:, 0]) < 0.006) & (np.abs(body[:, 1] - mouth) < 0.006), 2].max()
    ch['mouth_pts'] = [np.array([-0.021, mouth + 0.002, mz - 0.016]), np.array([0.021, mouth + 0.002, mz - 0.016]),
                       np.array([0.0, mouth + 0.001, mz])]
    ch['eye_fronts'] = []
    for sd in (-1, 1):
        ee = eye[eye[:, 0] * sd > 0]; c = ee.mean(0); c[2] = ee[:, 2].max(); ch['eye_fronts'].append((sd, c))
    parts = []
    has_hijab = any(kind(q[0]) == 'hijab' for q in allparts)
    if has_hijab:
        src = [q for q in allparts if q[0] == 'body' or kind(q[0]) == 'cloth']
        parts.append(build_hijab(src, lm))
    for name, P, N, I in allparts:
        if not kind(name): continue
        if kind(name) == 'hijab': continue                  # the exported scarf is replaced by one tailored in code
        if kind(name) == 'skin' and has_hijab:               # skull, ears and neck under the scarf are never seen
            c = P[I].mean(1)
            cov = (c[:, 1] > hijab_hem(c, lm) - 0.01) & ~in_face_opening(c, lm, margin=0.006)
            I = I[~cov]
        parts.append((name, P, N, I))
    ch['parts'] = [arms_down(pt, parts) for pt in parts]
    allP = np.concatenate([p[1] for p in parts if kind(p[0]) in ('skin', 'hijab', 'hair')])
    top = allP[:, 1].max()
    head = allP[allP[:, 1] > top - 0.25]
    cxz = head[:, [0, 2]].mean(0)
    target = np.array([cxz[0], top - 0.2, cxz[1]])
    d = 1.6
    ch['cam'] = target + np.array([math.sin(ch['yaw']) * d, 0.02, math.cos(ch['yaw']) * d]); ch['target'] = target
    return ch

def in_face_opening(c, lm, margin=0.0, metric=False):
    """the oval of the face a hijab leaves open: forehead line to just under the chin, cheek to cheek"""
    top, bot = lm['eye'] + 0.048, lm['chin'] + 0.006
    yc, ry, rx = (top + bot) / 2, (top - bot) / 2 + margin, 0.064 + margin
    q = np.abs(c[:, 0] / rx) ** 2.4 + np.abs((c[:, 1] - yc) / ry) ** 2.2
    if metric: return np.where(c[:, 2] > lm['face_z'] - 0.075, q, 9.0)
    return (q < 1) & (c[:, 2] > lm['face_z'] - 0.075)

def hijab_hem(c, lm):
    """height of the scarf's lower edge around the body: lowest on the chest, up over the shoulders, low at the back"""
    th = np.arctan2(c[:, 0], c[:, 2] + 0.01)
    return lm['neck'] - 0.115 - 0.05 * np.cos(th) ** 2 * (np.cos(th) > 0) - 0.03 * np.cos(th) ** 2 * (np.cos(th) < 0) \
        + 0.06 * np.clip((np.abs(c[:, 0]) - 0.1) / 0.1, 0, 1) + 0.006 * np.sin(th * 7)

def weld(P, N, I, eps=1e-5):
    key = np.round(P / eps).astype(np.int64)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    return P[first], N[first], inv.reshape(-1)[I]

def _blur_wrap(r, k):
    """box blur on a (theta, phi) grid: phi wraps around, theta clamps"""
    for _ in range(k):
        r = (np.roll(r, 1, 1) + np.roll(r, -1, 1) + r) / 3
        r = (np.vstack([r[:1], r[:-1]]) + np.vstack([r[1:], r[-1:]]) + r) / 3
    return r

def build_hijab(src, lm, nt=96, nphi=192):
    """a scarf tailored around this head and these shoulders, built in code.
    The model's skin + top surface is sampled radially from a point inside the head (a spherical height map),
    holes are filled, the map is smoothed like fabric, pushed out by the cloth thickness, then the face oval
    and everything under the hem are cut away. No holes, no ears or collar seams showing through."""
    C = np.array([0.0, lm['eye'] - 0.025, -0.012])
    pts = np.concatenate([P for _, P, _, _ in src])
    pts = pts[(pts[:, 1] > hijab_hem(pts, lm) - 0.03) & (np.abs(pts[:, 0]) < 0.3)]
    v = pts - C; r = np.linalg.norm(v, axis=1)
    th = np.arccos(np.clip(v[:, 1] / r, -1, 1)); ph = np.arctan2(v[:, 0], v[:, 2])
    TH_MAX = 2.75
    it = np.clip((th / TH_MAX * nt).astype(int), 0, nt - 1); ip = ((ph + np.pi) / (2 * np.pi) * nphi).astype(int) % nphi
    R_ = np.zeros((nt, nphi)); np.maximum.at(R_, (it, ip), r)
    filled = R_ > 0
    for _ in range(40):                                  # fill empty cells from their neighbours
        if filled.all(): break
        acc = np.zeros_like(R_); cnt = np.zeros_like(R_)
        for dt, dp in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            sh = np.roll(np.roll(R_, dt, 0), dp, 1); sf = np.roll(np.roll(filled, dt, 0), dp, 1)
            if dt == 1: sh[0] = 0; sf[0] = False
            if dt == -1: sh[-1] = 0; sf[-1] = False
            acc += sh * sf; cnt += sf
        new = ~filled & (cnt > 0); R_[new] = acc[new] / cnt[new]; filled |= new
    Rs = np.maximum(R_, _blur_wrap(R_, 2))               # never cut into the body, smooth outward bumps
    Rs = _blur_wrap(Rs, 3)
    thc = (np.arange(nt) + 0.5) / nt * TH_MAX; phc = (np.arange(nphi) + 0.5) / nphi * 2 * np.pi - np.pi
    T, PH = np.meshgrid(thc, phc, indexing='ij')
    D = np.stack([np.sin(T) * np.sin(PH), np.cos(T), np.sin(T) * np.cos(PH)], -1)
    Pin = C + D * Rs[..., None]                          # body surface (smoothed)
    head = np.clip((Pin[..., 1] - lm['chin']) / 0.04, 0, 1)
    off = 0.010 + 0.016 * (1 - head)
    off = off + 0.014 * np.clip((-0.03 - Pin[..., 2]) / 0.06, 0, 1) * np.clip((Pin[..., 1] - lm['eye'] + 0.01) / 0.05, 0, 1)
    qf = in_face_opening(Pin.reshape(-1, 3), lm, metric=True).reshape(nt, nphi)
    edge = np.clip((qf - 1.0) / 0.5, 0, 1); edge = edge * edge * (3 - 2 * edge)
    off = off * (0.15 + 0.85 * edge)                    # the cloth lies flat on the skin along the face opening
    Rf = Rs + off
    # from the jaw down the cloth falls in a straight line to the shoulders instead of hugging the neck
    Q = C + D * Rf[..., None]
    Rbody = Rs.copy()
    nk = (Q[..., 1] < lm['chin'] + 0.012) & (Q[..., 1] > lm['neck'] - 0.12) & (qf > 1.6)
    rad = np.linalg.norm(Q[..., [0, 2]] - np.array([0, -0.015]), axis=-1)
    want = 0.08 + np.clip((lm['chin'] + 0.012 - Q[..., 1]) / 0.1, 0, 1) * 0.07
    k = np.where(nk, np.maximum(want / np.maximum(rad, 1e-6), 1), 1)
    Q[..., 0] = Q[..., 0] * k; Q[..., 2] = (Q[..., 2] + 0.015) * k - 0.015
    # re-smooth the cone into the shell so the chin-to-shoulder fall has no ridge
    Rf2 = np.linalg.norm(Q - C, axis=-1)
    Rf2 = np.where(qf < 1.5, Rf, np.maximum(_blur_wrap(Rf2, 3), Rbody + 0.008))
    Q = C + D * Rf2[..., None]
    # cut: face oval (test on the body surface point) and the hem
    cut = in_face_opening(Pin.reshape(-1, 3), lm).reshape(nt, nphi) | (Q[..., 1] < hijab_hem(Q.reshape(-1, 3), lm).reshape(nt, nphi))
    cut |= np.abs(Q[..., 0]) > 0.27
    # triangles from the grid
    idx = np.arange(nt * nphi).reshape(nt, nphi)
    a_ = idx[:-1]; b_ = np.roll(idx, -1, 1)[:-1]; c_ = idx[1:]; d_ = np.roll(idx, -1, 1)[1:]
    ok = ~(cut[:-1] | np.roll(cut, -1, 1)[:-1] | cut[1:] | np.roll(cut, -1, 1)[1:])
    I = np.concatenate([np.stack([a_[ok], c_[ok], b_[ok]], 1), np.stack([b_[ok], c_[ok], d_[ok]], 1)])
    Qf = Q.reshape(-1, 3)
    fn = np.cross(Qf[I[:, 1]] - Qf[I[:, 0]], Qf[I[:, 2]] - Qf[I[:, 0]])
    N = np.zeros_like(Qf)
    for j in range(3): np.add.at(N, I[:, j], fn)
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    out_dir = (Qf - C) / (np.linalg.norm(Qf - C, axis=1, keepdims=True) + 1e-12)
    N = np.where(((N * out_dir).sum(1) < 0)[:, None], -N, N)   # every normal points outwards, also across folds
    return ('hijab', Qf, N, I)

def arms_down(part, parts, angle=0.72):
    """MPFB exports stand in an A-pose (arms ~48 deg out). Swing each arm down to hang by the body."""
    name, P, N, I = part
    body = np.concatenate([q[1] for q in parts if kind(q[0]) in ('skin', 'cloth')])
    top = body[:, 1].max()
    P = P.copy(); N = N.copy()
    for sd in (-1, 1):
        # shoulder joint ~ where the arm leaves the torso; arm axis from there towards the hand
        hand = body[np.argmax(body[:, 0] * sd)]
        sh = np.array([sd * 0.15, top - 0.32, -0.02])
        d = hand[:2] - sh[:2]; L = np.linalg.norm(d); d /= L
        q = P[:, :2] - sh[:2]
        t = q @ d; perp = np.abs(q @ np.array([-d[1], d[0]]))
        w = np.clip((t - 0.02) / 0.09, 0, 1) * (perp < 0.08 + 0.05 * np.clip(t / L, 0, 1)) * (P[:, 0] * sd > 0.1)
        w = w * w * (3 - 2 * w)
        a = -sd * angle * w
        c, s_ = np.cos(a), np.sin(a)
        x, y = q[:, 0] * c - q[:, 1] * s_, q[:, 0] * s_ + q[:, 1] * c
        P[:, 0] = np.where(w > 0, x + sh[0], P[:, 0]); P[:, 1] = np.where(w > 0, y + sh[1], P[:, 1])
        nx, ny = N[:, 0] * c - N[:, 1] * s_, N[:, 0] * s_ + N[:, 1] * c
        N[:, 0] = np.where(w > 0, nx, N[:, 0]); N[:, 1] = np.where(w > 0, ny, N[:, 1])
    return (name, P, N, I)

def _rot(v, piv, ay, ax):
    """rotate points v about piv by per-point yaw ay (around Y) then pitch ax (around X)"""
    q = v - piv
    cy, sy = np.cos(ay), np.sin(ay)
    x, z = q[:, 0] * cy + q[:, 2] * sy, -q[:, 0] * sy + q[:, 2] * cy
    cx, sx = np.cos(ax), np.sin(ax)
    y, z = q[:, 1] * cx - z * sx, q[:, 1] * sx + z * cx
    return np.stack([x, y, z], 1) + piv

def pose_points(P, lm, head_yaw=0.0, head_pitch=0.0, jaw=0.0, breath=0.0, normals=False):
    P = P.copy(); y0 = P[:, 1].copy(); z0 = P[:, 2].copy()
    if jaw:     # lower jaw / lips open around a hinge below the ears
        wj = np.clip((lm['mouth'] + 0.002 - y0) / 0.012, 0, 1) * np.clip(z0 / 0.05, 0, 1) * (y0 > lm['neck'] + 0.01)
        P = _rot(P, np.array([0, lm['mouth'] + 0.012, -0.01]), 0 * wj, jaw * wj) if not normals else _rot(P, np.zeros(3), 0 * wj, jaw * wj)
    if head_yaw or head_pitch:   # head turns on the neck, blending smoothly into the shoulders
        w = np.clip((y0 - lm['neck'] + 0.03) / 0.08, 0, 1); w = w * w * (3 - 2 * w)
        piv = np.zeros(3) if normals else np.array([0, lm['neck'], -0.02])
        P = _rot(P, piv, head_yaw * w, head_pitch * w)
    if breath and not normals:
        P[:, 1] += breath * 0.006 * np.clip((lm['neck'] - y0) / 0.12, 0, 1)
    return P

def frame(ch, W=120, H=150, blink=0.0, world=None, cam=None, target=None, fov=0.29, ret_z=False, **pose):
    """render one frame of a prepared character. pose: head_yaw, head_pitch, jaw, breath (radians / 0..1)"""
    lm = ch['lm']
    def place(v, normals=False):     # world placement: (yaw, x, y, z)
        if world is None: return v
        yw, tx, ty, tz = world
        c, s_ = math.cos(yw), math.sin(yw)
        o = np.stack([v[:, 0] * c + v[:, 2] * s_, v[:, 1], -v[:, 0] * s_ + v[:, 2] * c], 1)
        return o if normals else o + np.array([tx, ty, tz])
    pose3d = dict(pose); pose3d['jaw'] = pose.get('jaw', 0) * 0.45            # the drawn mouth does most of the opening
    parts = [(n, place(pose_points(P, lm, **pose3d)), place(pose_points(N, lm, normals=True, **pose3d), True), I, P) for n, P, N, I in ch['parts']]
    ch = dict(ch); ch['blink'] = blink; ch['jaw_open'] = pose.get('jaw', 0)
    ch['mouth_pts_posed'] = [place(pose_points(q[None], lm, **{k: v for k, v in pose.items() if k != 'jaw'}))[0] for q in ch['mouth_pts']]
    ch['eye_fronts_posed'] = [(sd, place(pose_points(c[None], lm, **pose))[0]) for sd, c in ch['eye_fronts']]
    cam = ch['cam'] if cam is None else np.asarray(cam, float)
    target = ch['target'] if target is None else np.asarray(target, float)
    Z, NRM, MID, POS, basis = raster(parts, W, H, cam, target, fov=fov)
    def proj(pt, f=1 / math.tan(fov / 2)):
        rel = pt - cam; r_, u_, fw = basis
        return ((rel @ r_) / (rel @ fw) * f * 0.5 + 0.5 * W / H) * H, (0.5 - (rel @ u_) / (rel @ fw) * f * 0.5) * H
    ch['proj'] = proj
    img, a = shade(ch, parts, Z, NRM, MID, POS, basis)
    if not ret_z: return img, a
    Zo = Z.copy()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):          # outline pixels take the depth of what they outline
        Zo = np.minimum(Zo, np.roll(np.roll(Z, dy, 0), dx, 1))
    return img, a, np.where(a, Zo, np.inf)

def portrait(key, W=120, H=150):
    return frame(prepare(key), W, H)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(description='HD pixel-art portrait from a MakeHuman/MPFB .glb')
    ap.add_argument('out'); ap.add_argument('--glb', action='append', help='model file (repeat for several side by side)')
    ap.add_argument('--skin', default='skin_tan', choices=[k for k in R if k.startswith('skin')])
    ap.add_argument('--cloth', default='denim', choices=['denim', 'cream', 'navy', 'mauve'])
    ap.add_argument('--iris', default='#4a2c1c'); ap.add_argument('--beard', default=None)
    ap.add_argument('--yaw', type=float, default=0.3); ap.add_argument('--w', type=int, default=120); ap.add_argument('--h', type=int, default=150)
    ap.add_argument('--scale', type=int, default=4)
    A = ap.parse_args()
    chars = [dict(file=g, skin=A.skin, cloth=A.cloth, iris=A.iris, yaw=A.yaw, beard=A.beard) for g in A.glb] if A.glb else ['mariam', 'youssef']
    outp = A.out
    tiles = []
    for k in chars:
        img, a = portrait(k, A.w, A.h)
        bg = np.zeros_like(img) + hexs('#0b0a10')
        tiles.append(np.where(a[..., None], img, bg))
    im = np.concatenate(tiles, 1).astype(np.uint8)
    Image.fromarray(im).resize((im.shape[1] * max(A.scale, 1), im.shape[0] * max(A.scale, 1)), Image.NEAREST).save(outp) if A.scale else None
    print('saved', outp)
