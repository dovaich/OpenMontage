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
        keep = (np.maximum(np.maximum(x0, x1), x2) >= 0) & (np.minimum(np.minimum(x0, x1), x2) < W) & \
               (np.maximum(np.maximum(y0, y1), y2) >= 0) & (np.minimum(np.minimum(y0, y1), y2) < H)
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

BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - 0.5

def shade(ch, parts, Z, NRM, MID, POS, basis):
    H, W = Z.shape
    kinds = np.array([kind(p[0]) or '' for p in parts] + [''])
    K = kinds[MID]; K[MID < 0] = ''
    right, up, fwd = basis
    L = np.array([-0.55, 0.55, 0.62]); L /= np.linalg.norm(L)                 # warm key: front-left-top
    rimL = np.array([0.8, 0.25, -0.55]); rimL /= np.linalg.norm(rimL)          # cool rim from back-right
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
        idx = np.clip(np.floor(v * (n - 0.01) + BAYER[yy % 4, xx % 4] * 0.35), 0, n - 1).astype(int)
        img[m] = ramp_[idx]
        out |= m
    # eyes: white of eye with iris/pupil where the eye surface faces forward along the head
    e = K == 'eye'
    yy, xx = np.mgrid[0:H, 0:W]
    for side, front in ch.get('eye_fronts_posed', ch['eye_fronts']):
        m = e & ((POS[..., 0] < 0) if side < 0 else (POS[..., 0] >= 0))
        if not m.any(): continue
        # widen the opening by one pixel left/right so the eye reads at this size (pixel artists do the same)
        m = m | ((np.roll(m, 1, 1) | np.roll(m, -1, 1)) & (K == 'skin') & (np.roll(m, 1, 0) | np.roll(m, -1, 0) | m))
        m = m | (np.roll(m, 1, 0) & (K == 'skin') & np.roll(np.roll(m, 1, 0), 1, 1) & np.roll(np.roll(m, 1, 0), -1, 1))   # one more row below
        if ch.get('blink', 0) > 0.5:        # closed lid: skin from just above the eye, dark lash line at the bottom
            img[m] = np.roll(img, 2, 0)[m] * 0.85
            bot = m & ~np.roll(m, -1, 0); img[bot] = hexs('#140b0b')
            e = e & ~m; K[m] = 'eye'; out |= m
            continue
        img[m] = np.where((lam[m] > 0.5)[:, None], hexs('#b9ada5'), hexs('#8c7f78'))
        cx, cy = ch['proj'](front)
        ic = int(cx)
        col = m & (np.abs(xx - ic + 0.5) < 1.0)                                       # 2 px wide iris, full opening height
        img[col] = hexs(ch['iris'])
        ys_ = np.nonzero(col)[0]
        if len(ys_): img[col & (yy == ys_.max())] = hexs(ch['iris']) * 1.5          # lit lower iris
        img[col & (yy == (ys_.min() if len(ys_) else 0)) & (xx == ic)] = hexs('#0b0707')   # pupil under the lid
        top = np.roll(m, -1, 0) & ~m                                                  # lid line sits just above the opening
        img[top] = hexs('#140b0b'); out |= top
        ys, xs_ = np.nonzero(m)
        ox = xs_.min() if (side < 0) == (ch['yaw'] < 0) else xs_.max()           # outer corner (screen side away from the nose)
        ox = xs_.min() if side < 0 else xs_.max()
        oy = ys[xs_ == ox].min()
        if 0 <= oy - 1 < H and 0 <= ox + side < W: img[oy - 1, ox + side] = hexs('#140b0b')   # lash flick
        if len(ys_):
            hl = col & (yy == ys_.min()) & (xx == ic - 1)
            img[hl] = hexs('#efe6de')                                                 # catch light
        e = e & ~m; K[m] = 'eye'; out |= m
    inner = (K == 'skin') & ((NRM @ V) < -0.15)              # inside of the mouth when the jaw opens
    img[inner] = hexs('#2a0f12')
    # light stubble beard (world-space zones from face landmarks)
    if ch.get('beard'):
        lm = ch['lm']; X, Y, Zw = POS[..., 0], POS[..., 1], POS[..., 2]
        sk = K == 'skin'
        lips = (np.abs(X) < 0.026) & (np.abs(Y - lm['mouth']) < 0.0095) & (Zw > lm['face_z'] - 0.035)
        zone = sk & (Y > lm['chin'] - 0.03) & (Zw > -0.02) & ~lips & (
            (Y < lm['mouth'] + 0.013) |                                                   # chin, jaw, moustache
            ((np.abs(X) > 0.048) & (Y < lm['eye'] - 0.04) & (Zw < lm['face_z'] - 0.035)))   # cheek line + sideburns
        zone &= ~((Y < lm['chin'] + 0.005) & (Zw < lm['face_z'] - 0.09))                  # keep the neck clean
        zone &= Y > lm['chin'] - 0.012
        rnd = (np.sin(xx * 12.9898 + yy * 78.233) * 43758.5453) % 1
        st = zone & (rnd < 0.82)
        img[st] = img[st] * 0.45 + hexs(ch['beard']) * 0.55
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
    youssef=dict(file='youssef.glb', skin='skin_tan', cloth='denim', iris='#4a2c1c', yaw=0.32, beard='#2a1c16'),
    mariam=dict(file='mariam.glb', skin='skin_fair', cloth='cream', iris='#5a3a22', yaw=-0.32),
)

def prepare(key):
    """load a character once: landmarks, scarf reshaping, culling. Reuse the result for every frame."""
    ch = dict(CHARS[key]) if isinstance(key, str) else dict(key)
    allparts = load_glb(ch['file'] if os.path.exists(ch['file']) else os.path.join(MODELS, ch['file']))
    eye = [p[1] for p in allparts if 'high-poly' in p[0]][0]
    teeth = [p[1] for p in allparts if 'teeth' in p[0]][0]
    body = [p[1] for p in allparts if p[0] == 'body'][0]
    mouth = teeth[:, 1].mean() - 0.007
    lm = dict(eye=eye[:, 1].mean(), mouth=mouth, chin=mouth - 0.058, neck=mouth - 0.09,
              face_z=body[(body[:, 1] > mouth - 0.1) & (body[:, 1] < mouth + 0.15), 2].max())
    ch['lm'] = lm
    ch['eye_fronts'] = []
    for sd in (-1, 1):
        ee = eye[eye[:, 0] * sd > 0]; c = ee.mean(0); c[2] = ee[:, 2].max(); ch['eye_fronts'].append((sd, c))
    parts = []
    for name, P, N, I in allparts:
        if not kind(name): continue
        if kind(name) == 'hijab':   # let the scarf fall wider over the shoulders and chest instead of a narrow bib
            P = P.copy(); t = np.clip((lm['neck'] - P[:, 1]) / 0.14, 0, 1) ** 1.2
            P[:, 0] *= 1 + 1.25 * t; P[:, 2] = P[:, 2] * (1 + 0.45 * t) + 0.012 * t; P[:, 1] -= 0.05 * t
            hi = P[:, 1] > lm['eye'] + 0.03                      # lower, flatter crown instead of a helmet dome
            P[hi, 1] = lm['eye'] + 0.03 + (P[hi, 1] - lm['eye'] - 0.03) * 0.88
            bk = (P[:, 2] < -0.04) & (P[:, 1] > lm['neck'])       # flatten the bump at the back of the head
            P[bk, 2] = -0.04 + (P[bk, 2] + 0.04) * 0.75
            sd_ = (np.abs(P[:, 0]) > 0.05) & (P[:, 1] > lm['chin']) & (P[:, 1] < lm['eye'] + 0.03)
            P[sd_, 0] *= 0.96                                     # hug the temples/cheeks
            fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])
            N2 = np.zeros_like(P)
            for k in range(3): np.add.at(N2, I[:, k], fn)
            N2 /= np.linalg.norm(N2, axis=1, keepdims=True) + 1e-12
            if (N2 * N).sum() < 0: N2 = -N2
            N = N2
        if kind(name) == 'skin' and any(kind(q[0]) == 'hijab' for q in allparts):   # skull under the scarf is never seen
            cov = (P[I][:, :, 1].min(1) > lm['eye'] + 0.035) | ((P[I][:, :, 2].max(1) < 0.04) & (P[I][:, :, 1].min(1) > lm['chin']))
            I = I[~cov]
        parts.append((name, P, N, I))
    ch['parts'] = parts
    allP = np.concatenate([p[1] for p in parts if kind(p[0]) in ('skin', 'hijab', 'hair')])
    top = allP[:, 1].max()
    head = allP[allP[:, 1] > top - 0.25]
    cxz = head[:, [0, 2]].mean(0)
    target = np.array([cxz[0], top - 0.2, cxz[1]])
    d = 1.6
    ch['cam'] = target + np.array([math.sin(ch['yaw']) * d, 0.02, math.cos(ch['yaw']) * d]); ch['target'] = target
    return ch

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

def frame(ch, W=120, H=150, blink=0.0, **pose):
    """render one frame of a prepared character. pose: head_yaw, head_pitch, jaw, breath (radians / 0..1)"""
    lm = ch['lm']
    parts = [(n, pose_points(P, lm, **pose), pose_points(N, lm, normals=True, **pose), I, P) for n, P, N, I in ch['parts']]
    ch = dict(ch); ch['blink'] = blink
    ch['eye_fronts_posed'] = [(sd, pose_points(c[None], lm, **pose)[0]) for sd, c in ch['eye_fronts']]
    cam, target = ch['cam'], ch['target']
    fov = 0.29
    Z, NRM, MID, POS, basis = raster(parts, W, H, cam, target, fov=fov)
    def proj(pt, f=1 / math.tan(fov / 2)):
        rel = pt - cam; r_, u_, fw = basis
        return ((rel @ r_) / (rel @ fw) * f * 0.5 + 0.5 * W / H) * H, (0.5 - (rel @ u_) / (rel @ fw) * f * 0.5) * H
    ch['proj'] = proj
    return shade(ch, parts, Z, NRM, MID, POS, basis)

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
