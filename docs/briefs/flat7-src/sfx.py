# music bed + SFX for «flat7», mixed under the dialogue.
# usage: python3 sfx.py <dialogue.wav> <out_mix.wav> [lines_google.json]
# Event times are written in scene time; with a lines file carrying warp_anchors_new_old they are mapped to output time.
import sys, wave, json
import numpy as np

SR = 44100
ANC = [[0, 0], [217.4, 217.4]]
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
LJ = json.load(open('../artifacts/lines.json'))['lines']
LN = lambda i: LJ[i - 1]
vx = lambda i, j: LJ[i - 1]['vox'][j - 1]
K_HOOK = [0.5, 1.05, 1.6]; T_LOOP = DUR - 3.0; K_LOOP = [T_LOOP + k for k in K_HOOK]; K_DOOR = [LN(13)['t1'] + k for k in [0.45, 1.0, 1.55]]
T_HITS = [vx(9, 3)[0] + 0.25 + i * 0.68 for i in range(6)]; T_FALL = vx(5, 2)[0] + 0.2
SIL = [(vx(9, 5)[1] + 0.1, vx(9, 6)[0]), (LN(13)['t1'] + 0.05, LN(14)['t0']), (vx(19, 7)[1] + 0.2, LN(20)['t0'] - 0.1), (LN(20)['t1'] + 0.3, LN(20)['t1'] + 0.6)]
T_END = LN(20)['t1'] + 0.4
def knock(t0, g=0.8):
    d = 0.28; tb = tt(d); x = (np.sin(2 * np.pi * 95 * tb) + 0.6 * np.sin(2 * np.pi * 190 * tb)) * np.exp(-tb * 22) + lp(noise(d), 0.25) * np.exp(-tb * 40) * 1.2
    put(sfx, x, t0, g, True)
def rustle(t0, d=0.5, g=0.18): tb = tt(d); put(sfx, lp(noise(d), 0.45) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * tb) ** 2) * np.sin(np.pi * tb / d), t0, g, True)
def boom(t0, g=0.45, d=2.2, f=42): tb = tt(d); put(sfx, (np.sin(2 * np.pi * f * tb) + 0.4 * lp(noise(d), 0.03)) * np.exp(-tb * 1.8), t0, g, True)
def pad(t0, t1, notes, g, det=1.004):
    d = t1 - t0; tb = tt(d); x = np.zeros(len(tb))
    for m in notes: x += np.sin(2 * np.pi * note(m) * tb) + 0.5 * np.sin(2 * np.pi * note(m) * det * tb + 1.3)
    e = np.minimum(1, tb / 2.0) * np.minimum(1, (d - tb) / 1.2); put(music, lp(x, 0.15) * e, t0, g, True)
# dark drone bed (minor seconds, very low) by section
P = [(LN(1)['t0'] - 0.3, LN(5)['t0'], [33, 40, 46]), (LN(5)['t0'], LN(8)['t0'], [31, 38, 44]), (LN(8)['t0'], LN(9)['t0'], [36, 43, 47]),
     (LN(9)['t0'] - 0.3, LN(11)['t0'], [29, 36, 41, 42]), (LN(11)['t0'], LN(16)['t0'], [33, 40, 45, 46]), (LN(16)['t0'], LN(19)['t0'], [35, 42, 47]), (LN(19)['t0'], LN(20)['t1'] + 0.3, [28, 35, 41, 42])]
for a, b, n in P: pad(a, b + 0.8, n, 0.05)
# a high thin tone that creeps in before every scare
for a, b in [(vx(1, 7)[0] - 2, vx(1, 9)[1]), (vx(9, 12)[0] - 2, vx(9, 14)[1] + 0.5), (vx(11, 3)[0] - 1.5, vx(11, 4)[1]), (LN(13)['t0'], LN(13)['t1']), (vx(19, 5)[0], vx(19, 7)[1])]:
    d = b - a; tb = tt(d); put(music, (np.sin(2 * np.pi * 1975 * tb) + np.sin(2 * np.pi * 2093 * tb)) * (tb / d) ** 2 * np.minimum(1, (d - tb) * 4), a, 0.012, True)
# ambience: building hum, roof wind, crickets at night, morning birds
hum = lp(lp(noise(DUR), 0.02), 0.3); amb[:len(hum)] += hum * 0.22
for a, b in [(LN(9)['t0'] - 0.3, vx(9, 6)[0] - 0.4), (vx(16, 1)[0] - 0.3, LN(18)['t0'] - 0.3)]:
    d = b - a; tb = tt(d); put(amb, lp(noise(d), 0.01) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.2 * tb)) * np.minimum(1, tb) * np.minimum(1, d - tb), a, 1.2, True)
for k in range(int(LN(9)['t0']) * 2, int(vx(9, 6)[0]) * 2): t0 = k / 2 + rs.uniform(0, 0.2); tb = tt(0.12); put(amb, np.sin(2 * np.pi * 4600 * tb) * (np.sin(2 * np.pi * 30 * tb) > 0) * np.exp(-tb * 18), t0, 0.03, True)
for k in range(14): t0 = LN(16)['t0'] + 0.5 + k * 0.7 + rs.uniform(0, 0.2); tb = tt(0.15); f = 2800 + 900 * np.sin(tb * 60); put(amb, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tb * 14), t0, 0.02, True)
# the bulb hum fading with the light (no flicker)
d = LN(2)['t1'] - LN(2)['t0']; tb = tt(d); put(amb, np.sin(2 * np.pi * 100 * tb) * (1 - 0.8 * tb / d), LN(2)['t0'], 0.02, True)
# knocks: hook, 3 AM, loop end (identical)
for k in K_HOOK: knock(k)
for k in K_DOOR: knock(k)
for k in K_LOOP: knock(k)
# envelopes sliding in
for a in [vx(1, 6)[0] + 0.35, vx(2, 3)[0] - 0.2, vx(8, 11)[0] - 0.2, vx(11, 2)[0] - 0.2, vx(19, 5)[0] - 0.1]: rustle(a, 0.6, 0.2)
for a in [vx(1, 8)[0] - 0.2, vx(4, 2)[0] - 0.2, vx(10, 1)[0] - 0.1, vx(11, 4)[0] - 0.05, vx(12, 3)[0] - 0.4, LN(15)['t0'] - 0.2]: rustle(a, 0.35, 0.14)
# 360 letters counting: soft paper flips
x = vx(3, 2)[0]
while x < vx(3, 4)[1]: rustle(x, 0.06, 0.08); x += 0.09
rustle(vx(3, 7)[0] - 0.1, 0.6, 0.22) # the carton opens
# letters montage: three paper slaps + stamp thunks
for j in range(3): rustle(vx(6, j + 1)[0] - 0.05, 0.15, 0.2); knock(vx(6, 4)[0] - 0.1 + j * 0.18, 0.25)
# the lift falls: cable snap, whoosh, crash
put(sfx, np.sin(2 * np.pi * 900 * tt(0.15)) * np.exp(-tt(0.15) * 30), T_FALL - 0.05, 0.2, True)
d = 0.8; tb = tt(d); put(sfx, lp(noise(d), 0.1) * (tb / d) ** 1.5, T_FALL, 0.5, True)
boom(T_FALL + 0.75, 0.7, 1.4, 50); put(sfx, lp(noise(0.6), 0.5) * np.exp(-tt(0.6) * 8), T_FALL + 0.75, 0.5, True)
# sepia flashbacks: projector rattle
for a, b in [(LN(5)['t0'] - 0.2, vx(5, 3)[0] - 0.25), (vx(8, 2)[0] - 0.2, LN(9)['t0'] - 0.4)]:
    d = b - a; tb = tt(d); put(amb, lp(noise(d), 0.5) * (0.6 + 0.4 * (np.sin(2 * np.pi * 24 * tb) > 0)) * np.minimum(1, tb * 3) * np.minimum(1, (d - tb) * 3), a, 0.03, True)
# 1996 bricks being laid: trowel scrapes
x = vx(8, 9)[0] - 0.3
while x < vx(8, 10)[0] - 0.4: d = 0.12; put(sfx, lp(noise(d), 0.7) * np.exp(-tt(d) * 20), x, 0.12, True); x += 0.22
# footsteps on the roof, hammer hits, bricks clattering
x = LN(9)['t0'] - 0.2
while x < vx(9, 3)[0] - 0.3: d = 0.1; put(sfx, lp(noise(d), 0.3) * np.exp(-tt(d) * 30), x, 0.18, True); x += 0.48
for h in T_HITS:
    d = 0.3; tb = tt(d); put(sfx, (np.sin(2 * np.pi * 140 * tb) + lp(noise(d), 0.6)) * np.exp(-tb * 25), h, 0.6, True)
    for j in range(5): t0 = h + 0.25 + rs.uniform(0, 0.5); d = 0.08; put(sfx, lp(noise(d), 0.5) * np.exp(-tt(d) * 45), t0, 0.25, True)
# the room: a low boom on «ورا الطوب», ink-wet shimmer
boom(vx(9, 6)[0] - 0.05, 0.35)
# the name changed / the 3 AM door / thank you / the viewer letter
boom(vx(11, 4)[0], 0.4); boom(LN(15)['t0'] - 0.15, 0.4); boom(vx(19, 8)[0] - 0.05, 0.55, 3.0, 36)
d = 1.0; tb = tt(d); put(sfx, lp(sq(110 + 40 * tb, d, 0.3), 0.15) * np.sin(np.pi * tb / d) * 0.8, vx(14, 3)[0], 0.12, True) # door creak
x = vx(14, 3)[0] - 0.9
for j in range(3): d = 0.1; put(sfx, lp(noise(d), 0.3) * np.exp(-tt(d) * 30), x + j * 0.32, 0.15, True)
# end: clock ticks on every second
for s in range(int(np.ceil(T_END)), int(T_LOOP)): put(sfx, lp(noise(0.02), 0.85) * np.exp(-tt(0.02) * 200) + np.sin(2 * np.pi * 2500 * tt(0.02)) * np.exp(-tt(0.02) * 200), s, 0.3, True)
# silences before / after the scares: music and ambience drop out completely
for a, b in SIL:
    i0, i1 = int(a * SR), int(b * SR); f = int(0.15 * SR)
    for arr in (music, amb):
        arr[i0:i0 + f] *= np.linspace(1, 0, f); arr[i0 + f:i1] = 0
i0 = int(T_LOOP * SR); music[i0:] = 0; amb[i0:] *= 0.4; amb[:int(LN(1)['t0'] * SR)] *= 0.4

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
