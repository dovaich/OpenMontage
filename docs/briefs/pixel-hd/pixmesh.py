"""
pixmesh.py - HD pixel-art portrait of the Youssef / Mariam 3D models, rendered by our own numpy rasterizer
(no Blender, no engine, no image conversion). The mesh only gives real human anatomy; every pixel colour
is decided here: per-material hand-picked ramps, posterized light bands, cool shadows, rim light, outline.

usage: python3 pixmesh.py out.png
"""
import json, struct, sys, math
import numpy as np
from PIL import Image

HERE = __file__.rsplit('/', 1)[0] or '.'
MODELS = HERE + '/../characters/youssef-mariam/'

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
    for mi, (name, P, N, I) in enumerate(parts):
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
            POS[ya:yb + 1, xa:xb + 1][win] = (w0[..., None] * P[a] + w1[..., None] * P[b_] + w2[..., None] * P[c])[win]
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
        if k == 'hijab': v = v * 0.95 + spec[m] ** 6 * 0.08
        if k in ('brow', 'lash'): v = v * 0.6
        yy, xx = np.nonzero(m)
        n = len(ramp_)
        idx = np.clip(np.floor(v * (n - 0.01) + BAYER[yy % 4, xx % 4] * 0.35), 0, n - 1).astype(int)
        img[m] = ramp_[idx]
        out |= m
    # eyes: white of eye with iris/pupil where the eye surface faces forward along the head
    e = K == 'eye'
    if e.any():
        hf = np.array([0, 0, 1.0])
        face = NRM[e] @ hf
        col = np.where(face[:, None] > 0.9, hexs('#0e0909'), np.where(face[:, None] > 0.6, hexs(ch['iris']), hexs('#cfc3b8') * (0.5 + 0.4 * lam[e][:, None])))
        img[e] = col
        above = np.roll(e, 1, 0); lidm = e & ~above                         # upper lid line = top row of the eye
        img[lidm] = hexs('#120a0a')
        img[e & ~lidm & np.roll(lidm, 1, 0)] = img[e & ~lidm & np.roll(lidm, 1, 0)] * 0.6   # lid shadow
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
    youssef=dict(file='youssef.glb', skin='skin_tan', cloth='denim', iris='#4a2c1c', yaw=0.32),
    mariam=dict(file='mariam.glb', skin='skin_fair', cloth='cream', iris='#5a3a22', yaw=-0.32),
)

def portrait(key, W=120, H=150):
    ch = CHARS[key]
    parts = [p for p in load_glb(MODELS + ch['file']) if kind(p[0])]
    allP = np.concatenate([p[1] for p in parts if kind(p[0]) in ('skin', 'hijab', 'hair')])
    top = allP[:, 1].max()
    head = allP[allP[:, 1] > top - 0.25]
    cxz = head[:, [0, 2]].mean(0)
    target = np.array([cxz[0], top - 0.2, cxz[1]])
    d = 1.6
    cam = target + np.array([math.sin(ch['yaw']) * d, 0.02, math.cos(ch['yaw']) * d])
    Z, NRM, MID, POS, basis = raster(parts, W, H, cam, target, fov=0.29)
    return shade(ch, parts, Z, NRM, MID, POS, basis)

if __name__ == '__main__':
    outp = sys.argv[1] if len(sys.argv) > 1 else 'pixmesh.png'
    tiles = []
    for k in ('mariam', 'youssef'):
        img, a = portrait(k)
        bg = np.zeros_like(img) + hexs('#0b0a10')
        tiles.append(np.where(a[..., None], img, bg))
    im = np.concatenate(tiles, 1).astype(np.uint8)
    Image.fromarray(im).resize((im.shape[1] * 4, im.shape[0] * 4), Image.NEAREST).save(outp)
    print('saved', outp)
