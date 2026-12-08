# music bed + SFX for «timemachine», mixed under the dialogue.
# usage: python3 sfx.py <dialogue.wav> <out_mix.wav> [lines_google.json]
# Event times are written in scene time; with a lines file carrying warp_anchors_new_old they are mapped to output time.
import sys, wave, json
import numpy as np

SR = 44100
ANC = [[0, 0], [132.1, 132.1]]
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
T_OFF, T_BEAM, T_ON, T_OUT = 4.74, 10.31, 12.95, 14.02
T_PRESS, T_GONE, POP0, POP1 = 39.18, 40.64, 41.26, 45.12
BROKEN, CARD, STAMP, SEARCH, GARAGE = 53.91, 57.06, 62.32, 64.53, 67.58
MEET, FIX, POWER, T_PHOTO, TRIP2, GIVE, T_BACK, PHONE, END = 80.85, 92.47, 94.92, 99.31, 101.64, 103.39, 110.29, 120.61, 125.83
def pad(t0, t1, notes, g, buf=None):
    d = t1 - t0; tb = tt(d); x = np.zeros(len(tb))
    for m in notes: x += np.sin(2 * np.pi * note(m) * tb) + 0.3 * np.sin(2 * np.pi * note(m) * 2.003 * tb)
    e = np.minimum(1, tb / 1.5) * np.minimum(1, (d - tb) / 1.5); put(music if buf is None else buf, lp(x, 0.2) * e, t0, g, True)
motif = [74, 77, 81, 80, 77, 74, 73, 74]
def musicbox(a, b, g, mot=motif, step=0.42):
    x = a; i = 0
    while x < b - 0.4: put(music, pluck(note(mot[i % len(mot)]), 0.9, 0.9985), x, g, True); x += step; i += 1
# 2026 mystery bed
pad(0.0, POP0 + 0.4, [38, 45, 50, 53], 0.04); musicbox(0.4, T_OFF, 0.045); musicbox(T_ON, POP0, 0.035)
# 2046: synth arpeggio over a bright pad
pad(POP1, BROKEN + 0.5, [41, 48, 53, 57], 0.035)
arp = [65, 69, 72, 76, 72, 69]; x = POP1 + 0.3; i = 0
while x < BROKEN: put(music, sq(note(arp[i % 6]), 0.12, 0.25) * np.exp(-tt(0.12) * 20), x, 0.03, True); x += 0.15; i += 1
pad(BROKEN, MEET + 0.5, [38, 45, 48, 53], 0.035); musicbox(GARAGE, MEET, 0.03, [69, 72, 76, 74, 72, 69], 0.5)
pad(MEET, T_BACK, [43, 50, 55, 59], 0.04); musicbox(MEET + 0.5, T_BACK - 0.5, 0.035, [79, 76, 74, 71, 74, 76, 79, 83], 0.45)
pad(T_BACK + 0.3, DUR, [38, 45, 50, 53], 0.035); musicbox(PHONE, DUR - 0.5, 0.04)
# ambience: night hum + crickets in 2026; a humming city in 2046
hum = lp(lp(noise(DUR), 0.03), 0.3); amb[:len(hum)] += hum * 0.25
for k in range(int(DUR * 3)):
    t0 = k / 3 + rs.uniform(0, 0.2)
    if POP1 < t0 < T_BACK: continue
    put(amb, np.sin(2 * np.pi * 4600 * tt(0.12)) * (np.sin(2 * np.pi * 30 * tt(0.12)) > 0) * np.exp(-tt(0.12) * 18), t0, 0.012 if T_OFF < t0 < T_ON else 0.04)
d = T_BACK - POP1; tb = tt(d); put(amb, (np.sin(2 * np.pi * 110 * tb) * 0.3 + lp(noise(d), 0.05)) * np.minimum(1, tb) * np.minimum(1, (d - tb)), POP1, 0.05)
i0, i1 = int(T_OFF * SR), int(T_ON * SR); amb[i0:i1] *= 0.3
# flying tuk-tuks: passing whooshes in 2046
for t0 in np.arange(POP1 + 1.5, T_BACK - 1, 3.1):
    if MEET < t0 < MEET + 6: continue
    d = 1.4; tb = tt(d); put(sfx, lp(noise(d), 0.1) * np.sin(np.pi * tb / d) ** 2 * (1 + 0.3 * np.sin(2 * np.pi * 30 * tb)), t0, 0.12)
d = 2.2; tb = tt(d); put(sfx, lp(noise(d), 0.15) * np.sin(np.pi * tb / d) ** 2, 51.3, 0.3)   # the one over Ibrahim's head
# the blackout: a clunk + the hum dies; lights back: a click + buzz
put(sfx, lp(noise(0.06), 0.4) * np.exp(-tt(0.06) * 50), T_OFF, 0.5); d = 1.0; tb = tt(d); put(sfx, np.sin(2 * np.pi * (100 - 50 * tb) * tb) * np.exp(-tb * 3), T_OFF, 0.18)
put(sfx, lp(noise(0.03), 0.9) * np.exp(-tt(0.03) * 150), T_ON, 0.4); d = 0.5; tb = tt(d); put(sfx, np.sin(2 * np.pi * 100 * tb) * np.exp(-tb * 5), T_ON, 0.08)
# blue beam / time jumps: a rising sweep + a whoosh + a low boom
def warp(t0, up=1.6, g=0.35):
    tb = tt(up); f = 120 + 900 * (tb / up) ** 2; ph = np.cumsum(f) / SR; put(sfx, np.sin(2 * np.pi * ph) * np.minimum(1, tb / up * 2) * 0.5, t0 - up, g * 0.4)
    d = 1.3; tb = tt(d); put(sfx, lp(noise(d), 0.2) * np.exp(-tb * 2.5), t0, g); put(sfx, np.sin(2 * np.pi * 50 * tb) * np.exp(-tb * 2.5), t0, g)
warp(T_BEAM + 0.1, 1.0, 0.3); warp(T_GONE); warp(POP1, 0.4, 0.25); warp(T_BACK)
# the dial: ticks, a click on the tiny button, alarm
for k in range(6): put(sfx, np.sin(2 * np.pi * 2200 * tt(0.015)) * np.exp(-tt(0.015) * 300), 31.8 + k * 0.25, 0.1)
put(sfx, sq(note(84), 0.08, 0.25) * env_adsr(int(0.08 * SR)), T_PRESS, 0.06)
for k in range(3): put(sfx, sq(note(72), 0.18, 0.5) * env_adsr(int(0.18 * SR)), T_PRESS + 0.2 + k * 0.3, 0.05)
for a, n1, n2 in [(POP0, 76, 72), (POP1 - 0.35, 72, 76)]: put(sfx, sq(note(n1), 0.1, 0.25) * env_adsr(int(0.1 * SR)), a, 0.05); put(sfx, sq(note(n2), 0.12, 0.25) * env_adsr(int(0.12 * SR)), a + 0.1, 0.05)
# broken machine: a sad power-down + crackles; card slap, stamp thud, «مفيش» buzzers
d = 1.2; tb = tt(d); f = 600 - 450 * tb / d; put(sfx, sq(1, 1, 0.5)[:0] if False else np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tb * 1.5), BROKEN + 0.4, 0.12)
for k in range(30): put(sfx, lp(noise(0.02), 0.9) * np.exp(-tt(0.02) * 200), BROKEN + 0.6 + rs.uniform(0, 2.6), 0.2)
put(sfx, lp(noise(0.08), 0.5) * np.exp(-tt(0.08) * 40), CARD, 0.3)
d = 0.6; tb = tt(d); put(sfx, (np.sin(2 * np.pi * 60 * tb) + 0.4 * lp(noise(d), 0.2)) * np.exp(-tb * 8), STAMP, 0.5)
for t0 in [64.91, 65.78, 66.59]: put(sfx, sq(110, 0.25, 0.5) * env_adsr(int(0.25 * SR)), t0, 0.05)
# garage: wrench clinks
for k in range(10): put(sfx, np.sin(2 * np.pi * 3200 * tt(0.08)) * np.exp(-tt(0.08) * 40), GARAGE + 0.3 + k * 0.32, 0.05)
# Abu Samir's 128: the old starter cough
for k in range(3): d = 0.35; tb = tt(d); put(sfx, lp(sq(45, d, 0.5), 0.2) * np.exp(-tb * 6), 74.2 + k * 0.45, 0.12)
# the timer part: a soft shimmer
for k in range(6): put(sfx, np.sin(2 * np.pi * note(84 + k * 2) * tt(0.6)) * np.exp(-tt(0.6) * 5), 86.2 + k * 0.08, 0.03)
# fixing: welding crackle, then the power-up hum rising
d = POWER - FIX; tb = tt(d); put(sfx, lp(noise(d), 0.7) * (rs.uniform(0, 1, len(tb)) > 0.6) * 0.8, FIX + 0.1, 0.07)
d = 2.0; tb = tt(d); f = 80 + 300 * tb / d; put(sfx, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, tb), POWER, 0.12)
d = T_BACK - POWER - 2; tb = tt(d); put(amb, np.sin(2 * np.pi * 380 * tb) * 0.4 * np.minimum(1, tb), POWER + 2, 0.03)
# camera shutter + flash whine; «الرحلة رقم ٢» chime
put(sfx, lp(noise(0.03), 0.9) * np.exp(-tt(0.03) * 120), T_PHOTO - 0.02, 0.4); put(sfx, lp(noise(0.04), 0.9) * np.exp(-tt(0.04) * 120), T_PHOTO + 0.07, 0.3)
for k, n in enumerate([76, 79, 84]): put(sfx, np.sin(2 * np.pi * note(n) * tt(0.8)) * np.exp(-tt(0.8) * 4), TRIP2 + k * 0.15, 0.05)
# the phone: a futuristic chime
for k, n in enumerate([88, 84, 91]): put(sfx, np.sin(2 * np.pi * note(n) * tt(0.5)) * np.exp(-tt(0.5) * 6), PHONE + k * 0.12, 0.05)
put(sfx, np.sin(2 * np.pi * 1760 * tt(0.7)) * np.exp(-tt(0.7) * 5), END + 4.5, 0.05)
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
