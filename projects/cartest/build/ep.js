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
const TX0 = 5000; const ground = mesh(new THREE.PlaneGeometry(200, 200), M(0x6a6a6e), TX0, 0, 0, scene); ground.rotation.x = -Math.PI / 2;
const TCOLS = [0x2a6ad8, 0xd8231b, 0x3a3a40, 0xf4f4f0, 0x5a8a5a, 0xc8c0b0, 0xf0a020];
const CARS = CAR_KIND_LIST.map((kd, i) => { const c = carMesh(TCOLS[i], undefined, undefined, undefined, kd, { sunroof: kd === 'sedan' }); c.g.position.set(TX0 + i * 5.5, 0, 0); return c; });
const c3 = vanMesh(0xf0f0f0, 0x2f6fd8); c3.g.position.set(TX0 - 7, 0, 0);
const c4 = truckMesh(0x3a8a4a); c4.g.position.set(TX0 + 7 * 5.5 + 1.5, 0, 0);
for (const c of [mom, dad, son, samir]) c.root.visible = false; room.visible = balcony.visible = kitchen.visible = hallway.visible = false;
const SH = [[V(16.5 + 10, 9, -24), V(16.5, 0.5, 0)], [V(16.5 - 10, 9, 24), V(16.5, 0.5, 0)], [V(16.5, 40, 0.5), V(16.5, 0, 0)]];
for (let i = 0; i < 7; i++) { const x = i * 5.5; SH.push([V(x + 3.4, 1.7, -5.2), V(x, 0.8, 0)]); }
for (let i = 0; i < 7; i++) { const x = i * 5.5; SH.push([V(x - 2.7, 1.75, 0.5), V(x, 1.1, 0.3)]); }
for (let i = 0; i < 7; i++) { const x = i * 5.5; SH.push([V(x - 2.8, 1.9, 4.6), V(x, 0.9, 0.5)]); }
window.renderFrame = function (t) { const i = Math.min(SH.length - 1, Math.floor(t)); const [p, l] = SH[i]; const off = V(TX0, 0, 0); cam(p.clone().add(off), l.clone().add(off), i < 3 ? 50 : 46);
  fixedLight(V(TX0, 0, 0), 0xd8e4f0, 0x504840, 0.8, 0xfff4e0, 1.0, 0x9fc0e0, null); aimShadow(); renderer.render(scene, camera); ctx.clearRect(0, 0, W, H); ctx.drawImage(glCanvas, 0, 0); return true; };
window.frameData = () => out.toDataURL('image/png'); window.DUR = DUR;
document.fonts.load('10px PS2P').then(() => { enableShadows(); window.READY = true; });
