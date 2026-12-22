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
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pixrig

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
    shirt=ramp('#080d18', '#101a2c', '#192944', '#24395c', '#304b75', '#3f608e', '#5277a5', '#6c91bb', '#8dadcf', '#b4cbe2'),
    knit=ramp('#1c1519', '#33282b', '#4f4040', '#6f5d57', '#8f7b70', '#ad988a', '#c7b3a2', '#dccbb8', '#ebdecc', '#f6eee0'),
    scarf=ramp('#12070f', '#220e1b', '#361729', '#4c2237', '#643046', '#7b4056', '#925267', '#a8677a', '#bd7f8f', '#d29ba7'),
    band=ramp('#0b0509', '#170a13', '#260f1d', '#361829', '#472236', '#583045', '#6a4056'),
    skirt=ramp('#07070d', '#0d0e18', '#151726', '#1e2134', '#292d43', '#363b54'),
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
    if 'teeth' in n or 'tongue' in n or 'shoe' in n: return None
    if 'skirt' in n: return 'skirt'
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

    @numba.njit(cache=True)
    def _depth_fill(T, sx, sy, cz, Z):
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
                for px in range(xa, xb + 1):
                    w0 = ((y1 - y2) * (px + 0.5 - x2) + (x2 - x1) * (py + 0.5 - y2)) / den
                    w1 = ((y2 - y0) * (px + 0.5 - x2) + (x0 - x2) * (py + 0.5 - y2)) / den
                    if w0 < 0 or w1 < 0 or w0 + w1 > 1: continue
                    z = w0 * cz[a] + w1 * cz[b] + (1 - w0 - w1) * cz[c]
                    if z < Z[py, px]: Z[py, px] = z

    @numba.njit(cache=True)
    def _nb_hash(x, y, z):
        h = (x * 374761393 + y * 668265263 + z * 1274126177) & 0xffffffff
        h = ((h ^ (h >> 13)) * 1103515245) & 0xffffffff; h = ((h ^ (h >> 16)) * 60493) & 0xffffffff
        return ((h ^ (h >> 11)) & 0xffff) / 65535.0

    @numba.njit(cache=True)
    def _nb_noise(p, seed):
        o = np.empty(p.shape[0])
        for n in range(p.shape[0]):
            ix, iy, iz = int(math.floor(p[n, 0])), int(math.floor(p[n, 1])), int(math.floor(p[n, 2]))
            fx, fy, fz = p[n, 0] - ix, p[n, 1] - iy, p[n, 2] - iz
            fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz); v = 0.0
            for dx in range(2):
                for dy in range(2):
                    for dz in range(2):
                        w = (fx if dx else 1 - fx) * (fy if dy else 1 - fy) * (fz if dz else 1 - fz)
                        if w > 0: v += _nb_hash(ix + dx, iy + dy, iz + dz + seed * 101) * w
            o[n] = v
        return o

    @numba.njit(cache=True)
    def _nb_box(a, r):
        H, W = a.shape; t = np.empty((H, W)); o = np.empty((H, W)); k = 2 * r + 1
        for y in range(H):
            for x in range(W):
                v = 0.0
                for d in range(-r, r + 1): v += a[y, min(max(x + d, 0), W - 1)]
                t[y, x] = v / k
        for y in range(H):
            for x in range(W): o[y, x] = 0.0
            for d in range(-r, r + 1):
                yy = min(max(y + d, 0), H - 1)
                for x in range(W): o[y, x] += t[yy, x] / k
        return o

    @numba.njit(cache=True)
    def _nb_pcf(x, y, z, Z, r):
        n = Z.shape[0]; o = np.empty(len(x))
        for i in range(len(x)):
            c = 0
            for dy in range(-r, r + 1):
                yi = min(max(int(y[i] + dy), 0), n - 1)
                for dx in range(-r, r + 1):
                    if z[i] < 0.04 or z[i] < Z[yi, min(max(int(x[i] + dx), 0), n - 1)]: c += 1
            o[i] = c / (2 * r + 1) ** 2
        return o
except ImportError:      # pure numpy fallback (slow but identical)
    _tri_fill = _depth_fill = _nb_noise = None      # (no cast shadows without numba)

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
    if _nb_noise is not None: return _nb_box(np.ascontiguousarray(a, dtype=np.float64), r)
    pa = np.pad(a, r, mode='edge'); o = np.zeros_like(a)
    for dy in range(2 * r + 1):
        for dx in range(2 * r + 1): o += pa[dy:dy + a.shape[0], dx:dx + a.shape[1]]
    return o / (2 * r + 1) ** 2

DITHER = 0.35          # ordered-dither strength; lower it for smoother motion in video (less shimmer)
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - 0.5

def _hash(x, y, z):
    """integer hash -> 0..1 (no visible pattern, unlike the sin() trick)"""
    h = (x * 374761393 + y * 668265263 + z * 1274126177) & 0xffffffff
    h = ((h ^ (h >> 13)) * 1103515245) & 0xffffffff; h = ((h ^ (h >> 16)) * 60493) & 0xffffffff
    return ((h ^ (h >> 11)) & 0xffff) / 65535.0

def vnoise(p, seed=0):
    """smooth 3D value noise in 0..1 (cheap detail that sticks to the surface, so it does not shimmer)"""
    if _nb_noise is not None: return _nb_noise(np.ascontiguousarray(p, dtype=np.float64).reshape(-1, 3), int(seed)).reshape(p.shape[:-1])
    i = np.floor(p).astype(np.int64); f = p - i; f = f * f * (3 - 2 * f); out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[..., 0] if dx else 1 - f[..., 0]) * (f[..., 1] if dy else 1 - f[..., 1]) * (f[..., 2] if dz else 1 - f[..., 2])
                out = out + _hash(i[..., 0] + dx, i[..., 1] + dy, i[..., 2] + dz + seed * 101) * w
    return out

def fine(ramp_, k=2):
    """more steps between the hand-picked colours: softer modelling, still a limited palette"""
    n = len(ramp_); x = np.linspace(0, n - 1, (n - 1) * k + 1)
    return np.stack([np.interp(x, np.arange(n), ramp_[:, c]) for c in range(3)], 1)

def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---------------------------------------------------------------- cast shadows: the same rasterizer, seen from the lamp
class Shadow:
    def __init__(self, parts, pos, look, fov=2.5, n=640):
        self.pos = np.asarray(pos, float); self.n = n; self.f = 1 / math.tan(fov / 2)
        fwd = np.asarray(look, float) - self.pos; fwd /= np.linalg.norm(fwd)
        ref = np.array([0, 0, 1.0]) if abs(fwd[1]) > 0.9 else np.array([0, 1.0, 0])
        r = np.cross(fwd, ref); r /= np.linalg.norm(r); self.b = (r, np.cross(r, fwd), fwd)
        self.Z = np.full((n, n), np.inf)
        for p in parts:
            sx, sy, cz = self.uv(p[1]); T = p[3]
            ok = cz[T].min(1) > 0.04
            T = T[ok]
            if _depth_fill is not None: _depth_fill(np.ascontiguousarray(T).astype(np.int64), sx, sy, cz, self.Z)
    def uv(self, P):
        rel = P - self.pos; cz = rel @ self.b[2]; q = np.where(np.abs(cz) < 1e-6, 1e-6, cz)
        return ((rel @ self.b[0]) / q * self.f * 0.5 + 0.5) * self.n, (0.5 - (rel @ self.b[1]) / q * self.f * 0.5) * self.n, cz
    def lit(self, P, N, bias=0.007):
        """0 = in shadow .. 1 = lit, with a soft edge"""
        if _nb_noise is None: return np.ones(len(P))
        L = self.pos - P; L /= np.linalg.norm(L, axis=1, keepdims=True) + 1e-9
        g = 1 - np.clip(np.abs((N * L).sum(1)), 0, 1)                      # grazing light needs a larger offset (no self-shadow stripes)
        x, y, z = self.uv(P + N * (bias + 0.014 * g)[:, None] + L * (0.004 + 0.012 * g)[:, None])
        return _nb_pcf(x, y, z - bias, self.Z, 2)               # 0 = in shadow .. 1 = lit, with a soft edge

def shade(ch, parts, Z, NRM, MID, POS, basis, PW=None, shadow=None):
    H, W = Z.shape
    kinds = np.array([kind(p[0]) or '' for p in parts] + [''])
    K = kinds[MID]; K[MID < 0] = ''
    right, up, fwd = basis; lm = ch['lm']; hit = MID >= 0
    V = -fwd
    two = np.isin(K, ['hijab', 'cloth', 'skirt', 'hair']) & ((NRM @ V) < -0.22)     # cloth seen from inside: light it two-sided
    NRM = np.where(two[..., None], -NRM, NRM)
    px = float(np.median(Z[hit])) * ch['pxang'] if hit.any() else 0.002          # size of one pixel on the body (m)
    det = lambda period: float(np.clip((period / px - 2.2) / 2.5, 0, 1))         # fade patterns that are finer than the grid
    # --- light: warm key (a point lamp, with cast shadows), camera-side fill, cool rim, candle glow from below
    if 'lamp' in ch:
        Lv = np.asarray(ch['lamp']) - PW; Lv /= np.linalg.norm(Lv, axis=-1, keepdims=True) + 1e-9
    else:
        L = np.array(ch.get('L', [-0.55, 0.55, 0.62]), float); Lv = np.broadcast_to(L / np.linalg.norm(L), NRM.shape)
    rimL = np.array(ch.get('rimL', [0.8, 0.25, -0.55]), float); rimL /= np.linalg.norm(rimL)
    ndl = (NRM * Lv).sum(-1)
    sh = np.ones((H, W))
    if shadow is not None: sh[hit] = shadow.lit(PW[hit], NRM[hit])
    key = np.clip(ndl * 0.8 + 0.2, 0, 1) * (0.12 + 0.88 * sh)
    fill = np.clip(NRM @ (V * 0.9 + up * 0.25 + right * ch.get('fillside', 0.0)), 0.12, 1)
    low = np.clip(-NRM[..., 1] * 0.6 + NRM @ V * 0.4, 0, 1) * ch.get('candle', 0.0)
    lam = 0.05 + ch.get('key', 0.72) * key + ch.get('fill', 0.30) * fill + low
    hv = Lv + V; hv /= np.linalg.norm(hv, axis=-1, keepdims=True) + 1e-9
    spec = np.clip((NRM * hv).sum(-1), 0, 1) * (0.25 + 0.75 * sh)
    rim = np.clip(1 - np.abs(NRM @ V), 0, 1) ** 3 * np.clip(NRM @ rimL + 0.2, 0, 1)
    zf = np.where(np.isfinite(Z), Z, np.nan)
    zz = np.nan_to_num(zf, nan=np.nanmax(zf) if hit.any() else 9)
    ao = np.clip(1 - np.clip(zz - box(zz, 3), 0, None) * 34, 0.6, 1)
    lam = lam * ao
    X, Y, Zw = POS[..., 0], POS[..., 1], POS[..., 2]; ax_ = np.abs(X)
    img = np.zeros((H, W, 3)); out = np.zeros((H, W), bool)
    yy, xx = np.mgrid[0:H, 0:W]
    def paint(m, ramp_, v, k=2):
        rr = fine(ramp_, k); n = len(rr)
        idx = np.clip(np.floor(v * (n - 0.01) + BAYER[yy[m] % 4, xx[m] % 4] * DITHER * k), 0, n - 1).astype(int)
        img[m] = rr[idx]; out[m] = True
    # --- skin
    m = K == 'skin'
    if m.any():
        P = POS[m]; v = lam[m] * 0.98 + spec[m] ** 22 * 0.16
        v = v + (vnoise(P * 170) - 0.5) * 0.05 + (vnoise(P * 55, 3) - 0.5) * 0.05      # skin is never perfectly even
        paint(m, R[ch['skin']], v, 3)
        red = np.exp(-((ax_[m] - 0.036) / 0.02) ** 2 - ((Y[m] - lm['mouth'] - 0.03) / 0.02) ** 2) + \
            0.9 * np.exp(-(X[m] / 0.014) ** 2 - ((Y[m] - lm['mouth'] - 0.028) / 0.012) ** 2)
        red = red * (Zw[m] > lm['face_z'] - 0.08) * ch.get('flush', 0.10)
        img[m] = img[m] * (1 - red[:, None]) + hexs(ch.get('blush', '#b0503c')) * red[:, None] * (0.5 + 0.7 * lam[m][:, None])
    # --- hair: strands fan out from the crown, light catches them in a broken band
    m = K == 'hair'
    if m.any():
        P = POS[m]; crown = np.array([0.012, lm['eye'] + 0.11, -0.02]); q = P - crown
        ang = np.arctan2(q[:, 0], q[:, 2] + 0.02); rad = np.linalg.norm(q, axis=1)
        s1 = vnoise(np.stack([ang * 16 + rad * 30, rad * 14, ang * 0], 1)); s2 = vnoise(np.stack([ang * 38 + rad * 45, rad * 22, ang * 0], 1), 5)
        v = lam[m] * 0.62 + (s1 - 0.5) * 0.34 + (s2 - 0.5) * 0.30 * det(0.006) + spec[m] ** 9 * 0.30 * (0.4 + 1.2 * s1)
        paint(m, R['hair'], v, 2)
    # --- clothes
    m = K == 'skirt'
    if m.any(): paint(m, R['skirt'], lam[m])
    m = K == 'cloth'
    if m.any():
        P = POS[m]; v = lam[m].copy(); torso = np.abs(P[:, 0]) < 0.17
        if ch['cloth'] == 'knit':          # ribbed sweater with two cables down the front
            arm = np.where(torso, P[:, 0], P[:, 1] * 0.72 + np.abs(P[:, 0]) * 0.72)
            v += np.sin(arm * 2 * np.pi / 0.0135) * 0.055 * det(0.0135)
            for cx in (-0.062, 0.062):
                c = torso & (np.abs(P[:, 0] - cx) < 0.017); wv = np.sin(P[:, 1] * 2 * np.pi / 0.05 + 0.6)
                strand = np.minimum(np.abs(P[:, 0] - cx - 0.008 * wv), np.abs(P[:, 0] - cx + 0.008 * wv))
                v = np.where(c, lam[m] + (0.05 - strand / 0.006 * 0.07) * det(0.016), v)
            v += (vnoise(P * 300) - 0.5) * 0.07 * det(0.005)
        else:                              # cotton shirt: soft weave, placket, buttons, chest pocket
            v += (vnoise(P * 230) - 0.5) * 0.06 * det(0.0045) + (vnoise(P * 45, 9) - 0.5) * 0.05
            front = (P[:, 2] > 0) & (P[:, 1] > ch.get('waist', -9) + 0.02) & (P[:, 1] < lm['neck'] - 0.09)
            seam = front & (np.abs(np.abs(P[:, 0] - 0.002) - 0.016) < max(0.0013, px * 0.55)); v = np.where(seam, v - 0.12, v)
            by = (P[:, 1] * 11.5) % 1
            btn = front & (np.hypot(P[:, 0] - 0.002, (by - 0.5) / 11.5) < max(0.005, px * 1.05)); v = np.where(btn, v + 0.24, v)
            pk = front & (P[:, 0] > 0.05) & (P[:, 0] < 0.125); py0 = lm['neck'] - 0.17
            fr = pk & (np.abs(P[:, 1] - py0) < 0.0016) | pk & (np.abs(P[:, 1] - py0 + 0.022) < 0.0012) | \
                front & (np.minimum(np.abs(P[:, 0] - 0.051), np.abs(P[:, 0] - 0.124)) < 0.0013) & (P[:, 1] < py0) & (P[:, 1] > py0 - 0.11)
            v = np.where(fr, v - 0.10 * det(0.006), v)
        paint(m, R[ch['cloth']], v)
        if ch.get('waist') is not None:    # one-piece MPFB outfits read as shirt + jeans + belt
            ar = (ax_ > 0.19) & (Y > ch['waist'] - 0.3)
            cm = m & (Y < ch['waist']) & ~ar
            if cm.any(): paint(cm, R['jeans'], lam[cm])
            belt = m & (np.abs(Y - ch['waist'] - 0.004) < 0.011) & (ax_ < 0.19)
            img[belt] = hexs('#2a1a14') * (0.6 + 0.6 * lam[belt][:, None])
    m = K == 'hijab'
    if m.any():
        P = POS[m]; q = in_face_opening(P, lm, metric=True)
        v = lam[m] * 0.98 + (vnoise(P * 220) - 0.5) * 0.05 * det(0.005) + (vnoise(P * 30, 2) - 0.5) * 0.05
        hem = P[:, 1] - hijab_hem(P, lm)
        v = np.where((hem > 0.004) & (hem < 0.0075), v - 0.12 * det(0.006), v)          # stitched hem
        paint(m, R['scarf'], v)
        b_ = m.copy(); b_[m] = (q < 1.30) & (P[:, 1] > lm['eye'] + 0.012)               # the underscarf shows at the forehead
        if b_.any(): paint(b_, R['band'], lam[b_])
    # --- eyes
    e = K == 'eye'
    for side, front in ch.get('eye_fronts_posed', ch['eye_fronts']):
        m = e & ((X < 0) if side < 0 else (X >= 0))
        if not m.any(): continue
        if np.ptp(np.nonzero(m)[1]) < 6:   # widen a tiny eye by a pixel so it reads (pixel artists do the same)
            m = m | ((np.roll(m, 1, 1) | np.roll(m, -1, 1)) & (K == 'skin') & (np.roll(m, 1, 0) | np.roll(m, -1, 0) | m))
        m = m | (np.roll(m, 1, 0) & (K == 'skin') & np.roll(np.roll(m, 1, 0), 1, 1) & np.roll(np.roll(m, 1, 0), -1, 1))
        lit = np.clip(0.35 + 0.8 * lam[m].mean(), 0.45, 1.05)
        bl = ch.get('blink', 0); lashc = hexs('#160c0c')
        if bl > 0.3:     # eyelid comes down: skin colour taken from the lid just above the eye
            ring = (np.roll(m, -1, 0) | np.roll(m, -2, 0)) & ~m & (K == 'skin')
            lidc = img[ring].mean(0) if ring.any() else hexs('#a06040')
            ys0 = np.nonzero(m)[0]
            cut = ys0.max() + 1 if bl > 0.7 else (ys0.min() + ys0.max() + 1) / 2
            cover = m & (yy < cut)
            img[cover] = lidc * 0.9
            img[cover & ~np.roll(cover, -1, 0)] = lashc
            img[m & ~cover] = hexs('#5c4038') * lit
            out |= m; K[m] = 'eye'; e = e & ~m
            continue
        ys, xs_ = np.nonzero(m)
        ew, eh = xs_.max() - xs_.min() + 1, ys.max() - ys.min() + 1
        cx, cy = ch['proj'](front)
        cy = min(max(cy, ys.min() + 0.5), ys.max() + 0.5)
        ball = np.clip(1 - np.abs(xx[m] + 0.5 - (xs_.min() + xs_.max() + 1) / 2) / (ew * 0.62), 0, 1) ** 0.6     # the eyeball is round
        img[m] = (hexs('#7c6c68') + (hexs('#d8ccc4') - hexs('#7c6c68')) * ball[:, None]) * lit
        topm = m & ~np.roll(m, 1, 0)
        img[topm] = img[topm] * 0.6                                                   # the upper lid shades the eye
        iris = hexs(ch['iris'])
        if ew <= 7:
            ic = int(cx); col = m & (np.abs(xx - ic + 0.5) < 1.0)
            img[col] = iris * lit
            ys_ = np.nonzero(col)[0]
            if len(ys_):
                img[col & (yy == ys_.max())] = iris * 1.5 * lit
                img[col & (yy == ys_.min()) & (xx == ic)] = hexs('#0b0707')
                img[col & (yy == ys_.min()) & (xx == ic - 1)] = hexs('#efe6de') * min(lit, 1)
        else:
            ri = max(1.6, 0.255 * ew); icy = ys.min() + 0.44 * eh + 0.3
            dd = np.sqrt((xx + 0.5 - cx) ** 2 + (yy + 0.5 - icy) ** 2); ir = m & (dd < ri)
            img[ir] = iris * (0.75 + 0.9 * np.clip((yy[ir] + 0.5 - icy) / ri, 0, 1))[:, None] * lit
            img[ir & (dd > ri - 1)] = iris * 0.5
            img[m & (dd < ri * 0.42)] = hexs('#0b0707')
            img[ir & topm] = iris * 0.45
            hlx, hly = int(cx - ri * 0.4), int(icy - ri * 0.35)
            if 0 <= hly < H and 0 <= hlx < W and m[hly, hlx]: img[hly, hlx] = hexs('#fff6ec')
            tear = m & (xx == (xs_.max() if side < 0 else xs_.min())); img[tear] = hexs('#a8665c') * lit           # inner corner
        top = np.roll(m, -1, 0) & ~m                                                  # lash line just above the opening
        img[top] = img[top] * 0.15 + lashc * 0.85; out |= top
        if ew > 7:      # soft crease of the upper lid, softer lower lash line
            cr = np.roll(top, -2, 0) & (K == 'skin'); img[cr] = img[cr] * 0.80
            lo = np.roll(m, 1, 0) & ~m & (K == 'skin'); img[lo] = img[lo] * (0.72 if ch.get('female') else 0.82)
        ox = xs_.min() if side < 0 else xs_.max(); oy = ys[xs_ == ox].min()           # outer corner
        if ch.get('female') and ew > 7:
            outer = top & ((xx - cx) * side > ew * 0.12); img[np.roll(outer, -1, 0) & ~m] = lashc
            for k_ in (1, 2):
                if 0 <= oy - k_ < H and 0 <= ox + side * k_ < W: img[oy - k_, ox + side * k_] = lashc          # lash flick
        elif ch.get('female') and 0 <= oy - 1 < H and 0 <= ox + side < W: img[oy - 1, ox + side] = lashc
        e = e & ~m; K[m] = 'eye'; out |= m
    sk = K == 'skin'; face = sk & (Zw > lm['face_z'] - 0.085)
    inner = sk & ((NRM @ V) < -0.15)              # inside of the mouth when the jaw opens
    img[inner] = hexs('#4a1c1e')
    if 'mouth_pts_posed' in ch:                   # lips that do not quite meet: fill the slit instead of seeing through the head
        c_ = ch['proj'](ch['mouth_pts_posed'][2]); w_ = abs(ch['proj'](ch['mouth_pts_posed'][0])[0] - ch['proj'](ch['mouth_pts_posed'][1])[0])
        slit = ~out & (np.abs(xx - c_[0]) < w_ * 0.9 + 1) & (np.abs(yy - c_[1]) < w_ * 0.5 + 1)
        slit &= box(out.astype(float), 2) > 0.5
        img[slit] = hexs('#3a1416'); out |= slit
    # --- brows: painted on the skin hair by hair along an arch (x0 inner .. x1 outer, heights above the eye line)
    b = ch['browp']; u = (ax_ - b['x0']) / (b['x1'] - b['x0']); lift = ch.get('brow_up', 0) * 0.006
    yc = lm['eye'] + np.interp(u, [0, 0.6, 1], [b['y0'], b['ym'], b['y1']]) + lift + 0.0016 * np.sin(np.clip(u, 0, 1) * np.pi)
    th = b['t'] * np.interp(u, [-0.05, 0.12, 0.55, 1.03], [0.35, 1.0, 0.85, 0.12])
    # hairs lean outwards: noise stretched along the growth direction
    hair_ = vnoise(np.stack([(X * np.sign(X) - (Y - yc) * 0.9) * 520, (Y - yc) * 130, Y * 0], -1), 7)
    d = np.abs(Y - yc) / np.maximum(th, 1e-5)
    a_ = np.where((u > -0.05) & (u < 1.03) & face, np.clip((1.15 - d + (hair_ - 0.5) * 0.35) * 1.8, 0, 1), 0) * b.get('a', 0.9)
    m = a_ > 0.04
    img[m] = img[m] * (1 - a_[m][:, None]) + hexs(ch['brow']) * (0.55 + 0.75 * lam[m][:, None] + 0.25 * hair_[m][:, None]) * a_[m][:, None]
    # --- lips
    lx, ly_ = X / 0.0245, Y - lm['mouth'] - 0.001
    upper = 0.0092 * np.clip(1 - np.abs(lx) ** 1.7, 0, 1) - 0.0016 * np.exp(-(X / 0.004) ** 2); lower = 0.0108 * np.clip(1 - np.abs(lx) ** 2.2, 0, 1)
    edge = np.where(ly_ > 0, ly_ / np.maximum(upper, 1e-5), -ly_ / np.maximum(lower, 1e-5))
    a_ = np.where(face & (np.abs(lx) < 1), np.clip((1.1 - edge) * 3, 0, 1), 0) * ch.get('lip_a', 0.35); m = a_ > 0.02
    lipc = hexs(ch['lips']) * (0.45 + 0.85 * lam[m] - 0.10 * (ly_[m] > 0) + 0.22 * spec[m] ** 14)[:, None]
    img[m] = img[m] * (1 - a_[m][:, None]) + lipc * a_[m][:, None]
    # --- beard: density falls off towards the cheeks and the neck, hairs are streaks that stick to the skin
    if ch.get('beard'):
        jawy = lm['chin'] + np.clip((lm['face_z'] - 0.02 - Zw) / 0.09, 0, 1) * (lm['mouth'] - 0.012 - lm['chin'])
        cheek = lm['mouth'] + 0.010 + smooth(ax_, 0.028, 0.066) * 0.030                       # cheek line climbs to the sideburn
        d = smooth(cheek - Y, -0.010, 0.014) * smooth(Y - jawy, -0.007, 0.008)
        burn = smooth(ax_, 0.056, 0.064) * smooth(-(Zw - lm['face_z']), 0.070, 0.088) * smooth(lm['eye'] + 0.004 - Y, 0, 0.012) * smooth(Y - jawy, -0.02, 0.0)
        mous = smooth(0.036 - ax_ - np.clip(Y - lm['mouth'] - 0.006, 0, 1) * 0.7, 0, 0.012) * smooth(Y - lm['mouth'], -0.012, 0.004) * smooth(lm['mouth'] + 0.023 - Y, 0, 0.009)
        chin_ = smooth(0.024 - ax_, 0, 0.012) * smooth(lm['mouth'] - 0.012 - Y, 0, 0.006) * smooth(Y - lm['chin'], -0.004, 0.008)
        soul = 1 - 0.55 * np.exp(-((ax_ - 0.017) / 0.006) ** 2 - ((Y - lm['mouth'] + 0.017) / 0.006) ** 2)
        d = np.maximum(np.maximum(d * 0.72, burn * 0.8), np.maximum(mous * 0.92, chin_ * 0.95)) * soul
        d = d * (1 - np.clip(a_ / max(ch.get('lip_a', .35), 1e-6), 0, 1)) * (Zw > -0.035) * sk
        hr = vnoise(np.stack([X * 430 + Y * 60, Y * 190, Zw * 430], -1), 11)
        g = np.clip(d * (0.62 + 0.6 * hr) - 0.06, 0, 0.86) * ch.get('beard_a', 0.85); m = g > 0.02
        img[m] = img[m] * (1 - g[m][:, None]) + hexs(ch['beard']) * (0.55 + 0.8 * lam[m][:, None]) * g[m][:, None]
    # --- mouth: corners projected from the mesh; closed = a soft dark line, open = teeth, dark, tongue
    if 'mouth_pts_posed' in ch and (NRM @ V)[face].size:
        (lx0, ly0), (rx0, ry0), (mx, my) = [ch['proj'](q_) for q_ in ch['mouth_pts_posed']]
        if lx0 > rx0: lx0, ly0, rx0, ry0 = rx0, ry0, lx0, ly0
        hw = max((rx0 - lx0) / 2, 0.6); xc = (lx0 + rx0) / 2; j = ch.get('jaw_open', 0)
        h = min(j / 0.1 * hw * 0.80, hw * 0.95)
        for x in range(int(np.floor(lx0 + 0.3)), int(np.ceil(rx0 - 0.3)) + 1):
            u_ = (x + 0.5 - xc) / hw
            if abs(u_) >= 1 or not 0 <= x < W: continue
            yl = ly0 + (ry0 - ly0) * (x + 0.5 - lx0) / max(rx0 - lx0, 1e-6) + (my - (ly0 + ry0) / 2) * (1 - u_ * u_)
            dd_ = h * math.sqrt(1 - u_ * u_) if j > 0.015 else 0
            y0 = int(round(yl))
            if dd_ < 0.6:
                if 0 <= y0 < H and face[y0, x]: img[y0, x] = img[y0, x] * 0.45 + hexs('#3a1416') * 0.3
                continue
            y1 = int(round(yl + dd_)); teeth = max(1, round(dd_ * 0.34))
            for y in range(y0, max(y1, y0 + 1)):
                if 0 <= y < H and face[y, x]:
                    if dd_ >= 1.6 and y - y0 < teeth and abs(u_) < 0.78: c_ = hexs('#f6dcbc') * (0.95 - 0.35 * abs(u_)) * min(1, 0.45 + lam[y, x])
                    elif dd_ > 4 and y >= y1 - max(1, dd_ * 0.3) and abs(u_) < 0.6: c_ = hexs('#7c3436')
                    else: c_ = hexs('#260c10')
                    img[y, x] = c_
    # --- colour of the light: warm where the lamp hits, cool where it does not, cool rim, warm bounce
    warm = (key * hit)[..., None]
    img = img * (np.array([0.90, 0.94, 1.10]) * (1 - warm) + np.array([1.05, 0.99, 0.90]) * warm)
    img = np.clip(img + rim[..., None] * hexs(ch.get('rimc', '#6f9cf0')) * 0.42 * (out & ~two)[..., None], 0, 255)
    # --- outline: dark line on the silhouette + where depth jumps (jaw over neck, hair over forehead)
    a = out; edge = np.zeros_like(a); zj = np.zeros_like(a)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        sh_ = np.roll(np.roll(a, dy, 0), dx, 1); edge |= sh_ & ~a
        zs = np.roll(np.roll(zz, dy, 0), dx, 1); zj |= (zs - zz < -0.035) & a
    img[edge] = hexs('#0d0a10')
    img[zj & ~edge] = img[zj & ~edge] * 0.55
    return img, a | edge

CHARS = dict(
    youssef=dict(file='youssef.glb', skin='skin_tan', cloth='shirt', waist_drop=0.78, iris='#5a3820', yaw=0.32, beard='#1d110e', beard_a=0.72,
                 brow='#1c1210', lips='#8a4a40', lip_a=0.40, smile0=0.15,
                 browp=dict(x0=0.0135, x1=0.060, y0=0.0125, ym=0.0180, y1=0.0110, t=0.0056, a=0.92)),
    mariam=dict(file='mariam.glb', skin='skin_fair', cloth='knit', iris='#4a2c18', yaw=-0.32, female=True, flush=0.17,
                lips='#b8525c', lip_a=0.62, blush='#e0685f', brow='#4a2f26', smile0=0.45,
                browp=dict(x0=0.0165, x1=0.058, y0=0.0200, ym=0.0242, y1=0.0155, t=0.0036, a=0.88)),
)

def vnormals(P, I):
    """smooth normals; vertices that share a position share a normal (the .glb splits them along UV seams)"""
    _, inv = np.unique(np.round(P / 1e-5).astype(np.int64), axis=0, return_inverse=True); inv = inv.reshape(-1); T = inv[I]
    fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); n = inv.max() + 1
    N = np.stack([sum(np.bincount(T[:, j], fn[:, c], n) for j in range(3)) for c in range(3)], 1)
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-15
    return N[inv]

def _bump(P, c, s, d):
    """gaussian push: every vertex near c moves by d"""
    return np.exp(-(((P - np.asarray(c)) / s) ** 2).sum(1))[:, None] * np.asarray(d, float)

def face_shape(P, lm, female):
    """small sculpting pass on the MakeHuman face (rest pose)"""
    P = P.copy()
    if female:      # softer: flatter brow ridge, slimmer jaw, smaller nose, rounder cheeks
        for sd in (-1, 1):
            P += _bump(P, (sd * 0.022, lm['eye'] + 0.018, lm['face_z'] - 0.022), (0.016, 0.009, 0.03), (0, 0.0030, -0.0035))
            P += _bump(P, (sd * 0.045, lm['mouth'] + 0.030, lm['face_z'] - 0.045), (0.016, 0.018, 0.03), (0, 0, 0.0025))
            P += _bump(P, (sd * 0.055, lm['mouth'] - 0.018, lm['face_z'] - 0.075), (0.022, 0.028, 0.05), (-sd * 0.0060, 0.0015, 0))
            P += _bump(P, (sd * 0.013, lm['mouth'] + 0.036, lm['face_z'] - 0.012), (0.009, 0.012, 0.02), (-sd * 0.0022, 0, -0.001))
        P += _bump(P, (0, lm['mouth'] + 0.038, lm['face_z']), (0.012, 0.012, 0.014), (0, 0.0015, -0.0030))
        P += _bump(P, (0, lm['mouth'] - 0.006, lm['face_z'] - 0.014), (0.016, 0.007, 0.012), (0, 0, 0.0022))     # fuller lower lip
    else:
        for sd in (-1, 1): P += _bump(P, (sd * 0.022, lm['eye'] + 0.016, lm['face_z'] - 0.022), (0.014, 0.008, 0.03), (0, 0.0018, -0.001))
    return P

def smile_push(P, lm):
    """displacement of a full smile: mouth corners up and out, cheeks lift, lower lids push up"""
    D = np.zeros_like(P)
    for sd in (-1, 1):
        D += _bump(P, (sd * 0.024, lm['mouth'], lm['face_z'] - 0.026), (0.011, 0.010, 0.022), (sd * 0.0045, 0.0062, -0.0030))
        D += _bump(P, (sd * 0.040, lm['mouth'] + 0.032, lm['face_z'] - 0.040), (0.015, 0.014, 0.03), (sd * 0.0015, 0.0030, 0.0040))
        D += _bump(P, (sd * 0.032, lm['eye'] - 0.013, lm['face_z'] - 0.035), (0.014, 0.0055, 0.03), (0, 0.0020, 0.0008))
    D += _bump(P, (0, lm['mouth'] + 0.004, lm['face_z'] - 0.012), (0.012, 0.010, 0.02), (0, -0.0006, -0.0016))
    return D * (P[:, 2] > 0.03)[:, None]

ARMS_DOWN = {'Left': dict(wrist=(0.27, 0.95, 0.06), pole=(0.3, 0, -1), fingers=(0.02, -1, 0.10), palm=(-1, 0, 0.15), curl=0.32),
             'Right': dict(wrist=(-0.27, 0.95, 0.06), pole=(-0.3, 0, -1), fingers=(-0.02, -1, 0.10), palm=(1, 0, 0.15), curl=0.32)}

def prepare(key):
    """load a character once: landmarks, scarf tailoring, sculpting, skeleton. Reuse the result for every frame."""
    ch = dict(CHARS[key]) if isinstance(key, str) else dict(key)
    path = ch['file'] if os.path.exists(ch['file']) else os.path.join(MODELS, ch['file'])
    allparts = load_glb(path); skin = pixrig.load_skin(path)
    if skin and 'LeftHandMiddle1' not in skin[0]: skin = None          # only Mixamo-named skeletons are posed
    ch.setdefault('brow', '#241614'); ch.setdefault('lips', '#8a4a40'); ch.setdefault('browp', CHARS['youssef']['browp'])
    eye = [p[1] for p in allparts if 'high-poly' in p[0]][0]
    teeth = [p[1] for p in allparts if 'teeth' in p[0]][0]
    body = [p[1] for p in allparts if p[0] == 'body'][0]
    mouth = teeth[:, 1].mean() - 0.003                       # lip line (measured on the midline profile)
    lm = dict(eye=eye[:, 1].mean(), mouth=mouth, chin=mouth - 0.058, neck=mouth - 0.09,
              face_z=body[(body[:, 1] > mouth - 0.1) & (body[:, 1] < mouth + 0.15) & (np.abs(body[:, 0]) < 0.1), 2].max())
    ch['lm'] = lm
    if ch.get('waist_drop'): ch['waist'] = body[:, 1].max() - ch['waist_drop']
    mz = body[(np.abs(body[:, 0]) < 0.006) & (np.abs(body[:, 1] - mouth) < 0.006), 2].max()
    ch['mouth_pts'] = [np.array([-0.0225, mouth + 0.002, mz - 0.016]), np.array([0.0225, mouth + 0.002, mz - 0.016]),
                       np.array([0.0, mouth + 0.001, mz])]
    ch['eye_fronts'] = []
    for sd in (-1, 1):
        ee = eye[eye[:, 0] * sd > 0]; c = ee.mean(0); c[2] = ee[:, 2].max(); ch['eye_fronts'].append((sd, c))
    rig = pixrig.Arms(skin[0], skin[1]) if skin else None; ch['rig'] = rig
    has_hijab = any(kind(q[0]) == 'hijab' for q in allparts)
    names = np.array(skin[0]) if skin else None
    parts = []; skins = []; smiles = []; posed0 = []
    sol0 = rig.solve(ARMS_DOWN) if rig else None
    for name, P, N, I in allparts:
        k = kind(name)
        if not k or k in ('hijab', 'brow'): continue        # scarf: tailored in code; brows: painted in code
        J, Wt = skin[2].get(name, (None, None)) if skin else (None, None)
        sm = None
        if k == 'skin':
            P2 = face_shape(P, lm, ch.get('female')); N = N + vnormals(P2, I) - vnormals(P, I); P = P2
            sm = smile_push(P, lm); sm = (sm, vnormals(P + sm, I) - vnormals(P, I))
            c = P[I].mean(1)
            if has_hijab:                                    # skull, ears and neck under the scarf are never seen
                I = I[~((c[:, 1] > lm['neck'] - 0.17) & ~in_face_opening(c, lm, margin=0.017))]
            if J is not None:                                # nor is anything under the clothes
                dom = names[J[np.arange(len(J)), Wt.argmax(1)]]
                hide = ('Arm', 'Hips', 'UpLeg', 'Leg', 'Spine', 'Spine1') + (('Shoulder', 'Spine2') if has_hijab else ())
                low = (Wt.max(1) > 0.6) & np.array([d.replace('Left', '').replace('Right', '') in hide for d in dom])
                fore = np.array(['ForeArm' in d for d in dom]) & (Wt.max(1) > 0.75)
                I = I[~(low | fore)[I].all(1)]
        if k == 'cloth':
            P = P + N * 0.0025                               # keep the cloth clear of the skin
            if has_hijab:                                    # and drop what the scarf covers
                Q0 = rig.apply(P, N, J, Wt, sol0)[0] if rig and J is not None else P
                I = I[~((Q0[I][:, :, 1].min(1) > hijab_hem(Q0[I].mean(1), lm) + 0.012) & (np.abs(Q0[I][:, :, 0]).max(1) < 0.205))]
        parts.append((name, P, N, I)); skins.append((J, Wt)); smiles.append(sm)
        posed0.append((name, rig.apply(P, N, J, Wt, sol0)[0] if rig and J is not None else P, N, I))
    if has_hijab:
        src = [q for q in posed0 if kind(q[0]) in ('skin', 'cloth')]
        full = [q for q in allparts if q[0] == 'body'][0]    # the whole head, before culling
        J, Wt = skin[2]['body'] if skin else (None, None)
        src.append(('body', rig.apply(full[1], full[2], J, Wt, sol0)[0] if rig else full[1], None, None))
        parts.insert(0, build_hijab(src, lm)); skins.insert(0, (None, None)); smiles.insert(0, None)
    top_ = [p[1][:, 1].min() for p in parts if kind(p[0]) == 'cloth']
    if top_: parts = [(n, P, N, I[P[I][:, :, 1].max(1) < min(top_) + 0.05]) if kind(n) == 'skirt' else (n, P, N, I) for n, P, N, I in parts]
    ch['parts'] = parts; ch['skins'] = skins; ch['smiles'] = smiles
    ch['sels'] = [rig.arm_mask(J, Wt) if rig and J is not None else None for J, Wt in skins]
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
    if metric: return q + 6 * smooth(lm['face_z'] - 0.066 - c[:, 2], 0, 0.03)       # closes smoothly behind the cheeks
    return (q < 1) & (c[:, 2] > lm['face_z'] - 0.075)

def hijab_hem(c, lm):
    """height of the scarf's lower edge around the body: a soft drape, lowest on the chest, up over the shoulders"""
    th = np.arctan2(c[:, 0], c[:, 2] + 0.01); f = np.cos(th)
    return lm['neck'] - 0.118 - 0.052 * np.clip(f, 0, 1) ** 1.5 - 0.05 * np.clip(-f, 0, 1) ** 1.5 \
        + 0.055 * smooth(np.abs(c[:, 0]), 0.09, 0.21) + 0.007 * np.sin(th * 3 + 0.8) + 0.004 * np.sin(th * 6.5)

def clip_tris(P, N, I, F):
    """cut a mesh along the curve F=0 (keeps F>0): clean edges instead of a staircase of grid cells"""
    pos = F[I] > 0; c = pos.sum(1); keep = [I[c == 3]]; P, N = list(P), list(N); extra = []
    def mid(a, b):
        t = F[a] / (F[a] - F[b]); P.append(P[a] + (P[b] - P[a]) * t); n = N[a] + (N[b] - N[a]) * t
        N.append(n / (np.linalg.norm(n) + 1e-12)); return len(P) - 1
    for t, p in zip(I[(c == 1) | (c == 2)], pos[(c == 1) | (c == 2)]):
        k = int(np.nonzero(p)[0][0]) if p.sum() == 1 else int(np.nonzero(~p)[0][0])
        a, b, d = t[k], t[(k + 1) % 3], t[(k + 2) % 3]
        if p.sum() == 1: extra.append([a, mid(a, b), mid(a, d)])
        else: m1, m2 = mid(b, a), mid(d, a); extra += [[m1, b, d], [m1, d, m2]]
    return np.array(P), np.array(N), np.concatenate(keep + [np.array(extra, int).reshape(-1, 3)])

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

def build_hijab(src, lm, nt=150, nphi=300):
    """a scarf tailored around this head and these shoulders, built in code.
    The model's skin + top surface is sampled radially from a point inside the head (a spherical height map),
    holes are filled, the map is smoothed like fabric, pushed out by the cloth thickness, then the face oval
    and everything under the hem are cut away. No holes, no ears or collar seams showing through."""
    C = np.array([0.0, lm['eye'] - 0.025, -0.012])
    pts = np.concatenate([P for _, P, _, _ in src])
    pts = pts[(pts[:, 1] > hijab_hem(pts, lm) - 0.03) & (np.abs(pts[:, 0]) < 0.3)]
    v = pts - C; r = np.linalg.norm(v, axis=1)
    th = np.arccos(np.clip(v[:, 1] / r, -1, 1)); ph = np.arctan2(v[:, 0], v[:, 2])
    TH_MAX = 2.92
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
    thc = (np.arange(nt) + 0.5) / nt * TH_MAX; phc = (np.arange(nphi) + 0.5) / nphi * 2 * np.pi - np.pi
    T, PH = np.meshgrid(thc, phc, indexing='ij')
    D = np.stack([np.sin(T) * np.sin(PH), np.cos(T), np.sin(T) * np.cos(PH)], -1)
    Rs = np.maximum(R_, _blur_wrap(R_, 2))               # never cut into the body, smooth outward bumps
    Rs = _blur_wrap(Rs, 3)
    yb = C[1] + np.cos((np.arange(nt)[:, None] + 0.5) / nt * TH_MAX) * Rs       # jaw, ear and neck creases must not print through
    kj = smooth(yb, lm['neck'] - 0.06, lm['neck']) * smooth(-yb, -lm['eye'] + 0.0, -lm['eye'] + 0.03)
    Rs = Rs + (np.maximum(_blur_wrap(Rs, 14), Rs - 0.004) - Rs) * kj
    Pr = C + D * Rs[..., None]; qr = in_face_opening(Pr.reshape(-1, 3), lm, metric=True).reshape(nt, nphi)
    dome = R_                                            # skull: envelope of the raw points, then ironed flat (no mesh rows showing)
    for _ in range(3): dome = np.maximum.reduce([dome, np.roll(dome, 1, 1), np.roll(dome, -1, 1), np.vstack([dome[:1], dome[:-1]]), np.vstack([dome[1:], dome[-1:]])])
    kd = smooth(yb, lm['mouth'] - 0.02, lm['mouth'] + 0.03) * smooth(0.05 - Pr[..., 2], 0, 0.06); Rs = Rs + (_blur_wrap(dome, 14) - Rs) * kd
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
    # near the shoulders and chest the scarf always lies on top of the clothes (max filter of the raw surface + thickness)
    Rm = R_.copy()
    for _ in range(3): Rm = np.maximum.reduce([Rm, np.roll(Rm, 1, 1), np.roll(Rm, -1, 1), np.vstack([Rm[:1], Rm[:-1]]), np.vstack([Rm[1:], Rm[-1:]])])
    lowk = smooth(lm['neck'] - 0.02 - Q[..., 1], 0, 0.05)
    Q = Q + D * (np.maximum(_blur_wrap(Rm, 4) + 0.006 - np.linalg.norm(Q - C, axis=-1), 0) * lowk)[..., None]
    # folds: layers wrapped around the face, a cowl of U-shaped drapes under the chin, long folds over the shoulders
    fc = unit_(np.array([0, -0.10, 1.0])); al = np.arccos(np.clip(D @ fc, -1, 1))
    X, Y, Zc = Q[..., 0], Q[..., 1], Q[..., 2]
    ridge = lambda a, p=1.7: (0.5 + 0.5 * np.sin(a)) ** p
    warp = 0.9 * np.sin(PH * 2 + 1) + 0.6 * np.sin(T * 5 + PH * 3)
    hd = smooth(Y, lm['chin'] - 0.02, lm['chin'] + 0.04)
    side = smooth(np.abs(PH), 0.35, 0.9)
    f_head = 0.0055 * ridge(al * 21 + warp) * side * smooth(-al, -2.3, -1.2) + 0.0030 * ridge(al * 33 + warp * 1.7 + 2) * side * smooth(-al, -2.2, -1.5)
    f_head += 0.0035 * ridge(np.abs(np.pi - np.abs(PH)) * 11 + Y * 30 + 0.7 * np.sin(Y * 45), 1.3) * smooth(al, 1.7, 2.3) * smooth(lm['eye'] + 0.07 - Y, 0, 0.07)
    front = smooth(Zc, -0.01, 0.04) * smooth(-np.abs(X), -0.15, -0.09)
    u = Y - 6.0 * (X - 0.012) ** 2 + 0.10 * X
    f_cowl = 0.0095 * ridge(u * 2 * np.pi / 0.034 + 0.8 * np.sin(X * 40 + 1), 1.4) + 0.0035 * ridge(u * 2 * np.pi / 0.019 + X * 30)
    ph2 = np.arctan2(X, Zc + 0.03)
    f_sh = 0.0085 * ridge(ph2 * 9 + Y * 14 + warp * 0.8, 1.5) + 0.004 * ridge(ph2 * 17 + Y * 25)
    fall = smooth(lm['chin'] + 0.01 - Y, 0, 0.05)
    fold = f_head * hd + (f_cowl * front + f_sh * (1 - front)) * fall
    fold = _blur_wrap(fold, 1) * smooth(qf, 1.02, 2.2)
    Q = Q + D * fold[..., None]
    # cut along the face oval and the hem, on the exact curve
    F = np.minimum((qf - 1) * 0.02, Y - hijab_hem(Q.reshape(-1, 3), lm).reshape(nt, nphi))
    F = np.minimum(F, 0.24 - np.abs(X)).reshape(-1)
    idx = np.arange(nt * nphi).reshape(nt, nphi)
    a_ = idx[:-1]; b_ = np.roll(idx, -1, 1)[:-1]; c_ = idx[1:]; d_ = np.roll(idx, -1, 1)[1:]
    I = np.concatenate([np.stack([a_, c_, b_], -1).reshape(-1, 3), np.stack([b_, c_, d_], -1).reshape(-1, 3)])
    Qf = Q.reshape(-1, 3)
    fn = np.cross(Qf[I[:, 1]] - Qf[I[:, 0]], Qf[I[:, 2]] - Qf[I[:, 0]])
    N = np.stack([sum(np.bincount(I[:, j], fn[:, c], len(Qf)) for j in range(3)) for c in range(3)], 1)
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    N = np.where(((N * D.reshape(-1, 3)).sum(1) < 0)[:, None], -N, N).reshape(nt, nphi, 3)      # every normal points outwards
    kb = smooth(-qf, -2.6, -1.3)[..., None]                               # calm the shading along the face edge
    Nb = np.stack([_blur_wrap(N[..., c], 8) for c in range(3)], -1); N = (N * (1 - kb) + Nb * kb).reshape(-1, 3)
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    Qf, N, I = clip_tris(Qf, N, I, F)
    return ('hijab', Qf, N, I)

def unit_(v): return v / np.linalg.norm(v)

def _rot(v, piv, ay, ax):
    """rotate points v about piv by per-point yaw ay (around Y) then pitch ax (around X)"""
    q = v - piv
    cy, sy = np.cos(ay), np.sin(ay)
    x, z = q[:, 0] * cy + q[:, 2] * sy, -q[:, 0] * sy + q[:, 2] * cy
    cx, sx = np.cos(ax), np.sin(ax)
    y, z = q[:, 1] * cx - z * sx, q[:, 1] * sx + z * cx
    return np.stack([x, y, z], 1) + piv

def pose_points(P, lm, head_yaw=0.0, head_pitch=0.0, jaw=0.0, breath=0.0, normals=False, y0=None, z0=None):
    P = P.copy()
    if y0 is None: y0 = P[:, 1].copy(); z0 = P[:, 2].copy()      # weights come from the vertex position (normals pass it in)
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

def posed(ch, world=None, arms=None, smile=None, **pose):
    """the character's meshes for this moment, in world space: [(name, P, N, I, rest P)]"""
    lm = ch['lm']; rig = ch.get('rig'); smile = ch.get('smile0', 0) if smile is None else smile
    sol = rig.solve({**ARMS_DOWN, **(arms or {})}) if rig else None
    pose3d = dict(pose); pose3d['jaw'] = pose.get('jaw', 0) * 0.45            # the drawn mouth does most of the opening
    out = []
    for (n, P, N, I), (J, Wt), sm, sel in zip(ch['parts'], ch['skins'], ch['smiles'], ch['sels']):
        Q, M = P, N
        if sm is not None and smile: Q = Q + sm[0] * smile; M = M + sm[1] * smile
        if sel is not None: Q, M = rig.apply(Q, M, J, Wt, sol, sel)
        if kind(n) in ('skin', 'hijab', 'hair', 'eye', 'cloth'):
            hp = pose3d
            Q2 = pose_points(Q, lm, **hp); M = pose_points(M, lm, normals=True, y0=Q[:, 1], z0=Q[:, 2], **hp); Q = Q2
        out.append((n, place_(Q, world), place_(M, world, True), I, P))
    return out

def place_(v, world, normals=False):     # world placement: (yaw, x, y, z)
    if world is None: return v
    yw, tx, ty, tz = world; c, s_ = math.cos(yw), math.sin(yw)
    o = np.stack([v[:, 0] * c + v[:, 2] * s_, v[:, 1], -v[:, 0] * s_ + v[:, 2] * c], 1)
    return o if normals else o + np.array([tx, ty, tz])

def frame(ch, W=120, H=150, blink=0.0, world=None, cam=None, target=None, fov=0.29, ret_z=False, parts=None, shadow='self',
          arms=None, smile=None, brow_up=0.0, **pose):
    """render one frame of a prepared character. pose: head_yaw, head_pitch, jaw, breath (radians / 0..1), smile, brow_up,
    arms (see pixrig). Pass `parts` (from posed()) and a Shadow built from everybody to share cast shadows in a scene."""
    lm = ch['lm']; smile = ch.get('smile0', 0) if smile is None else smile
    if parts is None: parts = posed(ch, world, arms, smile, **pose)
    ch = dict(ch); ch['blink'] = blink; ch['jaw_open'] = pose.get('jaw', 0); ch['brow_up'] = brow_up + 0.4 * max(smile - 0.5, 0)
    mp = np.array(ch['mouth_pts']); mp = mp + smile_push(mp, lm) * smile
    nj = {k: v for k, v in pose.items() if k != 'jaw'}
    ch['mouth_pts_posed'] = list(place_(pose_points(mp, lm, **nj), world))
    ch['eye_fronts_posed'] = [(sd, place_(pose_points(c[None], lm, **nj), world)[0]) for sd, c in ch['eye_fronts']]
    cam = ch['cam'] if cam is None else np.asarray(cam, float)
    target = ch['target'] if target is None else np.asarray(target, float)
    Z, NRM, MID, POS, basis = raster(parts, W, H, cam, target, fov=fov)
    f = 1 / math.tan(fov / 2); r_, u_, fw = basis
    def proj(pt):
        rel = pt - cam
        return ((rel @ r_) / (rel @ fw) * f * 0.5 + 0.5 * W / H) * H, (0.5 - (rel @ u_) / (rel @ fw) * f * 0.5) * H
    ch['proj'] = proj; ch['pxang'] = 2 / f / H
    PW = world_pos(Z, basis, cam, fov)
    if isinstance(shadow, str):
        c = ch['target']; Ld = unit_(np.array(ch.get('L', [-0.55, 0.55, 0.62]), float))
        shadow = Shadow(parts, c + Ld * 1.2, c, fov=0.7) if _tri_fill is not None else None
    # shade only the part of the frame the character covers (aligned to the 4x4 dither tile)
    hit = np.isfinite(Z); img = np.zeros((H, W, 3)); a = np.zeros((H, W), bool)
    if hit.any():
        ys, xs = np.nonzero(hit.any(1))[0], np.nonzero(hit.any(0))[0]
        y0, x0 = max(ys[0] // 4 * 4 - 4, 0), max(xs[0] // 4 * 4 - 4, 0); c = np.s_[y0:min(ys[-1] + 5, H), x0:min(xs[-1] + 5, W)]
        ch['proj'] = lambda pt: (proj(pt)[0] - x0, proj(pt)[1] - y0)
        img[c], a[c] = shade(ch, parts, Z[c], NRM[c], MID[c], POS[c], basis, PW[c], shadow)
    if not ret_z: return img, a
    Zo = Z.copy()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):          # outline pixels take the depth of what they outline
        Zo = np.minimum(Zo, np.roll(np.roll(Z, dy, 0), dx, 1))
    return img, a, np.where(a, Zo, np.inf)

def world_pos(Z, basis, cam, fov):
    H, W = Z.shape; r_, u_, fw = basis; k = math.tan(fov / 2) * 2 / H
    yy, xx = np.mgrid[0:H, 0:W]; z = np.where(np.isfinite(Z), Z, 0)[..., None]
    return cam + z * (fw + r_ * ((xx + 0.5 - W / 2) * k)[..., None] - u_ * ((yy + 0.5 - H / 2) * k)[..., None])

def portrait(key, W=120, H=150):
    return frame(prepare(key), W, H)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(description='HD pixel-art portrait from a MakeHuman/MPFB .glb')
    ap.add_argument('out'); ap.add_argument('--glb', action='append', help='model file (repeat for several side by side)')
    ap.add_argument('--skin', default='skin_tan', choices=[k for k in R if k.startswith('skin')])
    ap.add_argument('--cloth', default='denim', choices=['shirt', 'knit', 'denim', 'cream', 'navy', 'mauve'])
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
