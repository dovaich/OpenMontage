"""
pixenv.py - environments for the pixel-portrait method, built in code (boxes, cylinders, spheres), drawn by the
same rasterizer and the same pixel-art rules (hand-picked ramps, banded light, Bayer dither), then depth-composited
with the characters. Includes a ready-made night cafe set (`cafe()`).
"""
import math
import numpy as np
import pixmesh as pm

hexs, ramp = pm.hexs, pm.ramp

# ---------------------------------------------------------------- mesh builders (flat-shaded, own normals)
def box(c, s, name, rot=0.0, cell=0.35):
    """axis-aligned box; big faces are split into cells so the near plane can drop only what is behind the camera"""
    c = np.asarray(c, float); s = np.asarray(s, float) / 2
    P, N, I = [], [], []
    for ax in range(3):
        for sg in (-1, 1):
            n = np.zeros(3); n[ax] = sg
            u, v = [a for a in range(3) if a != ax]
            nu, nv = max(1, int(np.ceil(2 * s[u] / cell))), max(1, int(np.ceil(2 * s[v] / cell)))
            for i in range(nu):
                for j in range(nv):
                    quad_ = []
                    for du, dv in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)):
                        p = np.zeros(3); p[ax] = sg * s[ax]
                        p[u] = -s[u] + 2 * s[u] * du / nu; p[v] = -s[v] + 2 * s[v] * dv / nv
                        quad_.append(p)
                    o = len(P); P += quad_; N += [n] * 4
                    I += [[o, o + 1, o + 2], [o, o + 2, o + 3]] if sg > 0 else [[o, o + 2, o + 1], [o, o + 3, o + 2]]
    P, N = np.array(P), np.array(N)
    if rot:
        cr, sr = math.cos(rot), math.sin(rot)
        R = np.array([[cr, 0, sr], [0, 1, 0], [-sr, 0, cr]]); P = P @ R.T; N = N @ R.T
    return (name, P + c, N, np.array(I))

def cylinder(c, r0, r1, h, name, seg=20, caps=True):
    """vertical (y) cylinder/cone with base centre c, bottom radius r0, top radius r1"""
    c = np.asarray(c, float); P, N, I = [], [], []
    for k in range(seg):
        a0, a1 = 2 * math.pi * k / seg, 2 * math.pi * (k + 1) / seg
        o = len(P)
        for a, r, y in ((a0, r0, 0), (a1, r0, 0), (a1, r1, h), (a0, r1, h)):
            P.append([math.sin(a) * r, y, math.cos(a) * r])
            sl = (r0 - r1) / max(h, 1e-6); n = np.array([math.sin(a), sl, math.cos(a)]); N.append(n / np.linalg.norm(n))
        I += [[o, o + 1, o + 2], [o, o + 2, o + 3]]
        if caps:
            for y, r, sg in ((0, r0, -1), (h, r1, 1)):
                o = len(P); P += [[0, y, 0], [math.sin(a0) * r, y, math.cos(a0) * r], [math.sin(a1) * r, y, math.cos(a1) * r]]
                N += [[0, sg, 0]] * 3; I.append([o, o + 1, o + 2])
    return (name, np.array(P, float) + c, np.array(N, float), np.array(I))

def sphere(c, r, name, seg=14, squash=(1, 1, 1)):
    c = np.asarray(c, float); P, N = [], []
    for i in range(seg + 1):
        th = math.pi * i / seg
        for j in range(seg * 2):
            ph = 2 * math.pi * j / (seg * 2)
            n = np.array([math.sin(th) * math.sin(ph), math.cos(th), math.sin(th) * math.cos(ph)])
            P.append(c + n * r * np.array(squash)); N.append(n)
    I = []
    for i in range(seg):
        for j in range(seg * 2):
            a = i * seg * 2 + j; b = i * seg * 2 + (j + 1) % (seg * 2); cc = a + seg * 2; d = b + seg * 2
            I += [[a, cc, b], [b, cc, d]]
    return (name, np.array(P), np.array(N), np.array(I))

def quad(c, w, h, name, facing=(0, 0, 1)):
    """vertical rectangle facing +z (or -z/±x)"""
    c = np.asarray(c, float); f = np.asarray(facing, float)
    right = np.cross([0, 1, 0], f); right /= np.linalg.norm(right)
    up = np.array([0, 1.0, 0])
    nu, nv = max(1, int(np.ceil(w / 0.35))), max(1, int(np.ceil(h / 0.35)))
    P, I = [], []
    for i in range(nu + 1):
        for j in range(nv + 1):
            P.append(c - right * w / 2 - up * h / 2 + right * w * i / nu + up * h * j / nv)
    for i in range(nu):
        for j in range(nv):
            a = i * (nv + 1) + j; b = (i + 1) * (nv + 1) + j
            I += [[a, b, b + 1], [a, b + 1, a + 1]]
    return (name, np.array(P), np.array([f] * len(P)), np.array(I))

# ---------------------------------------------------------------- materials
ENV_R = dict(
    wood=ramp('#140a08', '#24130d', '#361d13', '#4a2918', '#5e361f', '#744528', '#8a5733', '#a06c42'),
    darkwood=ramp('#0b0607', '#150c0b', '#21130f', '#2e1b14', '#3c241a', '#4c2e20'),
    wall=ramp('#0b1014', '#111a20', '#18242c', '#1f2f38', '#283b45', '#324853', '#3d5662', '#4b6672'),
    brick=ramp('#120a0b', '#1e1112', '#2c1918', '#3b221f', '#4b2c27', '#5c3730', '#6e433a'),
    floor=ramp('#0a0708', '#120d0d', '#1c1514', '#271d1b', '#332623', '#41302b', '#503a33'),
    cup=ramp('#3a3230', '#5d524c', '#837670', '#a99c94', '#c9bdb4', '#e2d8ce', '#f3ebe2'),
    brass=ramp('#1a1208', '#2e200c', '#463112', '#604418', '#7d5a22', '#9c742f', '#bd9244', '#dcb466'),
    leaf=ramp('#060d08', '#0b1a10', '#112817', '#18371e', '#214827', '#2c5a31', '#3a6e3d'),
    pot=ramp('#1a0d0a', '#2e1610', '#462217', '#5e2f1f', '#7a3f2a', '#985236'),
    metal=ramp('#08090b', '#121418', '#1c2026', '#272c34', '#353b45', '#464e5a'),
)
EMISSIVE = {'bulb': '#ffd9a0', 'candle': '#ffb866', 'string': '#ffcf8a'}

def env_kind(name):
    return name.split('.')[0]

def shade_env(parts, Z, NRM, MID, POS, basis, lights, window=None, ambient=0.24, seed=3):
    """pixel-art shading for set pieces: warm point lights (lamps), a cool window fill, banded + dithered"""
    H, W = Z.shape
    img = np.zeros((H, W, 3)); hit = MID >= 0
    names = np.array([env_kind(p[0]) for p in parts] + [''])
    Kn = names[MID]; Kn[~hit] = ''
    yy, xx = np.mgrid[0:H, 0:W]
    tot = np.full((H, W), ambient)
    for (lp, inten, rad) in lights:
        d = np.asarray(lp) - POS; dist = np.linalg.norm(d, axis=-1) + 1e-6
        ndl = np.clip((NRM * d).sum(-1) / dist, 0, 1)
        tot += inten * ndl / (1 + (dist / rad) ** 2)
    zf = np.where(np.isfinite(Z), Z, np.nan); zz = np.nan_to_num(zf, nan=np.nanmax(zf) if np.isfinite(zf).any() else 10)
    ao = np.clip(1 - np.clip(zz - pm.box(zz, 2), 0, None) * 25, 0.6, 1)
    for k, rp in ENV_R.items():
        m = Kn == k
        if not m.any(): continue
        v = np.clip(tot[m] * ao[m], 0, 1.2) / 1.2
        n = len(rp)
        if k in ('wood', 'floor', 'darkwood'):     # planks / grain
            g = np.sin(POS[m][:, 0] * 9 + np.sin(POS[m][:, 1] * 30) * 0.6) * 0.04 + ((np.floor(POS[m][:, 2 if k == 'floor' else 1] * (6 if k == 'floor' else 14)) % 2) * 0.05)
            v = v * (0.92 + g)
        if k == 'brick':
            u = POS[m][:, 0]; vv = POS[m][:, 1]
            row = np.floor(vv / 0.075); off = (row % 2) * 0.11
            mortar = (np.abs(((u + off) / 0.22) % 1 - 0.5) > 0.46) | (np.abs((vv / 0.075) % 1 - 0.5) > 0.42)
            v = np.where(mortar, v * 0.55, v * (0.9 + 0.2 * ((np.sin(row * 12.9 + np.floor((u + off) / 0.22) * 78.2) * 43758.5) % 1)))
        idx = np.clip(np.floor(v * (n - 0.01) + pm.BAYER[yy[m] % 4, xx[m] % 4] * pm.DITHER * 1.15), 0, n - 1).astype(int)
        img[m] = rp[idx]
    m = Kn == 'chalk'                              # chalkboard: dark slate with chalk lines of "text"
    if m.any():
        Pm = POS[m]; line = ((Pm[:, 1] * 22) % 1 < 0.35) & (((Pm[:, 2] * 40 + np.floor(Pm[:, 1] * 22) * 3.1) % 1) < 0.7) & (np.abs(Pm[:, 2] + 0.2) < 0.19)
        img[m] = np.where(line[:, None], hexs('#9aa39c') * 0.8, hexs('#1a2220') * (0.7 + tot[m][:, None] * 0.4))
    m = Kn == 'poster'                             # poster / picture: warm sunset blocks
    if m.any():
        Pm = POS[m]; v_ = (Pm[:, 1] - Pm[:, 1].min()) / max(np.ptp(Pm[:, 1]), 1e-6)
        col = np.where((v_ > 0.55)[:, None], hexs('#c06a3a'), np.where((v_ > 0.3)[:, None], hexs('#7a3550'), hexs('#22263d')))
        img[m] = col * np.clip(0.45 + tot[m][:, None] * 0.6, 0, 1.1)
    for k, col in EMISSIVE.items():
        m = Kn == k
        img[m] = hexs(col)
    if window is not None:
        m = Kn == 'glass'
        if m.any(): img[m] = night_city(POS[m], window, yy[m], xx[m])
    # depth-jump lines (soft outline) so shapes read as drawn
    zj = np.zeros((H, W), bool)
    for dy, dx in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        zs = np.roll(np.roll(zz, dy, 0), dx, 1); zj |= (zs - zz > 0.12) & hit
    img[zj] = img[zj] * 0.55
    return img, hit

def night_city(P, win, yy, xx):
    """what you see through the cafe window: dusk sky, skyline, lit windows, blurred street lights (bokeh)"""
    u = P[:, 0]; v = P[:, 1]
    rng_u = (u - win['x0']) / (win['x1'] - win['x0']); rng_v = (v - win['y0']) / (win['y1'] - win['y0'])
    sky_top, sky_bot = hexs('#0a0c1e'), hexs('#3a2448')
    col = sky_top * rng_v[:, None] + sky_bot * (1 - rng_v[:, None])
    # skyline: building heights per column of 0.12 m
    bi = np.floor(u / 0.12).astype(int)
    hgt = 0.25 + ((np.sin(bi * 12.9898) * 43758.5453) % 1) * 0.55
    bld = rng_v < hgt
    col = np.where(bld[:, None], hexs('#0e0c16') * (0.9 + 0.2 * ((bi % 3) == 0))[:, None], col)
    # lit windows on the buildings
    wu = np.floor(u / 0.035); wv = np.floor(v / 0.05)
    lit = bld & (((np.sin(wu * 7.13 + wv * 3.71) * 43758.5) % 1) > 0.72) & ((u / 0.035) % 1 < 0.55) & ((v / 0.05) % 1 < 0.5)
    col = np.where(lit[:, None], hexs('#d9a659') * (0.6 + 0.4 * ((np.sin(wu * 3.3 + wv) * 9.1) % 1))[:, None], col)
    # bokeh: big soft circles of street light near the bottom
    for k in range(14):
        cu = win['x0'] + ((np.sin(k * 91.7) * 43758.5) % 1) * (win['x1'] - win['x0'])
        cv = win['y0'] + (0.05 + ((np.sin(k * 17.3) * 9631.1) % 1) * 0.35) * (win['y1'] - win['y0'])
        r = 0.05 + ((k * 0.37) % 1) * 0.06
        d = np.sqrt((u - cu) ** 2 + (v - cv) ** 2)
        c = hexs(['#ffb35c', '#ff7a59', '#7fb7ff', '#ffd27a'][k % 4])
        a = np.clip(1 - d / r, 0, 1) ** 0.6 * 0.55
        a = np.where(a > pm.BAYER[yy % 4, xx % 4] * 0.5 + 0.12, a, 0)
        col = col * (1 - a[:, None]) + c * a[:, None]
    return col

# ---------------------------------------------------------------- the night cafe set
def cafe():
    """returns (parts, lights, window). Table at the origin; characters stand at x=±0.38, z≈0."""
    P = []
    P.append(box((0, -0.01, 0), (6, 0.02, 6), 'floor'))
    # back wall with a large window (wall pieces around the opening), window at z=-1.25
    wz = -1.25; x0, x1, y0, y1 = -1.15, 1.15, 0.95, 2.45
    P += [box((0, 0.475, wz), (6, 0.95, 0.1), 'brick'), box((0, 2.85, wz), (6, 0.8, 0.1), 'wall'),
          box((-2.1, 1.7, wz), (1.9, 1.5, 0.1), 'wall'), box((2.1, 1.7, wz), (1.9, 1.5, 0.1), 'wall')]
    P.append(quad((0, (y0 + y1) / 2, wz + 0.01), x1 - x0, y1 - y0, 'glass'))
    for x in (x0, -0.38, 0.38, x1):                                   # frame + mullions
        P.append(box((x, (y0 + y1) / 2, wz + 0.04), (0.05, y1 - y0, 0.05), 'darkwood'))
    for y in (y0, 1.85, y1):
        P.append(box((0, y, wz + 0.04), (x1 - x0 + 0.05, 0.05, 0.05), 'darkwood'))
    P.append(box((0, y0 - 0.03, wz + 0.12), (x1 - x0 + 0.3, 0.04, 0.2), 'wood'))   # sill counter
    # side walls
    P += [box((-2.6, 1.6, 0), (0.1, 3.2, 4), 'wall'), box((2.6, 1.6, 0), (0.1, 3.2, 4), 'wall')]
    # high round table between the two
    P.append(cylinder((0, 1.02, 0.32), 0.36, 0.36, 0.04, 'wood', seg=28))
    P.append(cylinder((0, 0.05, 0.32), 0.035, 0.035, 0.97, 'metal', seg=10))
    P.append(cylinder((0, 0.0, 0.32), 0.22, 0.2, 0.05, 'metal', seg=20))
    # cups + saucers
    for x, z in ((-0.15, 0.36), (0.16, 0.3)):
        P.append(cylinder((x, 1.06, z), 0.06, 0.06, 0.008, 'cup', seg=16))
        P.append(cylinder((x, 1.068, z), 0.032, 0.04, 0.07, 'cup', seg=16))
    P.append(cylinder((0.0, 1.06, 0.45), 0.025, 0.025, 0.05, 'brass', seg=10))      # candle holder
    P.append(sphere((0.0, 1.13, 0.45), 0.012, 'candle', seg=6, squash=(1, 1.6, 1)))
    # pendant lamp above the table
    P.append(cylinder((0, 2.2, 0.32), 0.005, 0.005, 1.2, 'metal', seg=4, caps=False))
    P.append(cylinder((0, 1.98, 0.32), 0.2, 0.05, 0.2, 'brass', seg=24))
    P.append(sphere((0, 1.98, 0.32), 0.05, 'bulb', seg=8))
    # string lights along the top of the window
    for k in range(17):
        x = x0 + (x1 - x0) * k / 16
        P.append(sphere((x, y1 + 0.08 - 0.06 * math.sin(math.pi * ((k % 4) / 4)), wz + 0.12), 0.018, 'string', seg=5))
    # plants: left on the sill, right on the floor
    P.append(cylinder((-0.85, 0.93, wz + 0.15), 0.07, 0.09, 0.14, 'pot', seg=12))
    for k in range(6):
        P.append(sphere((-0.85 + 0.06 * math.sin(k * 2.1), 1.12 + 0.05 * (k % 3), wz + 0.15 + 0.05 * math.cos(k * 2.1)), 0.075, 'leaf', seg=7))
    P.append(cylinder((1.45, 0.0, -0.6), 0.16, 0.2, 0.42, 'pot', seg=14))
    for k in range(9):
        P.append(sphere((1.45 + 0.13 * math.sin(k * 1.7), 0.6 + 0.12 * (k % 4), -0.6 + 0.13 * math.cos(k * 1.7)), 0.13, 'leaf', seg=7))
    # shelf with jars on the left wall area
    P.append(box((-1.7, 1.7, wz + 0.25), (1.0, 0.04, 0.3), 'wood'))
    for k in range(5):
        P.append(cylinder((-2.1 + k * 0.2, 1.72, wz + 0.25), 0.05, 0.05, 0.12 + 0.04 * (k % 2), 'cup' if k % 2 else 'brass', seg=10))
    # side-wall dressing: chalkboard menu + poster on the right, framed picture + sconce on the left
    P.append(box((2.54, 1.55, -0.2), (0.03, 0.7, 0.55), 'darkwood'))
    P.append(box((2.52, 1.55, -0.2), (0.02, 0.62, 0.47), 'chalk'))
    P.append(box((2.54, 1.6, 0.6), (0.03, 0.55, 0.4), 'darkwood'))
    P.append(box((2.52, 1.6, 0.6), (0.02, 0.48, 0.33), 'poster'))
    P.append(box((-2.54, 1.6, -0.1), (0.03, 0.5, 0.65), 'darkwood'))
    P.append(box((-2.52, 1.6, -0.1), (0.02, 0.43, 0.58), 'poster'))
    P.append(cylinder((-2.5, 1.95, 0.55), 0.05, 0.08, 0.1, 'brass', seg=10))
    P.append(sphere((-2.48, 2.0, 0.55), 0.035, 'bulb', seg=6))
    lights = [((0, 1.93, 0.32), 1.6, 0.9),          # pendant (warm)
              ((-2.4, 2.0, 0.55), 0.5, 0.6),        # wall sconce
              ((2.0, 2.3, 0.2), 0.25, 1.0),         # soft fill on the right wall
              ((0.0, 1.14, 0.45), 0.35, 0.25),      # candle
              ((0, 2.5, wz + 0.15), 0.35, 1.2)]     # string lights
    window = dict(z=wz, x0=x0, x1=x1, y0=y0, y1=y1)
    return P, lights, window

def render_env(parts, lights, window, W, H, cam, target, fov):
    Z, NRM, MID, POS, basis = pm.raster(parts, W, H, np.asarray(cam, float), np.asarray(target, float), fov)
    img, hit = shade_env(parts, Z, NRM, MID, POS, basis, lights, window)
    return img, Z

def composite(layers, bg='#05060a'):
    """layers: list of (img, mask, Z). Per pixel the nearest wins."""
    H, W = layers[0][0].shape[:2]
    out = np.zeros((H, W, 3)) + hexs(bg); zb = np.full((H, W), np.inf)
    for img, m, Z in layers:
        win = m & (Z < zb)
        out[win] = img[win]; zb[win] = Z[win]
    return out
