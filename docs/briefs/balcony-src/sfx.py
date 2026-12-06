# music bed + SFX for «balcony», mixed under the dialogue.
# usage: python3 sfx.py <dialogue.wav> <out_mix.wav> [lines_google.json]
# Event times are written in scene time; with a lines file carrying warp_anchors_new_old they are mapped to output time.
import sys, wave, json
import numpy as np

SR = 44100
ANC = [[0, 0], [109.1, 109.1]]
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
TL0, TL1 = 4.48, 9.94; POP0, POP1 = 19.11, 25.68; TH = [29.43, 33.67, 36.79, 41.3]; SUS = 45.78; XS = 47.07; BILL0, BILL1 = 53.23, 57.82
SHOCK = 61.18; FL0, FL1 = 63.18, 74.87; SAY0, SAY1 = 75.02, 82.06; OFF = 91.38; SIL1 = 96.15; MORN = 97.31; CASE = 98.86; END = 102.2
def pad(t0, t1, notes, g, buf=None):
    d = t1 - t0; tb = tt(d); x = np.zeros(len(tb))
    for m in notes: x += np.sin(2 * np.pi * note(m) * tb) + 0.3 * np.sin(2 * np.pi * note(m) * 2.003 * tb)
    e = np.minimum(1, tb / 1.5) * np.minimum(1, (d - tb) / 1.5); put(music if buf is None else buf, lp(x, 0.2) * e, t0, g, True)
# mystery bed: low minor drone + a music-box motif (stops at the light-off, back softly for the morning)
pad(0.0, POP0 + 0.4, [38, 45, 50, 53], 0.04); pad(POP1 - 0.3, SHOCK + 0.5, [38, 45, 50, 53], 0.035)
pad(FL0, FL1 + 0.4, [48, 52, 55, 59], 0.035)            # flashback: warm major
pad(SAY0 - 0.3, OFF, [45, 48, 52, 57], 0.035)             # Sayed: tender
pad(MORN, 109.1, [43, 50, 55, 59], 0.03)
motif = [74, 77, 81, 80, 77, 74, 73, 74]
def musicbox(a, b, g):
    x = a; i = 0
    while x < b - 0.4: put(music, pluck(note(motif[i % 8]), 0.9, 0.9985), x, g, True); x += 0.42; i += 1
musicbox(0.4, POP0, 0.05); musicbox(POP1, 45.5, 0.035); musicbox(FL0 + 0.3, FL1, 0.03); musicbox(SAY0, OFF - 0.3, 0.03); musicbox(CASE - 0.5, END, 0.04)
# night ambience: distant traffic hum + crickets + a far dog; very low during the silence; morning birds
hum = lp(lp(noise(109.1), 0.03), 0.3); amb[:len(hum)] += hum * 0.25
for k in range(int(109.1 * 3)):
    t0 = k / 3 + rs.uniform(0, 0.2)
    if (FL0 < t0 < FL1) or t0 > MORN: continue
    g = 0.02 if OFF < t0 < SIL1 else 0.05; d = 0.12; tb = tt(d); put(amb, np.sin(2 * np.pi * 4600 * tb) * (np.sin(2 * np.pi * 30 * tb) > 0) * np.exp(-tb * 18), t0, g)
for t0 in [12.5, 44.0, 86.0]:
    for j in range(2): d = 0.22; tb = tt(d); put(amb, lp(sq(380 - j * 40, d, 0.4), 0.3) * np.exp(-tb * 10), t0 + j * 0.35, 0.04)
for k in range(30):
    t0 = MORN + 0.4 + k * 0.38 + rs.uniform(0, 0.2); d = 0.15; tb = tt(d); f = 2800 + 900 * np.sin(tb * 60); ph = np.cumsum(f) / SR; put(amb, np.sin(2 * np.pi * ph) * np.exp(-tb * 14), t0, 0.035)
# timelapse: clock ticks + a whoosh
for k in range(int((TL1 - TL0) / 0.18)): put(sfx, lp(noise(0.02), 0.8) * np.exp(-tt(0.02) * 200), TL0 + k * 0.18, 0.18)
d = TL1 - TL0; tb = tt(d); put(sfx, lp(noise(d), 0.08) * np.sin(np.pi * tb / d) ** 2, TL0, 0.25)
# PAUSE blips
for a, n1, n2 in [(POP0, 76, 72), (POP1 - 0.35, 72, 76)]: put(sfx, sq(note(n1), 0.1, 0.25) * env_adsr(int(0.1 * SR)), a, 0.05); put(sfx, sq(note(n2), 0.12, 0.25) * env_adsr(int(0.12 * SR)), a + 0.1, 0.05)
# theory cards: paper slap + ding; suspects pop + red X scratch
for a in TH: put(sfx, lp(noise(0.08), 0.5) * np.exp(-tt(0.08) * 40), a + 0.05, 0.3); put(sfx, np.sin(2 * np.pi * 1568 * tt(0.5)) * np.exp(-tt(0.5) * 7), a + 0.1, 0.05)
for i in range(4): put(sfx, sq(note(79 + i * 2), 0.07, 0.25) * env_adsr(int(0.07 * SR)), SUS + i * 0.18, 0.04); d = 0.14; put(sfx, lp(noise(d), 0.6) * np.exp(-tt(d) * 14), XS + i * 0.25, 0.22)
# the meter: hum + tick of the disc
d = BILL0 - 49.4; tb = tt(d); put(sfx, np.sin(2 * np.pi * 50 * tb) * 0.6 + np.sin(2 * np.pi * 100 * tb) * 0.3, 49.4, 0.04)
for k in range(int(d / 0.5)): put(sfx, np.sin(2 * np.pi * 2200 * tt(0.015)) * np.exp(-tt(0.015) * 300), 49.6 + k * 0.5, 0.08)
# bills flipping, faster and faster (240 months), then the signature hit
x = BILL0; step = 0.2
while x < BILL1: put(sfx, lp(noise(0.05), 0.55) * np.exp(-tt(0.05) * 60), x, 0.14); step = max(0.035, step * 0.93); x += step
d = 1.4; tb = tt(d); put(sfx, (np.sin(2 * np.pi * 55 * tb) + 0.5 * lp(noise(d), 0.05)) * np.exp(-tb * 3), BILL1 + 0.35, 0.45)
# shock stinger
d = 0.6; tb = tt(d); put(sfx, (sq(note(62), d, 0.3) + sq(note(63), d, 0.3)) * np.exp(-tb * 5), SHOCK, 0.05)
# flashback: projector rattle + a whoosh in
d = FL1 - FL0; tb = tt(d); put(amb, lp(noise(d), 0.5) * (0.6 + 0.4 * (np.sin(2 * np.pi * 24 * tb) > 0)) * np.minimum(1, tb * 2) * np.minimum(1, (d - tb) * 2), FL0, 0.035)
d = 0.8; tb = tt(d); put(sfx, lp(noise(d), 0.12) * np.sin(np.pi * tb / d), FL0 - 0.4, 0.25); put(sfx, lp(noise(d), 0.12) * np.sin(np.pi * tb / d), FL1 - 0.3, 0.25)
put(sfx, np.sin(2 * np.pi * 2400 * tt(0.05)) * np.exp(-tt(0.05) * 80) + np.sin(2 * np.pi * 3100 * tt(0.05)) * np.exp(-tt(0.05) * 90), 68.6, 0.08)   # key jingle
# the light goes off: a switch click, then the hum drops (handled by ducking amb below)
put(sfx, lp(noise(0.03), 0.9) * np.exp(-tt(0.03) * 150), OFF, 0.5); d = 1.2; tb = tt(d); put(sfx, np.sin(2 * np.pi * (60 - 20 * tb) * tb) * np.exp(-tb * 3), OFF + 0.05, 0.2)
i0, i1 = int(OFF * SR), int(SIL1 * SR); amb[i0:i1] *= 0.35
# the suitcase: low boom + a creak
d = 1.6; tb = tt(d); put(sfx, np.sin(2 * np.pi * 45 * tb) * np.exp(-tb * 2.5), CASE, 0.4); put(sfx, lp(sq(140, 0.5, 0.3), 0.2) * np.exp(-tt(0.5) * 5), CASE + 0.8, 0.05)
put(sfx, np.sin(2 * np.pi * 1760 * tt(0.7)) * np.exp(-tt(0.7) * 5), END + 3.0, 0.05)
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
