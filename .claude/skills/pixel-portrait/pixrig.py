"""
pixrig.py - uses the skeleton that is already inside the MakeHuman/MPFB .glb (joints + skin weights) to pose arms,
hands and fingers in numpy: no Blender, no engine. Everything is expressed as world-space delta rotations of the bind
pose, so there are no local bone frames to worry about.
Character space: y up, faces +z, the character's LEFT side is +x.
"""
import json, math, struct
import numpy as np

FINGERS = ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky')

def rot(axis, a):
    x, y, z = np.asarray(axis, float) / (np.linalg.norm(axis) + 1e-12); c, s = math.cos(a), math.sin(a); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s],
                     [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])

def unit(v): return np.asarray(v, float) / (np.linalg.norm(v) + 1e-12)

def between(a, b):
    """shortest rotation taking direction a to direction b"""
    a, b = unit(a), unit(b); ax = np.cross(a, b); s = np.linalg.norm(ax)
    return np.eye(3) if s < 1e-9 else rot(ax, math.atan2(s, a @ b))

def load_skin(path):
    """-> (joint names, bind positions, {mesh part name: (joint index Nx4, weights Nx4)})"""
    b = open(path, 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + L]); bin0 = 28 + L
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]
        n = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
        dt = {5126: np.float32, 5123: np.uint16, 5121: np.uint8}[a['componentType']]
        return np.frombuffer(b, dt, a['count'] * n, bin0 + v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], n)
    if not j.get('skins'): return None
    sk = j['skins'][0]
    ibm = acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float)
    pos = np.linalg.inv(ibm)[:, :3, 3]
    names = [j['nodes'][i]['name'].split(':')[-1] for i in sk['joints']]
    W = {}
    for node in j['nodes']:
        if 'mesh' not in node: continue
        for p in j['meshes'][node['mesh']]['primitives']:
            if 'JOINTS_0' not in p['attributes']: continue
            w = acc(p['attributes']['WEIGHTS_0']).astype(float); w = w / np.maximum(w.sum(1, keepdims=True), 1e-9)
            W[j['materials'][p['material']]['name'].split('.')[-1]] = (acc(p['attributes']['JOINTS_0']).astype(int), w)
    return names, pos, W

class Arms:
    """two-bone IK arms + curled fingers. pose = {'Left': dict(wrist=, pole=, fingers=, palm=, curl=), 'Right': ...}"""
    def __init__(self, names, pos):
        self.ix = {n: i for i, n in enumerate(names)}; self.pos = pos; self.n = len(names)

    def solve(self, pose):
        Rm = np.repeat(np.eye(3)[None], self.n, 0); new = self.pos.copy()
        p = lambda n: self.pos[self.ix[n]]
        def put(n, R, at): Rm[self.ix[n]] = R; new[self.ix[n]] = at
        for side, q in pose.items():
            sd = 1 if side == 'Left' else -1
            clav, sh, el, wr = p(side + 'Shoulder'), p(side + 'Arm'), p(side + 'ForeArm'), p(side + 'Hand')
            R0 = rot([0, 0, 1], -sd * q.get('shrug', 0.10)); put(side + 'Shoulder', R0, clav)
            S = clav + R0 @ (sh - clav)
            a, b = np.linalg.norm(el - sh), np.linalg.norm(wr - el)
            T = np.asarray(q['wrist'], float); d = T - S; D = min(np.linalg.norm(d), (a + b) * 0.995); u = unit(d); T = S + u * D
            ca = np.clip((a * a + D * D - b * b) / (2 * a * D), -1, 1)
            pole = np.asarray(q.get('pole', (sd * 0.4, -1, -0.5)), float); pole = unit(pole - (pole @ u) * u)
            E = S + u * a * ca + pole * a * math.sqrt(1 - ca * ca)
            # upper arm: swing to the new direction, then twist so the elbow hinge matches the bend plane
            def aligned(d0, h0, d1, h1):
                f = lambda d_, h_: np.stack([unit(d_), unit(h_ - (h_ @ unit(d_)) * unit(d_)), np.cross(unit(d_), unit(h_ - (h_ @ unit(d_)) * unit(d_)))], 1)
                return f(d1, h1) @ f(d0, h0).T
            h0 = np.cross(el - sh, wr - el); h1 = np.cross(E - S, T - E)
            Ra = aligned(el - sh, h0, E - S, h1); put(side + 'Arm', Ra, S)
            # hand frame: fingers direction + palm normal
            fing0 = unit(p(side + 'HandMiddle1') - wr)
            across0 = p(side + 'HandIndex1') - p(side + 'HandPinky1')
            palm0 = -unit(np.cross(across0, fing0)) * sd
            Rh = aligned(fing0, palm0, np.asarray(q['fingers'], float), np.asarray(q['palm'], float))
            Rf = aligned(wr - el, h0, T - E, h1)
            # the forearm takes half of the hand's twist about its own axis (radius over ulna)
            ax = unit(T - E); rel = Rh @ Rf.T
            anti = np.array([rel[2, 1] - rel[1, 2], rel[0, 2] - rel[2, 0], rel[1, 0] - rel[0, 1]])
            tw = 2 * math.atan2(anti @ ax, max(1 + np.trace(rel), 1e-6))
            Rf = rot(ax, np.clip(tw, -2, 2) * 0.5) @ Rf
            put(side + 'ForeArm', Rf, E); put(side + 'Hand', Rh, T)
            curl = q.get('curl', 0.3)
            axis0 = unit(across0)                                   # knuckle line in the bind pose
            for f in FINGERS:
                R, prev0, prev1 = Rh, wr, T
                for k in (1, 2, 3):
                    n = f'{side}Hand{f}{k}'
                    if n not in self.ix: break
                    at = prev1 + R @ (p(n) - prev0)
                    c = curl * (0.45 if f == 'Thumb' else (0.8, 1.0, 0.7)[k - 1])
                    R = R @ rot(axis0, -c * sd if f != 'Thumb' else -c * sd * 0.5)
                    put(n, R, at); prev0, prev1 = p(n), at
        return Rm, new

    def arm_mask(self, J, W):
        arm = np.array([any(k in n for k in ('Shoulder', 'Arm', 'Hand')) for n in self.ix])
        return (W * arm[J]).sum(1) > 1e-4

    def apply(self, P, N, J, W, sol, sel=None):
        """linear blend skinning of the vertices the arms move"""
        Rm, new = sol
        sel = self.arm_mask(J, W) if sel is None else sel
        P, N = P.copy(), N.copy(); v, n, jj, ww = P[sel], N[sel], J[sel], W[sel]
        vo = np.zeros_like(v); no = np.zeros_like(n)
        for k in range(jj.shape[1]):
            R = Rm[jj[:, k]]; w = ww[:, k:k + 1]
            vo += w * (np.einsum('nij,nj->ni', R, v - self.pos[jj[:, k]]) + new[jj[:, k]])
            no += w * np.einsum('nij,nj->ni', R, n)
        P[sel] = vo; N[sel] = no / (np.linalg.norm(no, axis=1, keepdims=True) + 1e-12)
        return P, N
