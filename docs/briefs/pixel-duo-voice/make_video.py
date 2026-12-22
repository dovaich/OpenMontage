"""
make_video.py - Mariam + Youssef at a night cafe, ~41 s vertical (1080x1920), all pixels drawn by the pixel-portrait
method (characters + set built in code, own rasterizer). Voice: voice.wav (Leda + Achird, recorded by the laptop queue).

usage (repo root): python3 docs/briefs/pixel-duo-voice/make_video.py out.mp4 [--fps 12]
"""
import argparse, math, os, subprocess, sys, tempfile, wave
from multiprocessing import Pool
for _v in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS'): os.environ.setdefault(_v, '1')     # one frame per core, no thread fights
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '../../../.claude/skills/pixel-portrait'))
import pixmesh as pm, pixenv as pe

W, H, SCALE = 270, 480, 4                 # finer pixel grid -> smoother motion
pm.DITHER = 0.16                          # less dither shimmer when things move
A0 = 1.0                                   # audio starts after the scene has assembled a little
VOICE = os.path.join(HERE, 'voice.wav')
# speaker turns in the voice file (from Gemini transcription + energy runs)
TURNS = [('M', 0.02, 4.98), ('Y', 5.70, 12.04), ('M', 12.88, 15.04), ('Y', 16.08, 23.36),
         ('M', 24.32, 25.34), ('Y', 28.76, 31.96), ('M', 32.76, 35.50), ('Y', 35.98, 39.64)]
DUR = A0 + 39.64 + 0.9

# ---------------------------------------------------------------- set + cast
SET, LIGHTS, WIN = pe.cafe()
LAMP = np.array([0, 1.93, 0.32])
KEY = np.array([0, 1.96, 0.62])            # where the light is computed from: the lamp, pulled a little towards the camera
PROPS = [p for p in SET if p[0] in ('cup', 'wood') and abs(p[1][:, 0].mean()) < 0.4 and p[1][:, 2].mean() > 0]
CAST = {}
for key, x, yaw in (('M', -0.32, 1.1), ('Y', 0.32, -1.1)):
    ch = pm.prepare('mariam' if key == 'M' else 'youssef')
    ch['lamp'] = KEY; ch['rimL'] = [-x * 1.5, 0.35, -1.0]; ch['key'] = 0.80; ch['fill'] = 0.22; ch['candle'] = 0.10
    CAST[key] = dict(ch=ch, x=x, yaw=yaw, head_y=ch['target'][1] + 0.04)

# ---------------------------------------------------------------- audio envelope -> jaw
def load_env(fps=48):
    w = wave.open(VOICE); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
    hop = sr // fps; n = len(x) // hop
    rms = np.sqrt((x[:n * hop].reshape(n, hop) ** 2).mean(1))
    return rms, fps
RMS, EFPS = load_env()
def speaking(t):
    ta = t - A0
    for who, a, b in TURNS:
        if a - 0.05 <= ta <= b + 0.1: return who
    return None
def jaw_at(key, t):
    if speaking(t) != key: return 0.0
    i = int((t - A0) * EFPS)
    if i < 0 or i >= len(RMS): return 0.0
    seg = RMS[max(i - 3, 0):i + 4]; w = np.average(seg, weights=np.hanning(len(seg) + 2)[1:-1])
    return float(np.clip((w - 0.012) / 0.11, 0, 1) ** 0.7 * 0.11)

# ---------------------------------------------------------------- performance
def sm(x): x = np.clip(x, 0, 1); return float(x * x * (3 - 2 * x))
def bump(t, a, b, r=0.4): return sm((t - a) / r) * (1 - sm((t - b) / r))
def noise(t, seed, f=0.35):
    return sum(math.sin(t * f * k * 2 * math.pi + seed * (k + 1.7)) / k for k in (1, 2.3, 3.7)) / 1.8
BLINKS = {'M': [2.6, 6.3, 9.1, 13.9, 17.2, 20.8, 24.0, 27.9, 31.2, 36.1, 39.4],
          'Y': [3.4, 7.8, 11.0, 15.2, 19.6, 22.4, 26.6, 30.4, 34.3, 38.0]}
def blink_at(key, t):
    for s in BLINKS[key]:
        d = t - s
        if 0 <= d < 0.09: return 0.5
        if 0.09 <= d < 0.17: return 1.0
        if 0.17 <= d < 0.25: return 0.5
    return 0.0

def pose(key, t):
    ta = t - A0
    sp = speaking(t)
    look = 0.43 if key == 'M' else -0.43                     # head turned to the other person
    hy = look + 0.035 * noise(t, 1 if key == 'M' else 5, 0.21)
    hp = 0.02 * noise(t, 3 if key == 'M' else 8, 0.27)
    if sp == key:                                              # talking: small emphasis nods with the voice
        # (follows the loudness of the phrase, not every syllable)
        loud = np.mean([jaw_at(key, t + d) for d in np.linspace(-0.45, 0.45, 13)]) / 0.11
        hp += 0.06 * loud * (0.5 + 0.5 * math.sin(t * 4.1))
    if key == 'Y':
        hp += 0.13 * bump(ta, 15.9, 17.4)                      # "طب..." looks down, thinking
        hp += 0.11 * bump(ta, 25.4, 28.5, 0.6)                 # the long pause before the question
        hy += 0.05 * bump(ta, 25.4, 28.5, 0.6)
        hp -= 0.03 * bump(ta, 36.0, 39.6, 0.8)                 # relieved, chin up a little
    else:
        hp -= 0.05 * bump(ta, 24.3, 25.5); hy -= 0.06 * bump(ta, 24.3, 25.5)   # "على إيه؟" head tilt
        hp -= 0.09 * bump(ta, 32.7, 33.5, 0.25)                # laugh: head back
        hp += 0.10 * bump(ta, 35.4, 38.5, 0.6)                 # shy smile, looks down
        hy += 0.07 * bump(ta, 35.4, 38.5, 0.6)
    br = 0.5 + 0.5 * math.sin(t * 2 * math.pi / 3.8 + (0 if key == 'M' else 1.9))
    if key == 'M':
        smile = 0.35 + 0.15 * bump(ta, 12.9, 15.2) + 0.65 * bump(ta, 32.5, 40.5, 0.5); brow = 0.9 * bump(ta, 24.2, 26.5, 0.25) + 0.3 * bump(ta, 0, 5)
    else:
        smile = 0.12 + 0.25 * bump(ta, 5.7, 12) + 0.85 * bump(ta, 33.4, 41, 0.6); brow = 0.5 * bump(ta, 8, 11.5) + 0.8 * bump(ta, 28.6, 32.2, 0.4)
    return dict(head_yaw=hy, head_pitch=hp, breath=br, jaw=jaw_at(key, t), blink=blink_at(key, t), smile=smile, brow_up=brow, arms=arms(key, t))

def talk(key, t):
    """0..1: how much this person's free hand is up, explaining"""
    ta = t - A0; return sum(bump(ta, a + 0.35, b - 0.5, 0.55) for w, a, b in TURNS if w == key and b - a > 2.5)

def arms(key, t):
    """near hand holds the cup, far hand rests on the table and lifts to explain while talking.
    Character space: +x is the character's left; Mariam's right and Youssef's left are the camera side."""
    s = -1 if key == 'M' else 1; near, far = ('Right', 'Left') if key == 'M' else ('Left', 'Right')
    g = talk(key, t); w = 0.018 * noise(t, 21 if key == 'M' else 27, 0.55); w2 = 0.02 * noise(t, 31 if key == 'M' else 37, 0.7)
    br = 0.002 * math.sin(t * 1.6)
    n = dict(wrist=(s * 0.265, 1.105 + br, 0.20), pole=(s * 0.8, -0.6, -0.7), fingers=(-s * 0.35, -0.10, 1), palm=(-s, -0.10, -0.35), curl=0.62)
    rest = np.array([-s * 0.21, 1.085, 0.155]); up_ = np.array([-s * 0.17 + w, 1.20 + w2, 0.27])
    f0, f1 = np.array([s * 0.95, -0.12, 0.45]), np.array([s * 0.25, 0.55, 0.8]); p0, p1 = np.array([0, -1, 0.0]), np.array([s * 0.7, 0.45, -0.3])
    f = dict(wrist=rest + (up_ - rest) * g, pole=(-s * 0.8, -0.7, -0.6), fingers=f0 + (f1 - f0) * g, palm=p0 + (p1 - p0) * g, curl=0.22 + 0.22 * g)
    return {near: n, far: f}

# ---------------------------------------------------------------- shots
def lerp(a, b, k): return tuple(np.asarray(a) + (np.asarray(b) - np.asarray(a)) * k)
def ots(on, tight=0.0):
    """over-the-shoulder on `on` from behind the other character"""
    c = CAST[on]; sx = -np.sign(c['x'])
    cam = (sx * 0.82, c['head_y'] + 0.05, 0.4)
    tg = (c['x'], c['head_y'] - 0.09 + tight * 0.07, 0.0)
    return cam, tg, 0.78 - tight * 0.3
WIDE = ((0, 1.5, 2.6), (0, 1.38, 0), 0.62)
WIDE_IN = ((0, 1.52, 2.25), (0, 1.42, 0), 0.6)
SHOTS = [  # (start, end, camera at start, camera at end)
    (0.0, A0 + 5.3, WIDE, WIDE_IN),
    (A0 + 5.3, A0 + 12.5, ots('Y'), ots('Y', 0.15)),
    (A0 + 12.5, A0 + 15.6, ots('M'), ots('M', 0.1)),
    (A0 + 15.6, A0 + 23.8, ots('Y', 0.05), ots('Y', 0.35)),
    (A0 + 23.8, A0 + 26.0, ots('M', 0.3), ots('M', 0.35)),
    (A0 + 26.0, A0 + 28.4, WIDE_IN, ((0, 1.53, 2.05), (0, 1.45, 0), 0.58)),
    (A0 + 28.4, A0 + 32.4, ots('Y', 0.6), ots('Y', 0.75)),
    (A0 + 32.4, A0 + 35.7, ots('M', 0.6), ots('M', 0.7)),
    (A0 + 35.7, DUR + 0.1, ((0, 1.53, 2.05), (0, 1.45, 0), 0.58), ((0, 1.5, 2.8), (0, 1.38, 0), 0.62)),
]
def camera(t):
    for a, b, c0, c1 in SHOTS:
        if a <= t < b:
            k = sm((t - a) / (b - a)) * 0.6 + (t - a) / (b - a) * 0.4
            return lerp(c0[0], c1[0], k), lerp(c0[1], c1[1], k), c0[2] + (c1[2] - c0[2]) * k
    c = SHOTS[-1][3]; return c

# ---------------------------------------------------------------- frame
def compose(t):
    cam, tg, fov = camera(t); people = []
    for key, c in CAST.items():
        p = pose(key, t); bl = p.pop('blink'); br = p.pop('brow_up')
        world = (c['yaw'] + 0.012 * noise(t, 11 if key == 'M' else 13, 0.15), c['x'], 0, 0.0)
        people.append((c['ch'], world, p, bl, br, pm.posed(c['ch'], world, **p)))
    # one shadow map from the lamp for everybody and for the things on the table
    sh = pm.Shadow([q for x in people for q in x[5]] + PROPS, KEY, (0, 1.0, 0.25))
    env, Ze = pe.render_env(SET, LIGHTS, WIN, W, H, cam, tg, fov, shadow=sh, blur=0.0 if abs(cam[0]) < 0.3 else 1.0, t=t)
    layers = [(env, np.isfinite(Ze), Ze)]
    for ch, world, p, bl, br, parts in people:
        layers.append(pm.frame(ch, W, H, cam=cam, target=tg, fov=fov, world=world, ret_z=True, blink=bl, brow_up=br, parts=parts, shadow=sh, **p))
    return pe.finish(pe.composite(layers), t, cam, tg, fov, lens=float(abs(cam[0]) >= 0.3))

ASM = 1.9
def assemble(t, can):
    """intro: the pixels of the first frame fly in from scattered positions (lower ones first)"""
    ys, xs = np.mgrid[0:H, 0:W]; ys = ys.ravel(); xs = xs.ravel()
    rng = np.random.default_rng(7)
    sx = rng.uniform(-30, W + 30, len(xs)); sy = rng.uniform(-60, H + 60, len(xs))
    delay = (1 - ys / H) * 0.7 + rng.uniform(0, 0.45, len(xs))
    k = np.clip((t - delay) / 0.75, 0, 1); k = k * k * (3 - 2 * k)
    px = np.round(sx + (xs - sx) * k).astype(int); py = np.round(sy + (ys - sy) * k).astype(int)
    out = np.zeros_like(can) + pe.hexs('#05060a')
    ok = (px >= 0) & (px < W) & (py >= 0) & (py < H)
    col = can[ys, xs] * (0.5 + 0.5 * k[:, None]) + pe.hexs('#6fb6ff') * 0.5 * (1 - k[:, None])
    o = np.argsort(k); o = o[ok[o]]
    out[py[o], px[o]] = np.clip(col[o], 0, 255)
    return out

def render(args):
    i, fps, d = args
    t = i / fps
    can = compose(t)
    if t < ASM: can = assemble(t, can)
    fade = min(1.0, max(0.0, (DUR - t) / 0.6))
    can = can * fade
    Image.fromarray(np.clip(can, 0, 255).astype(np.uint8)).save(f'{d}/f{i:05d}.png', compress_level=1)     # ffmpeg enlarges it
    return i

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('--fps', type=int, default=24)
    ap.add_argument('--only', type=float, nargs='*', help='render stills at these times instead (debug)')
    A = ap.parse_args()
    if A.only:
        tiles = [compose(t) if t >= ASM else assemble(t, compose(t)) for t in A.only]
        im = np.concatenate(tiles, 1).astype(np.uint8)
        Image.fromarray(im).resize((im.shape[1] * 3, im.shape[0] * 3), Image.NEAREST).save(A.out); sys.exit()
    n = int(DUR * A.fps)
    with tempfile.TemporaryDirectory() as d:
        with Pool(os.cpu_count()) as pool:
            for k, _ in enumerate(pool.imap_unordered(render, [(i, A.fps, d) for i in range(n)], chunksize=2)):
                if k % 60 == 0: print(f'{k}/{n}', flush=True)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(A.fps), '-i', f'{d}/f%05d.png',
                        '-itsoffset', str(A0), '-i', VOICE,
                        '-map', '0:v', '-map', '1:a', '-vf', f'scale={W * SCALE}:{H * SCALE}:flags=neighbor', '-c:v', 'libx264', '-crf', '20', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-r', '24',
                        '-c:a', 'aac', '-b:a', '192k', '-af', 'apad', '-t', f'{DUR:.2f}', '-movflags', '+faststart', A.out], check=True)
    print('saved', A.out)
