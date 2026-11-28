# music bed + SFX for «roads», mixed under the dialogue.
# usage: python3 sfx.py <dialogue.wav> <out_mix.wav> [lines_google.json]
# Event times are written in scene time; with a lines file carrying warp_anchors_new_old they are mapped to output time.
import sys, wave, json
import numpy as np

SR = 44100
ANC = [[0, 0], [82.2, 82.2]]
def W(o):  # scene (old) time -> output time
    for (n0, o0), (n1, o1) in zip(ANC, ANC[1:]):
        if o <= o1: return n0 + (o - o0) * (n1 - n0) / max(1e-6, o1 - o0)
    return ANC[-1][0]
DUR = ANC[-1][0]
N = int(DUR * SR) + SR
rs = np.random.RandomState(7)

def tt(d): return np.arange(int(d * SR)) / SR
def env_adsr(n, a=0.005, r=0.05):
    e = np.ones(n); na = max(1, min(n // 2, int(a * SR))); nr = max(1, min(n // 2, int(r * SR)))
    e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr); return e
def sq(f, d, duty=0.5):
    t = tt(d); return np.where((t * f) % 1 < duty, 1.0, -1.0)
def tri(f, d):
    t = tt(d); return 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
def noise(d): return rs.uniform(-1, 1, int(d * SR))
def lp(x, a):  # one-pole lowpass, a in (0,1)
    y = np.zeros_like(x); acc = 0.0
    for i in range(len(x)):
        acc += a * (x[i] - acc); y[i] = acc
    return y
def put(buf, x, t0, g=1.0, raw=False):
    i = int((t0 if raw else W(t0)) * SR)
    if i >= len(buf): return
    x = x[: len(buf) - i]; buf[i:i + len(x)] += x * g
def note(n): return 440.0 * 2 ** ((n - 69) / 12)


def pluck(f, d, damp=0.996):
    n = int(SR / f); buf = rs.uniform(-1, 1, n); out = np.zeros(int(d * SR))
    for i in range(len(out)):
        out[i] = buf[i % n]; buf[i % n] = damp * 0.5 * (buf[i % n] + buf[(i + 1) % n])
    return out



music = np.zeros(N); sfx = np.zeros(N); amb = np.zeros(N)
T_BUILD = 9.72; T_BRIDGE = 21.36; T_RANK = 28.24; T_POP = 36.28; T_POPE = 43.07; T_NIGHT = 43.07; T_STATS = 45.26; T_CAUSES = 55.7; T_SOL = 64.08; T_BELT = 72.06; T_HOME = 76.62
def pad(t0, t1, notes, g):
    d = t1 - t0; tb = tt(d); x = np.zeros(len(tb))
    for m in notes: x += np.sin(2 * np.pi * note(m) * tb) + 0.3 * np.sin(2 * np.pi * note(m) * 2.003 * tb)
    e = np.minimum(1, tb / 1.5) * np.minimum(1, (d - tb) / 1.5); put(music, lp(x, 0.2) * e, t0, g, True)

# documentary bed: hopeful major for achievements, minor for the problems, lift again for solutions
pad(0.0, T_POP + 0.5, [50, 57, 62, 66], 0.035)
pad(T_POPE - 0.5, T_CAUSES + 0.6, [45, 52, 57, 60], 0.04)
pad(T_CAUSES, T_SOL + 0.6, [43, 50, 55, 58], 0.04)
pad(T_SOL, DUR, [48, 55, 60, 64], 0.035)
x = 0.0; i = 0; step = 0.5
while x < DUR - 1.2:
    if not (T_POP < x < T_POPE) and not (T_STATS < x < T_CAUSES):
        root = [38, 38, 43, 45][(i // 8) % 4] if x < T_POP or x > T_SOL else [33, 33, 31, 31][(i // 8) % 4]
        put(music, tri(note(root), step * 0.8) * env_adsr(int(step * 0.8 * SR), 0.01, 0.2), x, 0.06, True)
        if i % 2 == 1: put(music, pluck(note(root + 24 + [0, 7, 12][(i // 2) % 3]), 0.5), x, 0.035, True)
    x += step; i += 1
# map: gentle whoosh in, km counter ticks
put(sfx, lp(noise(1.2), 0.1) * np.sin(np.pi * tt(1.2) / 1.2), 0.1, 0.2)
for j in range(14): put(sfx, sq(note(88), 0.03, 0.25) * env_adsr(int(0.03 * SR)), 1.0 + j * 0.4, 0.025)
# highway hum from the build scene to the belt
put(amb, lp(lp(noise(T_BELT - T_BUILD), 0.04), 0.3), T_BUILD, 0.5)
# roller engine + compaction thumps
d = T_BRIDGE - T_BUILD; tb = tt(d); put(sfx, lp(sq(38, d, 0.3), 0.05) * np.minimum(1, tb * 2) * np.minimum(1, (d - tb) * 2), T_BUILD, 0.08)
for j in range(int(d / 0.9)): put(sfx, lp(noise(0.25), 0.08) * np.exp(-tt(0.25) * 14), T_BUILD + 0.4 + j * 0.9, 0.2)
# passing cars on the flyover / rank shot
for tp in [T_BRIDGE + 1.0, T_BRIDGE + 3.2, T_BRIDGE + 5.1, T_RANK + 1.5, T_RANK + 4.0, T_RANK + 6.3]:
    dd = 1.4; put(sfx, lp(noise(dd), 0.15) * np.sin(np.pi * tt(dd) / dd) ** 2, tp, 0.22)
# rank number lands
put(sfx, np.sin(2 * np.pi * 1320 * tt(0.8)) * np.exp(-tt(0.8) * 4), 35.6, 0.08)
# pop-in blips
put(sfx, sq(note(76), 0.1, 0.25) * env_adsr(int(0.1 * SR)), T_POP, 0.05); put(sfx, sq(note(72), 0.12, 0.25) * env_adsr(int(0.12 * SR)), T_POP + 0.1, 0.05)
put(sfx, sq(note(72), 0.1, 0.25) * env_adsr(int(0.1 * SR)), T_POPE - 0.3, 0.05); put(sfx, sq(note(76), 0.12, 0.25) * env_adsr(int(0.12 * SR)), T_POPE - 0.2, 0.05)
# stats: low heartbeat
for j in range(int((T_CAUSES - T_STATS) / 1.1)):
    for k2, gg in [(0, 0.35), (0.22, 0.22)]: put(sfx, np.sin(2 * np.pi * 52 * tt(0.18)) * np.exp(-tt(0.18) * 18), T_STATS + 0.5 + j * 1.1 + k2, gg)
# causes: speeder rev + horn from the truck
dd = 2.2; tb = tt(dd); put(sfx, lp(sq(90 + 140 * tb / dd, dd, 0.4), 0.15) * np.sin(np.pi * tb / dd), T_CAUSES + 0.6, 0.1)
dd = 0.9; put(sfx, (sq(311, dd, 0.5) + sq(370, dd, 0.5)) * env_adsr(int(dd * SR), 0.01, 0.1), T_CAUSES + 5.8, 0.05)
# solutions: radar shutter clicks, then the ambulance siren
for s in range(int(np.ceil(T_SOL)), int(T_SOL + 2.6) + 1): put(sfx, lp(noise(0.06), 0.7) * np.exp(-tt(0.06) * 60), s, 0.25)
d = T_BELT - 69.5; tb = tt(d); f = 700 + 250 * np.sign(np.sin(2 * np.pi * 1.6 * tb)); ph = np.cumsum(f) / SR
put(sfx, np.sin(2 * np.pi * ph) * np.minimum(1, tb * 3) * np.minimum(1, (d - tb) * 3), 69.5, 0.05)
# belt click
put(sfx, lp(noise(0.05), 0.8) * np.exp(-tt(0.05) * 80), 74.66, 0.35); put(sfx, np.sin(2 * np.pi * 2400 * tt(0.04)) * np.exp(-tt(0.04) * 90), 74.7, 0.12)
# ---------- mix with ducking ----------
w = wave.open(sys.argv[1]); dia = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float64) / 32768
dia = np.pad(dia, (0, max(0, N - len(dia))))[:N]
# speech envelope -> duck gain for music
win = int(0.05 * SR); e = np.sqrt(np.convolve(dia ** 2, np.ones(win) / win, mode='same'))
duck = 1 - 0.65 * np.clip(e / 0.05, 0, 1)
duck = np.convolve(duck, np.ones(int(0.15 * SR)) / int(0.15 * SR), mode='same')
mix_mono_music = music * duck
L = dia * 0.95 + mix_mono_music * 0.95 + sfx * 0.8 + amb
R = dia * 0.95 + mix_mono_music * 0.95 + sfx * 0.8 + amb
# slight stereo width on music/amb
shift = int(0.012 * SR)
R[shift:] = dia[shift:] * 0.95 + (mix_mono_music[:-shift] * 0.95) + sfx[shift:] * 0.8 + amb[:-shift]
st = np.stack([L, R], 1)[: int(DUR * SR)]
peak = np.max(np.abs(st)); st = st / max(1.0, peak / 0.95)
o = wave.open(sys.argv[2], 'wb'); o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR)
o.writeframes((st * 32767).astype(np.int16).tobytes()); o.close()
print('mixed', st.shape[0] / SR, 'peak', round(float(peak), 3))
