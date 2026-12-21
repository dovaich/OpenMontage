# music (maqsum groove + oud/qanun plucks in hijaz) + SFX for «الغسالة النووية», ducked under the dialogue. usage: python3 sfx.py
import json, wave, numpy as np
from scipy.signal import lfilter, butter, sosfilt
SR = 44100; raw = open('lines.js').read()[len('window.LINES_DATA='):].split('\nwindow.CUES='); D = json.loads(raw[0].rstrip(';')); C = json.loads(raw[1].rstrip(';')); M = json.load(open('marks.json')); L = D['lines']; DUR = D['dur']; N = int(DUR * SR) + SR
rs = np.random.RandomState(7); T = lambda d: np.arange(int(d * SR)) / SR
music = np.zeros((N, 2)); sfx = np.zeros((N, 2))
def put(b, x, t, g=1.0, pan=0.0):
    i = int(t * SR); x = x[:max(0, N - i)]; 
    if i < 0 or not len(x): return
    b[i:i + len(x), 0] += x * g * min(1, 1 - pan); b[i:i + len(x), 1] += x * g * min(1, 1 + pan)
def lp(x, f): return sosfilt(butter(2, f, fs=SR, output='sos'), x)
def hp(x, f): return sosfilt(butter(2, f, 'hp', fs=SR, output='sos'), x)
def bp(x, a, b): return sosfilt(butter(2, [a, b], 'band', fs=SR, output='sos'), x)
def nz(d): return rs.uniform(-1, 1, int(d * SR))
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
def ks(n, d, damp=0.995, br=0.5):  # Karplus-Strong through lfilter
    p = int(SR / hz(n)); x = np.zeros(int(d * SR)); b = lp(rs.uniform(-1, 1, p), 2500 + 6000 * br); x[:p] = b; a = np.zeros(p + 2); a[0] = 1; a[p] = -damp * 0.5; a[p + 1] = -damp * 0.5; return lfilter([1], a, x)
cache = {}
def oud(n, d=0.9): 
    if (n, d) not in cache: cache[(n, d)] = ks(n, d, 0.993, 0.35) + 0.5 * ks(n, d, 0.992, 0.3)
    return cache[(n, d)]
def bell(n, d=1.2): t = T(d); f = hz(n); return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6) + 0.2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 12)) * np.exp(-t * 3.6)
def dum(): t = T(0.32); return np.sin(2 * np.pi * (78 * t + 9 * (1 - np.exp(-t * 26)))) * np.exp(-t * 11) + 0.25 * lp(nz(0.32), 700) * np.exp(-t * 60)
def tek(): t = T(0.11); return hp(nz(0.11), 1900) * np.exp(-t * 52) * 0.6 + np.sin(2 * np.pi * 430 * t) * np.exp(-t * 60) * 0.45
def riq(): t = T(0.07); return hp(nz(0.07), 6500) * np.exp(-t * 60)
DU, TE, RI = dum(), tek(), riq(); HIJ = [62, 63, 66, 67, 69, 70, 72, 74]
def groove(a, b, bpm=112, g=1.0, mel=None, bass=True, start=0):
    s = 60 / bpm / 2; k = 0; t = a
    while t < b - 0.05:
        q = k % 8
        if q in (0, 4): put(music, DU, t, 0.34 * g)
        if q in (1, 3, 6): put(music, TE, t, 0.2 * g, 0.2)
        put(music, RI, t, (0.06 if k % 2 else 0.1) * g, -0.3)
        if q == 7: put(music, RI, t + s / 2, 0.06 * g, -0.3)
        if bass and q in (0, 3, 4, 6): put(music, lp(oud(38 if (k // 16) % 2 == 0 else (43 if q < 4 else 39), 0.5), 500), t, 0.4 * g)
        if mel:
            n = mel[k % len(mel)]
            if n is not None: put(music, oud(HIJ[n], 0.7), t + rs.uniform(0, 0.006), 0.13 * g, 0.15)
        t += s; k += 1
def pad(a, b, ns, g, bright=900):
    d = b - a; t = T(d); x = sum(np.sin(2 * np.pi * hz(n) * t + rs.uniform(0, 6)) + 0.5 * np.sin(2 * np.pi * hz(n) * 1.004 * t) + 0.25 * np.sign(np.sin(2 * np.pi * hz(n) * 0.998 * t)) for n in ns); e = np.minimum(1, t / 0.5) * np.minimum(1, (d - t) / 0.4); put(music, lp(x, bright) * e, a, g)
def whoosh(d, f0, f1): 
    x = nz(d); t = T(d); n = 12; o = np.zeros(len(x)); 
    for i in range(n):
        c = f0 * (f1 / f0) ** (i / (n - 1)); w = np.clip(1 - np.abs(t / d * (n - 1) - i), 0, 1); o += bp(x, c * 0.7, c * 1.4) * w
    return o * np.sin(np.pi * t / d) ** 0.7
def plop(f=300): t = T(0.09); return np.sin(2 * np.pi * (f * t + 900 * t * t)) * np.exp(-t * 30) + 0.3 * lp(nz(0.09), 1200) * np.exp(-t * 50)
def thud(g=1): t = T(0.4); return np.sin(2 * np.pi * (52 * t + 5 * (1 - np.exp(-t * 30)))) * np.exp(-t * 9) + lp(nz(0.4), 380) * np.exp(-t * 16) * 0.9
def boing(): t = T(0.5); return np.sin(2 * np.pi * (190 * t + 14 * np.sin(2 * np.pi * 9 * t) / 9)) * np.exp(-t * 6)
def ding(n=84, d=0.8): return bell(n, d)
m1 = [3, None, 2, 1, 0, None, 1, None, 2, None, 3, 2, 1, None, 0, None, 4, None, 3, 2, 3, None, 2, None, 1, 2, 1, None, 0, None, None, None]
m2 = [4, 5, 4, 3, 2, 3, 2, 1, 0, None, 0, None, 2, None, 4, None]
v = M
# music map
groove(0.0, v['T_SHEET'] - 0.55, 112, 0.85, m1)
groove(v['T_SHEET'] + 0.35, v['T4'] - 0.05, 118, 1.05, m2)
groove(v['T4'], v['T_BTN'] - 0.75, 104, 0.6, m1)
pad(v['T_WAKE'], v['T_SUCK'], [38, 39, 45], 0.05, 500)
for i, t in enumerate(np.arange(v['T_WAKE'], v['T_SUCK'], 0.42)): put(music, lp(oud(38 + (i % 4 == 3), 0.4), 600), t, 0.4); put(music, TE, t + 0.21, 0.08)
pad(v['T_SUCK'], v['T_GULP'], [50, 51, 57, 63], 0.07, 1500)
groove(v['T8'] - 0.05, v['T_TUN'] - 0.1, 156, 0.75, m2)
# sock land: qanun-like bells, airy pad
W0, W1 = v['T_WORLD'], v['T11']; pad(W0 + 0.6, W1, [50, 57, 62, 66], 0.03, 1400); arp = [62, 66, 69, 74, 78, 74, 69, 66, 63, 67, 70, 75, 79, 75, 70, 67]
for i, t in enumerate(np.arange(W0 + 0.7, W1 - 0.2, 0.235)): put(music, bell(arp[i % 16] + 12, 1.3), t, 0.035, 0.6 * np.sin(i * 0.8))
for i, t in enumerate(np.arange(v['T10'], W1 - 0.2, 0.94)): put(music, oud([50, 55, 51, 50][i % 4], 1.2), t, 0.18)
groove(v['T11'], v['T_OUT'] - 0.05, 132, 0.95, m2); pad(v['T_GLOVE'], v['T_OUT'], [50, 57, 62, 66, 69], 0.055, 2600)
# after the blast
for i, n in enumerate([74, 78, 81, 86]): put(music, bell(n, 1.0), v['T12'] + 0.32 + i * 0.09, 0.09)
groove(v['T12'] + 0.1, v['T13'] - 0.1, 118, 0.7, m2); pad(v['T13'], v['T14'], [38, 45], 0.09, 420)
for i, t in enumerate(np.arange(v['T13'] + 0.1, v['T14'] - 0.2, 0.5)): put(sfx, hp(TE, 1500), t, 0.12, 0.3 if i % 2 else -0.3)
pad(v['T14'], v['T15'] + 0.3, [50, 57, 62, 65], 0.03, 1000)
for i, n in enumerate([62, 66, 67, 69, 67, 66, 63, 62]): put(music, oud(n, 1.5), v['T14'] + 0.15 + i * 0.45, 0.15)
groove(v['T15'] + 0.05, DUR - 3.1, 112, 0.9, m1); put(music, oud(50, 2.5), DUR - 3.1, 0.35); put(music, bell(86, 2.5), DUR - 3.05, 0.08); put(music, DU, DUR - 3.1, 0.5)
# --- effects ---
put(sfx, whoosh(0.5, 400, 2400), v['T_TOSS'] - 0.1, 0.5)
for i in range(26): put(sfx, plop(rs.uniform(180, 420)), v['T_TOSS'] + 0.75 + rs.uniform(0, 1.0) * (v['T2'] - v['T_TOSS'] - 0.8), rs.uniform(0.05, 0.15), rs.uniform(-0.6, 0.6))
for k in range(3): put(sfx, plop(230), v['T2'] + 0.35 + k * 0.35, 0.16)
put(sfx, whoosh(0.7, 300, 1800), v['T2'] + 3.75, 0.2)
for k in range(8): put(sfx, plop(500 + 60 * k), L[0]['vox'][0][0] + k * 0.085, 0.05)
s = v['T_SHEET']; put(sfx, whoosh(0.75, 250, 3800), s, 0.8); put(sfx, bell(74, 1.4), s + 0.25, 0.12); put(sfx, bell(81, 1.6), s + 0.33, 0.12); put(sfx, bell(86, 2), s + 0.41, 0.12)
for k, n in enumerate([74, 78, 81]): put(sfx, ding(n + 12, 0.5), C['card'] + k * 0.07, 0.05)
put(sfx, boing(), L[3]['t1'] - 0.1, 0.18)
b = v['T_BTN']; put(sfx, whoosh(0.35, 500, 1200), b - 0.5, 0.15); put(sfx, thud(), b, 0.45); put(sfx, hp(nz(0.03), 2000) * np.exp(-T(0.03) * 120), b, 0.5)
def motor(d, f0, f1, g=1): t = T(d); ph = 2 * np.pi * np.cumsum(np.linspace(f0, f1, len(t))) / SR; return lp(np.sign(np.sin(ph)) + 0.6 * np.sin(ph * 2.01) + 0.5 * nz(d), 520) * (0.75 + 0.25 * np.sin(ph / 6)) * np.minimum(1, t * 5) * np.minimum(1, (d - t) * 8) * g
put(sfx, motor(v['T6'] - v['T_WAKE'], 28, 62), v['T_WAKE'], 0.24); put(sfx, bell(50, 1.2), v['T_WAKE'], 0.2); put(sfx, boing(), v['T_WAKE'] + 0.05, 0.25)
put(sfx, motor(v['T_SUCK'] - v['T6'], 50, 50), v['T6'], 0.1)
u0 = v['T6'] - 0.3
for i in range(1, int((v['T_SUCK'] - u0) * 2.3) + 1): put(sfx, thud(), u0 + i / 2.3, 0.42, 0.25 if i % 2 else -0.25); put(sfx, bp(nz(0.05), 2000, 5000) * np.exp(-T(0.05) * 70), u0 + i / 2.3, 0.12)
g = v['T_GULP']; d = g - v['T_SUCK']; put(sfx, whoosh(d + 0.1, 300, 5200), v['T_SUCK'], 1.0); put(sfx, motor(d, 60, 190), v['T_SUCK'], 0.26); put(sfx, thud(), g + 0.05, 0.9); t = T(0.28); put(sfx, np.sin(2 * np.pi * (420 * t - 640 * t * t)) * np.exp(-t * 7), g + 0.08, 0.4)
t = T(0.5); burp = lp(np.sign(np.sin(2 * np.pi * (74 * t - 24 * t * t) + 2.4 * np.sin(2 * np.pi * 27 * t))), 620) * np.sin(np.pi * t / 0.5) ** 0.5; put(sfx, burp, g + 0.36, 0.42)
put(sfx, motor(v['T_TUN'] - v['T8'], 90, 130), v['T8'], 0.14)
put(sfx, whoosh(1.35, 500, 3400), v['T_TUN'] - 0.12, 0.75); t = T(1.1); put(sfx, np.sin(2 * np.pi * (300 * t + 60 * np.sin(2 * np.pi * 3 * t) / 3 + 260 * t * t)) * np.sin(np.pi * t / 1.1), v['T_TUN'], 0.1)
put(sfx, thud(), W0 + 0.26, 0.7); 
for i in range(9): put(sfx, plop(rs.uniform(200, 420)), W0 + 0.3 + i * 0.07, 0.12, rs.uniform(-.5, .5))
c = L[8]['vox'][1][0]
for i, n in enumerate([74, 78, 81, 86, 90]): put(sfx, bell(n, 2.0), c - 0.1 + i * 0.07, 0.07, -0.4 + i * 0.2)
put(sfx, boing(), v['T10'] + 0.05, 0.2); put(sfx, bell(93, 0.5), v['T11'] + 0.25, 0.1); put(sfx, bell(98, 0.6), v['T11'] + 0.33, 0.1)
gl = C['glove']; put(sfx, whoosh(0.55, 2600, 250), gl - 0.05, 0.9); put(sfx, thud(), gl + 0.42, 0.8); put(sfx, whoosh(v['T_OUT'] - gl - 0.5, 300, 3600), gl + 0.5, 0.75)
o, bm = v['T_OUT'], v['T_BOOM']; dd = bm - o - 0.16; put(sfx, motor(dd, 55, 260), o, 0.3); t = T(dd); put(sfx, np.sin(2 * np.pi * (200 * t + 420 * t * t)) * (t / dd) ** 2, o, 0.16)
t = T(1.6); blast = lp(nz(1.6), 900) * np.exp(-t * 3.4) + np.sin(2 * np.pi * (44 * t + 7 * (1 - np.exp(-t * 14)))) * np.exp(-t * 3.2) * 1.3; put(sfx, blast, bm, 0.95); put(sfx, whoosh(1.1, 3000, 300), bm + 0.05, 0.6)
for i in range(60): put(sfx, plop(rs.uniform(140, 420)), bm + 0.3 + rs.uniform(0, 1) ** 0.8 * 1.9, rs.uniform(0.05, 0.2), rs.uniform(-0.8, 0.8))
put(sfx, whoosh(0.35, 400, 1500), v['T12'], 0.3); put(sfx, plop(300), v['T12'] + 0.1, 0.35); put(sfx, boing(), v['T13'] + 0.1, 0.12)
for k in range(int((v['T15'] - v['T14']) * 2.4)): t = T(0.16); put(sfx, np.sin(2 * np.pi * 4500 * t) * (np.sin(2 * np.pi * 34 * t) > 0) * np.exp(-t * 14), v['T14'] + 0.1 + k / 2.4, 0.022, 0.5 if k % 2 else -0.4)
t = T(v['T15'] - v['T14']); put(sfx, lp(nz(len(t) / SR + 0.001)[:len(t)], 350) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.35 * t)), v['T14'], 0.05)
for i, k in enumerate([0, 2, 4]): 
    for j in range(10): put(sfx, plop(420 + j * 45), L[14]['vox'][k][0] + j / 9, 0.06)
    put(sfx, ding(86 + i * 3, 0.7), L[14]['vox'][k][0] + 1.05, 0.08)
nm = v['T_NOM']; put(sfx, whoosh(0.55, 500, 2600), nm - 0.1, 0.4); put(sfx, thud(), nm + 0.55, 0.5); put(sfx, burp, nm + 0.72, 0.36)
# half a breath of total silence right before the blast
mix_cut = (int((bm - 0.16) * SR), int((bm - 0.005) * SR)); music[mix_cut[0]:mix_cut[1]] = 0; sfx[mix_cut[0]:mix_cut[1]] = 0
w = wave.open('../assets/audio/dialogue.wav'); dia = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768; dia = np.pad(dia, (0, max(0, N - len(dia))))[:N]
e = np.sqrt(np.convolve(dia ** 2, np.ones(2205) / 2205, 'same')); duck = np.convolve(1 - np.clip(e / 0.05, 0, 1), np.ones(6000) / 6000, 'same')
def room(x):  # short room so voices sit in the scene
    y = x.copy()
    for dl, gn in ((1103, .10), (1709, .08), (2593, .055), (3701, .035)): y[dl:] += x[:-dl] * gn
    return y
dr = room(dia); mus = music * (0.30 + 0.70 * duck[:, None]); fx = sfx * (0.5 + 0.5 * duck[:, None]); st = dr[:, None] * 1.0 + mus * 0.62 + fx * 0.72; st = np.tanh(st[:int(DUR * SR)] * 1.02) / np.tanh(1.02)
pk = np.abs(st).max(); st = st / max(1, pk / 0.96); r = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9); sp = e[:len(st)] > 0.03
print('peak %.2f | speech: voice %.1f dB vs bed %.1f dB | gaps bed %.1f dB' % (pk, r(dr[:len(st)][sp]), r((mus * .62 + fx * .72)[:len(st)][sp]), r((mus * .62 + fx * .72)[:len(st)][~sp])))
o2 = wave.open('../assets/audio/final_mix.wav', 'wb'); o2.setnchannels(2); o2.setsampwidth(2); o2.setframerate(SR); o2.writeframes((st * 32767).astype(np.int16).tobytes()); o2.close()
