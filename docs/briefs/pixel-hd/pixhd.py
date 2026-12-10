# HD pixel-art characters built from scratch in code: no images, no Blender, no 3D engine, no GPU.
# A character is a set of math shapes (signed distance fields): skull, jaw, nose, brows, lips, ears, neck, shoulders,
# hair / hijab, shirt. Every pixel shoots a ray into those shapes (numpy), gets a 3D normal, is lit with a key/fill/rim light,
# and the light value is snapped to a small colour ramp with ordered dithering -> pixel-art shading. Eyes, brows, lips,
# stubble are then placed on the pixel grid. Because the shapes are 3D, the head can turn, blink and talk.
import math
import numpy as np
from PIL import Image

# ------------------------------------------------------------------ SDF primitives (p: (N,3))
def length(v): return np.sqrt((v * v).sum(-1))
def sd_sphere(p, c, r): return length(p - np.array(c)) - r
def sd_ellipsoid(p, c, r):
    q = (p - np.array(c)) / np.array(r)
    k0 = length(q); k1 = length(q / np.array(r))
    return k0 * (k0 - 1.0) / np.maximum(k1, 1e-6)
def sd_capsule(p, a, b, r):
    a, b = np.array(a), np.array(b); pa, ba = p - a, b - a
    h = np.clip((pa @ ba) / (ba @ ba), 0, 1)
    return length(pa - h[:, None] * ba) - r
def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)

# ------------------------------------------------------------------ colour ramps (pixel-art style: shadows go cool, lights go warm)
def hex2(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)
def ramp(base, n=7, shadow='#2a1c3a', light='#fff2d8', dark_k=0.85, light_k=0.45):
    b, s, l = hex2(base), hex2(shadow), hex2(light); out = []
    for i in range(n):
        t = i / (n - 1)                       # 0 = darkest, 1 = brightest
        if t < 0.55: k = (0.55 - t) / 0.55; c = b * (1 - k * dark_k) + s * k * dark_k
        else: k = (t - 0.55) / 0.45; c = b * (1 - k * light_k) + l * k * light_k
        out.append(c)
    return np.clip(np.array(out), 0, 255)

BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0

# ------------------------------------------------------------------ characters
YOUSSEF = dict(name='Youssef', skin='#b9845c', hair='#1d1716', shirt='#3d5f9e', eye='#3a2418', beard='#4a3326',
               lips='#9a5a4c', hijab=None, female=False, collar='#4d72b5')
MARIAM = dict(name='Mariam', skin='#f0cdb8', hair=None, shirt='#e9dcc3', eye='#3b2416', beard=None,
              lips='#c97b78', hijab='#a66f7b', female=True, collar='#e9dcc3')

def rot_y(p, a):
    c, s = math.cos(a), math.sin(a)
    x, z = p[:, 0] * c + p[:, 2] * s, -p[:, 0] * s + p[:, 2] * c
    return np.stack([x, p[:, 1], z], 1)

def scene(p, ch, yaw=0.0, mouth=0.0):
    """returns dict of component distances at points p (world). Head parts turn with yaw (neck pivot)."""
    fem = ch['female']
    ph = rot_y(p - np.array([0, -0.12, 0]), -yaw) + np.array([0, -0.12, 0])        # head space
    s = 0.94 if fem else 1.0                                                          # smaller, softer head for her
    q = ph / s
    skull = sd_ellipsoid(q, (0, 0.055, -0.012), (0.078, 0.09, 0.088))
    jaw_w = 0.064 if fem else 0.072
    jaw = sd_ellipsoid(q, (0, -0.02, 0.018), (jaw_w, 0.056 if fem else 0.06, 0.068))
    if not fem:   # squarer jaw angle
        for sx in (-1, 1): skull = smin(skull, sd_sphere(q, (sx * 0.05, -0.05, 0.012), 0.022), 0.02)
    chin = sd_sphere(q, (0, -0.072 - mouth * 0.006, 0.05), 0.019 if fem else 0.024)
    head = smin(skull, jaw, 0.035); head = smin(head, chin, 0.03)
    for sx in (-1, 1):
        head = smin(head, sd_sphere(q, (sx * 0.045, 0.002, 0.047), 0.024), 0.02)                       # cheekbones
        head = smin(head, sd_sphere(q, (sx * 0.04, -0.024, 0.048), 0.02 if fem else 0.021), 0.025)    # cheek fullness
        head = smax(head, -sd_sphere(q, (sx * 0.03, 0.022, 0.094), 0.02), 0.012)                      # eye sockets
        head = smin(head, sd_ellipsoid(q, (sx * 0.074, 0.008, -0.004), (0.011, 0.028, 0.019)), 0.006)  # ears
    head = smin(head, sd_capsule(q, (-0.042, 0.043, 0.068 if fem else 0.07), (0.042, 0.043, 0.068 if fem else 0.07), 0.008 if fem else 0.013), 0.018)  # brow ridge
    # nose
    nose = sd_capsule(q, (0, 0.026, 0.08), (0, -0.01, 0.094 if fem else 0.097), 0.0072 if fem else 0.0095)
    nose = smin(nose, sd_sphere(q, (0, -0.014, 0.092 if fem else 0.095), 0.011 if fem else 0.014), 0.01)
    for sx in (-1, 1): nose = smin(nose, sd_sphere(q, (sx * 0.014, -0.02, 0.086), 0.01), 0.008)
    head = smin(head, nose, 0.012)
    # lips + mouth line
    upl = sd_capsule(q, (-0.015, -0.0435, 0.082), (0.015, -0.0435, 0.082), 0.0055)
    lol = sd_capsule(q, (-0.012, -0.0545 - mouth * 0.01, 0.08), (0.012, -0.0545 - mouth * 0.01, 0.08), 0.0075 if fem else 0.0068)
    head = smin(head, smin(upl, lol, 0.004), 0.01)
    head = smax(head, -sd_capsule(q, (-0.016, -0.0485 - mouth * 0.004, 0.096), (0.016, -0.0485 - mouth * 0.004, 0.096), 0.002 + mouth * 0.006), 0.002)
    head *= s
    eyes = np.minimum(sd_sphere(q, (-0.03, 0.022, 0.071), 0.0145), sd_sphere(q, (0.03, 0.022, 0.071), 0.0145)) * s
    # neck + shoulders (body space, no yaw)
    neck = sd_capsule(p, (0, -0.06, -0.016), (0, -0.16, -0.01), 0.046 if fem else 0.051)
    torso = sd_ellipsoid(p, (0, -0.3, -0.01), (0.2 if fem else 0.225, 0.15, 0.11))
    trap = sd_capsule(p, (-0.12, -0.168, -0.025), (0.12, -0.168, -0.025), 0.04 if fem else 0.05)
    body = smin(torso, trap, 0.07)
    for sx in (-1, 1): body = smin(body, sd_sphere(p, (sx * (0.185 if fem else 0.205), -0.215, -0.01), 0.055 if fem else 0.065), 0.05)
    comp = dict(head=head, neck=neck, body=body)
    if ch['hair']:
        hl = 0.086 - 0.075 * np.clip((0.04 - q[:, 2]) / 0.1, 0, 1)                       # hairline: high at the forehead, lower at back
        side = np.abs(q[:, 0]) > 0.06
        hl = np.where(side & (q[:, 2] > -0.03), np.maximum(hl, 0.035), hl)               # above the ears
        hair = sd_ellipsoid(q, (0, 0.055, -0.014), (0.084, 0.091, 0.095))
        hair = smin(hair, sd_ellipsoid(q, (0.01, 0.112, 0.028), (0.066, 0.034, 0.06)), 0.03)   # volume on top
        hair = smin(hair, sd_ellipsoid(q, (0.022, 0.104, 0.062), (0.04, 0.022, 0.03)), 0.02)   # front swoop to the side
        hair = smax(hair, hl - q[:, 1], 0.008) * s
        comp['hair'] = hair
    if ch['hijab']:
        shell = sd_ellipsoid(q, (0, 0.045, -0.014), (0.088, 0.1, 0.098))
        shell = smin(shell, sd_capsule(q, (0, -0.07, -0.03), (0, -0.13, -0.02), 0.072), 0.05)
        shell = smin(shell, sd_ellipsoid(q, (0, -0.135, -0.01), (0.115, 0.06, 0.105)), 0.05)   # fabric gathered under the chin
        face_cut = sd_ellipsoid(q, (0, -0.012, 0.09), (0.063, 0.088, 0.075))
        hj = smax(shell, -face_cut, 0.012) * s
        drape = sd_ellipsoid(p, (0, -0.215, -0.01), (0.25, 0.07, 0.14))
        drape = smin(drape, sd_ellipsoid(p, (0, -0.26, 0.03), (0.16, 0.08, 0.11)), 0.06)
        drape = smax(drape, -(p[:, 1] + 0.32), 0.02)
        hj = smin(hj, drape, 0.05)
        comp['hijab'] = hj
    return comp

def sdf(p, ch, yaw, mouth):
    c = scene(p, ch, yaw, mouth); d = c['head']
    for k, v in c.items():
        if k != 'head': d = np.minimum(d, v)
    return d, c

# ------------------------------------------------------------------ render
PAL = {   # hand-picked ramps, darkest -> brightest (shadows lean cool/red, lights lean warm)
    'skin_tan':  ['#1e0f14', '#3a1c1c', '#572a24', '#74392b', '#8e4c33', '#a6623f', '#ba7850', '#c98d62', '#d7a278', '#e3b892', '#efd0b0'],
    'skin_fair': ['#2e1820', '#4e2a30', '#70403f', '#8f5850', '#ab7062', '#c28877', '#d49e8b', '#e2b39f', '#ecc6b3', '#f5d8c8', '#fdebe0'],
    'hair_black': ['#050407', '#0b090d', '#131016', '#1b171d', '#252026', '#322a30', '#463b40', '#5e5156'],
    'denim':     ['#080d1c', '#101a33', '#18264a', '#213462', '#2b4379', '#36538f', '#4466a6', '#5779b8', '#7192c9', '#93afda'],
    'cream':     ['#2c2228', '#4a3c3c', '#6a5a54', '#8b796c', '#a99582', '#c2ad96', '#d6c3aa', '#e5d5bd', '#f1e6d2', '#fbf6ea'],
    'mauve':     ['#1c0c16', '#331626', '#4b2236', '#623046', '#793f56', '#8f5066', '#a46377', '#b97a8b', '#cd94a2', '#e0b3bd'],
}
YOUSSEF.update(pal_skin='skin_tan', pal_body='denim', pal_hair='hair_black')
MARIAM.update(pal_skin='skin_fair', pal_body='cream', pal_hijab='mauve')

def _hash(i):
    return (np.sin(i[..., 0] * 127.1 + i[..., 1] * 311.7 + i[..., 2] * 74.7) * 43758.5453) % 1.0
def vnoise(p):
    i = np.floor(p); f = p - i; f = f * f * (3 - 2 * f); out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[..., 0] if dx else 1 - f[..., 0]) * (f[..., 1] if dy else 1 - f[..., 1]) * (f[..., 2] if dz else 1 - f[..., 2])
                out = out + w * _hash(i + np.array([dx, dy, dz]))
    return out
def fbm(p, o=3):
    v, a = 0, 0.5
    for _ in range(o): v = v + a * vnoise(p); p = p * 2.03; a *= 0.5
    return v

def bump_height(m, P, Ph, ch):
    """small surface detail as a height field (folds, strands, wrinkles), per material"""
    if m == 'hijab':
        ang = np.arctan2(P[:, 0], P[:, 2])
        low = np.clip((-0.04 - P[:, 1]) / 0.2, 0, 1)
        return (np.sin(ang * 7 + fbm(P * 10) * 3) * 1.0 * low + np.sin(ang * 3 + P[:, 1] * 30) * 0.4 * low) * 0.0035
    if m == 'hair':
        ang = np.arctan2(Ph[:, 0] - 0.03, Ph[:, 2])            # clumps swept back and to one side
        cl = np.abs(np.sin(ang * 11 + Ph[:, 1] * 25 + fbm(Ph * 30, 2) * 2.5))
        return (cl * 0.8 + fbm(Ph * np.array([120, 40, 120]), 2) * 0.3) * 0.006
    if m == 'body':
        return (np.sin(P[:, 0] * 40 + fbm(P * 8) * 4) * 0.5 * np.clip((-0.2 - P[:, 1]) / 0.1, 0, 1) + fbm(P * np.array([10, 6, 10])) * 0.2) * 0.004
    if m in ('head', 'neck'):
        return fbm(P * 220, 2) * 0.0004            # skin pores (tiny)
    return np.zeros(len(P))

def render(ch, W=160, H=200, yaw=0.0, mouth=0.0, blink=0.0, light_yaw=-0.75, cam_z=1.2, fov=0.42, cam_y=-0.07):
    ys, xs = np.mgrid[0:H, 0:W]
    u = (xs + 0.5) / W * 2 - 1; v = 1 - (ys + 0.5) / H * 2
    aspect = W / H
    ro = np.array([0, cam_y, cam_z])
    rd = np.stack([u * math.tan(fov / 2) * aspect, v * math.tan(fov / 2), -np.ones_like(u)], -1).reshape(-1, 3)
    rd /= length(rd)[:, None]
    t = np.full(len(rd), cam_z - 0.4); hit = np.zeros(len(rd), bool); alive = np.ones(len(rd), bool)
    for _ in range(100):
        idx = np.nonzero(alive)[0]
        if len(idx) == 0: break
        p = ro + rd[idx] * t[idx, None]
        d, _ = sdf(p, ch, yaw, mouth)
        t[idx] += d * 0.9
        h = d < 0.0005; hit[idx[h]] = True; alive[idx[h]] = False
        alive[idx[t[idx] > cam_z + 0.6]] = False
    idx = np.nonzero(hit)[0]
    P = ro + rd[idx] * t[idx, None]
    e = 0.0012; N = np.zeros_like(P)
    for i in range(3):
        o = np.zeros(3); o[i] = e
        N[:, i] = sdf(P + o, ch, yaw, mouth)[0] - sdf(P - o, ch, yaw, mouth)[0]
    N /= length(N)[:, None] + 1e-9
    _, comp = sdf(P, ch, yaw, mouth)
    names = list(comp.keys()); stack = np.stack([comp[k] for k in names], 1)
    mat = np.array(names)[np.argmin(stack, 1)]
    Ph = rot_y(P - np.array([0, -0.12, 0]), -yaw) + np.array([0, -0.12, 0])
    # bump: perturb normals with each material's height field
    for m in np.unique(mat):
        sel = mat == m; Ps, Phs = P[sel], Ph[sel]
        h0 = bump_height(m, Ps, Phs, ch); g = np.zeros_like(Ps); eb = 0.0015
        for i in range(3):
            o = np.zeros(3); o[i] = eb
            g[:, i] = (bump_height(m, Ps + o, Phs + o, ch) - h0) / eb
        n = N[sel]; g -= (g * n).sum(1, keepdims=True) * n
        N[sel] = n - g; N[sel] /= length(N[sel])[:, None]
    # lights: warm key from the left-front-top, cool rim from the back-right, faint bounce from below
    L = np.array([math.sin(light_yaw), 0.5, math.cos(light_yaw)]); L /= np.linalg.norm(L)
    R = np.array([0.85, 0.25, -0.45]); R /= np.linalg.norm(R)
    B = np.array([0.0, -1.0, 0.4]); B /= np.linalg.norm(B)
    V = -rd[idx]
    ndl = N @ L
    key = np.clip(ndl * 0.85 + 0.15, 0, 1) ** 1.2                     # slightly wrapped lambert
    # soft shadow from the key light (march a few steps towards the light)
    sh = np.ones(len(P)); tt = np.full(len(P), 0.006)
    for _ in range(18):
        dd, _c = sdf(P + N * 0.002 + L * tt[:, None], ch, yaw, mouth)
        sh = np.minimum(sh, np.clip(10 * dd / tt, 0, 1)); tt += np.clip(dd, 0.003, 0.03)
    ao = np.ones(len(P))
    for k, dist in enumerate((0.006, 0.014, 0.026)):
        dd, _c = sdf(P + N * dist, ch, yaw, mouth); ao -= np.clip(dist - dd, 0, 1) / dist * (0.35 / (k + 1))
    ao = np.clip(ao, 0, 1)
    Hh = L + V; Hh /= length(Hh)[:, None]
    spec_pow = np.where(np.isin(mat, ['head', 'neck']), 28.0, np.where(mat == 'hair', 60.0, 10.0))
    spec_k = np.where(np.isin(mat, ['head', 'neck']), 0.35, np.where(mat == 'hair', 0.45, 0.08))
    spec = np.clip(N @ Hh.T if False else (N * Hh).sum(1), 0, 1) ** spec_pow * spec_k * sh
    rim = np.clip(N @ R, 0, 1) ** 2.5 * (1 - np.clip((N * V).sum(1), 0, 1)) ** 0.5
    bounce = np.clip(N @ B, 0, 1) * 0.12
    val = np.clip(0.06 + key * sh * 0.8 * (0.6 + 0.4 * ao) + bounce * ao + spec, 0, 1.15) * (0.55 + 0.45 * ao)
    img = np.zeros((H * W, 3)); alpha = np.zeros(H * W, bool); alpha[idx] = True
    rimmask = np.zeros(H * W); rimmask[idx] = rim
    bx, by = (idx % W), (idx // W)
    dith = BAYER[by % 4, bx % 4]
    pals = dict(head=PAL[ch['pal_skin']], neck=PAL[ch['pal_skin']], body=PAL[ch['pal_body']])
    if ch['hair']: pals['hair'] = PAL[ch['pal_hair']]
    if ch['hijab']: pals['hijab'] = PAL[ch['pal_hijab']]
    ramps = {}
    for m, hexes in pals.items():
        rp = np.array([hex2(c) for c in hexes]); ramps[m] = rp
        sel = mat == m
        if not sel.any(): continue
        n = len(rp); lv = val[sel] * (n - 1) + (dith[sel] - 0.5) * 0.4
        li = np.clip(np.round(lv), 0, n - 1).astype(int)
        img[idx[sel]] = rp[li]
    out = img.reshape(H, W, 3); al = alpha.reshape(H, W)
    MAT = np.full(H * W, '', object); MAT[idx] = mat; MAT = MAT.reshape(H, W)
    PH = np.zeros((H * W, 3)); PH[idx] = Ph; PH = PH.reshape(H, W, 3)
    PW = np.zeros((H * W, 3)); PW[idx] = P; PW = PW.reshape(H, W, 3)
    VAL = np.zeros(H * W); VAL[idx] = val
    return dict(img=out, alpha=al, mat=MAT, ph=PH, pw=PW, val=VAL.reshape(H, W), idx=idx, W=W, H=H, ramps=ramps, rim=rimmask.reshape(H, W))

def details(r, ch, blink=0.0, yaw=0.0):
    """pixel-level details painted on top of the rendered grid"""
    img, al, mat, ph, pw = r['img'], r['alpha'], r['mat'], r['ph'], r['pw']
    H, W = r['H'], r['W']
    skin = r['ramps']['head']; SK = lambda k: skin[int(np.clip(k, 0, len(skin) - 1))]
    fem = ch['female']; s = 0.94 if fem else 1.0
    q = ph / s
    face = (mat == 'head')
    # shirt: open collar V for him / sweater neck for her
    body = (mat == 'body')
    if not fem:
        vneck = body & (np.abs(pw[..., 0]) < (pw[..., 1] + 0.245) * 0.5) & (pw[..., 1] > -0.245) & (pw[..., 2] > 0.0)
        vv = np.clip(r['val'][vneck] * (len(skin) - 1) * 0.8, 0, len(skin) - 1).astype(int); img[vneck] = skin[vv]
        edge = body & ~vneck & (np.abs(np.abs(pw[..., 0]) - (pw[..., 1] + 0.245) * 0.5) < 0.008) & (pw[..., 1] > -0.25) & (pw[..., 2] > 0)
        collar = body & ~vneck & (pw[..., 1] > -0.215) & (np.abs(pw[..., 0]) - (pw[..., 1] + 0.245) * 0.5 < 0.04) & (np.abs(pw[..., 0]) < 0.11)
        img[collar] = np.clip(img[collar] * 1.18 + 12, 0, 255)
        cedge = body & ~vneck & ~collar & (pw[..., 1] > -0.225) & (np.abs(pw[..., 0]) - (pw[..., 1] + 0.245) * 0.5 < 0.047) & (np.abs(pw[..., 0]) < 0.12)
        img[cedge] = img[cedge] * 0.55
        img[edge] = hex2(ch['collar'])
        for by in (-0.265, -0.305, -0.345):                                      # buttons
            d = (np.abs(pw[..., 0]) < 0.006) & (np.abs(pw[..., 1] - by) < 0.005) & body & ~vneck
            img[d] = hex2('#c8d0dc')
    # eyes: white -> iris -> pupil -> highlight, eyelid line
    for sx in (-1, 1):
        dx, dy = q[..., 0] - sx * 0.03, q[..., 1] - 0.022
        inside = face | (mat == 'eyes')
        eh = (0.0066 if not fem else 0.0074) * (1 - blink)
        eyeopen = (np.abs(dx) < 0.0148 * (1 - 0.4 * (np.abs(dy) / max(eh, 1e-4)) ** 2)) & (dy < eh * (1 - (dx / 0.015) ** 2) + 0.0005) & (dy > -eh * 0.85 * (1 - (dx / 0.015) ** 2)) & (q[..., 2] > 0.06) & inside
        img[eyeopen] = hex2('#e9e2da')
        img[eyeopen & (dy > eh * 0.35)] = hex2('#b9aaa2')                       # lid shadow on the white
        iris = eyeopen & (dx ** 2 + dy ** 2 < 0.0066 ** 2)
        img[iris] = hex2(ch['eye']) * 1.35
        img[iris & (dy > 0.0015)] = hex2(ch['eye']) * 0.75                    # upper iris in lid shadow
        img[iris & (dx ** 2 + dy ** 2 > 0.0054 ** 2)] = hex2(ch['eye']) * 0.6  # limbal ring
        pup = eyeopen & (dx ** 2 + dy ** 2 < 0.0026 ** 2)
        img[pup] = hex2('#0d0a0a')
        hl = eyeopen & (np.abs(dx + 0.003) < 0.0025) & (np.abs(dy - 0.003) < 0.0025)
        img[hl] = hex2('#ffffff')
        lid = (np.abs(dx) < 0.0155) & (np.abs(dy - eh * (1 - (dx / 0.016) ** 2) - 0.0012) < 0.0016) & (q[..., 2] > 0.06) & inside
        crease = (np.abs(dx) < 0.013) & (np.abs(dy - eh * (1 - (dx / 0.016) ** 2) - 0.0068) < 0.0011) & (q[..., 2] > 0.06) & face
        img[crease] = img[crease] * 0.72
        img[lid] = hex2('#1c1210') if not fem else hex2('#140c0c')
        if fem:   # lashes flick at the outer corner
            fl = (np.abs(dx - sx * 0.016) < 0.003) & (np.abs(dy - 0.008) < 0.003) & inside & (q[..., 2] > 0.06)
            img[fl] = hex2('#140c0c')
        # brows
        bcol = hex2(ch['hair'] or '#3a2419') if not fem else hex2('#3a2419')
        bt = 0.004 if fem else 0.0055
        by = 0.043 + (0.003 if fem else 0) - 0.006 * np.clip(np.abs(dx) / 0.02, 0, 1) * (1 if fem else 0.4)
        tap = 1 - 0.65 * np.clip((dx * sx + 0.004) / 0.02, 0, 1)            # thick at the inner end, thin at the tail
        brow = face & (np.abs(dx + sx * 0.002) < 0.019) & (np.abs(q[..., 1] - by) < bt * tap) & (q[..., 2] > 0.055)
        img[brow] = img[brow] * 0.25 + bcol * 0.75
        bh = brow & (((np.arange(W)[None, :] * 2 + np.arange(H)[:, None]) % 3) == 0)
        img[bh] = bcol * 0.6
    # lips colour
    lips = face & (np.abs(q[..., 0]) < 0.018) & (q[..., 1] < -0.039) & (q[..., 1] > -0.063) & (q[..., 2] > 0.078)
    lv = r['img'][lips].mean(-1, keepdims=True) / 255 if lips.any() else 0
    img[lips] = img[lips] * 0.6 + hex2(ch['lips']) * 0.4
    lips = lips & ((q[..., 0] / 0.018) ** 2 + ((q[..., 1] + 0.05) / 0.011) ** 2 < 1)
    mline = face & (np.abs(q[..., 0]) < 0.015 * (1 - (q[..., 0] / 0.02) ** 2 * 0.3)) & (np.abs(q[..., 1] + 0.0488 + (q[..., 0] / 0.015) ** 2 * 0.0015) < 0.0016) & (q[..., 2] > 0.08)
    img[mline] = hex2('#4a2420')
    # stubble beard: jaw, chin, upper lip, sideburns -> darker dithered skin
    if ch['beard']:
        yy, xx = np.mgrid[0:H, 0:W]
        rnd = (np.sin(xx * 12.9898 + yy * 78.233) * 43758.5453) % 1
        bz = face & (q[..., 2] > -0.02) & ~lips & (
            ((q[..., 1] < -0.036) & ~((np.abs(q[..., 0]) < 0.02) & (q[..., 1] > -0.06))) |                      # jaw + chin
            ((np.abs(q[..., 0]) < 0.022) & (q[..., 1] < -0.032) & (q[..., 1] > -0.041)) |                       # moustache
            ((np.abs(q[..., 0]) > 0.052) & (q[..., 1] < 0.03) & (q[..., 2] < 0.05))                              # sideburns
        ) & ~mline
        img[bz & (rnd < 0.75)] = img[bz & (rnd < 0.75)] * 0.55 + hex2(ch['beard']) * 0.45
    # blush for her
    if fem:
        for sx in (-1, 1):
            bl = face & ((q[..., 0] - sx * 0.04) ** 2 + (q[..., 1] + 0.012) ** 2 < 0.012 ** 2) & (q[..., 2] > 0.04)
            img[bl] = img[bl] * 0.8 + hex2('#e58f8f') * 0.2
    # hair strand texture
    if ch['hair']:
        hm = mat == 'hair'
        yy, xx = np.mgrid[0:H, 0:W]
        st = ((xx * 3 + yy * 1) % 7 == 0) & hm
        img[st] = img[st] * 0.7
        hi = ((xx * 2 - yy) % 9 == 0) & hm & (r['val'].mean() > 0)
    # rim light (cool) on the silhouette side
    rim = r['rim'][..., None]
    img[:] = np.clip(img + rim * hex2('#7fc4ff') * 0.55, 0, 255)
    # dark selective outline around the silhouette
    a = al; d = np.zeros_like(a)
    d[1:] |= a[:-1]; d[:-1] |= a[1:]; d[:, 1:] |= a[:, :-1]; d[:, :-1] |= a[:, 1:]
    edge = d & ~a
    img[edge] = hex2('#0e0b12'); r['alpha'] = d
    return r

def to_image(r, bg='#0b0a10', scale=4):
    img = r['img'].copy(); img[~r['alpha']] = hex2(bg)
    im = Image.fromarray(img.astype(np.uint8))
    return im.resize((r['W'] * scale, r['H'] * scale), Image.NEAREST)

if __name__ == '__main__':
    import sys
    out = sys.argv[1] if len(sys.argv) > 1 else 'pixhd_test.png'
    ims = []
    for ch in (MARIAM, YOUSSEF):
        r = details(render(ch, yaw=0.25 if ch is YOUSSEF else -0.25), ch)
        ims.append(to_image(r))
    w = sum(i.width for i in ims); canvas = Image.new('RGB', (w, ims[0].height))
    x = 0
    for i in ims: canvas.paste(i, (x, 0)); x += i.width
    canvas.save(out); print('saved', out)
