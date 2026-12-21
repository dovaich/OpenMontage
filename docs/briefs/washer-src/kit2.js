// =====================================================================
// kit2: look upgrade for the family episodes (same low-poly style).
// 1080x1920 + antialias, expressive faces, fingers, soft key light, socks
// needs engine8 (HI-RES build, see build.py) + vertical_common
// =====================================================================
scene.add(samir.root); [mom, dad, son, samir].forEach(c => c.root.visible = false); cane.visible = false;
room.visible = false; balcony.visible = false; bath.visible = false; kitchen.visible = false; dtable.visible = false;
[ambient, moon, tvLight, hallLight, balcLight, fill, roomLight, bathLight, kitLight].forEach(l => l.intensity = 0);
camera.far = 400;
const hemi = new THREE.HemisphereLight(0xffffff, 0x887766, 1); scene.add(hemi);
const key = new THREE.DirectionalLight(0xffffff, 1); scene.add(key); scene.add(key.target);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; key.shadow.radius = 5;
function setKey(at, off, span, col, inten, skyC, gndC, hi) { key.target.position.copy(at); key.position.copy(at).add(off); const c = key.shadow.camera; c.left = c.bottom = -span; c.right = c.top = span; c.near = 0.5; c.far = off.length() + span * 3; c.updateProjectionMatrix(); key.color.setHex(skyC === null ? 0xffffff : col); key.intensity = inten; hemi.color.setHex(skyC); hemi.groundColor.setHex(gndC); hemi.intensity = hi; }
function enableShadows() { scene.traverse(o => { if (o.isMesh) { const m = o.material; const bm = m && (m.isMeshBasicMaterial || m.transparent); if (o.userData.noCast) { o.castShadow = false; } else o.castShadow = !bm; o.receiveShadow = !(m && m.isMeshBasicMaterial); } }); }
const smoothTex = (t) => { t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; return t; };

// ---------- faces v2: same pixel-face idea, finer grid, gaze + blink + graded mouth ----------
drawFace = function (g, s, eyes, mouth, o = {}) {
  const u = s / 32, brow = o.browCol || '#2a1608', P2 = Math.PI * 2, lk = o.look || [0, 0], bl = o.blink || 0;
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * u, y * u, w * u, h * u); };
  const E = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x * u, y * u, rx * u, ry * u, 0, 0, P2); g.fill(); };
  const B = (cx, cy, w, th, rot) => { g.save(); g.translate(cx * u, cy * u); g.rotate(rot); g.fillStyle = brow; g.beginPath(); g.moveTo(-w / 2 * u, th * 0.35 * u); g.quadraticCurveTo(0, -th * 1.1 * u, w / 2 * u, th * 0.35 * u); g.lineTo(w / 2 * u, th * u); g.quadraticCurveTo(0, -th * 0.1 * u, -w / 2 * u, th * u); g.fill(); g.restore(); };
  if (o.blush) { E(6, 18.5, 2.6, 1.4, 'rgba(255,90,80,0.45)'); E(26, 18.5, 2.6, 1.4, 'rgba(255,90,80,0.45)'); }
  const C = { //  rx  ry  pupil  browY browRot(+ = angry) lid
    wide: [4.3, 4.9, 1.5, 4.6, -0.08, 0], pin: [4.4, 4.9, 0.8, 4.4, -0.22, 0], open: [3.5, 3.6, 1.8, 6.6, 0, 0.08], angry: [3.6, 3.1, 1.6, 8.2, 0.42, 0.22], menace: [3.9, 2.7, 1.5, 9.0, 0.5, 0.42],
    sad: [3.4, 3.6, 1.8, 6.6, -0.38, 0.1], tears: [3.4, 3.6, 1.8, 6.6, -0.42, 0.1], smug: [3.5, 3.0, 1.7, 6.8, 0.06, 0.48], tired: [3.5, 3.0, 1.7, 8.0, -0.05, 0.52], side: [3.5, 3.4, 1.7, 7.2, 0.1, 0.25], sparkle: [4.2, 4.6, 3.0, 4.6, -0.1, 0], flat: [3.6, 2.4, 1.6, 8.2, 0, 0.6] }[eyes] || null;
  for (const [cx, sd] of [[10, -1], [22, 1]]) {
    if (!C) {
      g.strokeStyle = '#1a0c06'; g.lineWidth = 1.1 * u; g.lineCap = 'round'; g.beginPath();
      if (eyes === 'happy') { g.arc(cx * u, 14.5 * u, 3.1 * u, Math.PI * 1.12, Math.PI * 1.88); }
      else if (eyes === 'closed') { g.arc(cx * u, 10.5 * u, 3.4 * u, Math.PI * 0.2, Math.PI * 0.8); }
      else if (eyes === 'dizzy') { for (let a = 0; a < 13; a += 0.3) g.lineTo((cx + Math.cos(a + (o.spin || 0)) * a * 0.3) * u, (12.5 + Math.sin(a + (o.spin || 0)) * a * 0.3) * u); }
      else { g.moveTo((cx - 2.5) * u, 10 * u); g.lineTo((cx + 2.5) * u, 15 * u); g.moveTo((cx + 2.5) * u, 10 * u); g.lineTo((cx - 2.5) * u, 15 * u); }
      g.stroke(); B(cx, 6.4, 7.5, 1.7, 0); continue;
    }
    const [rx, ry, pr, by, br, lid] = C, cy = 12.5, close = Math.min(1, lid + bl);
    g.save(); g.beginPath(); g.ellipse(cx * u, cy * u, rx * u, ry * u, 0, 0, P2); g.clip();
    E(cx, cy, rx, ry, '#fff'); const px = cx + lk[0] * (rx - pr * 0.7), py = cy + lk[1] * (ry - pr * 0.7) + lid * 0.8; E(px, py, pr, pr * 1.12, '#1c0f08'); E(px - pr * 0.35, py - pr * 0.42, pr * 0.36, pr * 0.36, '#fff'); if (eyes === 'sparkle') { E(px + pr * 0.4, py + pr * 0.4, 0.6, 0.6, '#fff'); E(px - 0.2, py + 1.6, 0.45, 0.45, '#9fe0ff'); }
    if (close > 0.02) R(cx - rx, cy - ry, rx * 2, ry * 2 * close, o.lidCol || '#8a5534'); g.restore();
    g.strokeStyle = '#1a0c06'; g.lineWidth = 0.75 * u; g.beginPath(); const ly = cy - ry + ry * 2 * close; if (close > 0.05) { const hw = rx * Math.sqrt(Math.max(0.05, 1 - Math.pow((ly - cy) / ry, 2))); g.moveTo((cx - hw) * u, ly * u); g.lineTo((cx + hw) * u, ly * u); } else g.ellipse(cx * u, cy * u, rx * u, ry * u, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    const raise = eyes === 'side' || eyes === 'smug' ? (sd > 0 ? -1.4 : 0.4) : 0; B(cx, by + raise - (o.browUp || 0), 8, 1.9, sd * -br);
    if (eyes === 'tears') { E(cx + sd * 1.8, 18 + ((o.drip || 0) % 1) * 5, 0.9, 1.5, '#58b4ff'); }
    if (eyes === 'tired') { g.strokeStyle = 'rgba(70,30,60,0.55)'; g.lineWidth = 0.7 * u; g.beginPath(); g.arc(cx * u, 14.2 * u, 3 * u, 0.5, 2.6); g.stroke(); }
  }
  const my = o.stache ? 23.4 : 22, mc = '#4a0f10', lip = o.lip || null;
  const hole = (w, hh, top) => { g.save(); g.beginPath(); g.roundRect((16 - w / 2) * u, (my - hh * 0.35) * u, w * u, hh * u, Math.min(w, hh) * 0.45 * u); g.fillStyle = mc; g.fill(); g.clip(); if (top) R(16 - w / 2, my - hh * 0.35, w, Math.min(1.4, hh * 0.32), '#fff'); if (hh > 2.6) E(16, my + hh * 0.62, w * 0.32, hh * 0.3, '#d8485a'); g.restore(); if (lip) { g.strokeStyle = lip; g.lineWidth = 0.8 * u; g.beginPath(); g.roundRect((16 - w / 2) * u, (my - hh * 0.35) * u, w * u, hh * u, Math.min(w, hh) * 0.45 * u); g.stroke(); } };
  const line = (pts, w = 1) => { g.strokeStyle = lip || mc; g.lineWidth = w * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(pts[0] * u, pts[1] * u); g.quadraticCurveTo(pts[2] * u, pts[3] * u, pts[4] * u, pts[5] * u); g.stroke(); };
  if (typeof mouth === 'string' && mouth.startsWith('say')) { const [, n, v] = mouth.split(':').map(Number); const k = n / 5; if (n === 0) line([13, my + 0.4, 16, my + 0.7, 19, my + 0.4]); else hole([9, 5.6, 7.4][v || 0] * (0.86 + 0.22 * k), 1.2 + k * [4.6, 5.4, 6][v || 0], v !== 1); }
  else if (mouth === 'scream') hole(12, 8.2, true); else if (mouth === 'o') hole(4, 4.2, false);
  else if (mouth === 'talk1') hole(7.5, 2.4, true); else if (mouth === 'talk2') hole(9, 5, true);
  else if (mouth === 'grin') { g.fillStyle = '#fff'; g.strokeStyle = mc; g.lineWidth = 0.8 * u; g.beginPath(); g.moveTo(9.5 * u, (my - 0.8) * u); g.quadraticCurveTo(16 * u, (my + 0.6) * u, 22.5 * u, (my - 0.8) * u); g.quadraticCurveTo(20.5 * u, (my + 4.4) * u, 16 * u, (my + 4.4) * u); g.quadraticCurveTo(11.5 * u, (my + 4.4) * u, 9.5 * u, (my - 0.8) * u); g.fill(); g.stroke(); }
  else if (mouth === 'fakegrin' || mouth === 'clench') { g.fillStyle = '#fff'; g.strokeStyle = mc; g.lineWidth = 0.8 * u; g.beginPath(); g.roundRect(10 * u, (my - 0.4) * u, 12 * u, 3 * u, 1.2 * u); g.fill(); g.stroke(); for (let i = 1; i < 5; i++) R(10 + i * 2.4 - 0.15, my - 0.2, 0.3, 2.6, '#a88'); R(10.4, my + 0.95, 11.2, 0.3, '#a88'); }
  else if (mouth === 'smile') line([11.5, my - 0.4, 16, my + 3.2, 20.5, my - 0.4], 1.1); else if (mouth === 'evil') line([11, my + 1, 17, my + 2.4, 21.5, my - 1.2], 1.1);
  else if (mouth === 'frown') line([11.8, my + 2, 16, my - 1.2, 20.2, my + 2], 1.1); else if (mouth === 'wobble') { g.strokeStyle = mc; g.lineWidth = u; g.beginPath(); for (let x = 11; x <= 21; x += 0.5) g.lineTo(x * u, (my + 0.8 + Math.sin(x * 1.9 + (o.spin || 0)) * 0.7) * u); g.stroke(); }
  else line([12.6, my + 0.4, 16, my + 0.6, 19.4, my + 0.4]);
  if (o.stache) { const c = o.stacheColor || '#171010'; g.fillStyle = c; g.beginPath(); g.moveTo(16 * u, 18.6 * u); g.quadraticCurveTo(22 * u, 17.6 * u, 25.4 * u, 22 * u); g.quadraticCurveTo(21 * u, 22.6 * u, 16 * u, 21.2 * u); g.quadraticCurveTo(11 * u, 22.6 * u, 6.6 * u, 22 * u); g.quadraticCurveTo(10 * u, 17.6 * u, 16 * u, 18.6 * u); g.fill(); }
};
faceTexture = function (eyes, mouth, opts) { const k = eyes + '|' + mouth + '|' + JSON.stringify(opts); if (!faceCache.has(k)) { const t = canvasTex(160, 160, (g, s) => drawFace(g, s, eyes, mouth, opts)); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; if (faceCache.size > 900) { for (const v of faceCache.values()) v.dispose(); faceCache.clear(); } faceCache.set(k, t); } return faceCache.get(k); };
[mom, dad, son, samir].forEach(c => { c.faceMat.alphaTest = 0.02; c.faceMat.depthWrite = false; });
const WHO = new Map([[mom, 'mom'], [dad, 'dad'], [son, 'son'], [samir, 'samir']]);
const FOPT = { mom: { lip: '#a02a3a', blush: true, lidCol: '#a8703f' }, dad: { stache: true, lidCol: '#8f5834' }, son: { lidCol: '#96643f' }, samir: { stache: true, stacheColor: '#efefef', browCol: '#e8e8e8', lidCol: '#a67450' } };
const q = (x, n = 4) => Math.round(x * n) / n;
function blinkAt(t, seed) { const P = 3.1 + seed * 0.37, u = (t + seed * 1.7) % P; return u < 0.16 ? 1 - Math.abs(u - 0.08) / 0.08 : 0; }
function sayMouth(t, big) { const e = clamp((envAt(t) * 0.6 + envAt(t + 0.03) * 0.4) * (big ? 1.25 : 1)); const n = e < 0.07 ? 0 : Math.max(1, Math.min(5, Math.round(e * 5.2))); return `say:${n}:${Math.floor(hash(Math.floor(t * 8) + 3) * 3)}`; }
// ---------- hands with fingers ----------
[mom, dad, son, samir].forEach(c => c.arms.forEach((a, i) => { const m = a.hand.material; a.hand.scale.set(0.95, 0.9, 0.62); a.fingers = []; for (let f = 0; f < 4; f++) { const fg = mesh(box(0.03, 0.095, 0.036), m, -0.05 + f * 0.034, -0.435 + Math.abs(f - 1.4) * 0.008, 0.012, a.el); a.fingers.push(fg); } }));
// ---------- acting: breath, weight shift, beats on every phrase, gaze ----------
let LT = 0;
function act(c, p, rotY, ps, eyes, mouth, o = {}) {
  const who = WHO.get(c), sd = c.cfg.seed, t = LT, on = speakerAt(t) === who && !o.mute; c.root.visible = true; c.root.position.copy(p); c.root.rotation.set(o.rx || 0, rotY, o.rz || 0); const sc = o.s || 1; c.root.scale.set(sc, sc, sc);
  const P = { ...POSE0, ...ps }; const live = o.live ?? 1;
  P.y += Math.sin(t * 2.1 + sd) * 0.006 * live; P.aLz += Math.sin(t * 2.1 + sd) * 0.025 * live; P.aRz += Math.sin(t * 2.1 + sd) * 0.025 * live; P.hz += Math.sin(t * 1.1 + sd) * 0.03 * live; P.twist += Math.sin(t * 0.8 + sd) * 0.03 * live;
  if (on) { const l = LINES.find(l => t >= l.t0 && t < l.t1); const e = envAt(t); let beat = 0; if (l) for (const [a] of l.vox) { const u = t - a; if (u > -0.12 && u < 0.7) beat = Math.max(beat, Math.sin(clamp((u + 0.12) / 0.82) * Math.PI)); } const am = o.amt ?? 1;
    P.hx += (Math.sin(t * 7.3) * 0.05 * e - beat * 0.09) * am; P.hy += Math.sin(t * 2.4 + sd) * 0.09 * am; P.bend += beat * 0.06 * am; P.aRx += beat * 0.32 * am; P.eR += beat * 0.35 * am; P.aLz += beat * 0.14 * am; P.y -= beat * 0.012; }
  applyPose(c, P); c.hips.rotation.z = Math.sin(t * 1.05 + sd) * 0.018 * live;
  const talk = on ? sayMouth(t, o.big) : null; const b = o.noBlink ? 0 : q(blinkAt(t, sd)); const sac = hash(Math.floor(t * 1.3 + sd) + sd); const L = o.look || [(sac - 0.5) * 0.25, 0];
  setFace(c, eyes, talk || mouth, { ...FOPT[who], ...(o.f || {}), look: [q(L[0], 5), q(L[1], 5)], blink: b, browUp: on ? q(envAt(t) * 1.1, 2) : 0 });
}
const faceTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const strideP = (t, a = 0.6, f = 8) => { const s = Math.sin(t * f); return { lL: s * a, lR: -s * a, aLx: -s * a * 0.9, aRx: s * a * 0.9, eL: 0.5, eR: 0.5, y: Math.abs(Math.cos(t * f)) * 0.03 }; };
// eased camera moves with a breath of handheld
function dolly(t, a, b, A, B, ease = easeInOut) { const k = ease(seg(t, a, b)); const n = V(noise1(t * 0.55) * 0.018, noise1(t * 0.6 + 9) * 0.014, 0); cam(VL(A[0], B[0], k).add(n), VL(A[1], B[1], k).add(n.multiplyScalar(0.4)), lerp(A[2], B[2], k)); }

// ---------- socks ----------
function mergeGeo(list) { const pos = []; for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; }
const sockShape = new THREE.Shape(); sockShape.moveTo(-0.055, 0.19); sockShape.lineTo(0.055, 0.19); sockShape.lineTo(0.06, 0.03); sockShape.quadraticCurveTo(0.15, 0.02, 0.17, -0.035); sockShape.quadraticCurveTo(0.17, -0.085, 0.1, -0.085); sockShape.lineTo(-0.02, -0.085); sockShape.quadraticCurveTo(-0.065, -0.07, -0.055, 0.0);
const sockBody = mergeGeo([new THREE.ExtrudeGeometry(sockShape, { depth: 0.045, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.014, bevelSegments: 1, curveSegments: 3 }).translate(0, 0, -0.0225)]);
const sockTrim = mergeGeo([box(0.142, 0.05, 0.088).translate(0, 0.19, 0), box(0.142, 0.022, 0.082).translate(0.001, 0.115, 0), box(0.05, 0.095, 0.084).translate(0.155, -0.038, 0), box(0.05, 0.06, 0.084).translate(-0.05, -0.058, 0)]);
const SOCKC = [0xe8483c, 0x2f7fe0, 0xffc928, 0x35b56a, 0xf07ab0, 0x8a5ad0, 0xff8a34, 0x3cc0c8, 0xf4f0e4, 0x4a5260, 0xb8d84a, 0xc84a7a]; const TRIMC = [0xffffff, 0xffe27a, 0x243a6a, 0xf0503c, 0x9fe0ff, 0x2a2a30];
const _o3 = new THREE.Object3D();
class Socks { constructor(n, seed, parent) { this.n = n; const r = rng(seed); this.r = []; const m1 = M(0xffffff), m2 = M(0xffffff); this.a = new THREE.InstancedMesh(sockBody, m1, n); this.b = new THREE.InstancedMesh(sockTrim, m2, n); for (const x of [this.a, this.b]) { x.frustumCulled = false; parent.add(x); } for (let i = 0; i < n; i++) { const ci = r() * SOCKC.length | 0; let ti = r() * TRIMC.length | 0; this.a.setColorAt(i, new THREE.Color(SOCKC[ci])); if (SOCKC[ci] === 0xf4f0e4 && ti === 0) ti = 3; this.b.setColorAt(i, new THREE.Color(TRIMC[ti])); this.r.push([r(), r(), r(), r(), r(), r()]); } }
  set(i, x, y, z, rx, ry, rz, s = 1) { _o3.position.set(x, y, z); _o3.rotation.set(rx, ry, rz); if (s.length) _o3.scale.set(s[0], s[1], s[2]); else _o3.scale.setScalar(Math.max(0.0001, s)); _o3.updateMatrix(); this.a.setMatrixAt(i, _o3.matrix); this.b.setMatrixAt(i, _o3.matrix); }
  hide(i) { this.set(i, 0, -50, 0, 0, 0, 0, 0.0001); } done() { this.a.instanceMatrix.needsUpdate = true; this.b.instanceMatrix.needsUpdate = true; } show(v) { this.a.visible = this.b.visible = v; } }
function sock2D(g, x, y, s, rot, c1, c2) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.fillStyle = 'rgba(40,10,40,0.35)'; g.beginPath(); g.roundRect(-9, -25, 22, 40, 6); g.fill(); g.fillStyle = c1; g.beginPath(); g.roundRect(-11, -28, 20, 38, 5); g.fill(); g.beginPath(); g.roundRect(-11, -4, 40, 19, 9); g.fill(); g.fillStyle = c2; g.beginPath(); g.roundRect(-12, -29, 22, 9, 3); g.fill(); g.fillRect(-11, -14, 20, 4); g.beginPath(); g.roundRect(19, -4, 10, 19, 6); g.fill(); g.restore(); }
const cssc = (n) => '#' + n.toString(16).padStart(6, '0');
function sockTile(seed, rx, ry) { const t = canvasTex(512, 512, (g) => { g.fillStyle = '#7a4a78'; g.fillRect(0, 0, 512, 512); const r = rng(seed); for (let i = 0; i < 230; i++) { const x = r() * 512, y = r() * 512, s = 1.1 + r() * 0.5, ro = r() * 6.28, a = cssc(SOCKC[r() * SOCKC.length | 0]), b = cssc(TRIMC[r() * TRIMC.length | 0]); for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) if (x + dx > -50 && x + dx < 562 && y + dy > -50 && y + dy < 562) sock2D(g, x + dx, y + dy, s, ro, a, b); } }, [rx, ry]); return smoothTex(t); }

// dialogue box v2: same blue box, bigger text, less screen
drawDialogueV = function (g, t) {
  const L = LINES.find(l => l.s !== 'anno' && t >= l.t0 - 0.05 && t < l.t1 + Math.min(0.35, l.gap_after)); if (!L) return;
  const x = 14, w = W - 28, hh = 142, y = H - hh - 44, k = easeOut(seg(t, L.t0 - 0.05, L.t0 + 0.12)); g.save(); g.translate(0, (1 - k) * 14); g.globalAlpha = k;
  const gr = g.createLinearGradient(0, y, 0, y + hh); gr.addColorStop(0, 'rgba(28,54,176,0.93)'); gr.addColorStop(1, 'rgba(8,14,74,0.95)'); g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, w, hh, 12); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
  portrait(g, x + w - 94, y + 34, L.s, t, 82); const [name, nameEn, col] = NAMES[L.s];
  g.fillStyle = col; g.beginPath(); g.roundRect(x + w - 206, y - 20, 194, 34, 8); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); arText(g, name, x + w - 24, y - 20, 25, '#fff'); pxText(g, nameEn, x + w - 198, y - 7, 8, '#fff', 'left');
  const words = L.ar.split(' '), n = revealCount(L, t); g.font = '33px Lalezar'; g.direction = 'rtl'; const maxW = w - 124, rows = [[]]; words.forEach((wd, i) => { const r = rows[rows.length - 1]; if (r.length && g.measureText([...r.map(q => q[0]), wd].join(' ')).width > maxW) rows.push([[wd, i]]); else r.push([wd, i]); });
  const cr = Math.max(0, rows.findIndex(r => r[0][1] <= n - 1 && r[r.length - 1][1] >= n - 1)), from = Math.max(0, Math.min(cr - 1, rows.length - 2)); rows.slice(from, from + 2).forEach((r, i) => { const s = r.filter(q => q[1] < n).map(q => q[0]).join(' '); if (s) arText(g, s, x + w - 108, y + 17 + i * 42, 33, '#ffffff', 'right'); });
  g.font = '9px PS2P'; g.direction = 'ltr'; const er = ['']; for (const wd of L.en.split(' ')) { const tr = er[er.length - 1] ? er[er.length - 1] + ' ' + wd : wd; if (g.measureText(tr).width > w - 128 && er[er.length - 1]) er.push(wd); else er[er.length - 1] = tr; } er.slice(0, 2).forEach((q2, i) => pxText(g, q2, x + 14, y + hh - (er.length > 1 ? 32 : 24) + i * 14, 9, '#a9d6ff', 'left', false)); g.restore();
};
