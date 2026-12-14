# music bed + SFX for «remote», mixed under the dialogue.
# usage: python3 sfx.py <dialogue.wav> <out_mix.wav> [lines_google.json]
# Event times are written in scene time; with a lines file carrying warp_anchors_new_old they are mapped to output time.
import sys, wave, json
import numpy as np

SR = 44100
ANC = [[0, 0], [62.8, 62.8]]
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



T = {"PRESS": 18.85, "TVON": 19.4, "STREET": 21.04, "CARON": 21.54, "MUTE": 32.94, "CUT": 42.59, "BACK": 43.59, "BONK": 47.04, "BALC": 48.03, "END": 54.02, "L1": 0.15, "L2": 3.28, "L3": 8.61, "L4": 12.11, "L5": 17.44, "L6": 22.55, "L7": 26.44, "L8": 30.09, "L9": 34.14, "L10": 37.4, "L11": 39.62, "L12": 43.59, "L13": 45.85, "L14": 48.23, "L15": 51.33, "L16": 54.02, "E1": 2.98, "E2": 8.41, "E3": 11.91, "E4": 17.24, "E5": 22.35, "E6": 26.24, "E7": 29.84, "E8": 33.84, "E9": 37.05, "E10": 39.42, "E11": 42.59, "E12": 45.65, "E13": 47.93, "E14": 51.08, "E15": 53.72, "E16": 59.82}
music = np.zeros(N); sfx = np.zeros(N); amb = np.zeros(N)
def pad(t0, t1, notes, g, buf=None):
    d = t1 - t0; tb = tt(d); x = np.zeros(len(tb))
    for m in notes: x += np.sin(2 * np.pi * note(m) * tb) + 0.3 * np.sin(2 * np.pi * note(m) * 2.003 * tb)
    e = np.minimum(1, tb / 0.8) * np.minimum(1, (d - tb) / 0.8); put(music if buf is None else buf, lp(x, 0.2) * e, t0, g, True)
def bounce(a, b, g, notes=(60, 64, 67, 64), step=0.25):
    x = a; i = 0
    while x < b - 0.2: put(music, pluck(note(notes[i % len(notes)]), 0.35, 0.997), x, g, True); x += step; i += 1
CUT, BACK = T['CUT'], T['BACK']
# comedy bed (bouncy plucks); crime-doc drone; everything stops dead at the cut
bounce(0.1, T['L2'] - 0.1, 0.05); pad(T['L2'] - 0.2, T['L3'], [38, 45, 50, 53], 0.05); bounce(T['L3'], T['STREET'], 0.045, (62, 65, 69, 65))
pad(T['STREET'], T['L7'], [40, 47, 52], 0.04); bounce(T['L7'], T['MUTE'], 0.05, (64, 67, 71, 67), 0.18)
pad(T['MUTE'], CUT, [48, 52, 55, 60], 0.035)
bounce(BACK + 0.05, T['BALC'], 0.045); pad(T['BALC'], DUR, [43, 50, 55, 59], 0.04); bounce(T['END'], DUR - 3.2, 0.04, (67, 71, 74, 71))
# living-room ambience (TV static, then the series), the fridge hum during the mute
d = T['TVON']; put(amb, lp(noise(d), 0.9) * 0.6, 0.0, 0.03)
d = T['STREET'] - T['TVON']; tb = tt(d); put(amb, (np.sin(2 * np.pi * 220 * tb) * 0.3 + lp(noise(d), 0.1)) * (0.6 + 0.4 * np.sin(2 * np.pi * 1.3 * tb)), T['TVON'], 0.03)
d = CUT - T['MUTE']; tb = tt(d); put(amb, (np.sin(2 * np.pi * 50 * tb) + 0.5 * np.sin(2 * np.pi * 100 * tb)) * np.minimum(1, tb), T['MUTE'], 0.05)
# cushions flying, the crime sting, the sofa rummage
for k in range(5): put(sfx, lp(noise(0.15), 0.3) * np.exp(-tt(0.15) * 18), 0.4 + k * 0.5, 0.25)
d = 1.2; tb = tt(d); put(sfx, (sq(note(50), d, 0.3) + sq(note(51), d, 0.3)) * np.exp(-tb * 3), T['L2'] - 0.1, 0.05)
for k in range(6): put(sfx, lp(noise(0.08), 0.5) * np.exp(-tt(0.08) * 30), T['L3'] - 0.2 + k * 0.12, 0.15)
# invention reveal, the big red button, the TV pop
for k, n in enumerate([72, 76, 79, 84]): put(sfx, sq(note(n), 0.1, 0.25) * env_adsr(int(0.1 * SR)), T['L4'] + 0.9 + k * 0.08, 0.05)
put(sfx, lp(noise(0.03), 0.9) * np.exp(-tt(0.03) * 150), T['PRESS'], 0.5); put(sfx, np.sin(2 * np.pi * 880 * tt(0.15)) * np.exp(-tt(0.15) * 20), T['PRESS'], 0.08)
d = 0.4; tb = tt(d); put(sfx, np.sin(2 * np.pi * (2000 - 3000 * tb) * tb) * np.exp(-tb * 8), T['TVON'], 0.08)
# the 128 wakes up and drives off alone; night crickets on the street
for k in range(3): d = 0.35; tb = tt(d); put(sfx, lp(sq(45, d, 0.5), 0.2) * np.exp(-tb * 6), T['CARON'] + k * 0.4, 0.15)
d = T['L7'] - T['CARON'] - 1.2; tb = tt(d); put(sfx, lp(sq(55 + 25 * tb / d, d, 0.5), 0.15) * np.minimum(1, tb), T['CARON'] + 1.2, 0.12)
for k in range(int((T['L7'] - T['STREET']) * 3)): put(amb, np.sin(2 * np.pi * 4600 * tt(0.12)) * (np.sin(2 * np.pi * 30 * tt(0.12)) > 0) * np.exp(-tt(0.12) * 18), T['STREET'] + k / 3, 0.03)
# the building shakes: rumble + rattles
d = T['E7'] - T['L7'] + 0.4; tb = tt(d); put(sfx, lp(noise(d), 0.03) * 3 * np.minimum(1, tb * 3) * np.minimum(1, (d - tb) * 3), T['L7'] - 0.2, 0.2)
for k in range(14): put(sfx, np.sin(2 * np.pi * 2600 * tt(0.05)) * np.exp(-tt(0.05) * 60), T['L7'] + k * 0.22 + rs.uniform(0, 0.1), 0.04)
# MUTE: a click + the room goes quiet
put(sfx, lp(noise(0.03), 0.9) * np.exp(-tt(0.03) * 150), T['MUTE'], 0.45); put(sfx, sq(note(60), 0.12, 0.25) * env_adsr(int(0.12 * SR)), T['MUTE'] + 0.05, 0.05)
# the narrator is cut dead: one click, then NOTHING until Hamada speaks
put(sfx, lp(noise(0.03), 0.9) * np.exp(-tt(0.03) * 150), CUT - 0.01, 0.5)
# the slipper bonk + stars
d = 0.3; tb = tt(d); put(sfx, np.sin(2 * np.pi * (300 - 500 * tb) * tb) * np.exp(-tb * 12), T['BONK'], 0.35)
for k, n in enumerate([84, 88, 91, 88, 84]): put(sfx, np.sin(2 * np.pi * note(n) * tt(0.3)) * np.exp(-tt(0.3) * 8), T['BONK'] + 0.15 + k * 0.1, 0.04)
# balcony: cold wind, the counter +1 ding, end-card meters
d = DUR - T['BALC']; tb = tt(d); put(amb, lp(noise(d), 0.04) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.3 * tb)) * 3, T['BALC'], 0.04)
put(sfx, np.sin(2 * np.pi * 1568 * tt(0.5)) * np.exp(-tt(0.5) * 7), T['L14'] + 2.5, 0.06)
for k in range(3): put(sfx, sq(note(72 + k * 4), 0.1, 0.25) * env_adsr(int(0.1 * SR)), T['END'] + 0.3 + k * 1.6, 0.05)
put(sfx, np.sin(2 * np.pi * 1760 * tt(0.7)) * np.exp(-tt(0.7) * 5), DUR - 3.0, 0.05)
# hard silence: nothing at all between the cut and Hamada's line
for buf in (music, sfx, amb): buf[int((CUT + 0.03) * SR):int((BACK - 0.02) * SR)] = 0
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
