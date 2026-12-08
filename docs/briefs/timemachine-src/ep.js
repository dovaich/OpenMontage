// ---------- shared documentary toolkit («حصلت إزاي؟») ----------
const NARR = LINES.filter(l => l.s === 'anno'), DL = LINES.filter(l => l.s === 'dad'), OL = LINES.filter(l => l.s !== 'anno' && l.s !== 'dad');
const NX = (i) => NARR[i - 1], DX = (i) => DL[i - 1], OX2 = (i) => OL[i - 1];
camera.far = 1500;
const hemi = new THREE.HemisphereLight(0xbfd8ff, 0x3a3020, 0); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 0); scene.add(sun); scene.add(sun.target);
// real shadows from the fixed sun + a gradient sky (same low-poly style, more depth)
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); { const c = sun.shadow.camera; c.left = -45; c.right = 45; c.top = 45; c.bottom = -45; c.near = 1; c.far = 300; } sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02;
function enableShadows() { scene.traverse(o => { if (o.isMesh) { const bm = o.material && o.material.isMeshBasicMaterial; o.castShadow = !bm && !(o.material && o.material.transparent); o.receiveShadow = !bm; } }); }
const skyCache = {};
function gradSky(bg) { if (skyCache[bg]) return skyCache[bg]; const c = new THREE.Color(bg); const top = c.clone().multiplyScalar(0.62), hor = c.clone().lerp(new THREE.Color(0xffffff), 0.25);
  const t = canvasTex(4, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#' + top.getHexString()); gr.addColorStop(0.62, '#' + c.getHexString()); gr.addColorStop(1, '#' + hor.getHexString()); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); }); skyCache[bg] = t; return t; }
let SHADOW_FOCUS = null; // optional: keep the shadow box centred on the action
function fixedLight(ref, sky, ground, hi, sunCol, si, bg, fogCol, f0, f1) {
  hemi.color.setHex(sky); hemi.groundColor.setHex(ground); hemi.intensity = hi; sun.color.setHex(sunCol); sun.intensity = si; const fc = SHADOW_FOCUS || ref; sun.position.copy(fc).add(V(-40, 80, 30)); sun.target.position.copy(fc); sun.castShadow = si > 0.2;
  scene.background = (bg === 0x000000 || bg === 0x050505 || bg === 0x08080c || bg === 0x111111) ? new THREE.Color(bg) : gradSky(bg); scene.fog = fogCol == null ? null : new THREE.Fog(fogCol, f0, f1);
  ambient.intensity = 0; moon.intensity = 0; fill.intensity = 0; tvLight.intensity = 0; balcLight.intensity = 0; bathLight.intensity = 0; kitLight.intensity = 0; hallLight.intensity = 0; roomLight.intensity = 0;
}
function homeLight() { scene.background = new THREE.Color(0x101010); scene.fog = null; hemi.intensity = 0; sun.intensity = 0; ambient.intensity = 0.6; moon.intensity = 0.3; fill.intensity = 0; tvLight.intensity = 0; balcLight.intensity = 0; bathLight.intensity = 0; kitLight.intensity = 0; hallLight.intensity = 0; roomLight.position.set(0, 2.8, 1.0); roomLight.intensity = 1.4; }
// a person in the cast style (makeChar): big head, painted face, mitten hands
function makePerson(parent, o) {
  const skin = o.skin || [0xc8946a, 0xb98058, 0xd8a878, 0xa87048][(o.seed || 0) % 4];
  const tex = o.coatTex || canvasTex(16, 16, (g) => { g.fillStyle = '#' + (o.coat || 0x2a3a5a).toString(16).padStart(6, '0'); g.fillRect(0, 0, 16, 16); if (o.buttons !== false) { g.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 3; i++) g.fillRect(7, 3 + i * 4, 2, 2); } });
  return makeChar({ seed: 300 + (o.seed || 0), skin, hipY: o.hipY || 0.84, legX: 0.11, legColor: o.legs || 0x2a2a30, shoe: o.shoe || 0x111111, hand: o.hand || skin,
    torsoGeo: cyl(o.w || 0.25, (o.w || 0.25) + 0.02, 0.64, 6), torsoTex: tex, torsoColor: 0xffffff, torsoY: 0.32, skirt: o.skirt || null,
    sleeve: true, sleeveColor: o.sleeve || o.coat || 0x2a3a5a, shoulderX: (o.w || 0.25) + 0.06, shoulderY: 0.57, neckY: 0.64, headR: 0.27,
    build(head, torso, reg) { if (o.hat) o.hat(head, torso, reg); return {}; } }, parent);
}
// overlay pass: pop-in characters are drawn as their own layer over the frozen frame (never cut into the set)
const overlay = new THREE.Scene(); overlay.add(new THREE.HemisphereLight(0xfff4e8, 0x504030, 1.0)); { const d = new THREE.DirectionalLight(0xffffff, 0.8); d.position.set(2, 4, 3); overlay.add(d); overlay.add(d.target); }
function renderOverlay(list) { const parents = list.map(c => c.root.parent); list.forEach(c => { overlay.add(c.root); c.root.visible = true; }); renderer.autoClear = false; renderer.clearDepth(); renderer.render(overlay, camera); renderer.autoClear = true; list.forEach((c, i) => parents[i].add(c.root)); }
function placeInFront(c, t, a, b, side, dist = 2.4, drop = -1.55) {
  const f = camera.getWorldDirection(V(0, 0, 0)); const r = V().crossVectors(f, V(0, 1, 0)).normalize();
  const kin = easeBack(seg(t, a, a + 0.45)), kout = easeIn(seg(t, b - 0.35, b));
  const slide = side + (1 - kin) * 2.6 * Math.sign(side || 1) + kout * -3.0; const hop = Math.abs(Math.sin(seg(t, a, a + 0.45) * Math.PI)) * 0.5 + kout * 1.2;
  c.root.position.copy(camera.position.clone().add(f.clone().multiplyScalar(dist)).add(r.multiplyScalar(slide)).add(V(0, drop + hop, 0)));
  c.root.rotation.set(0, Math.atan2(-f.x, -f.z) - side * 0.25, 0);
}
function drawPause(h) { h.save(); h.fillStyle = 'rgba(10,10,30,0.85)'; h.fillRect(W / 2 - 90, 40, 180, 50); h.strokeStyle = '#ffe14a'; h.lineWidth = 2; h.strokeRect(W / 2 - 90, 40, 180, 50); h.fillStyle = '#ffe14a'; h.fillRect(W / 2 - 70, 52, 8, 26); h.fillRect(W / 2 - 56, 52, 8, 26); pxText(h, 'PAUSE', W / 2 + 16, 54, 16, '#ffe14a', 'center'); h.restore(); }
function wrapAr(g, s, size, maxW) { g.font = `${size}px Lalezar`; const w = s.split(' '); const out = []; let cur = ''; for (const x of w) { const c = cur ? cur + ' ' + x : x; if (g.measureText(c).width > maxW && cur) { out.push(cur); cur = x; } else cur = c; } if (cur) out.push(cur); return out; }
function drawSub(g, t) {
  const l = LINES.find(l => l.s === 'anno' && t >= l.t0 - 0.05 && t < l.t1 + 0.3); if (!l || !l.ar) return;
  const a = Math.min(1, (t - l.t0 + 0.05) / 0.25, (l.t1 + 0.3 - t) / 0.25); g.save(); g.globalAlpha = a; const lines = wrapAr(g, l.ar, 26, W - 70); const hh = 20 + lines.length * 38;
  g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(20, H - 70 - hh, W - 40, hh); lines.forEach((s, i) => arText(g, s, W / 2, H - 70 - hh + 6 + i * 38, 26, '#fff', 'center')); g.restore();
}
function drawTitleCard(g, t, e, title, sub) { if (t > e) return; const a = Math.min(1, t / 0.6, (e - t) / 0.5); g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 90, W, 130); arText(g, title, W / 2, 96, 36, '#fff', 'center', 'ReemKufi'); arText(g, sub, W / 2, 152, 24, '#ffd890', 'center'); g.restore(); }
function drawTags(g, t, tags) { for (const [a, ar, en] of tags) { if (!inT(t, a, a + 2.6)) continue; const al = Math.min(1, (t - a) / 0.4, (a + 2.6 - t) / 0.4); g.save(); g.globalAlpha = al; g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 70, W, 70); arText(g, ar, W / 2, 70, 30, '#ffe8b0', 'center', 'ReemKufi'); pxText(g, en, W / 2, 114, 10, '#ddd', 'center', false); g.restore(); } }
function drawCTAbox(g, t, a, l1, l2) { if (t < a || t >= DUR - 0.8) return; const k = easeBack(seg(t, a, a + 0.3)); g.save(); g.translate(W / 2, 140); g.scale(k, k); g.fillStyle = 'rgba(255,255,255,0.96)'; g.fillRect(-250, -54, 500, 108); g.fillStyle = '#d8231b'; g.fillRect(-250, 48, 500, 6); arText(g, l1, 0, -56, 32, '#111', 'center'); arText(g, l2, 0, -14, 30, '#d8231b', 'center'); g.restore(); }
for (const c of [mom, son, samir]) c.root.visible = false; scene.add(samir.root);
function aimShadow() { if (!sun.castShadow) return; const f = camera.getWorldDirection(V(0, 0, 0)); const focus = camera.position.clone().add(f.multiplyScalar(16)); focus.y = 0; sun.target.position.copy(focus); sun.position.copy(focus).add(V(-40, 80, 30)); }
// ---------- detailed cars v3 (see-through glass + interior, 7 kinds: sedan hatch suv taxi wagon pickup coupe; vans, trucks) ----------
const glowTex = canvasTex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
function glow(parent, col, s, x, y, z) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.set(s, s, 1); sp.position.set(x, y, z); parent.add(sp); return sp; }
const shadowTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
function blob(parent, w, l) { const m = mesh(new THREE.PlaneGeometry(w, l), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }), 0, 0.02, 0, parent); m.rotation.x = -Math.PI / 2; return m; }
const plateTex = canvasTex(64, 16, (g) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 64, 16); g.strokeStyle = '#1a3a8a'; g.lineWidth = 2; g.strokeRect(1, 1, 62, 14); g.fillStyle = '#111'; g.font = '9px PS2P'; g.textAlign = 'center'; g.fillText('123 ABC', 32, 12); });
// ---------- v3: see-through glass + interior (dash, gauges, screen, steering wheel, seats, mirror, beads), 7 body kinds ----------
const disc = (g, c, r) => { g.fillStyle = c; g.beginPath(); g.arc(16, 16, r, 0, 7); g.fill(); };
const RIMS = {
  alloy: canvasTex(32, 32, (g) => { disc(g, '#c8ccd2', 15); g.fillStyle = '#5a5e64'; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; g.beginPath(); g.moveTo(16, 16); g.arc(16, 16, 13, a + 0.35, a + 0.9); g.fill(); } disc(g, '#2a2a2a', 3); }),
  multi: canvasTex(32, 32, (g) => { disc(g, '#9aa0a8', 15); g.fillStyle = '#34383e'; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g.beginPath(); g.moveTo(16, 16); g.arc(16, 16, 13, a + 0.12, a + 0.42); g.fill(); } disc(g, '#c8ccd2', 4); }),
  steel: canvasTex(32, 32, (g) => { disc(g, '#2a2c30', 15); disc(g, '#3a3d42', 12); g.fillStyle = '#111'; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; g.beginPath(); g.arc(16 + Math.cos(a) * 8, 16 + Math.sin(a) * 8, 2, 0, 7); g.fill(); } disc(g, '#d8dce2', 5); disc(g, '#8a8e94', 2); }),
  sport: canvasTex(32, 32, (g) => { disc(g, '#1a1a1c', 15); g.strokeStyle = '#d8a23a'; g.lineWidth = 4; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; g.beginPath(); g.moveTo(16, 16); g.lineTo(16 + Math.cos(a) * 13, 16 + Math.sin(a) * 13); g.stroke(); } g.lineWidth = 1.5; g.beginPath(); g.arc(16, 16, 13.5, 0, 7); g.stroke(); disc(g, '#d8a23a', 3); }),
};
const rimTex = RIMS.alloy;
function wheel(parent, x, y, z, r = 0.34, wdt = 0.25, rim = 'alloy') { const wg = new THREE.Group(); wg.position.set(x, y, z); parent.add(wg); const tire = mesh(cyl(r, r, wdt, 18), P(0x141414, { shininess: 10 }), 0, 0, 0, wg); tire.rotation.z = Math.PI / 2;
  const sd = Math.sign(x) || 1; const rm = mesh(new THREE.CircleGeometry(r * 0.66, 16), M(0xffffff, { map: RIMS[rim] || RIMS.alloy }), sd * (wdt / 2 + 0.003), 0, 0, wg); rm.rotation.y = sd * Math.PI / 2;
  const wall = mesh(new THREE.RingGeometry(r * 0.66, r * 0.98, 18), P(0x202020, { shininess: 5 }), sd * (wdt / 2 + 0.002), 0, 0, wg); wall.rotation.y = sd * Math.PI / 2; return wg; }
const gaugeTex = canvasTex(64, 16, (g) => { g.fillStyle = '#08090c'; g.fillRect(0, 0, 64, 16); for (const cx of [18, 46]) { g.strokeStyle = '#5ad8ff'; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, 9, 6, 2.6, 6.8); g.stroke(); g.strokeStyle = '#ff5a3a'; g.beginPath(); g.moveTo(cx, 9); g.lineTo(cx + 4, 5); g.stroke(); } g.fillStyle = '#9af07a'; g.fillRect(29, 6, 6, 4); });
const screenTex = canvasTex(32, 20, (g) => { const gr = g.createLinearGradient(0, 0, 0, 20); gr.addColorStop(0, '#2a5a9a'); gr.addColorStop(1, '#0a1a3a'); g.fillStyle = gr; g.fillRect(0, 0, 32, 20); g.strokeStyle = '#7ad0ff'; g.beginPath(); g.moveTo(3, 16); g.lineTo(12, 9); g.lineTo(20, 12); g.lineTo(29, 4); g.stroke(); g.fillStyle = '#ffd400'; g.fillRect(19, 10, 3, 3); g.fillStyle = '#fff'; g.fillRect(2, 2, 10, 2); });
const checkerTex = canvasTex(64, 8, (g) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#f4f4f0'; g.fillRect(i * 4, j * 4, 4, 4); } });
const taxiTex = canvasTex(64, 16, (g) => { g.fillStyle = '#ffd84a'; g.fillRect(0, 0, 64, 16); g.fillStyle = '#111'; g.font = '10px PS2P'; g.textAlign = 'center'; g.fillText('TAXI', 32, 13); });
const CAR_KINDS = {
  sedan:  { w: 1.82, l: 4.5, h: 1.45, base: 0.22, wr: 0.34, cabF: -0.08, roofF: 0.05, roofB: 0.22, cabB: 0.3, tail: 'trunk', rows: 2, rim: 'alloy', bp: [0.45], cPanel: 0.22, fin: true },
  hatch:  { w: 1.76, l: 3.9, h: 1.48, base: 0.22, wr: 0.33, cabF: -0.12, roofF: 0.02, roofB: 0.42, cabB: 0.47, tail: 'hatch', rows: 2, rim: 'steel', bp: [0.48], cPanel: 0.16 },
  wagon:  { w: 1.82, l: 4.7, h: 1.5, base: 0.22, wr: 0.34, cabF: -0.1, roofF: 0.04, roofB: 0.44, cabB: 0.47, tail: 'hatch', rows: 2, rim: 'multi', bp: [0.36, 0.74], rails: true, rack: true, blackB: true },
  suv:    { w: 1.96, l: 4.7, h: 1.82, base: 0.36, wr: 0.42, cabF: -0.12, roofF: -0.02, roofB: 0.43, cabB: 0.46, tail: 'hatch', rows: 2, rim: 'multi', bp: [0.36, 0.76], rails: true, spare: true, cladding: true, blackB: true, tint: 0.62 },
  pickup: { w: 1.9, l: 5.2, h: 1.8, base: 0.36, wr: 0.42, cabF: -0.2, roofF: -0.08, roofB: 0.1, cabB: 0.12, tail: 'bed', rows: 1, rim: 'steel', bp: [], cladding: true, cargo: true },
  coupe:  { w: 1.86, l: 4.4, h: 1.28, base: 0.18, wr: 0.33, cabF: -0.06, roofF: 0.1, roofB: 0.2, cabB: 0.36, tail: 'trunk', rows: 1, rim: 'sport', bp: [], cPanel: 0.3, spoiler: true, twin: true },
  taxi:   { w: 1.82, l: 4.5, h: 1.45, base: 0.22, wr: 0.34, cabF: -0.08, roofF: 0.05, roofB: 0.22, cabB: 0.3, tail: 'trunk', rows: 2, rim: 'steel', bp: [0.45], cPanel: 0.22, taxi: true, fur: true },
};
const CAR_KIND_LIST = ['sedan', 'hatch', 'suv', 'taxi', 'wagon', 'pickup', 'coupe'];
const SEAT_COLS = [0x2a2a2e, 0xb8a888, 0x6a2a22, 0x4a4e56, 0x8a6a4a];
function sideProfile(l, h, kind) { // legacy v2 shape, kept for old callers
  const k = CAR_KINDS[kind] || CAR_KINDS.sedan; return lowerProfile({ ...k, l, h }); }
function lowerProfile(k) { // body below the beltline; x = along the car (front = -l/2), y = up
  const s = new THREE.Shape(), l = k.l, f = -l / 2, b = l / 2, base = k.base, belt = base + 0.68, zF = l * k.cabF, zB = l * k.cabB;
  s.moveTo(f, base + 0.12); s.lineTo(f + 0.05, base + 0.45); s.quadraticCurveTo(f + 0.12, base + 0.58, f + l * 0.12, base + 0.6);
  s.lineTo(zF, belt); s.lineTo(zB, belt);
  if (k.tail === 'trunk') { s.lineTo(b - 0.12, belt - 0.02); s.quadraticCurveTo(b, belt - 0.06, b, base + 0.45); } else if (k.tail === 'hatch') s.lineTo(b, belt - 0.1); else s.lineTo(b, belt);
  s.lineTo(b, base + 0.12); s.quadraticCurveTo(b, base, b - 0.15, base); s.lineTo(f + 0.15, base); s.quadraticCurveTo(f, base, f, base + 0.12); return s;
}
function strut(parent, mat, y0, z0, y1, z1, x, tw, td) { const m = mesh(box(tw, td, Math.hypot(y1 - y0, z1 - z0)), mat, x, (y0 + y1) / 2, (z0 + z1) / 2, parent); m.rotation.x = -Math.atan2(y1 - y0, z1 - z0); return m; }
function carMesh(col, w, l, h, kind = 'sedan', opts = {}) {
  const k = { ...(CAR_KINDS[kind] || CAR_KINDS.sedan) }; if (w !== undefined) k.w = w; if (l !== undefined) k.l = l; if (h !== undefined) k.h = h; w = k.w; l = k.l; h = k.h;
  if (k.taxi) col = 0xf4f4f0;
  const g = new THREE.Group(); scene.add(g); const body = new THREE.Group(); g.add(body);
  const paint = P(col, { shininess: 120, specular: 0x8a8a8a }), trim = P(0x161616, { shininess: 30 }), chrome = P(0xd8dce2, { shininess: 160, specular: 0xffffff });
  const glass = P(0x22323f, { shininess: 220, specular: 0xd0e0f0, transparent: true, opacity: k.tint || 0.42, depthWrite: false, side: THREE.DoubleSide });
  const base = k.base, belt = base + 0.72, ch = h - belt, zF = l * k.cabF, zB = l * k.cabB, zRF = l * k.roofF, zRB = l * k.roofB, gx = w / 2 - 0.1, wg = 2 * gx;
  const geo = new THREE.ExtrudeGeometry(lowerProfile(k), { depth: w - 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2, curveSegments: 6 }); geo.translate(0, 0, -w / 2 + 0.05); geo.rotateY(-Math.PI / 2);
  mesh(geo, paint, 0, 0, 0, body);
  // greenhouse: roof slab, A / B / C pillars, see-through glass
  mesh(box(wg + 0.06, 0.07, zRB - zRF + 0.08), paint, 0, h - 0.035, (zRF + zRB) / 2, body);
  const pil = k.blackB ? trim : paint;
  for (const s of [-1, 1]) { const x = s * gx;
    strut(body, paint, belt, zF + 0.03, h - 0.03, zRF, x, 0.07, 0.06); strut(body, paint, belt, zB - 0.03, h - 0.03, zRB, x, 0.07, 0.06);
    for (const f of k.bp) mesh(box(0.06, ch, 0.09), pil, x, belt + ch / 2, zRF + f * (zRB - zRF), body);
    const dlo = new THREE.Shape(); dlo.moveTo(zF + 0.03, belt); dlo.lineTo(zRF, h - 0.04); dlo.lineTo(zRB, h - 0.04); dlo.lineTo(zB - 0.03, belt); dlo.closePath();
    const sg = mesh(new THREE.ShapeGeometry(dlo), glass, x, 0, 0, body); sg.rotation.y = -Math.PI / 2;
    if (k.cPanel) { const cp = new THREE.Shape(); cp.moveTo(zB - 0.03, belt); cp.lineTo(zRB, h - 0.03); cp.lineTo(zRB - k.cPanel * 0.6, h - 0.03); cp.lineTo(zB - 0.03 - k.cPanel * 1.6, belt); cp.closePath();
      const pm = paint.clone(); pm.side = THREE.DoubleSide; const c = mesh(new THREE.ShapeGeometry(cp), pm, x + s * 0.004, 0, 0, body); c.rotation.y = -Math.PI / 2; }
    mesh(box(0.012, 0.03, zB - zF), chrome, s * (gx + 0.03), belt + 0.01, (zF + zB) / 2, body); // window chrome strip
  }
  const wsLen = Math.hypot(zRF - zF, ch), ws = mesh(box(wg - 0.04, 0.012, wsLen), glass, 0, (belt + h) / 2, (zF + zRF) / 2, body); ws.rotation.x = -Math.atan2(ch, zRF - zF);
  const rgLen = Math.hypot(zB - zRB, ch), rg = mesh(box(wg - 0.04, 0.012, rgLen), glass, 0, (belt + h) / 2, (zB + zRB) / 2, body); rg.rotation.x = Math.atan2(ch, zB - zRB);
  // ---- interior ----
  const ceilAt = (z) => z < zRF ? belt + Math.max(0, z - zF) / (zRF - zF) * ch : z <= zRB ? h - 0.07 : belt + Math.max(0, zB - z) / Math.max(0.01, zB - zRB) * ch;
  const dark = P(0x2a2a2c, { shininess: 15 }), seatC = opts.seat !== undefined ? opts.seat : SEAT_COLS[(col >> 5) % SEAT_COLS.length], seat = P(seatC, { shininess: 25 }), insert = P(new THREE.Color(seatC).multiplyScalar(0.7).getHex(), { shininess: 10 });
  mesh(box(wg - 0.02, 0.012, zB - zF - 0.04), dark, 0, belt + 0.006, (zF + zB) / 2, body);
  const sF = ch / (zRF - zF), dF = zF + 0.11 / sF + 0.02, dB = dF + 0.24, drv = -wg * 0.25;
  mesh(box(wg - 0.04, 0.11, dB - dF), k.fur ? P(0xb02a3a, { shininess: 2 }) : dark, 0, belt + 0.055, (dF + dB) / 2, body);
  mesh(box(0.34, 0.06, 0.1), trim, drv, belt + 0.14, dB - 0.06, body); mesh(new THREE.PlaneGeometry(0.3, 0.075), M(0xffffff, { map: gaugeTex }), drv, belt + 0.135, dB - 0.009, body);
  const scr = mesh(new THREE.PlaneGeometry(0.2, 0.125), M(0xffffff, { map: screenTex }), 0.02, belt + 0.17, dB - 0.02, body); scr.rotation.x = -0.25; mesh(box(0.22, 0.14, 0.02), trim, 0.02, belt + 0.17, dB - 0.032, body).rotation.x = -0.25;
  const sw = new THREE.Group(); sw.position.set(drv, belt + 0.16, dB + 0.1); sw.rotation.x = -0.45; body.add(sw);
  mesh(new THREE.TorusGeometry(0.15, 0.022, 6, 14), trim, 0, 0, 0, sw); mesh(box(0.28, 0.035, 0.02), trim, 0, -0.02, 0, sw); mesh(box(0.035, 0.12, 0.02), trim, 0, -0.08, 0, sw); mesh(cyl(0.045, 0.045, 0.03, 10), P(0x3a3a3e), 0, 0, -0.005, sw).rotation.x = Math.PI / 2;
  mesh(cyl(0.03, 0.03, 0.14, 6), trim, 0, 0, -0.08, sw).rotation.x = Math.PI / 2;
  const seatAt = (z, x, wd, n) => { const cap = ceilAt(z + 0.06) - belt - 0.04, top = Math.min(0.48 * ch, cap - 0.2); if (top < 0.08) return;
    const sb = mesh(box(wd, top + 0.2, 0.12), seat, x, belt + (top - 0.2) / 2, z, body); sb.rotation.x = 0.12; const ins = mesh(box(wd * 0.5, top * 0.8, 0.01), insert, x, belt + top * 0.45, z - 0.065, body); ins.rotation.x = 0.12;
    for (let i = 0; i < n; i++) { const hx = x + (n === 1 ? 0 : (i - (n - 1) / 2) * wd / n * 1.1), hy = Math.min(top + 0.12, cap - 0.08); mesh(box(0.24, 0.14, 0.1), seat, hx, belt + hy, z + 0.03 + top * 0.06, body); } };
  const zS1 = dB + 0.45; for (const s of [-1, 1]) seatAt(zS1, s * wg * 0.25, 0.44, 1);
  if (k.rows > 1 && zS1 + 0.5 < zB - 0.1) seatAt(zS1 + 0.5, 0, wg - 0.14, 2);
  const mz = zRF + 0.06; mesh(box(0.2, 0.055, 0.025), trim, 0, h - 0.13, mz, body); mesh(box(0.02, 0.06, 0.02), trim, 0, h - 0.08, mz, body);
  const beadM = P(k.taxi ? 0xd8a23a : 0x2a8a4a, { shininess: 80 }); for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI; mesh(box(0.02, 0.02, 0.02), beadM, Math.cos(a) * 0.035, h - 0.17 - Math.sin(a) * 0.08, mz + 0.005, body); }
  // ---- exterior: front / rear ----
  const F = -l / 2 - 0.06, B = l / 2 + 0.06, tailH = k.tail === 'trunk' ? belt - 0.25 : k.tail === 'hatch' ? belt - 0.26 : belt - 0.24;
  mesh(box(w * 0.42, 0.16, 0.03), trim, 0, base + 0.36, F, body); for (let i = 0; i < 3; i++) mesh(box(w * 0.4, 0.015, 0.035), chrome, 0, base + 0.3 + i * 0.05, F - 0.005, body);
  for (const s of [-1, 1]) { mesh(box(0.34, 0.11, 0.03), new THREE.MeshBasicMaterial({ color: 0xfff6e0 }), s * w * 0.34, base + 0.42, F, body); glow(body, 0xfff0c8, 1.0, s * w * 0.34, base + 0.42, F - 0.12); mesh(box(0.12, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: 0xffb040 }), s * w * 0.4, base + 0.3, F, body); }
  mesh(box(w * 1.02, 0.14, 0.12), trim, 0, base + 0.08, F + 0.06, body); mesh(box(w * 1.02, 0.14, 0.12), trim, 0, base + 0.08, B - 0.06, body);
  mesh(box(w * 0.9, 0.08, 0.03), new THREE.MeshBasicMaterial({ color: 0xc81818 }), 0, tailH, B, body); for (const s of [-1, 1]) glow(body, 0xff2a2a, 0.6, s * w * 0.36, tailH, B + 0.1);
  mesh(new THREE.PlaneGeometry(0.46, 0.12), M(0xffffff, { map: plateTex }), 0, base + 0.26, B + 0.005, body);
  const fp = mesh(new THREE.PlaneGeometry(0.46, 0.12), M(0xffffff, { map: plateTex }), 0, base + 0.2, F - 0.005, body); fp.rotation.y = Math.PI;
  for (const x of k.twin ? [-w * 0.3, w * 0.3] : [w * 0.3]) mesh(cyl(0.045, 0.045, 0.16, 8), chrome, x, base + 0.02, B - 0.02, body).rotation.x = Math.PI / 2;
  // sides: door seams, handles, mirrors, sill / cladding
  const doors = k.rows > 1 ? [zRF + (k.bp[0] || 0.45) * (zRB - zRF), k.tail === 'trunk' ? zB - 0.02 : zRF + (k.bp[1] || 0.9) * (zRB - zRF)] : [zRF + 0.6 * (zRB - zRF)];
  for (const s of [-1, 1]) { const sx = s * (w / 2 + 0.012);
    for (const x of [zF + 0.05, ...doors]) mesh(box(0.012, 0.5, 0.012), trim, sx, base + 0.42, x, body);
    for (const x of doors) mesh(box(0.02, 0.03, 0.12), chrome, sx + s * 0.01, base + 0.6, x - 0.2, body);
    const mir = mesh(box(0.12, 0.09, 0.16), paint, s * (w / 2 + 0.08), belt + 0.08, zF + 0.25, body); mesh(box(0.02, 0.07, 0.13), P(0x8aa0b8, { shininess: 200 }), s * (w / 2 + 0.14), belt + 0.08, zF + 0.25, body);
    mesh(box(0.03, k.cladding ? 0.2 : 0.06, l * (k.cladding ? 0.86 : 0.6)), trim, sx, base + (k.cladding ? 0.1 : 0.06), 0, body);
    if (k.taxi) { const st = mesh(new THREE.PlaneGeometry(l * 0.66, 0.08), M(0xffffff, { map: checkerTex }), sx + s * 0.004, belt - 0.14, 0, body); st.rotation.y = s * Math.PI / 2; }
  }
  // roof extras
  if (k.rails) for (const s of [-1, 1]) { mesh(box(0.05, 0.04, zRB - zRF - 0.1), trim, s * (gx - 0.06), h + 0.06, (zRF + zRB) / 2, body); for (const z of [zRF + 0.1, zRB - 0.1]) mesh(box(0.04, 0.06, 0.06), trim, s * (gx - 0.06), h + 0.03, z, body); }
  if (k.rack) for (const f of [0.3, 0.7]) mesh(box(wg - 0.08, 0.03, 0.05), trim, 0, h + 0.08, zRF + f * (zRB - zRF), body);
  if (k.fin) mesh(box(0.06, 0.07, 0.16), trim, 0, h + 0.03, zRB - 0.12, body);
  if (k.taxi) { mesh(box(0.62, 0.15, 0.22), P(0xffd84a, { emissive: 0x3a2a00 }), 0, h + 0.075, (zRF + zRB) / 2, body); for (const s of [-1, 1]) { const tp = mesh(new THREE.PlaneGeometry(0.56, 0.13), M(0xffffff, { map: taxiTex }), 0, h + 0.075, (zRF + zRB) / 2 + s * 0.112, body); if (s < 0) tp.rotation.y = Math.PI; } }
  if (k.spoiler) { mesh(box(w * 0.78, 0.03, 0.24), trim, 0, belt + 0.12, l / 2 - 0.16, body); for (const s of [-1, 1]) mesh(box(0.04, 0.12, 0.06), trim, s * w * 0.3, belt + 0.05, l / 2 - 0.16, body); }
  if (opts.sunroof) mesh(box(wg * 0.5, 0.01, 0.5), P(0x0a0e14, { shininess: 220, specular: 0xd0e0f0 }), 0, h + 0.002, zRF + 0.35, body);
  if (k.tail === 'bed') { const bz0 = zB + 0.02, bz1 = l / 2 - 0.02; mesh(box(w - 0.16, 0.014, bz1 - bz0 - 0.06), P(0x303032, { shininess: 5 }), 0, belt + 0.007, (bz0 + bz1) / 2, body);
    for (let i = 0; i < 6; i++) mesh(box(0.03, 0.01, bz1 - bz0 - 0.1), P(0x404044), -w * 0.33 + i * w * 0.132, belt + 0.016, (bz0 + bz1) / 2, body);
    for (const s of [-1, 1]) mesh(box(0.06, 0.06, bz1 - bz0), paint, s * (w / 2 - 0.03), belt + 0.03, (bz0 + bz1) / 2, body); mesh(box(w - 0.02, 0.06, 0.06), paint, 0, belt + 0.03, bz1, body);
    if (k.cargo && opts.cargo !== false) { const crate = P(0x9a6a3a), fruit = P(0xe0781a, { shininess: 40 }); for (const [cx, cz] of [[-0.42, bz0 + 0.4], [0.42, bz0 + 0.4], [0, bz0 + 1.0]]) { mesh(box(0.7, 0.38, 0.5), crate, cx, belt + 0.19, cz, body); for (let a = 0; a < 3; a++) for (let b2 = 0; b2 < 2; b2++) mesh(new THREE.IcosahedronGeometry(0.09, 0), fruit, cx - 0.2 + a * 0.2, belt + 0.42, cz - 0.11 + b2 * 0.22, body); } } }
  const wl = []; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) wl.push(wheel(body, x * (w / 2 - 0.07), k.wr, z * l * (k.tail === 'bed' ? 0.3 : 0.31), k.wr, 0.25, k.rim));
  if (k.spare) { const sp = wheel(body, 0.001, base + 0.6, l / 2 + 0.2, k.wr * 0.9, 0.22, k.rim); sp.rotation.y = -Math.PI / 2; }
  blob(g, w * 1.5, l * 1.25);
  return { g, body, wl, kind };
}
function carOfKind(i, col) { return carMesh(col, undefined, undefined, undefined, CAR_KIND_LIST[((i % CAR_KIND_LIST.length) + CAR_KIND_LIST.length) % CAR_KIND_LIST.length]); }
function vanMesh(col, stripe) {
  const g = new THREE.Group(); scene.add(g); const body = new THREE.Group(); g.add(body); const w = 2.0, l = 5.0;
  const paint = P(col, { shininess: 110, specular: 0x7a7a7a }), glass = P(0x16202c, { shininess: 200, specular: 0xbfd0e0 }), trim = P(0x161616);
  const s = new THREE.Shape(); s.moveTo(-l / 2, 0.35); s.lineTo(-l / 2 + 0.05, 1.05); s.lineTo(-l / 2 + 0.7, 1.35); s.lineTo(-l / 2 + 1.2, 2.2); s.lineTo(l / 2 - 0.1, 2.25); s.quadraticCurveTo(l / 2, 2.25, l / 2, 2.1); s.lineTo(l / 2, 0.35); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 }); geo.translate(0, 0, -w / 2); geo.rotateY(-Math.PI / 2); mesh(geo, paint, 0, 0, 0, body);
  const ws = mesh(box(w * 0.9, 0.02, 1.0), glass, 0, 1.78, -l / 2 + 0.95, body); ws.rotation.x = Math.atan2(0.85, 0.5);
  for (const sd of [-1, 1]) { for (let i = 0; i < 3; i++) mesh(box(0.02, 0.5, 0.85), glass, sd * (w / 2 + 0.065), 1.65, -0.6 + i * 1.05, body); mesh(box(0.02, 0.04, l * 0.8), trim, sd * (w / 2 + 0.065), 1.05, 0.2, body); }
  if (stripe) for (const sd of [-1, 1]) mesh(box(0.015, 0.18, l * 0.82), P(stripe), sd * (w / 2 + 0.067), 0.95, 0.1, body);
  for (const sd of [-1, 1]) { mesh(box(0.32, 0.14, 0.03), new THREE.MeshBasicMaterial({ color: 0xfff6e0 }), sd * 0.7, 0.8, -l / 2 - 0.06, body); glow(body, 0xfff0c8, 1.1, sd * 0.7, 0.8, -l / 2 - 0.18); mesh(box(0.22, 0.4, 0.03), new THREE.MeshBasicMaterial({ color: 0xc81818 }), sd * 0.8, 1.0, l / 2 + 0.06, body); glow(body, 0xff2a2a, 0.7, sd * 0.8, 1.0, l / 2 + 0.16); }
  mesh(box(w * 1.02, 0.16, 0.14), trim, 0, 0.42, -l / 2 - 0.02, body); mesh(box(w * 1.02, 0.16, 0.14), trim, 0, 0.42, l / 2 + 0.02, body);
  const wl = []; for (const [x, z] of [[-1, -1.6], [1, -1.6], [-1, 1.7], [1, 1.7]]) wl.push(wheel(body, x * (w / 2 - 0.06), 0.36, z, 0.36)); blob(g, w * 1.5, l * 1.25);
  return { g, body, wl };
}
function truckMesh(col) {
  const g = new THREE.Group(); scene.add(g); const body = new THREE.Group(); g.add(body); const paint = P(col, { shininess: 100 }), glass = P(0x16202c, { shininess: 200, specular: 0xbfd0e0 });
  mesh(box(2.3, 2.0, 2.0), paint, 0, 1.55, -3.2, body); const ws = mesh(box(2.1, 0.02, 0.9), glass, 0, 2.15, -4.22, body); ws.rotation.x = Math.PI / 2 - 0.15; mesh(box(2.2, 0.25, 0.05), P(0xc8ccd2, { shininess: 150 }), 0, 1.0, -4.23, body);
  mesh(box(2.4, 2.5, 5.6), P(0xd8d0b8), 0, 1.85, 0.7, body); for (let i = 0; i < 8; i++) mesh(box(2.42, 2.4, 0.04), P(0xc0b8a0), 0, 1.85, -1.9 + i * 0.75, body);
  for (const s of [-1, 1]) { glow(body, 0xfff0c8, 1.2, s * 0.8, 0.95, -4.35); mesh(box(0.25, 0.25, 0.03), new THREE.MeshBasicMaterial({ color: 0xc81818 }), s * 1.0, 0.8, 3.52, body); glow(body, 0xff2a2a, 0.9, s * 1.0, 0.8, 3.6); }
  const wl = []; for (const z of [-3.1, 1.6, 2.8]) for (const s of [-1, 1]) wl.push(wheel(body, s * 1.08, 0.46, z, 0.46, 0.3)); blob(g, 3.4, 8.5);
  return { g, body, wl };
}
function microbus() { return vanMesh(0xf0f0f0, 0x2f6fd8); }
const hoda = makeChar({
  seed: 31, skin: 0xa87048, hipY: 0.84, legX: 0.11, legColor: 0x2f4f8f, shoe: 0xf2f2f2, hand: 0xa87048,
  torsoGeo: cyl(0.24, 0.25, 0.64, 6), torsoTex: canvasTex(32, 32, (g) => { g.fillStyle = '#ffd400'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#111'; g.fillRect(0, 12, 32, 3); g.fillRect(0, 20, 32, 2); }), torsoColor: 0xffffff, torsoY: 0.32,
  sleeve: true, sleeveColor: 0xffd400, shoulderX: 0.3, shoulderY: 0.57, neckY: 0.64, headR: 0.27,
  build(head, torso, reg) {
    const hair = reg(M(0x120c08));
    for (let i = 0; i < 7; i++) { const s = mesh(new THREE.ConeGeometry(0.07, 0.22, 4), hair, -0.15 + i * 0.05, 0.27, -0.02 + (i % 2) * 0.05, head); s.rotation.z = (i - 3) * 0.18; s.rotation.x = -0.4; }
    mesh(box(0.5, 0.1, 0.45), hair, 0, 0.17, -0.05, head);
    const chain = mesh(new THREE.TorusGeometry(0.12, 0.012, 4, 10), reg(P(0xffd700, { shininess: 100 })), 0, 0.58, 0.18, torso); chain.rotation.x = 1.2;
    return {};
  }
}, scene);
const sayed = makeChar({
  seed: 41, skin: 0x8a5a3a, hipY: 0.84, legX: 0.12, legColor: 0x6b5a48, shoe: 0x3a2a1a, hand: 0x8a5a3a,
  torsoGeo: cyl(0.28, 0.34, 0.66, 7), torsoTex: null, torsoColor: 0x6b5a48, torsoY: 0.33,
  skirt: cyl(0.34, 0.44, 0.75, 7), sleeve: true, sleeveColor: 0x6b5a48, shoulderX: 0.34, shoulderY: 0.6, neckY: 0.66, headR: 0.28,
  build(head, torso, reg) {
    const tw = reg(M(0xf4f2ea));
    const turban = mesh(new THREE.TorusGeometry(0.24, 0.09, 5, 10), tw, 0, 0.2, -0.02, head); turban.rotation.x = Math.PI / 2;
    mesh(new THREE.SphereGeometry(0.2, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), tw, 0, 0.22, -0.02, head);
    mesh(box(0.62, 0.1, 0.05), reg(M(0xd8d0b8)), 0, 0.45, 0.24, torso);
    return {};
  }
}, scene);
// =====================================================================
// الأربع دقايق... اللي كانوا عشرين سنة — «حصلت إزاي؟» (Schedar). Ibrahim's secret time machine on the roof.
// L01 blackout, blue beam, a bearded Ibrahim comes down | L02 dad L03 mom | L04 the machine, 20 min → 20 years | L05 POP
// L06/L07 2046, flying tuk-tuks | L08 broken, the timer, 20 years of searching, Hooda's garage | L09 hoda | L10/L11 samir
// L12 Hamada at 36 | L13 hamada2 L14 kid | L15 fixed, the photo, «الرحلة رقم ٢» | L16 the phone | L17 back to the same night | L18 son | L19 CTA
// =====================================================================
NAMES.hoda = ['حودة (٢٠٤٦)', 'HOODA 2046', '#c8a000']; NAMES.hamada2 = ['حمادة (٢٠٤٦)', 'HAMADA 2046', '#2a6ad8']; NAMES.kid = ['إبراهيم الصغير', 'LITTLE IBRAHIM', '#d4141c'];
scene.add(samir.root); cane.visible = false;
const LN = (i) => LINES[i - 1];
const vx = (i, j) => LN(i).vox[j - 1]; // 1-based voiced chunk
const POP = [LN(5).t0 - 0.5, LN(5).t1 + 0.35];
const T_OFF = vx(1, 4)[0], T_BEAM = vx(1, 6)[0] + 0.2, T_ON = vx(1, 8)[0], T_OUT = vx(1, 9)[0] - 0.2;
const T_PRESS = vx(4, 9)[0] + 0.25, T_GONE = vx(4, 10)[0] + 0.7;
const T_PHOTO = vx(15, 4)[0] + 0.9, T_TRIP2 = vx(15, 6)[0] - 0.2;
const T_BACK = vx(17, 2)[0] + 0.25;
const sceneAt = (t) => t < LN(2).t0 - 0.3 ? 'night' : t < LN(4).t0 - 0.2 ? 'hug' : t < POP[0] ? 'roof' : t < POP[1] ? 'pop' : t < LN(7).t0 - 0.15 ? 'f2046' : t < LN(8).t0 - 0.2 ? 'fly'
  : t < vx(8, 8)[0] - 0.2 ? 'broken' : t < vx(8, 9)[0] - 0.2 ? 'search' : t < LN(10).t0 - 0.2 ? 'garage' : t < LN(12).t0 - 0.2 ? 'samir' : t < LN(15).t0 - 0.2 ? 'meet'
  : t < LN(16).t0 - 0.2 ? 'fix' : t < LN(17).t0 - 0.2 ? 'give' : t < T_BACK ? 'leave' : t < LN(18).t0 - 0.25 ? 'back' : t < LN(19).t0 - 0.3 ? 'phone' : 'end';
const FUT = ['f2046', 'fly', 'broken', 'search', 'garage', 'samir', 'meet', 'fix', 'give', 'leave'];
const lampHeads = [], lampGlows = [];
const SX = 4000; const street = new THREE.Group(); scene.add(street);
const asphT = canvasTex(32, 32, (g) => { g.fillStyle = '#3a3a40'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#44444a'; for (let i = 0; i < 26; i++) g.fillRect((i * 7) % 32, (i * 13) % 32, 1, 1); g.fillStyle = '#2e2e34'; g.fillRect(5, 20, 9, 2); }); asphT.wrapS = asphT.wrapT = THREE.RepeatWrapping; asphT.repeat.set(20, 3);
mesh(new THREE.PlaneGeometry(90, 10), M(0xffffff, { map: asphT }), SX, 0.0, 0, street).rotation.x = -Math.PI / 2;
const tileT = canvasTex(16, 16, (g) => { g.fillStyle = '#9a9488'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#8a8478'; g.fillRect(0, 0, 16, 1); g.fillRect(0, 0, 1, 16); g.fillStyle = '#a8a294'; g.fillRect(4, 5, 3, 2); }); tileT.wrapS = tileT.wrapT = THREE.RepeatWrapping; tileT.repeat.set(60, 2);
for (const s of [-1, 1]) { mesh(box(90, 0.18, 2.0), M(0xffffff, { map: tileT }), SX, 0.09, s * 6, street); const curb = canvasTex(16, 4, (g) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#e8e8e0' : '#2a2a2a'; g.fillRect(i * 4, 0, 4, 4); } }); curb.wrapS = THREE.RepeatWrapping; curb.repeat.set(45, 1); mesh(box(90, 0.2, 0.14), M(0xffffff, { map: curb }), SX, 0.1, s * 5.02, street); }
const BLD = []; // [x0, x1, zFacade, dir, floors, colour, seed]
function wallTex(col, seed) { return canvasTex(32, 32, (g) => { g.fillStyle = '#' + col.toString(16).padStart(6, '0'); g.fillRect(0, 0, 32, 32); for (let i = 0; i < 40; i++) { const k = hash(seed * 31 + i); g.fillStyle = `rgba(${k > 0.5 ? '255,255,255' : '0,0,0'},0.06)`; g.fillRect((i * 11 + seed) % 32, (i * 7) % 32, 3, 2); } g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 30, 32, 2); }, [2, 2]); }
const glassDark = P(0x18202c, { shininess: 160, specular: 0x8090a0 }), frameM = P(0x5a4a3a), shutterTex = canvasTex(16, 16, (g) => { g.fillStyle = '#4a6a4a'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#3a5a3a'; for (let i = 0; i < 16; i += 2) g.fillRect(0, i, 16, 1); });
const shopTex = canvasTex(16, 16, (g) => { g.fillStyle = '#8a8e94'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#6a6e74'; for (let i = 0; i < 16; i += 2) g.fillRect(0, i, 16, 1); });
const tvM = new THREE.MeshBasicMaterial({ color: 0x2a3a6a });
const railM = P(0x2a2a2e, { shininess: 60 });
function balconyAt(parent, x, y, zf, dir, w = 2.2, d = 1.2, plants = true) {
  const b = new THREE.Group(); b.position.set(x, y, zf + dir * d / 2); parent.add(b);
  mesh(box(w, 0.16, d), P(0xb8b0a0), 0, 0, 0, b); mesh(box(w, 0.06, 0.06), railM, 0, 1.0, dir * (d / 2 - 0.03), b);
  for (let i = 0; i <= Math.round(w / 0.18); i++) mesh(box(0.025, 0.95, 0.025), railM, -w / 2 + i * w / Math.round(w / 0.18), 0.52, dir * (d / 2 - 0.03), b);
  for (const s of [-1, 1]) { mesh(box(0.06, 0.06, d), railM, s * (w / 2 - 0.03), 1.0, 0, b); for (let i = 1; i < 6; i++) mesh(box(0.025, 0.95, 0.025), railM, s * (w / 2 - 0.03), 0.52, -d / 2 + i * d / 6, b); }
  if (plants) { mesh(cyl(0.12, 0.09, 0.22, 7), P(0xa85a3a), -w / 2 + 0.3, 0.19, 0, b); mesh(new THREE.IcosahedronGeometry(0.2, 0), P(0x3a7a3a), -w / 2 + 0.3, 0.42, 0, b); }
  return b;
}
function building(x0, x1, zf, dir, floors, col, seed, special = {}) {
  const g = new THREE.Group(); street.add(g); const w = x1 - x0, hgt = floors * 3 + 3.6, depth = 12;
  mesh(box(w, hgt, depth), M(0xffffff, { map: wallTex(col, seed) }), (x0 + x1) / 2, hgt / 2, zf - dir * depth / 2, g);
  mesh(box(w + 0.1, 0.5, 0.3), P(new THREE.Color(col).multiplyScalar(0.8).getHex()), (x0 + x1) / 2, hgt + 0.25, zf - dir * 0.1, g); // parapet
  for (let f = 1; f <= floors; f++) mesh(box(w, 0.12, 0.12), P(new THREE.Color(col).multiplyScalar(0.85).getHex()), (x0 + x1) / 2, f * 3 + 0.2, zf + dir * 0.06, g); // floor bands
  const cols = Math.floor(w / 3); const ox = x0 + (w - cols * 3) / 2 + 1.5;
  for (let c = 0; c < cols; c++) for (let f = 0; f <= floors; f++) {
    const x = ox + c * 3, k = hash(seed * 17 + c * 5 + f * 11), key = c + ',' + f; if (special[key] === 'skip') continue;
    if (f === 0) { if (special[key] === 'door') continue; mesh(box(2.4, 2.6, 0.06), M(0xffffff, { map: shopTex }), x, 1.5, zf + dir * 0.04, g); mesh(box(2.6, 0.5, 0.12), P(hash(seed + c) > 0.5 ? 0x8a2a1a : 0x1a4a6a), x, 3.0, zf + dir * 0.08, g); continue; }
    const y = f * 3 + 1.7;
    mesh(box(1.4, 1.7, 0.08), frameM, x, y, zf + dir * 0.03, g); const gl = mesh(new THREE.PlaneGeometry(1.2, 1.5), k < 0.07 ? tvM : glassDark, x, y, zf + dir * 0.075, g); if (dir < 0) gl.rotation.y = Math.PI;
    if (k > 0.55 && k < 0.85) for (const s of [-1, 1]) { const sh = mesh(box(0.6, 1.5, 0.04), M(0xffffff, { map: shutterTex }), x + s * 0.32, y, zf + dir * 0.1, g); }
    if (special[key] === 'balcony' || (k > 0.86 && !special[key])) balconyAt(g, x, f * 3 + 0.25, zf, dir, 2.2, 1.0, k > 0.9);
    if (hash(seed * 7 + c * 3 + f) > 0.78 && special[key] !== 'balcony') { mesh(box(0.8, 0.5, 0.45), P(0xe8e8e0), x + 1.0, y - 0.6, zf + dir * 0.25, g); mesh(cyl(0.16, 0.16, 0.02, 10), P(0x555555), x + 1.0, y - 0.6, zf + dir * 0.48, g).rotation.x = Math.PI / 2; }
  }
  // roof: water tank + satellite dishes
  mesh(cyl(0.7, 0.7, 1.2, 10), P(0x2a2a2a), x0 + w * 0.3, hgt + 0.6, zf - dir * 3, g); for (let i = 0; i < 2; i++) { const d = mesh(new THREE.SphereGeometry(0.45, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.35), P(0xe8e8e8), x0 + w * (0.55 + i * 0.2), hgt + 0.9, zf - dir * 1.2, g); d.rotation.x = dir * 1.1; }
  BLD.push([x0, x1, zf, dir, floors, col, seed]); return g;
}
const B1 = building(SX - 6, SX + 6, -7, 1, 6, 0xd8c8a8, 3, { '1,0': 'door', '2,0': 'door' });
building(SX - 18, SX - 6, -7.3, 1, 5, 0xc8a898, 5); building(SX + 6, SX + 18, -6.9, 1, 7, 0xb8b4ac, 9);
const B2 = building(SX - 9, SX + 9, 7, -1, 5, 0xd8b898, 11, { '2,0': 'door', '1,3': 'balcony', '4,3': 'balcony', '1,2': 'skip' });
building(SX - 21, SX - 9, 7.2, -1, 4, 0xa8a090, 13); building(SX + 9, SX + 21, 6.9, -1, 6, 0xc8b8a0, 17);
// B1 entrance: arched doorway, step, the bench, the electricity meter
{ const g = B1; mesh(box(2.0, 2.9, 0.1), P(0x2a1e14), SX, 1.45, -6.94, g); mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.1, 12, 1, false, 0, Math.PI), P(0x2a1e14), SX, 2.9, -6.94, g).rotation.set(Math.PI / 2, Math.PI / 2, 0);
  for (const s of [-1, 1]) { const dd = mesh(box(0.9, 2.6, 0.06), P(0x6a4a2a), SX + s * 0.47, 1.3, -6.86, g); mesh(box(0.7, 1.0, 0.02), P(0x9fb8c8, { shininess: 120 }), SX + s * 0.47, 1.9, -6.82, g); mesh(box(0.05, 0.25, 0.05), P(0xd8b040, { shininess: 120 }), SX + s * 0.1, 1.2, -6.8, g); }
  mesh(box(2.4, 0.15, 0.6), P(0x9a9a92), SX, 0.25, -6.7, g); mesh(box(2.6, 0.12, 0.25), P(0x6a5a4a), SX, 3.25, -6.85, g);
  lampHeads.push(mesh(box(0.25, 0.3, 0.2), new THREE.MeshBasicMaterial({ color: 0xfff0c0 }), SX, 3.6, -6.85, g)); lampGlows.push(glow(g, 0xffe0a0, 0.9, SX, 3.6, -6.7)); }
const bench = new THREE.Group(); bench.position.set(SX + 2.0, 0.18, -6.45); street.add(bench); mesh(box(1.4, 0.08, 0.45), P(0x7a5a3a), 0, 0.42, 0, bench); for (const s of [-1, 1]) mesh(box(0.08, 0.42, 0.4), P(0x5a3a22), s * 0.6, 0.21, 0, bench); mesh(box(1.4, 0.4, 0.06), P(0x7a5a3a), 0, 0.68, -0.22, bench);
mesh(cyl(0.11, 0.09, 0.06, 10), P(0xf0f0e8), 0.45, 0.49, 0.05, bench); // tea glass on the bench
const meter = new THREE.Group(); meter.position.set(SX - 1.55, 1.55, -6.88); street.add(meter); mesh(box(0.5, 0.65, 0.18), P(0x8a8e92), 0, 0, 0, meter); mesh(box(0.4, 0.46, 0.02), P(0xb8d0e0, { shininess: 150, transparent: true, opacity: 0.45 }), 0, 0.04, 0.1, meter);
const meterDisc = mesh(cyl(0.11, 0.11, 0.015, 16), P(0xc8ccd2, { shininess: 120 }), 0, -0.06, 0.06, meter); meterDisc.rotation.x = Math.PI / 2; const discMark = mesh(box(0.03, 0.015, 0.018), new THREE.MeshBasicMaterial({ color: 0xd81818 }), 0.08, 0, 0, meterDisc);
const meterDigits = canvasTex(64, 16, (g) => { g.fillStyle = '#111'; g.fillRect(0, 0, 64, 16); g.fillStyle = '#f0f0f0'; g.font = '11px PS2P'; g.fillText('0846', 6, 13); g.fillStyle = '#d81818'; g.fillText('7', 50, 13); }); mesh(new THREE.PlaneGeometry(0.28, 0.07), M(0xffffff, { map: meterDigits }), 0, 0.14, 0.095, meter);
// street lamps (sodium) and sagging electric wires
const LAMPS = [[SX - 8, -5.4], [SX + 9, -5.4], [SX - 2, 5.4], [SX + 12, 5.4]]; const lampLights = [];
for (const [x, z] of LAMPS) { const s = Math.sign(z); mesh(cyl(0.08, 0.11, 6.2, 7), P(0x4a4a4e), x, 3.1, z, street); mesh(box(0.08, 0.08, 1.2), P(0x4a4a4e), x, 6.15, z - s * 0.55, street); lampHeads.push(mesh(box(0.45, 0.14, 0.3), new THREE.MeshBasicMaterial({ color: 0xffc070 }), x, 6.05, z - s * 1.1, street)); lampGlows.push(glow(street, 0xffa040, 2.6, x, 5.9, z - s * 1.1));
  const L = new THREE.PointLight(0xffa858, 0, 17, 1.4); L.position.set(x, 5.6, z - s * 1.2); scene.add(L); lampLights.push(L); }
const wireM = P(0x111111, { shininess: 5 }); for (const [x0, x1, y0] of [[SX - 14, SX + 3, 9], [SX - 4, SX + 14, 10.5], [SX + 5, SX - 9, 8.2]]) { const pts = [V(x0, y0, -7), V((x0 + x1) / 2, y0 - 1.4, 0), V(x1, y0 + 0.3, 7)]; mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(...pts), 20, 0.025, 4), wireM, 0, 0, 0, street); }
// laundry line on Ibrahim's building
{ const y = 12.2; mesh(box(5, 0.02, 0.02), P(0xdddddd), SX - 6, y, 6.5, street); [0xd8231b, 0x2a6ad8, 0xf4f4f0, 0xf0c020, 0x3a8a4a].forEach((c, i) => { mesh(box(0.55, 0.7, 0.02), P(c), SX - 8 + i * 1.0, y - 0.38, 6.5, street); }); }
// parked cars (cars v3 mix), Abu Samir's 128, Hooda's tuk-tuk
const parked = [[0, 0xc8c0b0, SX - 11, -3.9, 1], [3, 0xf4f4f0, SX + 8.5, -3.9, -1], [5, 0xd8a020, SX + 7.5, 3.9, 1], [2, 0x3a3a40, SX + 14, 3.9, 1], [1, 0x8a2a2a, SX - 14.5, 3.9, -1]].map(([k, c, x, z, d]) => { const car = carOfKind(k, c); car.g.position.set(x, 0, z); car.g.rotation.y = d * Math.PI / 2; return car; });
const SC = makeSamirCar(scene); SC.g.position.set(SX - 7.5, 0, 3.5); SC.g.rotation.y = 0;
function tukTuk(col) { const g = new THREE.Group(); scene.add(g); const b = new THREE.Group(); g.add(b); const paint = P(col, { shininess: 110 }), chrome = P(0xd8dce2, { shininess: 160, specular: 0xffffff }), dark = P(0x1a1a1c), vinyl = P(0x161618, { shininess: 30 });
  // front points to +x. cab nose, floor tub, rear bench, canopy on poles
  const s = new THREE.Shape(); s.moveTo(1.3, 0.35); s.quadraticCurveTo(1.45, 0.8, 1.15, 1.25); s.lineTo(0.75, 1.3); s.lineTo(0.7, 0.35); s.closePath();
  const nose = new THREE.ExtrudeGeometry(s, { depth: 1.0, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 }); nose.translate(0, 0, -0.5); mesh(nose, paint, 0, 0, 0, b);
  mesh(box(2.3, 0.12, 1.24), dark, -0.25, 0.36, 0, b); for (const z of [-0.61, 0.61]) mesh(box(1.9, 0.5, 0.05), paint, -0.45, 0.62, z, b);
  mesh(box(0.06, 0.5, 1.24), paint, -1.4, 0.62, 0, b); mesh(box(0.7, 0.35, 1.12), P(0x8a2a2a, { shininess: 20 }), -1.0, 0.62, 0, b); mesh(box(0.12, 0.55, 1.12), P(0x8a2a2a, { shininess: 20 }), -1.32, 1.05, 0, b);
  for (const [x, z] of [[0.72, -0.58], [0.72, 0.58], [-1.38, -0.58], [-1.38, 0.58]]) mesh(cyl(0.03, 0.03, 1.4, 6), chrome, x, 1.3, z, b);
  mesh(box(2.3, 0.07, 1.34), vinyl, -0.33, 2.02, 0, b); for (let i = 0; i < 18; i++) { const z = -0.66 + (i % 9) * 0.165; const x = i < 9 ? 0.8 : -1.45; mesh(new THREE.ConeGeometry(0.035, 0.12, 4), P([0xffd400, 0xd8231b, 0x2a8ad8][i % 3]), x, 1.93, z, b); }
  const ws = mesh(box(0.03, 0.62, 0.95), P(0x9fc8e0, { transparent: true, opacity: 0.45, shininess: 160 }), 0.78, 1.6, 0, b); ws.rotation.z = -0.12;
  mesh(cyl(0.025, 0.025, 0.8, 6), chrome, 0.55, 1.18, 0, b).rotation.x = Math.PI / 2; mesh(box(0.25, 0.3, 0.35), P(0x2a2a2a), 0.3, 0.6, -0.25, b);
  mesh(box(0.05, 0.16, 0.24), new THREE.MeshBasicMaterial({ color: 0xfff6e0 }), 1.42, 0.85, 0, b); glow(b, 0xfff0c8, 0.45, 1.5, 0.85, 0); for (const z of [-0.45, 0.45]) { mesh(box(0.04, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: 0xc81818 }), -1.44, 0.5, z, b); glow(b, 0xff2a2a, 0.5, -1.5, 0.5, z); }
  const plate = canvasTex(64, 16, (g) => { g.fillStyle = '#ffd400'; g.fillRect(0, 0, 64, 16); g.fillStyle = '#111'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.fillText('حودة', 32, 13); }); for (const z of [-0.64, 0.64]) { const p = mesh(new THREE.PlaneGeometry(0.7, 0.18), M(0xffffff, { map: plate }), -0.5, 0.65, z, b); if (z < 0) p.rotation.y = Math.PI; }
  for (const z of [-0.64, 0.64]) { const led = mesh(box(1.9, 0.03, 0.02), new THREE.MeshBasicMaterial({ color: 0x3affd8 }), -0.45, 0.88, z * 1.005, b); }
  const wl = [wheel(b, 1.05, 0.28, 0.001, 0.28, 0.16, 'steel'), wheel(b, -0.95, 0.28, -0.68, 0.28, 0.16, 'steel'), wheel(b, -0.95, 0.28, 0.68, 0.28, 0.16, 'steel')];
  wl[0].rotation.y = Math.PI / 2; wl[1].rotation.y = 0; blob(g, 1.8, 3.0); return { g, b }; }
const tuk = tukTuk(0x1a6ac8); tuk.g.position.set(SX + 4.2, 0, 1.2); tuk.g.rotation.y = Math.PI;
// ---------- Ibrahim's building: entrance door + the roof (top at y = 18.6, z 7..19) ----------
const RY = 18.6, DOOR = V(SX - 1.5, 0.18, 6.9);
{ const g = B2; mesh(box(1.8, 2.7, 0.1), P(0x2a1e14), DOOR.x, 1.35, 6.95, g); for (const s of [-1, 1]) { mesh(box(0.85, 2.5, 0.06), P(0x4a6a8a), DOOR.x + s * 0.44, 1.3, 6.88, g); mesh(box(0.65, 0.9, 0.02), P(0x9fb8c8, { shininess: 120 }), DOOR.x + s * 0.44, 1.85, 6.84, g); }
  mesh(box(2.2, 0.15, 0.6), P(0x9a9a92), DOOR.x, 0.25, 6.7, g); lampHeads.push(mesh(box(0.25, 0.3, 0.2), new THREE.MeshBasicMaterial({ color: 0xfff0c0 }), DOOR.x, 3.0, 6.85, g)); lampGlows.push(glow(g, 0xffe0a0, 0.9, DOOR.x, 3.0, 6.7)); }
const roofT = canvasTex(32, 32, (g) => { g.fillStyle = '#8a8680'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#7a7670'; for (let i = 0; i < 30; i++) g.fillRect((i * 13) % 32, (i * 7) % 32, 2, 1); g.fillStyle = '#6a6660'; g.fillRect(0, 15, 32, 1); g.fillRect(15, 0, 1, 32); }); roofT.wrapS = roofT.wrapT = THREE.RepeatWrapping; roofT.repeat.set(6, 4);
mesh(new THREE.PlaneGeometry(18, 12), M(0xffffff, { map: roofT }), SX, RY + 0.01, 13, street).rotation.x = -Math.PI / 2;
for (const [x, z, w, d] of [[SX, 18.9, 18.1, 0.3], [SX - 8.95, 13, 0.3, 12], [SX + 8.95, 13, 0.3, 12]]) mesh(box(w, 0.5, d), P(0xb89878), x, RY + 0.25, z, street);
{ const hut = new THREE.Group(); hut.position.set(SX + 5.2, RY, 15.5); street.add(hut); mesh(box(2.6, 2.7, 2.6), M(0xffffff, { map: wallTex(0xc8a888, 21) }), 0, 1.35, 0, hut); mesh(box(1.0, 2.1, 0.06), P(0x5a4a3a), -0.4, 1.05, -1.32, hut); mesh(box(2.8, 0.12, 2.8), P(0x9a8a7a), 0, 2.76, 0, hut); }
// clothesline + old junk on the roof (the inventor's corner)
for (const [x, z] of [[SX - 7, 16.5], [SX - 6.2, 17.2]]) mesh(box(0.6, 0.5, 0.6), P(0x7a5a3a), x, RY + 0.25, z, street);
// lit windows: on at night, off in the blackout; neon in 2046
const litWinM = new THREE.MeshBasicMaterial({ color: 0xffd27a }), litWinM2 = new THREE.MeshBasicMaterial({ color: 0xffb860 }); const litWins = [];
for (const [x0, x1, zf, dir, floors, col, seed] of BLD) { const w = x1 - x0, cols = Math.floor(w / 3), ox = x0 + (w - cols * 3) / 2 + 1.5;
  for (let c = 0; c < cols; c++) for (let f = 1; f <= floors; f++) { if (hash(seed * 13 + c * 7 + f * 3) < 0.55) continue; const pl = mesh(new THREE.PlaneGeometry(1.2, 1.5), (c + f) % 2 ? litWinM : litWinM2, ox + c * 3, f * 3 + 1.7, zf + dir * 0.09, street); if (dir < 0) pl.rotation.y = Math.PI; litWins.push(pl); } }
// ---------- THE MACHINE: an old washing machine wired to a satellite dish, a cage you stand in ----------
const M0 = V(SX - 0.5, RY, 12.5); const mach = new THREE.Group(); mach.position.copy(M0); street.add(mach);
const metal = P(0x6a6e74, { shininess: 90 }), rust = P(0x8a4a2a), whiteM = P(0xf0f0ea, { shininess: 80 });
mesh(cyl(0.95, 1.0, 0.14, 12), metal, 0, 0.07, 0, mach);
for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; mesh(cyl(0.04, 0.04, 2.35, 6), i < 2 ? metal : rust, Math.cos(a) * 0.78, 1.25, Math.sin(a) * 0.78, mach); }
const coilM = new THREE.MeshBasicMaterial({ color: 0x1a2a4a }); const coils = [0.55, 1.3, 2.05].map(y => { const r = mesh(new THREE.TorusGeometry(0.82, 0.05, 5, 18), coilM, 0, y, 0, mach); r.rotation.x = Math.PI / 2; return r; });
mesh(cyl(0.9, 0.9, 0.1, 12), metal, 0, 2.45, 0, mach);
const mDish = mesh(new THREE.SphereGeometry(0.75, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.32), P(0xe8e8e8, { side: THREE.DoubleSide }), 0, 2.75, 0.1, mach); mDish.rotation.x = -0.5; mesh(cyl(0.03, 0.03, 0.6, 5), metal, 0, 3.0, -0.2, mach);
// the washer (to the right of the cage, door facing the street)
const washer = new THREE.Group(); washer.position.set(-1.35, 0, -0.1); mach.add(washer);
mesh(box(0.72, 0.86, 0.66), whiteM, 0, 0.43, 0, washer); mesh(box(0.72, 0.16, 0.08), P(0xd8d8d0), 0, 0.78, -0.35, washer);
mesh(new THREE.TorusGeometry(0.22, 0.04, 6, 16), P(0xa8a8b0, { shininess: 120 }), 0, 0.4, -0.34, washer); const drum = mesh(new THREE.CircleGeometry(0.2, 16), P(0x2a3a5a, { shininess: 150 }), 0, 0.4, -0.335, washer); drum.rotation.y = Math.PI;
const dial = mesh(cyl(0.07, 0.07, 0.05, 10), P(0xd8d8d8), 0.22, 0.78, -0.4, washer); dial.rotation.x = Math.PI / 2;
const scrC = document.createElement('canvas'); scrC.width = 128; scrC.height = 48; const scrT = new THREE.CanvasTexture(scrC); scrT.magFilter = THREE.NearestFilter; let scrKey = '';
const scr = mesh(new THREE.PlaneGeometry(0.34, 0.13), new THREE.MeshBasicMaterial({ map: scrT }), -0.12, 0.78, -0.395, washer); scr.rotation.y = Math.PI;
function setScreen(big, small, col) { const k = big + small + col; if (k === scrKey) return; scrKey = k; const g = scrC.getContext('2d'); g.fillStyle = '#060a10'; g.fillRect(0, 0, 128, 48); g.fillStyle = col; g.textAlign = 'center';
  if (/[؀-ۿ]/.test(big)) { g.font = '22px Lalezar'; g.direction = 'rtl'; g.fillText(big, 64, 32); } else { g.font = '20px PS2P'; g.fillText(big, 64 - (small ? 18 : 0), 34); if (small) { g.font = '10px PS2P'; g.fillText(small, 100, 34); } } scrT.needsUpdate = true; }
// thick cables washer → cage → dish
for (const [a, b, c] of [[V(-1.35, 0.86, 0.1), V(-1.0, 1.6, 0.3), V(-0.7, 2.3, 0.2)], [V(-1.2, 0.5, 0.3), V(-1.0, 0.1, 0.6), V(-0.6, 0.15, 0.7)]]) mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, b, c), 12, 0.035, 5), P(0x1a1a1a), 0, 0, 0, mach);
mesh(box(0.3, 0.4, 0.2), P(0xc8a040), 0.75, 1.0, -0.6, mach); // a car battery box with clamps
const machLight = new THREE.PointLight(0x4a8aff, 0, 14, 1.3); machLight.position.set(0, 1.5, -0.6); mach.add(machLight);
const machGlow = glow(mach, 0x5aa0ff, 3.5, 0, 1.3, 0); machGlow.visible = false;
const beamM = new THREE.MeshBasicMaterial({ color: 0x4a9aff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
const beam = mesh(cyl(0.7, 0.9, 160, 12, 1, true), beamM, 0, 80, 0, mach); const beamCore = mesh(cyl(0.25, 0.3, 160, 8, 1, true), beamM, 0, 80, 0, mach);
const streetBlue = new THREE.PointLight(0x4a7aff, 0, 40, 1.0); streetBlue.position.set(SX - 0.5, 14, 2); scene.add(streetBlue);
const smoke = []; for (let i = 0; i < 7; i++) smoke.push(mesh(new THREE.IcosahedronGeometry(0.22, 0), M(0x5a5a5a, { transparent: true, opacity: 0.7 }), 0, 0, 0, mach));
const sparks = []; for (let i = 0; i < 10; i++) sparks.push(mesh(box(0.04, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: 0xffe070 }), 0, 0, 0, street));
function machState(t, lvl, smoking, sparkAt) { coilM.color.setHex(lvl > 0.05 ? new THREE.Color(0x1a2a4a).lerp(new THREE.Color(0x8ad0ff), Math.min(1, lvl)).getHex() : 0x1a2a4a); machLight.intensity = lvl * 2.2; machGlow.visible = lvl > 0.05; machGlow.material.opacity = Math.min(1, lvl);
  smoke.forEach((s, i) => { s.visible = smoking; const u = (t * 0.35 + i / 7) % 1; s.position.set(-1.35 + Math.sin(i * 2.1) * 0.15 + u * 0.3, 1.0 + u * 2.2, -0.1 + Math.cos(i * 1.7) * 0.15); s.scale.setScalar(0.6 + u * 1.6); s.material.opacity = 0.7 * (1 - u); });
  sparks.forEach((s, i) => { s.visible = !!sparkAt && hash(Math.floor(t * 20) * 7 + i) > 0.4; if (s.visible) { const u = (t * 3 + i * 0.13) % 1; s.position.copy(sparkAt).add(V(Math.sin(i * 3.1) * u * 0.5, u * 0.3 - u * u * 0.8, Math.cos(i * 2.3) * u * 0.5)); } }); }
// ---------- 2046: towers, neon, a holo billboard, lane lights, flying tuk-tuks, a ful robot ----------
const fut = new THREE.Group(); street.add(fut); fut.visible = false;
const towerT = (seed) => canvasTex(32, 64, (g) => { g.fillStyle = '#141826'; g.fillRect(0, 0, 32, 64); for (let y = 2; y < 64; y += 4) for (let x = 2; x < 32; x += 4) { const k = hash(seed * 97 + x * 7 + y * 13); if (k > 0.45) { g.fillStyle = k > 0.85 ? '#ff5ad8' : k > 0.7 ? '#5ae8ff' : '#ffe8a0'; g.fillRect(x, y, 2, 2); } } });
for (let i = 0; i < 14; i++) { const side = i % 2 ? 1 : -1, w = 6 + hash(i * 3) * 6, h = 38 + hash(i * 5) * 50, x = SX - 50 + i * 7.5, z = side * (36 + hash(i * 7) * 14); const tw = mesh(box(w, h, w), new THREE.MeshBasicMaterial({ map: towerT(i) }), x, h / 2, z, fut); tw.material.map.repeat.set(1, Math.round(h / 20)); tw.material.map.wrapT = THREE.RepeatWrapping;
  mesh(box(w + 0.2, 0.4, w + 0.2), new THREE.MeshBasicMaterial({ color: i % 3 ? 0x5ae8ff : 0xff5ad8 }), x, h * (0.5 + hash(i * 11) * 0.4), z, fut); }
function neon(text, x, y, z, w, col, rotY = 0, size = 36) { const t = canvasTex(256, 64, (g) => { g.fillStyle = 'rgba(8,8,20,0.9)'; g.fillRect(0, 0, 256, 64); g.strokeStyle = col; g.lineWidth = 4; g.strokeRect(4, 4, 248, 56); g.shadowColor = col; g.shadowBlur = 10; g.fillStyle = '#fff'; g.font = `${size}px Lalezar`; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText(text, 128, 46); });
  const m = mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: t }), x, y, z, fut); m.rotation.y = rotY; glow(fut, new THREE.Color(col).getHex(), w * 0.9, x, y, z + (rotY ? -0.3 : 0.3)); return m; }
const neonSigns = [];
function buildNeon() { neonSigns.push(neon('حودة للتوكتوك الطاير', SX - 4.5, 3.5, -6.8, 3.4, '#ffd400'), neon('قطع غيار ٢٠٤٦', SX - 12, 3.4, -7.1, 3.0, '#5ae8ff'), neon('كشري الفضاء', SX + 12, 3.4, -6.7, 3.0, '#ff5ad8'), neon('فول روبوت', SX + 4.5, 3.4, -6.8, 2.4, '#7aff7a'), neon('صيانة غسالات... الزمن', SX - 15, 3.4, 6.9, 3.2, '#ff8a3a', Math.PI)); }
const holoC = document.createElement('canvas'); holoC.width = 256; holoC.height = 128; const holoT = new THREE.CanvasTexture(holoC);
const holo = mesh(new THREE.PlaneGeometry(9, 4.5), new THREE.MeshBasicMaterial({ map: holoT, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }), SX, 25.5, -9, fut);
function drawHolo(t) { const g = holoC.getContext('2d'); g.clearRect(0, 0, 256, 128); g.fillStyle = 'rgba(20,120,200,0.35)'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#5ae8ff'; g.lineWidth = 3; g.strokeRect(3, 3, 250, 122);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.direction = 'rtl'; g.font = '34px Lalezar'; g.fillText('توكتوك طاير ⚡', 128, 52); g.font = '22px Lalezar'; g.fillStyle = '#ffd400'; g.fillText('أول مشوار ببلاش', 128, 92); g.fillStyle = 'rgba(255,255,255,0.12)'; for (let y = (t * 30) % 6; y < 128; y += 6) g.fillRect(0, y, 256, 1); holoT.needsUpdate = true; }
const laneM = new THREE.MeshBasicMaterial({ color: 0x3ad8ff }); for (const z of [-2.5, 2.5]) for (let i = 0; i < 18; i++) mesh(box(2.2, 0.02, 0.08), laneM, SX - 44 + i * 5.2, 0.02, z, fut);
// flying tuk-tuks (same body as Hooda's, thrusters instead of tyres)
function flyer(col) { const k = tukTuk(col); k.b.children.forEach(o => { if (o.type === 'Group') o.visible = false; }); for (const [x, z] of [[1.05, 0], [-0.95, -0.68], [-0.95, 0.68]]) { mesh(cyl(0.2, 0.12, 0.2, 8), P(0x8a8e94, { shininess: 120 }), x, 0.2, z, k.b); mesh(cyl(0.14, 0.14, 0.02, 10), new THREE.MeshBasicMaterial({ color: 0x8af0ff }), x, 0.09, z, k.b); glow(k.b, 0x5ae8ff, 0.9, x, 0.0, z); } k.g.visible = false; return k; }
const FLY = [0xd8231b, 0x1a6ac8, 0xffd400, 0x2a9a4a, 0xff5ad8].map(flyer);
const FLYP = [[0.9, 7.5, -2.5, 1], [0.7, 11, 1.8, -1], [1.1, 5.2, 3.6, 1], [0.6, 14, -3.8, -1], [0.8, 9, 0.5, 1]]; // speed, y, z, dir
function flyAt(t, on) { FLY.forEach((k, i) => { const [sp, y, z, d] = FLYP[i]; k.g.visible = on; if (!on) return; const u = ((t * sp * 6 + i * 17) % 90) - 45; k.g.position.set(SX + d * u, y + Math.sin(t * 1.3 + i) * 0.25, z); k.g.rotation.set(0, d > 0 ? 0 : Math.PI, Math.sin(t * 2 + i) * 0.05); }); }
const garageFly = flyer(0x1a6ac8); // the one on the lift at Hooda's garage
const robot = new THREE.Group(); fut.add(robot); robot.position.set(SX + 4.6, 0.18, -5.2);
{ mesh(box(0.7, 0.8, 0.5), P(0xc8ccd4, { shininess: 120 }), 0, 0.75, 0, robot); mesh(cyl(0.22, 0.22, 0.1, 10), P(0x2a2a2a), 0, 0.22, 0, robot).rotation.x = Math.PI / 2; const hd = mesh(box(0.42, 0.3, 0.32), P(0xd8dce4, { shininess: 120 }), 0, 1.35, 0, robot);
  const ft = canvasTex(32, 16, (g) => { g.fillStyle = '#0a1a1a'; g.fillRect(0, 0, 32, 16); g.fillStyle = '#5affc8'; g.fillRect(7, 5, 5, 5); g.fillRect(20, 5, 5, 5); g.fillRect(10, 12, 12, 2); }); mesh(new THREE.PlaneGeometry(0.34, 0.18), M(0xffffff, { map: ft }), 0, 1.35, 0.165, robot);
  mesh(cyl(0.24, 0.2, 0.34, 10), P(0xb87333, { shininess: 140 }), 0, 1.33, 0.45, robot); mesh(cyl(0.02, 0.02, 0.3, 4), P(0x888888), 0, 1.65, 0, robot); glow(robot, 0x5affc8, 0.4, 0, 1.82, 0); }
// rust on Abu Samir's 128 (twenty years later... same car)
const rustG = new THREE.Group(); SC.g.add(rustG); rustG.visible = false; for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1; mesh(box(0.25 + hash(i) * 0.4, 0.15 + hash(i + 9) * 0.2, 0.02), P(0x8a4a1a), -1.8 + i * 0.45, 0.55 + hash(i * 3) * 0.3, s * 1.07, rustG); }
// ---------- cast additions ----------
// Ibrahim's beard (grows over the twenty years) + grey hair + a cane
const beard = new THREE.Group(); beard.position.set(0, -0.17, 0.2); beard.rotation.x = -0.22; dad.head.add(beard);
const beardM = M(0xd4d4d0); { const c = mesh(new THREE.ConeGeometry(0.21, 0.46, 6), beardM, 0, -0.23, 0, beard); c.rotation.x = Math.PI; for (const s of [-1, 1]) mesh(box(0.09, 0.26, 0.22), beardM, s * 0.22, 0.02, -0.1, beard); }
const dadHair = dad.mats.find(m => m.color.getHex() === 0x1b1410);
const dadCane = mesh(cyl(0.018, 0.018, 0.95, 5), M(0x6a4220), 0, -0.42, 0.06, dad.arms[0].hand); dadCane.visible = false;
const dadTorsoM = dad.torsoMesh.material; let BEARD = 0; function setBeard(g, caneOn = false) { BEARD = g; dadTorsoM.color.setHex(g > 0.5 ? 0x5a4a78 : 0xf3f0e3); beard.visible = g > 0.02; beard.scale.set(0.8 + 0.2 * g, Math.max(0.02, g), 0.9 + 0.1 * g); if (dadHair) dadHair.color.setHex(new THREE.Color(0x1b1410).lerp(new THREE.Color(0xd8d8d8), g).getHex()); dadCane.visible = caneOn; }
const dadFace = () => ({ stache: true, stacheColor: BEARD > 0.5 ? '#e0e0e0' : undefined });
// Hooda at 45: a suit, a belly, a gold chain and grey in the spikes
const hoda2 = makeChar({
  seed: 32, skin: 0xa87048, hipY: 0.84, legX: 0.12, legColor: 0x1a1e2a, shoe: 0x111111, hand: 0xa87048,
  torsoGeo: cyl(0.27, 0.36, 0.66, 7), torsoTex: canvasTex(32, 32, (g) => { g.fillStyle = '#1e2436'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#f4f4f0'; g.beginPath(); g.moveTo(12, 0); g.lineTo(20, 0); g.lineTo(16, 12); g.fill(); g.fillStyle = '#ffd400'; g.fillRect(15, 2, 2, 14); g.fillStyle = '#d8b040'; g.fillRect(8, 20, 2, 2); }), torsoColor: 0xffffff, torsoY: 0.33,
  sleeve: true, sleeveColor: 0x1e2436, shoulderX: 0.34, shoulderY: 0.58, neckY: 0.66, headR: 0.28,
  build(head, torso, reg) { const hair = reg(M(0x5a5450)); for (let i = 0; i < 7; i++) { const s = mesh(new THREE.ConeGeometry(0.07, 0.2, 4), hair, -0.15 + i * 0.05, 0.27, -0.02 + (i % 2) * 0.05, head); s.rotation.z = (i - 3) * 0.18; s.rotation.x = -0.4; } mesh(box(0.5, 0.1, 0.45), hair, 0, 0.17, -0.05, head);
    const chain = mesh(new THREE.TorusGeometry(0.13, 0.016, 4, 10), reg(P(0xffd700, { shininess: 120 })), 0, 0.6, 0.2, torso); chain.rotation.x = 1.2; mesh(box(0.2, 0.06, 0.02), reg(M(0x111111)), 0, 0.05, 0.27, head); return {}; } }, scene);
// Hamada at 36: the engineer — red jersey under a work vest, welding goggles on his forehead
const vestT = canvasTex(32, 32, (g) => { g.fillStyle = '#d4141c'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#e86a1a'; g.fillRect(0, 0, 10, 32); g.fillRect(22, 0, 10, 32); g.fillStyle = '#f0f0e0'; g.fillRect(0, 18, 10, 2); g.fillRect(22, 18, 10, 2); g.fillStyle = '#fff'; g.fillRect(13, 6, 6, 4); });
const hamada2 = makeChar({
  seed: 19, skin: 0xb98058, hipY: 0.92, legX: 0.12, legColor: 0x2a3a5a, shoe: 0xf0f0f0, hand: 0xb98058,
  torsoGeo: cyl(0.27, 0.28, 0.7, 6), torsoTex: vestT, torsoColor: 0xffffff, torsoY: 0.35, sleeve: true, sleeveColor: 0xd4141c,
  shoulderX: 0.33, shoulderY: 0.62, neckY: 0.7, headR: 0.28,
  build(head, torso, reg) { const hairMat = reg(M(0x17110c)); const r = rng(13); for (let i = 0; i < 10; i++) { const a = r() * 6.28; mesh(new THREE.IcosahedronGeometry(0.11, 0), hairMat, Math.cos(a) * 0.17, 0.2 + r() * 0.08, Math.sin(a) * 0.15 - 0.04, head); }
    const gog = new THREE.Group(); head.add(gog); gog.position.set(0, 0.2, 0.2); gog.rotation.x = -0.55; const blk = reg(P(0x1a1a1a, { shininess: 60 }));
    for (const s of [-1, 1]) { mesh(cyl(0.075, 0.075, 0.07, 8), blk, s * 0.1, 0, 0, gog).rotation.x = Math.PI / 2; mesh(new THREE.CircleGeometry(0.06, 8), reg(P(0x1a5a2a, { shininess: 160 })), s * 0.1, 0, 0.036, gog); }
    const strap = mesh(new THREE.TorusGeometry(0.29, 0.02, 4, 14), blk, 0, 0.12, -0.02, head); strap.rotation.x = Math.PI / 2 - 0.25;
    mesh(cyl(0.3, 0.3, 0.08, 8), reg(P(0x5a3a22)), 0, 0.02, 0, torso); return { gog }; } }, scene);
// little Ibrahim (7): Hamada's son, named after his grandfather — the same brass goggles
const kid = makeChar({
  seed: 23, skin: 0xb98058, hipY: 0.8, legX: 0.11, legColor: 0xb98058, shoe: 0xf0f0f0, hand: 0xb98058,
  torsoGeo: cyl(0.24, 0.27, 0.62, 6), torsoTex: jerseyTex, torsoColor: 0xffffff, torsoY: 0.31, shorts: cyl(0.27, 0.29, 0.3, 6), shortsTex: shortsTex, sleeve: true, sleeveColor: 0xd4141c,
  shoulderX: 0.3, shoulderY: 0.55, neckY: 0.62, headR: 0.3,
  build(head, torso, reg) { const hairMat = reg(M(0x17110c)); const r = rng(29); for (let i = 0; i < 9; i++) { const a = r() * 6.28; mesh(new THREE.IcosahedronGeometry(0.12, 0), hairMat, Math.cos(a) * 0.18, 0.22 + r() * 0.08, Math.sin(a) * 0.16 - 0.04, head); }
    const gog = new THREE.Group(); head.add(gog); gog.position.set(0, 0.22, 0.2); gog.rotation.x = -0.6; const brass = reg(P(0xc9a227, { shininess: 80 }));
    for (const s of [-1, 1]) { mesh(new THREE.TorusGeometry(0.07, 0.025, 4, 8), brass, s * 0.1, 0, 0, gog); mesh(new THREE.CircleGeometry(0.06, 8), reg(P(0x335a3a, { shininess: 100 })), s * 0.1, 0, -0.005, gog); } return {}; } }, scene);
kid.root.scale.setScalar(0.62);
const samCane = mesh(cyl(0.016, 0.016, 0.9, 5), M(0x6a4220), 0, -0.4, 0.06, samir.arms[0].hand);
// props
const timerPart = new THREE.Group(); scene.add(timerPart); mesh(box(0.16, 0.16, 0.08), whiteM, 0, 0, 0, timerPart); mesh(cyl(0.05, 0.05, 0.05, 10), P(0x3a3a3a), 0, 0, 0.06, timerPart).rotation.x = Math.PI / 2; const partGlow = glow(timerPart, 0x8ad0ff, 0.5, 0, 0, 0.1);
const phoneM = new THREE.MeshBasicMaterial({ color: 0x8ae8ff, transparent: true, opacity: 0.85 }); const phone = new THREE.Group(); scene.add(phone); mesh(box(0.09, 0.17, 0.008), phoneM, 0, 0, 0, phone); const phoneGlowS = glow(phone, 0x8ae8ff, 0.35, 0, 0, 0.02);
const wrench = new THREE.Group(); scene.add(wrench); mesh(box(0.04, 0.3, 0.02), P(0xb8bcc4, { shininess: 140 }), 0, 0, 0, wrench); mesh(new THREE.TorusGeometry(0.04, 0.015, 4, 8, 4.5), P(0xb8bcc4, { shininess: 140 }), 0, 0.17, 0, wrench);
const nail = new THREE.Group(); scene.add(nail); mesh(cyl(0.008, 0.008, 0.12, 4), P(0xb0b0b0, { shininess: 140 }), 0, 0, 0, nail); mesh(cyl(0.02, 0.02, 0.01, 6), P(0xb0b0b0), 0, 0.06, 0, nail);
const candle = new THREE.Group(); scene.add(candle); mesh(cyl(0.025, 0.025, 0.14, 6), M(0xf4f0e0), 0, 0, 0, candle); mesh(new THREE.ConeGeometry(0.018, 0.05, 5), new THREE.MeshBasicMaterial({ color: 0xffc040 }), 0, 0.1, 0, candle); glow(candle, 0xffa040, 0.5, 0, 0.11, 0);
const candleL = new THREE.PointLight(0xffa050, 0, 5, 1.6); scene.add(candleL);
// ---------- helpers ----------
function pose(c, p, rotY, ps, eyes, mouth, opts, who) { c.root.visible = true; c.root.position.copy(p); c.root.rotation.set(0, rotY, 0); applyPose(c, who ? talkPose({ ...POSE0, ...ps }, LAST_T, who, 0.35) : { ...POSE0, ...ps }); setFace(c, eyes, (who && talkMouth(LAST_T, who)) || mouth, opts || {}); }
const faceTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const walk = (t, a = 0.55, f = 6.5) => { const s = Math.sin(t * f); return { lL: Math.max(0, s) * a, lR: Math.max(0, -s) * a, aLx: -s * 0.35, aRx: s * 0.35 }; };
const SIT = { y: -0.38, lL: 1.45, lR: 1.45 };
let LAST_T = 0;
const ALL = () => [dad, mom, son, samir, hoda, sayed, hoda2, hamada2, kid];
const handW = (c, r = 1) => c.arms[r].hand.getWorldPosition(V());
function light2026(dark) { fixedLight(V(SX, 0, 0), 0x4a5a90, 0x18182a, dark ? 0.42 : 0.72, 0x8a98d0, dark ? 0.12 : 0.3, dark ? 0x060a18 : 0x0c1634, dark ? 0x060a18 : 0x0c1634, 30, 170);
  lampLights.forEach(l => { l.intensity = dark ? 0 : 1.5; l.color.setHex(0xffa858); }); lampHeads.forEach(m => m.material.color.setHex(dark ? 0x26262a : 0xffd890)); lampGlows.forEach(g => { g.visible = !dark; g.material.color.setHex(0xffa040); }); litWins.forEach(w => w.visible = !dark); litWinM.color.setHex(0xffd27a); litWinM2.color.setHex(0xffb860); }
function light2046() { fixedLight(V(SX, 0, 0), 0x9a70d0, 0x201030, 0.85, 0xd0b0ff, 0.35, 0x2a1050, 0x2a1050, 40, 220);
  lampLights.forEach(l => { l.intensity = 1.6; l.color.setHex(0x5ae8ff); }); lampHeads.forEach(m => m.material.color.setHex(0x8af0ff)); lampGlows.forEach(g => { g.visible = true; g.material.color.setHex(0x5ae8ff); }); litWins.forEach(w => w.visible = true); litWinM.color.setHex(0x8ae8ff); litWinM2.color.setHex(0xff8ad8); }
// spots
const P_MOMS = V(SX + 0.7, 0.18, 5.35);
const P_DAD_CAGE = V(M0.x, RY + 0.14, M0.z);
const P_WASH = V(M0.x - 2.15, RY, 11.85);
const P_GAR_D = V(SX - 4.7, 0, -2.4), P_GAR_H = V(SX - 3.25, 0, -3.0);
const P_SAM = V(SX - 4.55, 0, 3.45), P_SAM_D = V(SX - 3.35, 0, 2.55);
const P_BENCH = V(SX + 2.0, 0.18, -6.3);
const P_PH = [V(M0.x + 0.6, RY, 11.15), V(M0.x - 0.1, RY, 11.2), V(M0.x - 0.68, RY, 11.0)];
const C_BACK = V(SX + 0.5, 0, 1.2);
function stateAt(t) {
  LAST_T = t; const S = sceneAt(t); const isF = FUT.includes(S);
  ALL().forEach(c => c.root.visible = false); [timerPart, phone, wrench, nail, candle].forEach(o => o.visible = false); candleL.intensity = 0; streetBlue.intensity = 0; beamM.opacity = 0; beam.visible = beamCore.visible = false;
  fut.visible = isF; parked.forEach(c => c.g.visible = !isF); tuk.g.visible = !isF; rustG.visible = isF; SC.hood.rotation.z = isF ? 0.95 : 0; garageFly.g.visible = false; flyAt(t, isF); if (isF) { light2046(); drawHolo(t); } else light2026(S === 'night' && t >= T_OFF && t < T_ON);
  setBeard(0); setScreen('20', 'MIN', '#5aff8a'); machState(t, 0, false, null);
  const beamAt = (a, b, peak = 0.55) => { if (!inT(t, a, b)) return 0; const k = Math.min(1, (t - a) / 0.5, (b - t) / 0.35); beam.visible = beamCore.visible = true; beamM.opacity = peak * k; return k; };
  // Sayed dozes on the bench on every 2026 night
  if (!isF) pose(sayed, V(SX + 2.0, 0.18, -6.35), 0, { ...SIT, aLx: 0.9, eL: 1.2, aRx: 0.9, eR: 1.2 }, 'closed', 'flat', { stache: true });
  if (S === 'night') {
    const k = beamAt(T_BEAM, T_ON + 0.1, 0.6); machState(t, k, false, null); streetBlue.intensity = 4 * k;
    if (t >= T_OFF) { const looking = t > T_BEAM - 0.3; pose(mom, P_MOMS, looking ? Math.PI + 0.25 : 2.6, { aRx: 1.1, eR: 1.1, hx: looking && t < T_OUT ? -0.55 : t > T_OUT ? 0 : 0.05 }, t > T_BEAM - 0.3 ? 'wide' : 'side', t > T_BEAM ? 'o' : 'flat', {});
      if (t < T_OUT + 0.5) { candle.visible = true; candle.position.copy(handW(mom)).add(V(0, 0.08, 0)); candleL.intensity = t < T_ON ? 1.2 : 0.4; candleL.position.copy(candle.position).add(V(0, 0.2, -0.2)); } }
    if (t > T_OUT) { setBeard(1, true); const k2 = easeInOut(seg(t, T_OUT, T_OUT + 1.6)); const p = VL(V(DOOR.x, 0.18, 6.75), V(DOOR.x + 0.35, 0.18, 6.1), k2); const w = k2 < 1 ? walk(t, 0.28, 4) : {};
      pose(dad, p, Math.PI - 0.35 * k2, { ...w, aLx: 0.25, bend: 0.12, hx: 0.05 }, t > vx(1, 10)[0] - 0.1 ? 'sparkle' : 'tired', t > vx(1, 10)[0] + 0.5 ? 'smile' : 'flat', dadFace()); }
  }
  if (S === 'hug') { setBeard(1, t > LN(3).t0 - 0.2); const pm = V(DOOR.x + 0.35, 0.18, 5.45); const push = seg(t, LN(3).t0 - 0.1, LN(3).t0 + 0.35); const pd = V(DOOR.x + 0.35, 0.18, 6.0 + 0.45 * easeOut(push));
    if (push <= 0) { pose(dad, pd, Math.PI, { aLx: 1.35, eL: 1.2, aRx: 1.35, eR: 1.2, aLz: -0.15, aRz: -0.15, bend: 0.1, hy: 0.25 + Math.sin(t * 3) * 0.08 }, 'closed', 'grin', dadFace(), 'dad');
      pose(mom, pm, 0, { aLz: 0.5, aRz: 0.5, hx: -0.1 }, 'wide', 'o', {}); }
    else { pose(dad, pd, Math.PI, { aLx: 0.3, aLz: 0.3, aRz: 0.5, eR: 0.3 }, 'wide', 'o', dadFace()); pose(mom, pm, 0, push < 1 ? { aLx: 1.5, aRx: 1.5, eL: 0.1, eR: 0.1 } : { aLz: 0.9, eL: 1.6, aRz: 0.9, eR: 1.6 }, 'angry', 'frown', {}, 'mom'); }
  }
  if (S === 'roof' || S === 'pop') { const pressing = t > vx(4, 9)[0] - 0.4; const gone = t > T_GONE; const k = seg(t, T_PRESS, T_GONE); machState(t, 0.25 + 0.75 * k, false, null); setScreen('20', t > T_PRESS ? 'YRS' : 'MIN', t > T_PRESS ? '#ff4a3a' : '#5aff8a');
    if (t > T_GONE - 0.15) beamAt(T_GONE - 0.15, POP[1] + 1, 0.65);
    if (!gone) { const ex = inT(t, vx(4, 6)[0] - 0.2, vx(4, 9)[0] - 0.2); const inCage = t > T_PRESS + 0.25; const p = inCage ? P_DAD_CAGE : P_WASH;
      pose(dad, p, inCage ? Math.PI : faceTo(P_WASH, V(M0.x - 1.35, 0, 12.4)) - 0.9, pressing && !inCage ? { aRx: 1.3, eR: 0.3, hx: 0.25 } : ex ? { aLx: 1.0, eL: 1.6, aRx: 1.0, eR: 1.6, aLz: -0.2, aRz: -0.2 } : inCage ? { aLz: 0.5, aRz: 0.5 } : { aRx: 0.6, eR: 0.8 }, ex ? 'sparkle' : inCage ? 'wide' : 'smug', ex ? 'grin' : inCage ? 'o' : 'smile', dadFace()); }
  }
  if (S === 'f2046' || S === 'fly' || S === 'broken') {
    if (S === 'f2046') { const k = 1 - seg(t, POP[1], POP[1] + 1.2); machState(t, k, false, null); setScreen('2046', '', '#5ae8ff'); if (k > 0) beamAt(POP[1] - 0.5, POP[1] + 1.2, 0.5 * k);
      if (t < vx(6, 2)[0] - 0.2) { const k2 = easeInOut(seg(t, POP[1] + 0.8, vx(6, 2)[0] - 0.4)); pose(dad, VL(P_DAD_CAGE, V(M0.x + 0.1, RY, 11.0), k2), Math.PI, { ...(k2 > 0 && k2 < 1 ? walk(t, 0.4) : {}), aLz: 0.6, aRz: 0.6, hx: -0.15 }, 'wide', 'o', dadFace()); }
      else pose(dad, V(SX - 1.0, RY, 7.75), Math.PI, { hx: -0.1, aLz: 0.4, aRz: 0.4 }, 'wide', 'o', dadFace()); }
    if (S === 'fly') { setScreen('2046', '', '#5ae8ff'); pose(dad, V(SX - 1.0, RY, 7.75), Math.PI, { hx: -0.45, aLz: 0.9, aRz: 0.9, eL: 0.3, eR: 0.3 }, 'wide', 'scream', dadFace(), 'dad');
      const k = seg(t, LN(7).t0 - 0.15, LN(8).t0 - 0.2); const f = FLY[0]; f.g.position.set(SX + 9 - 18 * k, RY + 2.4 + Math.sin(t * 2) * 0.15, 9.4); f.g.rotation.set(0, Math.PI, 0.06); }
    if (S === 'broken') { setBeard(0.1); setScreen('ERR', '', '#ff3a2a'); machState(t, 0, true, V(M0.x - 1.2, RY + 0.9, 12.0)); pose(dad, V(M0.x - 0.55, RY, 11.0), faceTo(V(M0.x - 0.55, 0, 11.0), V(M0.x - 1.35, 0, 12.4)), { aRx: 2.6, eR: 1.6, aRz: 0.3, hx: 0.15 }, 'sad', 'frown', dadFace()); }
  }
  if (S === 'search') { const k = seg(t, vx(8, 8)[0] - 0.2, vx(8, 9)[0] - 0.2); const g = 0.15 + 0.85 * k; setBeard(g, g > 0.6); const p = V(SX + 9 - 14 * k, 0.18, -5.55); pose(dad, p, -Math.PI / 2, { ...walk(t, 0.45 - 0.2 * k, 6 - 2 * k), bend: 0.12 * k, hx: 0.1 * k }, k > 0.5 ? 'tired' : 'flat', 'flat', dadFace()); }
  if (S === 'garage' || S === 'samir') { setBeard(1); }
  if (S === 'garage') { garageFly.g.visible = true; garageFly.g.position.set(SX - 4.5, 0.55 + Math.sin(t * 1.5) * 0.06, -3.9); garageFly.g.rotation.set(0, 0, 0);
    if (t < LN(9).t0 - 0.2) { pose(dad, V(SX - 4.2, 0, -2.75), Math.PI - 0.2, { aRx: 1.3, eR: 0.5, aLx: 0.8, eL: 0.6, bend: 0.25, hx: 0.2 }, 'flat', 'flat', dadFace()); wrench.visible = true; wrench.position.copy(handW(dad)); wrench.rotation.set(1.2, 0, Math.sin(t * 8) * 0.4); }
    else { pose(dad, P_GAR_D, faceTo(P_GAR_D, P_GAR_H), { aRx: 0.3 }, 'tired', 'flat', dadFace()); wrench.visible = true; wrench.position.copy(handW(dad)); wrench.rotation.set(0.2, 0, 0); }
    const hk = easeInOut(seg(t, LN(9).t0 - 1.2, LN(9).t0 - 0.2)); const ph = VL(V(SX - 1.0, 0, -2.0), P_GAR_H, hk);
    if (t > LN(9).t0 - 1.2) pose(hoda2, ph, hk < 1 ? faceTo(V(SX - 1.0, 0, -2.0), P_GAR_H) : faceTo(P_GAR_H, P_GAR_D), hk < 1 ? walk(t, 0.4) : { aLz: 0.9, aLx: 0.5, eL: 0.6, aRx: 0.9, eR: 1.0, hz: 0.12 }, 'smug', 'grin', { stache: true }, 'hoda'); }
  if (S === 'samir') { const talk = t > LN(11).t0 - 0.25; pose(samir, P_SAM, talk ? faceTo(P_SAM, P_SAM_D) : -Math.PI / 2, talk ? { aRx: 1.8, eR: 0.3, aRz: -0.1, bend: 0.15, hx: -0.05 } : { bend: 0.55, hx: 0.3, aRx: 1.1, eR: 0.6, aLx: 0.6 }, talk ? 'sparkle' : 'tired', talk ? 'grin' : 'flat', { stache: true, stacheColor: '#eeeeee' }, 'samir'); samCane.visible = talk;
    if (talk) { nail.visible = true; nail.position.copy(handW(samir)).add(V(0, 0.1, 0)); nail.rotation.set(0, 0, 0); }
    pose(dad, P_SAM_D, faceTo(P_SAM_D, P_SAM), { aLx: 0.2 }, talk ? 'tired' : 'flat', 'flat', dadFace()); }
  if (S === 'meet') { setBeard(1, false); const sitting = t < LN(13).t0 - 0.3;
    if (sitting) { pose(dad, P_BENCH, 0, { ...SIT, aLx: 0.9, eL: 1.2, aRx: 0.9, eR: 1.2, hx: t < vx(12, 2)[0] ? 0.45 : 0.0 }, t < vx(12, 2)[0] ? 'sad' : 'wide', 'flat', dadFace()); }
    else pose(dad, V(SX + 2.0, 0.18, -5.85), faceTo(V(SX + 2.0, 0, -5.85), V(SX + 3.4, 0, -5.4)), { aLz: 0.4, aRz: 0.4 }, 'wide', 'o', dadFace());
    const k = easeInOut(seg(t, vx(12, 2)[0] - 0.2, vx(12, 3)[0] - 0.4)); const hp = VL(V(SX + 8, 0.18, -5.4), V(SX + 3.4, 0.18, -5.4), k), kp = VL(V(SX + 8.3, 0.18, -4.75), V(SX + 3.7, 0.18, -4.75), k);
    if (t > vx(12, 2)[0] - 0.2) { const moving = k < 1; const rot = moving ? -Math.PI / 2 : faceTo(hp, V(SX + 2.0, 0, -6.1));
      pose(hamada2, hp, rot, moving ? { ...walk(t, 0.45), aRx: 0.9, eR: 0.6 } : { aRx: 1.0, eR: 0.7 }, t > LN(13).t0 - 0.2 ? 'wide' : 'flat', 'smile', { fuzz: true }, 'hamada2');
      pose(kid, kp, moving ? -Math.PI / 2 : faceTo(kp, V(SX + 2.0, 0, -6.1)), moving ? { ...walk(t + 0.3, 0.5, 8), aLx: 0.6 } : { aLx: 0.4, hx: -0.25 }, 'sparkle', 'smile', {}, 'kid');
      timerPart.visible = true; timerPart.position.copy(handW(hamada2)).add(V(0, 0.08, 0)); timerPart.rotation.set(0, rot, 0); partGlow.visible = true; } }
  if (S === 'fix' || S === 'give' || S === 'leave') { setBeard(1, false); const on = S !== 'fix' ? 1 : seg(t, vx(15, 2)[0], vx(15, 2)[0] + 1.2);
    machState(t, on, false, S === 'fix' && t < vx(15, 2)[0] ? V(M0.x + 0.55, RY + 1.3, M0.z - 0.7) : null); setScreen(t > T_TRIP2 - 1.6 ? 'الرحلة رقم ٢' : '20', t > T_TRIP2 - 1.6 ? '' : 'YRS', t > T_TRIP2 - 1.6 ? '#5ae8ff' : '#ff4a3a');
    if (S === 'fix' && t < vx(15, 3)[0] - 0.2) { const working = t < vx(15, 2)[0]; const cheer = !working;
      pose(dad, V(M0.x - 0.85, RY, 11.2), faceTo(V(M0.x - 0.85, 0, 11.2), V(M0.x - 1.35, 0, 12.4)) - (cheer ? 2.6 : 0), cheer ? { aLz: 2.4, aRz: 2.4, eL: 0.3, eR: 0.3 } : { aRx: 1.2, eR: 0.4, bend: 0.2, hx: 0.25 }, cheer ? 'sparkle' : 'flat', cheer ? 'grin' : 'flat', dadFace());
      if (working) { wrench.visible = true; wrench.position.copy(handW(dad)); wrench.rotation.set(1.2, 0, Math.sin(t * 8) * 0.4); }
      pose(hamada2, V(M0.x + 0.5, RY, 11.45), faceTo(V(M0.x + 0.5, 0, 11.45), V(M0.x + 0.6, 0, 12.0)) + (cheer ? Math.PI : 0), cheer ? { aLz: 2.4, aRz: 2.4, eL: 0.3, eR: 0.3 } : { aRx: 1.4, eR: 0.2, aLx: 1.0, eL: 0.4 }, cheer ? 'sparkle' : 'flat', cheer ? 'grin' : 'clench', { fuzz: true });
      hamada2.extras.gog.position.set(0, working ? 0.04 : 0.2, working ? 0.27 : 0.2); hamada2.extras.gog.rotation.x = working ? 0 : -0.55;
      pose(kid, V(M0.x + 1.05, RY + 0.2, 10.3), faceTo(V(M0.x + 1.05, 0, 10.3), V(M0.x - 0.3, 0, 7)), cheer ? { ...SIT, y: -0.22, aLz: 2.4, aRz: 2.4 } : { ...SIT, y: -0.22, aLx: 0.9, eL: 1.2, aRx: 0.9, eR: 1.2 }, 'sparkle', cheer ? 'grin' : 'smile', {}); }
    else if (S === 'fix') { const pc = t > T_TRIP2 - 1.6 ? 1 : 0; const rots = P_PH.map(p => faceTo(p, V(M0.x - 0.2, 0, 6.9)));
      pose(dad, P_PH[0], rots[0], { aRz: -0.5, aRx: 0.6, eR: 0.6 }, 'sparkle', 'grin', dadFace()); pose(hamada2, P_PH[1], rots[1], { aLz: -0.4, aLx: 0.5, aRx: 2.2, eR: 1.4 }, 'smug', 'grin', { fuzz: true }); pose(kid, P_PH[2], rots[2], { aRx: 2.7, eR: 0.3, aLz: 0.4 }, 'sparkle', 'grin', {});
      hamada2.extras.gog.position.set(0, 0.2, 0.2); hamada2.extras.gog.rotation.x = -0.55; }
    if (S === 'give') { const pdd = V(M0.x + 0.55, RY, 10.55), phh = V(M0.x - 0.8, RY, 10.25); pose(dad, pdd, faceTo(pdd, phh), t > vx(16, 2)[0] ? { aRx: 1.1, eR: 0.5 } : {}, t > vx(16, 3)[0] ? 'sad' : 'wide', t > vx(16, 3)[0] ? 'smile' : 'flat', dadFace());
      pose(hamada2, phh, faceTo(phh, pdd), { aRx: 1.2, eR: 0.4 }, 'smug', 'smile', { fuzz: true }, 'hamada2'); pose(kid, V(M0.x - 1.05, RY, 9.6), faceTo(V(M0.x - 1.05, 0, 9.6), pdd), { aLx: 0.5, hx: -0.2 }, 'sparkle', 'smile', {});
      phone.visible = true; const kk = easeInOut(seg(t, vx(16, 2)[0] - 0.3, vx(16, 2)[0] + 0.5)); phone.position.copy(VL(handW(hamada2).add(V(0, 0.1, 0)), handW(dad).add(V(0, 0.1, 0)), kk)); phone.rotation.set(0, hamada2.root.rotation.y, 0); }
    if (S === 'leave') { const k = easeInOut(seg(t, LN(17).t0 - 0.2, vx(17, 1)[1] - 0.6)); beamAt(T_BACK - 0.7, T_BACK + 0.2, 0.6); machState(t, 1, false, null);
      if (t < T_BACK - 0.35) pose(dad, VL(V(M0.x + 0.1, RY, 11.0), P_DAD_CAGE, k), Math.PI, k < 1 ? walk(t, 0.3, 4) : { aRz: 2.2, eR: 0.4, aLz: 0.2 }, 'sparkle', 'smile', dadFace());
      pose(hamada2, V(M0.x + 1.6, RY, 10.4), faceTo(V(M0.x + 1.6, 0, 10.4), M0), { aRz: 2.3, eR: 0.5 + Math.sin(t * 9) * 0.3 }, 'sad', 'smile', { fuzz: true }); pose(kid, V(M0.x + 2.2, RY, 10.0), faceTo(V(M0.x + 2.2, 0, 10.0), M0), { aLz: 2.3, eL: 0.5 + Math.sin(t * 9) * 0.3 }, 'sparkle', 'smile', {}); }
  }
  if (S === 'back' || S === 'phone' || S === 'end') { setBeard(1, S !== 'phone'); setScreen('02:14', '', '#5aff8a');
    if (t < vx(17, 3)[0] - 0.2) { const k = 1 - seg(t, T_BACK, T_BACK + 1.0); machState(t, k, false, null); if (k > 0) beamAt(T_BACK - 0.5, T_BACK + 1.0, 0.6 * k); const k2 = easeInOut(seg(t, T_BACK + 0.3, vx(17, 3)[0] - 0.3));
      pose(dad, VL(P_DAD_CAGE, V(M0.x + 0.1, RY, 11.0), k2), Math.PI, { ...(k2 > 0 && k2 < 1 ? walk(t, 0.3, 4) : {}), bend: 0.12 }, 'tired', 'smile', dadFace()); }
    const lau = inT(t, vx(17, 5)[0] - 0.2, vx(17, 7)[0] - 0.2), find = t >= vx(17, 7)[0] - 0.2 && S === 'back';
    if (lau || find || S === 'phone') { const pd = C_BACK.clone().add(V(0, 0, 0.6)); pose(dad, pd, Math.PI, find || S === 'phone' ? { aLx: 0.2, bend: 0.08 } : { aRx: 0.9, eR: 0.9, aLx: 0.2, hz: 0.1 }, find ? 'wide' : 'sad', find ? 'o' : 'frown', dadFace(), lau ? null : null);
      const laugh = (c, p, extra = {}) => pose(c, p, faceTo(p, pd), { hy: Math.sin(t * 9 + p.x) * 0.12, bend: 0.12 + Math.sin(t * 11 + p.z) * 0.06, aLx: 0.6, eL: 1.5, aRx: 0.3, ...extra }, 'closed', 'grin', c === samir ? { stache: true, stacheColor: '#eeeeee' } : c === sayed ? { stache: true } : {});
      if (lau) { laugh(samir, C_BACK.clone().add(V(-1.25, 0, -0.1))); laugh(hoda, C_BACK.clone().add(V(1.25, 0, -0.25))); laugh(sayed, C_BACK.clone().add(V(0.95, 0, 1.35))); pose(mom, C_BACK.clone().add(V(-0.85, 0, 1.45)), faceTo(C_BACK.clone().add(V(-0.85, 0, 1.45)), pd), { aLx: 1.2, eL: 1.9, aRx: 1.2, eR: 1.9, aLz: -0.3, aRz: -0.3, hx: 0.1 }, 'tired', 'flat', {}); samCane.visible = false; }
      if (find || S === 'phone') { const ps = pd.clone().add(V(-0.6, 0, -0.3)); const kf = easeInOut(seg(t, vx(17, 7)[0], vx(17, 8)[1])); pose(son, ps, faceTo(ps, pd) + (kf > 0.6 ? -0.9 : 0), { aRx: 1.0 + 0.5 * kf, eR: 0.9 - 0.6 * kf, hx: 0.35 }, kf > 0.6 ? 'wide' : 'side', kf > 0.6 ? 'o' : 'flat', {}, 'son');
        phone.visible = true; phone.position.copy(VL(pd.clone().add(V(-0.25, 0.95, 0.05)), handW(son).add(V(0, 0.08, 0)), kf)); phone.rotation.set(-0.4, son.root.rotation.y + Math.PI, 0); } }
    if (S === 'end') { const pe = V(DOOR.x + 0.4, 0.18, 5.6); pose(dad, pe, Math.PI + 0.35, { aRx: 1.2, eR: 0.5, aRz: 0.4, aLx: 0.2 }, 'sparkle', 'smile', dadFace(), 'dad'); }
  }
}
const SCR_W = () => V(M0.x - 1.47, RY + 0.78, 12.0);
function shotAt(t) {
  const S = sceneAt(t);
  if (S === 'night') {
    if (t < T_OFF) { const k = easeInOut(seg(t, 0, T_OFF)); cam(V(SX + 6, 1.8 + 5 * k, -5.8), V(SX - 0.5, 7 + 8 * k, 7), 60); return; }
    if (t < vx(1, 5)[0] - 0.2) { cam(V(SX + 6, 6.8, -5.8), V(SX - 0.5, 15, 7), 60); return; }
    if (t < vx(1, 6)[0] - 0.2) { const h = headOf(mom); cam(V(h.x + 0.5, h.y + 0.15, h.z - 2.2), h.clone().add(V(0, -0.15, 0)), 50); return; }
    if (t < T_ON) { const k = seg(t, vx(1, 6)[0] - 0.2, T_ON); cam(V(SX + 3.2, 1.1, -1.8), V(SX - 0.5, 12 + 6 * k, 10), 62); return; }
    if (t < T_OUT) { cam(V(SX + 6, 5.0, -5.8), V(SX - 0.5, 10, 7), 60); return; }
    if (t < vx(1, 10)[0] - 0.1) { cam(V(DOOR.x - 1.0, 1.5, 2.3), V(DOOR.x + 0.2, 1.2, 6.2), 52); return; }
    const k = easeInOut(seg(t, vx(1, 10)[0] - 0.1, LN(2).t0)); faceCam(dad, 2.3 - 0.8 * k, 0.25, 0.05, 50, 0.08); return; }
  if (S === 'hug') { if (t < LN(3).t0 - 0.2) { cam(V(SX + 3.6, 1.6, 5.4), V(DOOR.x + 0.35, 1.35, 5.72), 50); return; } cam(V(SX + 1.3, 1.65, 6.8), V(DOOR.x + 0.35, 1.3, 5.6), 52); return; }
  if (S === 'roof' || S === 'pop') {
    if (S === 'pop' || t > T_GONE) { cam(V(M0.x + 0.6, RY + 2.0, 6.0), V(M0.x - 0.5, RY + 1.8, 12.5), 56); return; }
    if (t < vx(4, 4)[0] - 0.2) { const a = -0.55 + 0.8 * easeInOut(seg(t, LN(4).t0 - 0.2, vx(4, 4)[0] - 0.2)); const c = V(M0.x - 0.7, RY + 1.1, M0.z); cam(c.clone().add(V(Math.sin(a) * 4.6, 0.9, -Math.cos(a) * 4.6)), c, 52); return; }
    if (t < vx(4, 6)[0] - 0.2) { const s = SCR_W(); const k = seg(t, vx(4, 4)[0] - 0.2, vx(4, 6)[0] - 0.2); cam(V(s.x + 0.1, s.y + 0.18, s.z - 0.95 + 0.25 * k), s, 40); return; }
    if (t < vx(4, 9)[0] - 0.2) { faceCam(dad, 2.3, -0.35, 0.1, 50, -0.05); return; }
    const s = SCR_W(); cam(V(s.x + 1.2, s.y + 0.7, s.z - 2.6), V(s.x + 0.5, s.y + 0.2, s.z), 54); return; }
  if (S === 'f2046') { if (t < vx(6, 2)[0] - 0.2) { cam(V(M0.x + 0.5, RY + 1.6, 8.6), V(M0.x, RY + 1.3, 12.3), 54); return; }
    const k = easeInOut(seg(t, vx(6, 2)[0] - 0.2, LN(7).t0)); cam(V(SX - 0.4 + 1.5 * k, RY + 2.0 + 0.6 * k, 10.8), V(SX - 1.5, RY - 3 + 4 * k, -10), 62); return; }
  if (S === 'fly') { const h = headOf(dad); cam(V(h.x + 0.5, h.y - 0.35, h.z - 2.5), h.clone().add(V(-0.2, 0.25, 0)), 58); return; }
  if (S === 'broken') { if (t < vx(8, 3)[0] - 0.2) { cam(V(M0.x - 2.6, RY + 1.7, 9.3), V(M0.x - 0.9, RY + 1.2, 11.8), 54); return; } const s = SCR_W(); cam(V(s.x + 0.3, s.y + 0.4, s.z - 1.6), V(s.x + 0.1, s.y, s.z), 46); return; }
  if (S === 'search') { const p = dad.root.position; cam(V(p.x - 0.8, 1.9, p.z + 4.4), V(p.x - 0.3, 1.6, p.z - 1), 54); return; }
  if (S === 'garage') { if (t < LN(9).t0 - 0.2) { cam(V(SX - 2.9, 2.0, 2.4), V(SX - 4.4, 2.0, -5.5), 56); return; } const m = VL(P_GAR_D, P_GAR_H, 0.5); cam(V(m.x + 1.55, 1.55, m.z + 4.4), V(m.x, 1.25, m.z), 50); return; }
  if (S === 'samir') { if (t < LN(11).t0 - 0.25) { cam(V(SX - 2.0, 1.9, 0.6), V(SX - 5.2, 1.0, 3.5), 52); return; } const m = VL(P_SAM, P_SAM_D, 0.5); cam(V(m.x - 2.7, 1.55, m.z - 3.6), V(m.x, 1.2, m.z), 50); return; }
  if (S === 'meet') {
    if (t < vx(12, 2)[0] - 0.2) { cam(V(SX + 2.3, 1.35, -3.5), V(SX + 2.0, 0.95, -6.3), 52); return; }
    if (t < vx(12, 3)[0] - 0.2) { cam(V(SX + 1.4, 1.5, -1.3), V(SX + 4.2, 1.0, -5.2), 56); return; }
    if (t < vx(12, 4)[0] - 0.2) { faceCam(hamada2, 1.35, 0.2, 0.18, 46, -0.08); return; }
    if (t < LN(13).t0 - 0.2) { const h = handW(hamada2); cam(h.clone().add(V(-0.75, 0.3, 0.55)), h.clone().add(V(0, 0.05, 0)), 42); return; }
    if (t < LN(14).t0 - 0.2) { cam(V(SX + 3.0, 1.6, -1.0), V(SX + 2.75, 1.05, -5.6), 54); return; }
    const h = headOf(kid); cam(V(SX + 2.55, 1.05, -5.0), h.clone().add(V(0, -0.15, 0)), 50); return; }
  if (S === 'fix') {
    if (t < vx(15, 2)[0] - 0.2) { cam(V(M0.x - 0.1, RY + 2.0, 7.3), V(M0.x - 0.2, RY + 0.9, 11.6), 58); return; }
    if (t < vx(15, 3)[0] - 0.2) { cam(V(M0.x - 0.1, RY + 1.7, 7.5), V(M0.x - 0.2, RY + 1.2, 11.8), 56); return; }
    if (t < vx(15, 5)[0] - 0.2) { cam(V(M0.x - 0.15, RY + 1.35, 6.75), V(M0.x - 0.15, RY + 1.05, 11.4), 50); return; }
    const s = SCR_W(); const k = seg(t, vx(15, 5)[0] - 0.2, LN(15).t1); cam(V(s.x + 0.05, s.y + 0.12, s.z - 0.75 + 0.2 * k), s, 40); return; }
  if (S === 'give') { const m = V(M0.x - 0.12, RY, 10.4); cam(V(m.x + 1.35, RY + 1.55, m.z - 4.3), V(m.x, RY + 1.2, m.z), 50); return; }
  if (S === 'leave') { cam(V(M0.x + 0.4, RY + 1.6, 8.2), V(M0.x + 0.2, RY + 1.3, 12.0), 54); return; }
  if (S === 'back') {
    if (t < vx(17, 3)[0] - 0.2) { cam(V(M0.x + 0.5, RY + 1.6, 8.6), V(M0.x, RY + 1.3, 12.3), 54); return; }
    if (t < vx(17, 5)[0] - 0.2) { cam(V(SX + 8, 6.5, -3.6), V(SX - 0.5, 12, 7), 56); return; }
    if (t < vx(17, 7)[0] - 0.2) { cam(V(C_BACK.x, 1.75, C_BACK.z - 5.2), V(C_BACK.x, 1.15, C_BACK.z + 0.5), 52); return; }
    const pd = dad.root.position; cam(V(pd.x + 1.3, 1.5, pd.z - 2.4), V(pd.x - 0.3, 1.05, pd.z), 50); return; }
  if (S === 'phone') { faceCam(son, 1.9, 0.4, 0.1, 50, -0.25); return; }
  faceCam(dad, 2.2, -0.4, 0.1, 54, -0.12);
}
// ---------- 2D ----------
function drawClock(g, t) { let s = null; const S = sceneAt(t); if (S === 'night' && t > 0.5 && t < T_OUT) s = t < T_ON ? '02:10' : '02:14'; if (S === 'roof' && t < vx(4, 4)[0]) s = '02:06'; if (S === 'back' && t < vx(17, 5)[0] - 0.2) s = t < vx(17, 3)[0] - 0.2 ? '02:14' : (t < vx(17, 3)[0] + 0.6 ? '02:10' : '02:14');
  if (!s) return; const y = S === 'night' && t < vx(1, 3)[0] + 0.6 ? 240 : 168; g.save(); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(W / 2 - 92, y, 184, 62); g.strokeStyle = '#ff3a2a'; g.lineWidth = 2; g.strokeRect(W / 2 - 92, y, 184, 62); pxText(g, s, W / 2, y + 14, 30, '#ff3a2a', 'center'); g.restore(); }
function drawScore(g, t) { if (sceneAt(t) !== 'roof' || !inT(t, vx(4, 6)[0], vx(4, 9)[0] - 0.2)) return; const k = easeBack(seg(t, vx(4, 6)[0], vx(4, 6)[0] + 0.35)); g.save(); g.translate(W / 2, 230); g.scale(k, k);
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, 200, 70, 0, 0, 7); g.fill(); for (const [x, y, r] of [[-120, 85, 16], [-150, 112, 9]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  arText(g, 'الأهلي  ؟ - ؟  الزمالك', 0, -32, 34, '#111', 'center'); arText(g, 'بعد ٢٠ دقيقة', 0, 8, 22, '#d8231b', 'center'); g.restore(); }
function drawDial(g, t) { if (sceneAt(t) !== 'roof' || t < vx(4, 9)[0] - 0.2 || t > T_GONE) return; const k = easeBack(seg(t, vx(4, 9)[0] - 0.2, vx(4, 9)[0] + 0.15)); g.save(); g.translate(W / 2, 330); g.scale(k, k);
  g.fillStyle = '#e8e8e0'; g.fillRect(-200, -120, 400, 240); g.strokeStyle = '#555'; g.lineWidth = 4; g.strokeRect(-200, -120, 400, 240); g.fillStyle = '#060a10'; g.fillRect(-170, -100, 200, 80); pxText(g, '20', -70, -84, 40, t > T_PRESS ? '#ff4a3a' : '#5aff8a', 'center');
  g.fillStyle = '#2aa84a'; g.fillRect(-170, 10, 220, 90); arText(g, 'دقيقة', -60, 26, 44, '#fff', 'center'); const pr = t > T_PRESS; g.fillStyle = pr ? '#ff2a1a' : '#a82a1a'; g.fillRect(110, 50, 30, 18); arText(g, 'سنة', 125, 66, 13, '#222', 'center');
  // the finger: aims for the big button... and slips
  const a = seg(t, vx(4, 9)[0], T_PRESS); const fx = lerp(-40, 125, easeIn(Math.max(0, (a - 0.6) / 0.4))), fy = lerp(200, 55, easeOut(Math.min(1, a / 0.6))); g.font = '64px serif'; g.textAlign = 'center'; g.fillText('👆', fx, fy + 60);
  if (pr) { g.fillStyle = 'rgba(255,40,30,' + (0.4 + 0.3 * Math.sin(t * 12)) + ')'; g.fillRect(-200, -120, 400, 240); g.fillStyle = '#d8231b'; g.fillRect(-150, 130, 300, 90); arText(g, '٢٠ سنة!!', 0, 132, 60, '#fff', 'center', 'ReemKufi'); } g.restore(); }
function drawYear(g, t) { if (sceneAt(t) !== 'f2046' || t > vx(6, 2)[0]) return; const k = easeBack(seg(t, POP[1] + 0.4, POP[1] + 0.8)); if (k <= 0) return; g.save(); g.translate(W / 2, 175); g.scale(k, k); g.shadowColor = '#5ae8ff'; g.shadowBlur = 20; pxText(g, '2046', 0, -30, 64, '#8af0ff', 'center'); g.restore(); }
function drawTimerCard(g, t) { if (sceneAt(t) !== 'broken' || t < vx(8, 3)[0] - 0.2) return; const k = easeBack(seg(t, vx(8, 3)[0] - 0.2, vx(8, 3)[0] + 0.2)); g.save(); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, 0, W, H); g.translate(W / 2, 400); g.scale(k, k); g.rotate(-0.03);
  g.fillStyle = '#f4ecd8'; g.fillRect(-200, -190, 400, 380); g.strokeStyle = '#2a1a0a'; g.lineWidth = 4; g.strokeRect(-200, -190, 400, 380); g.fillStyle = '#1a4a8a'; g.fillRect(-200, -190, 400, 50); arText(g, 'مطلوب قطعة غيار', 0, -188, 32, '#fff', 'center', 'ReemKufi');
  g.fillStyle = '#e8e8e0'; g.fillRect(-90, -120, 180, 150); g.strokeStyle = '#888'; g.lineWidth = 3; g.strokeRect(-90, -120, 180, 150); g.fillStyle = '#ddd'; g.beginPath(); g.arc(0, -45, 52, 0, 7); g.fill(); g.strokeStyle = '#333'; g.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.fillStyle = '#333'; g.fillRect(Math.sin(a) * 42 - 2, -45 - Math.cos(a) * 42 - 2, 4, 4); } g.save(); g.translate(0, -45); g.rotate(0.8); g.fillStyle = '#d8231b'; g.fillRect(-3, -40, 6, 40); g.restore();
  arText(g, 'تايمر غسالة', 0, 40, 38, '#111', 'center'); pxText(g, 'MODEL 2026', 0, 100, 16, '#555', 'center', false);
  if (t > vx(8, 6)[0]) { const ks = easeBack(seg(t, vx(8, 6)[0], vx(8, 6)[0] + 0.3)); g.save(); g.translate(0, 60); g.rotate(-0.22); g.scale(2 - ks, 2 - ks); g.globalAlpha = Math.min(1, ks * 1.5); g.strokeStyle = '#d8231b'; g.lineWidth = 6; g.strokeRect(-160, -42, 320, 84); arText(g, 'غير متوفر', 0, -44, 58, '#d8231b', 'center', 'ReemKufi'); g.restore(); }
  g.restore(); }
function drawNope(g, t) { if (sceneAt(t) !== 'search') return; const a = vx(8, 8)[0] - 0.2; [[0.2, 140, 300], [0.5, 380, 360], [0.78, 180, 420]].forEach(([f, x, y], i) => { const t0 = a + f * 2.9; const k = easeBack(seg(t, t0, t0 + 0.25)); if (k <= 0 || t > t0 + 1.0) return; g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = '#fff'; g.fillRect(-80, -34, 160, 68); g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(-80, -34, 160, 68); arText(g, ['مفيش ❌', 'بطّلناه ❌', 'إيه ده؟ ❌'][i], 0, -30, 32, '#d8231b', 'center'); g.restore(); }); }
let PHOTO = null;
function polaroid(g, cx, cy, s, rot) { g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(s, s); g.fillStyle = '#fbf8ee'; g.fillRect(-170, -210, 340, 420); g.drawImage(PHOTO, 0, 210, W, 420, -150, -190, 300, 330); g.fillStyle = '#333'; arText(g, '٢٠٤٦ ❤', 0, 150, 30, '#333', 'center'); g.restore(); }
function drawPhotoFlash(g, t) { if (!PHOTO) return; const S = sceneAt(t); if (S === 'fix' && inT(t, T_PHOTO + 0.05, vx(15, 5)[0] - 0.2)) { const k = easeBack(seg(t, T_PHOTO + 0.05, T_PHOTO + 0.4)); polaroid(g, W / 2, 400, 0.4 + 0.55 * k, -0.06 * k); } }
function drawPhone(g, t) { const S = sceneAt(t); const a0 = vx(17, 9)[0] - 0.2; if (!((S === 'back' && t > a0) || S === 'phone') || !PHOTO) return; const k = easeBack(seg(t, a0, a0 + 0.4)); const on = seg(t, vx(17, 9)[0] + 0.3, vx(17, 9)[0] + 0.8);
  g.save(); g.translate(W / 2, 400); g.scale(k, k); g.fillStyle = 'rgba(160,240,255,0.35)'; g.fillRect(-170, -300, 340, 600); g.strokeStyle = '#bff6ff'; g.lineWidth = 4; g.strokeRect(-170, -300, 340, 600); g.fillStyle = '#0a1420'; g.fillRect(-150, -270, 300, 540);
  if (on > 0) { g.save(); g.globalAlpha = on; g.beginPath(); g.rect(-150, -270, 300, 540); g.clip(); // zoom: whole photo → Hamada (36) → the kid
    const z1 = easeInOut(seg(t, vx(18, 1)[0] - 0.4, vx(18, 1)[1] + 0.2)), z2 = easeInOut(seg(t, vx(18, 4)[0] - 0.3, vx(18, 5)[0] + 0.3)); const zoom = 1 + 0.9 * Math.max(z1, z2) ; const fx = lerp(lerp(W / 2, PH_X[1], z1), PH_X[2], z2), fy = lerp(lerp(H / 2, PH_Y[1], z1), PH_Y[2], z2);
    const sw = 540 / zoom, sh = 960 / zoom; g.drawImage(PHOTO, clamp(fx - sw / 2, 0, W - sw), clamp(fy - sh / 2, 0, H - sh), sw, sh, -150, -270, 300, 540); g.restore();
    pxText(g, '2046', -138, -262, 12, '#bff6ff', 'left', false); } g.restore(); }
let PH_X = [W / 2, W / 2, W / 2], PH_Y = [H / 2, H / 2, H / 2];
function makePhoto() { stateAt(T_PHOTO); shotAt(T_PHOTO); aimShadow(); renderer.render(scene, camera); PHOTO = document.createElement('canvas'); PHOTO.width = W; PHOTO.height = H; PHOTO.getContext('2d').drawImage(glCanvas, 0, 0);
  [dad, hamada2, kid].forEach((c, i) => { const p = headOf(c).project(camera); PH_X[i] = (p.x + 1) / 2 * W; PH_Y[i] = (1 - p.y) / 2 * H + 40; }); }
function flashA(t) { let a = 0; const f = (c, up, down, peak = 1) => { if (t >= c - up && t < c + down) a = Math.max(a, peak * (t < c ? (t - c + up) / up : 1 - (t - c) / down)); };
  f(T_GONE, 0.3, 0.6); f(POP[1], 0.05, 0.9); f(T_BACK, 0.5, 0.8); f(T_PHOTO, 0.05, 0.45, 0.9); f(T_BEAM + 0.1, 0.15, 0.5, 0.5); return a; }
// narration subtitles: one phrase at a time, following the voice
drawSub = function (g, t) {
  const l = LINES.find(l => l.s === 'anno' && t >= l.t0 - 0.05 && t < l.t1 + 0.3); if (!l || !l.ar) return;
  const ph = l.ar.split(/(?<=\.\.\.|[.،؟?!:])\s+/).filter(x => x.trim()); const tot = l.vox.reduce((a, [p, q]) => a + q - p, 0); let done = 0; for (const [p, q] of l.vox) done += Math.max(0, Math.min(t, q) - p);
  const lens = ph.map(x => x.length), all = lens.reduce((a, b) => a + b, 0); let c = 0, idx = 0; const f = done / tot * all; for (let i = 0; i < ph.length; i++) { c += lens[i]; idx = i; if (f < c - 0.5) break; }
  const s = ph[idx]; const a = Math.min(1, (t - l.t0 + 0.05) / 0.2, (l.t1 + 0.3 - t) / 0.25); g.save(); g.globalAlpha = a; const rows = wrapAr(g, s, 30, W - 80); const hh = 22 + rows.length * 42;
  g.fillStyle = 'rgba(0,0,0,0.62)'; g.fillRect(24, H - 110 - hh, W - 48, hh); rows.forEach((r, i) => arText(g, r, W / 2, H - 110 - hh + 6 + i * 42, 30, '#fff', 'center')); g.restore();
};
// portraits for the new faces
const _portrait = portrait;
function customPortrait(g, x, y, who, t, S, o) { const u = S / 64; g.save(); g.translate(x, y); g.scale(u, u); g.fillStyle = '#123'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(0, 0, 64, 64); g.beginPath(); g.rect(2, 2, 60, 60); g.clip();
  o.body(g); g.fillStyle = o.skin; g.beginPath(); g.arc(32, 36, o.r || 20, 0, 7); g.fill(); o.hair(g);
  const fc = document.createElement('canvas'); fc.width = 32; fc.height = 32; const fg = fc.getContext('2d'); const e = envAt(t); const mouth = speakerAt(t) === who ? (e < 0.1 ? 'closed' : e < 0.4 ? 'talk1' : 'talk2') : 'closed'; drawFace(fg, 32, o.eyes, mouth, o.opts || {}); g.imageSmoothingEnabled = false; g.drawImage(fc, 14, 20, 36, 36); if (o.top) o.top(g); g.restore(); }
const curls = (g, y0) => { g.fillStyle = '#17110c'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(16 + i * 6.5, y0 + (i % 2) * 2, 6, 0, 7); g.fill(); } };
portrait = function (g, x, y, who, t, S = 64) {
  if (who === 'hamada2') return customPortrait(g, x, y, who, t, S, { skin: '#b98058', eyes: 'smug', opts: { fuzz: true }, body: (g) => { g.fillStyle = '#e86a1a'; g.fillRect(6, 52, 52, 12); g.fillStyle = '#d4141c'; g.fillRect(22, 52, 20, 12); }, hair: (g) => curls(g, 17), top: (g) => { g.fillStyle = '#111'; g.fillRect(12, 21, 40, 4); g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(24, 20, 7, 0, 7); g.arc(40, 20, 7, 0, 7); g.fill(); g.fillStyle = '#1a5a2a'; g.beginPath(); g.arc(24, 20, 4.5, 0, 7); g.arc(40, 20, 4.5, 0, 7); g.fill(); } });
  if (who === 'kid') return customPortrait(g, x, y, who, t, S, { skin: '#b98058', eyes: 'sparkle', r: 22, body: (g) => { g.fillStyle = '#d4141c'; g.fillRect(10, 54, 44, 10); }, hair: (g) => curls(g, 16), top: (g) => { g.strokeStyle = '#c9a227'; g.lineWidth = 3; g.beginPath(); g.arc(24, 18, 6, 0, 7); g.stroke(); g.beginPath(); g.arc(40, 18, 6, 0, 7); g.stroke(); } });
  if (who === 'hoda') return customPortrait(g, x, y, who, t, S, { skin: '#a87048', eyes: 'smug', opts: { stache: true }, body: (g) => { g.fillStyle = '#1e2436'; g.fillRect(6, 52, 52, 12); g.fillStyle = '#f4f4f0'; g.fillRect(28, 52, 8, 12); g.fillStyle = '#ffd400'; g.fillRect(31, 53, 2, 11); }, hair: (g) => { g.fillStyle = '#5a5450'; g.fillRect(12, 10, 40, 9); for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(13 + i * 7, 12); g.lineTo(16 + i * 7, 3); g.lineTo(19 + i * 7, 12); g.fill(); } }, top: (g) => { g.fillStyle = '#111'; g.fillRect(17, 28, 30, 6); } });
  _portrait(g, x, y, who, t, S);
  if (who === 'dad' && BEARD > 0.5) { const u = S / 64; g.save(); g.translate(x, y); g.scale(u, u); g.fillStyle = '#e8e8e4'; g.beginPath(); g.moveTo(14, 48); g.lineTo(50, 48); g.lineTo(32, 63); g.fill(); g.fillRect(12, 32, 5, 18); g.fillRect(47, 32, 5, 18); g.restore(); }
};
window.renderFrame = function (t) {
  const S = sceneAt(t); if (!PHOTO && (t > T_PHOTO || S === 'phone')) makePhoto();
  const pop = t >= POP[0] && t < POP[1]; const ts = pop ? POP[0] : t;
  stateAt(ts); shotAt(ts); aimShadow();
  if (pop) { renderer.render(scene, camera); setBeard(1); placeInFront(dad, t, POP[0], POP[1], 0.0, 2.4); applyPose(dad, talkPose({ ...POSE0, aRx: 1.2, eR: 0.4, aRz: 0.5, aLz: 1.0 + Math.sin(t * 5) * 0.2, eL: 0.6 }, t, 'dad', 0.35)); setFace(dad, 'angry', talkMouth(t, 'dad', 'grin') || 'grin', dadFace()); renderOverlay([dad]); }
  else renderer.render(scene, camera);
  ctx.clearRect(0, 0, W, H); ctx.drawImage(glCanvas, 0, 0);
  const fa = flashA(t); if (fa > 0) { ctx.fillStyle = Math.abs(t - T_PHOTO) < 0.6 ? `rgba(255,255,255,${fa})` : `rgba(190,225,255,${fa})`; ctx.fillRect(0, 0, W, H); }
  h.clearRect(0, 0, W, H);
  if (pop) drawPause(h);
  drawClock(h, t); drawScore(h, t); drawDial(h, t); drawYear(h, t); drawTimerCard(h, t); drawNope(h, t); drawPhotoFlash(h, t); drawPhone(h, t);
  const cur = LINES.find(l => t >= l.t0 - 0.05 && t < l.t1 + 0.3); if (cur && cur.s !== 'anno') drawDialogueV(h, t); else drawSub(h, t);
  drawTitleCard(h, t, vx(1, 3)[0] + 0.4, 'الأربع دقايق اللي كانوا ٢٠ سنة', 'حصلت إزاي؟ • لغز من الشارع المصري');
  drawTags(h, t, [[LN(4).t0 - 0.2, 'قبلها بأربع دقايق', '4 MINUTES EARLIER'], [vx(6, 2)[0] - 0.2, 'نفس الشارع... سنة ٢٠٤٦', 'SAME STREET • 2046'], [T_BACK + 0.2, '٢٠٢٦ • نفس الليلة', 'BACK • SAME NIGHT']]);
  drawCTAbox(h, t, LN(19).t0, 'لو رحتوا ٢٠ سنة قدام؟ 👇', 'أول حاجة عايزين تعرفوها إيه؟');
  ctx.drawImage(hud, 0, 0); vignette(ctx, 0.35);
  if (t < 0.6) { ctx.fillStyle = `rgba(0,0,0,${1 - t / 0.6})`; ctx.fillRect(0, 0, W, H); }
  if (t > DUR - 0.8) { ctx.fillStyle = `rgba(0,0,0,${clamp((t - DUR + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return true;
};
window.frameData = () => out.toDataURL('image/png');
window.DUR = DUR;
document.fonts.load('10px PS2P').then(() => document.fonts.load('20px Lalezar', 'ع')).then(() => document.fonts.load('700 20px ReemKufi', 'ع')).then(() => { buildNeon(); enableShadows(); window.READY = true; });
