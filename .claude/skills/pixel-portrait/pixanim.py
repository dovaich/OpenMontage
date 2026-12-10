"""
pixanim.py - 10 s idle video of Mariam + Youssef in the pixel-portrait style.
Pixels fly in and assemble the two characters, then they breathe, blink, look at each other and nod.

usage (from the repo root):
  python3 .claude/skills/pixel-portrait/pixanim.py out.mp4 [--fps 24] [--sec 10] [--scale 5]
Frames are rendered in parallel on every CPU core. Each character is prepared once and reused.
"""
import argparse, math, os, subprocess, sys, tempfile
from multiprocessing import Pool
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pixmesh as pm

CW, CH = 256, 160                         # pixel canvas
BG = pm.hexs('#0b0a10')
SLOTS = (('mariam', 6, 8), ('youssef', 130, 8))   # (preset, x, y) on the canvas
PREP = {k: pm.prepare(k) for k, _, _ in SLOTS}
ASSEMBLE = 1.7                            # seconds of the pixels-fly-in intro

def ease(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def bump(t, a, b, ramp=0.6):
    """0 before a, smooth up to 1, hold, smooth down to 0 after b"""
    return float(ease((t - a) / ramp) * (1 - ease((t - b) / ramp)))
def blink_at(t, times): return 1.0 if any(0 <= t - s < 0.12 for s in times) else 0.0

def pose_at(key, t):
    br = 0.5 + 0.5 * math.sin(t * 2 * math.pi / 3.6 + (0 if key == 'mariam' else 1.3))
    if key == 'mariam':
        return dict(head_yaw=0.38 * bump(t, 3.0, 6.4) - 0.05 * bump(t, 7.5, 9.6),
                    head_pitch=0.05 * bump(t, 3.0, 6.4) + 0.06 * bump(t, 8.0, 8.5, 0.3),
                    breath=br, blink=blink_at(t, (2.4, 5.2, 8.7)))
    nod = 0.09 * math.sin(max(0, t - 5.3) * 2 * math.pi / 0.7) * (5.3 < t < 6.7)
    return dict(head_yaw=-0.42 * bump(t, 3.9, 7.4) + 0.06 * bump(t, 8.2, 9.8),
                head_pitch=nod, breath=br, blink=blink_at(t, (2.9, 6.1, 9.1)))

def compose(t):
    can = np.zeros((CH, CW, 3)) + BG; alpha = np.zeros((CH, CW), bool)
    for key, x, y in SLOTS:
        p = pose_at(key, max(t, ASSEMBLE)); blink = p.pop('blink')
        img, a = pm.frame(PREP[key], 120, 150, blink=blink, **p)
        can[y:y + 150, x:x + 120][a] = img[a]; alpha[y:y + 150, x:x + 120] |= a
    return can, alpha

def assemble(t, can, alpha, seed=7):
    """pixels start scattered (seeded) and fly to their place; lower pixels arrive first"""
    ys, xs = np.nonzero(alpha)
    rng = np.random.default_rng(seed)
    sx = rng.uniform(-40, CW + 40, len(xs)); sy = rng.uniform(-60, CH + 60, len(xs))
    delay = (1 - ys / CH) * 0.55 + rng.uniform(0, 0.35, len(xs))
    k = ease((t - delay) / 0.75)
    px = np.round(sx + (xs - sx) * k).astype(int); py = np.round(sy + (ys - sy) * k).astype(int)
    out = np.zeros_like(can) + BG
    ok = (px >= 0) & (px < CW) & (py >= 0) & (py < CH)
    col = can[ys, xs] * (0.55 + 0.45 * k[:, None]) + pm.hexs('#6fb6ff') * 0.45 * (1 - k[:, None])
    order = np.argsort(k)                     # arrived pixels drawn last (on top)
    order = order[ok[order]]
    out[py[order], px[order]] = np.clip(col[order], 0, 255)
    return out

def render(args):
    i, fps, scale, outdir = args
    t = i / fps
    can, alpha = compose(t)
    if t < ASSEMBLE: can = assemble(t, can, alpha)
    im = Image.fromarray(can.astype(np.uint8)).resize((CW * scale, CH * scale), Image.NEAREST)
    im.save(f'{outdir}/f{i:05d}.png')
    return i

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('out')
    ap.add_argument('--fps', type=int, default=24); ap.add_argument('--sec', type=float, default=10)
    ap.add_argument('--scale', type=int, default=5)
    A = ap.parse_args()
    n = int(A.fps * A.sec)
    with tempfile.TemporaryDirectory() as d:
        with Pool(os.cpu_count()) as pool:
            for k, _ in enumerate(pool.imap_unordered(render, [(i, A.fps, A.scale, d) for i in range(n)], chunksize=4)):
                if k % 48 == 0: print(f'{k}/{n}', flush=True)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(A.fps), '-i', f'{d}/f%05d.png',
                        '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', A.out], check=True)
    print('saved', A.out)
