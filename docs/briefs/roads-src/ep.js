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
// ---------- detailed cars v2 (smooth extruded body, real glass, lights, rims, plates, contact shadow) ----------
const glowTex = canvasTex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
function glow(parent, col, s, x, y, z) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.set(s, s, 1); sp.position.set(x, y, z); parent.add(sp); return sp; }
const shadowTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
function blob(parent, w, l) { const m = mesh(new THREE.PlaneGeometry(w, l), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }), 0, 0.02, 0, parent); m.rotation.x = -Math.PI / 2; return m; }
const rimTex = canvasTex(32, 32, (g) => { g.fillStyle = '#c8ccd2'; g.beginPath(); g.arc(16, 16, 15, 0, 7); g.fill(); g.fillStyle = '#5a5e64'; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; g.beginPath(); g.moveTo(16, 16); g.arc(16, 16, 13, a + 0.35, a + 0.9); g.fill(); } g.fillStyle = '#2a2a2a'; g.beginPath(); g.arc(16, 16, 3, 0, 7); g.fill(); });
function wheel(parent, x, y, z, r = 0.34, wdt = 0.25) { const wg = new THREE.Group(); wg.position.set(x, y, z); parent.add(wg); const tire = mesh(cyl(r, r, wdt, 18), P(0x141414, { shininess: 10 }), 0, 0, 0, wg); tire.rotation.z = Math.PI / 2;
  const rim = mesh(new THREE.CircleGeometry(r * 0.66, 16), M(0xffffff, { map: rimTex }), Math.sign(x) * (wdt / 2 + 0.003), 0, 0, wg); rim.rotation.y = Math.sign(x) * Math.PI / 2; return wg; }
const plateTex = canvasTex(64, 16, (g) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 64, 16); g.strokeStyle = '#1a3a8a'; g.lineWidth = 2; g.strokeRect(1, 1, 62, 14); g.fillStyle = '#111'; g.font = '9px PS2P'; g.textAlign = 'center'; g.fillText('123 ABC', 32, 12); });
function sideProfile(l, h, kind) { // x = along the car (front = -l/2), y = up
  const s = new THREE.Shape(); const f = -l / 2, b = l / 2, base = 0.22;
  const hood = kind === 'hatch' ? 0.38 : 0.34, cabF = kind === 'hatch' ? -0.12 : -0.08, cabB = kind === 'hatch' ? 0.47 : 0.3, roofF = kind === 'hatch' ? 0.02 : 0.05, roofB = kind === 'hatch' ? 0.45 : 0.22;
  s.moveTo(f, base + 0.12); s.lineTo(f + 0.05, base + 0.45); s.quadraticCurveTo(f + 0.12, base + 0.58, f + l * 0.12, base + 0.6); // nose
  s.lineTo(l * cabF, base + 0.68); // hood
  s.lineTo(l * roofF, h); s.lineTo(l * roofB, h); // windscreen + roof
  s.lineTo(l * cabB, base + 0.68); // rear glass
  if (kind !== 'hatch') { s.lineTo(b - 0.12, base + 0.66); s.quadraticCurveTo(b, base + 0.62, b, base + 0.45); } else s.lineTo(b, base + 0.5); // trunk
  s.lineTo(b, base + 0.12); s.quadraticCurveTo(b, base, b - 0.15, base); s.lineTo(f + 0.15, base); s.quadraticCurveTo(f, base, f, base + 0.12); return { s, hood, cabF, cabB, roofF, roofB, base };
}
function carMesh(col, w = 1.82, l = 4.5, h = 1.45, kind = 'sedan') {
  const g = new THREE.Group(); scene.add(g); const body = new THREE.Group(); g.add(body);
  const paint = P(col, { shininess: 120, specular: 0x8a8a8a }), glass = P(0x16202c, { shininess: 200, specular: 0xbfd0e0 }), trim = P(0x161616, { shininess: 30 }), chrome = P(0xd8dce2, { shininess: 160, specular: 0xffffff });
  const pr = sideProfile(l, h, kind);
  const geo = new THREE.ExtrudeGeometry(pr.s, { depth: w - 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2, curveSegments: 6 }); geo.translate(0, 0, -w / 2 + 0.05); geo.rotateY(-Math.PI / 2);
  mesh(geo, paint, 0, 0, 0, body);
  // glass: side windows (a polygon inside the greenhouse) + windscreen + rear glass
  const y0 = pr.base + 0.72, y1 = h - 0.06; const xf = l * pr.cabF + 0.18, xr = l * pr.cabB - (kind === 'hatch' ? 0.42 : 0.14), rf = l * pr.roofF + 0.06, rb = l * pr.roofB - 0.04;
  const win = new THREE.Shape(); win.moveTo(xf, y0); win.lineTo(rf, y1); win.lineTo(rb, y1); win.lineTo(xr, y0); win.closePath();
  const glassS = glass.clone(); glassS.side = THREE.DoubleSide;
  for (const s of [-1, 1]) { const wg = mesh(new THREE.ShapeGeometry(win), glassS, s * (w / 2 + 0.012), 0, 0, body); wg.rotation.y = -Math.PI / 2;
    const bp = mesh(box(0.02, y1 - y0, 0.07), paint, s * (w / 2 + 0.016), (y0 + y1) / 2, (xf + xr) / 2 + 0.05, body); }
  const wsLen = Math.hypot(l * pr.roofF - l * pr.cabF, h - (pr.base + 0.68)), wsAng = Math.atan2(h - (pr.base + 0.68), l * pr.roofF - l * pr.cabF);
  const wsN = V(0, l * pr.roofF - l * pr.cabF, -(h - (pr.base + 0.68))).normalize().multiplyScalar(0.035); const ws = mesh(box(w * 0.84, 0.02, wsLen * 0.86), glass, 0, (h + pr.base + 0.68) / 2 + wsN.y, (l * pr.cabF + l * pr.roofF) / 2 + wsN.z, body); ws.rotation.x = -wsAng;
  const rgLen = Math.hypot(l * pr.cabB - l * pr.roofB, h - (pr.base + 0.68)), rgAng = Math.atan2(h - (pr.base + 0.68), l * pr.cabB - l * pr.roofB);
  const rgN = V(0, l * pr.cabB - l * pr.roofB, h - (pr.base + 0.68)).normalize().multiplyScalar(0.035); const rg = mesh(box(w * 0.82, 0.02, rgLen * 0.84), glass, 0, (h + pr.base + 0.68) / 2 + rgN.y, (l * pr.cabB + l * pr.roofB) / 2 + rgN.z, body); rg.rotation.x = rgAng;
  // front: grille, headlights, bumper; rear: light strip, plate, bumper
  const F = -l / 2 - 0.06, B = l / 2 + 0.06;
  mesh(box(w * 0.42, 0.16, 0.03), trim, 0, pr.base + 0.36, F, body); for (let i = 0; i < 3; i++) mesh(box(w * 0.4, 0.015, 0.035), chrome, 0, pr.base + 0.3 + i * 0.05, F - 0.005, body);
  for (const s of [-1, 1]) { mesh(box(0.34, 0.11, 0.03), new THREE.MeshBasicMaterial({ color: 0xfff6e0 }), s * w * 0.34, pr.base + 0.42, F, body); glow(body, 0xfff0c8, 1.0, s * w * 0.34, pr.base + 0.42, F - 0.12); mesh(box(0.12, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: 0xffb040 }), s * w * 0.4, pr.base + 0.3, F, body); }
  mesh(box(w * 1.02, 0.14, 0.12), trim, 0, pr.base + 0.08, F + 0.06, body); mesh(box(w * 1.02, 0.14, 0.12), trim, 0, pr.base + 0.08, B - 0.06, body);
  mesh(box(w * 0.9, 0.08, 0.03), new THREE.MeshBasicMaterial({ color: 0xc81818 }), 0, pr.base + 0.47, B, body); for (const s of [-1, 1]) glow(body, 0xff2a2a, 0.6, s * w * 0.36, pr.base + 0.47, B + 0.1);
  mesh(new THREE.PlaneGeometry(0.46, 0.12), M(0xffffff, { map: plateTex }), 0, pr.base + 0.26, B + 0.005, body);
  const fp = mesh(new THREE.PlaneGeometry(0.46, 0.12), M(0xffffff, { map: plateTex }), 0, pr.base + 0.2, F - 0.005, body); fp.rotation.y = Math.PI;
  // sides: door seams, handles, mirrors, sill, wheel arches
  for (const s of [-1, 1]) { const sx = s * (w / 2 + 0.012);
    for (const x of [l * 0.02, kind === 'hatch' ? 99 : l * 0.27]) if (x < 50) mesh(box(0.012, 0.5, 0.012), trim, sx, pr.base + 0.42, x, body);
    for (const x of [-l * 0.08, l * 0.17]) mesh(box(0.02, 0.03, 0.12), chrome, sx + s * 0.01, pr.base + 0.6, x, body);
    const mir = mesh(box(0.12, 0.09, 0.16), paint, s * (w / 2 + 0.08), pr.base + 0.76, l * pr.cabF + 0.25, body); mesh(box(0.02, 0.07, 0.13), P(0x8aa0b8, { shininess: 200 }), s * (w / 2 + 0.14), pr.base + 0.76, l * pr.cabF + 0.25, body);
    mesh(box(0.03, 0.06, l * 0.6), trim, sx, pr.base + 0.06, 0, body);
  }
  const wl = []; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) wl.push(wheel(body, x * (w / 2 - 0.07), 0.34, z * l * 0.31));
  blob(g, w * 1.5, l * 1.25);
  return { g, body, wl };
}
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
// =====================================================================
// طرق مصر: وصلنا لفين؟ — Egypt's road network: what was built, the problems, the solutions. Documentary (Schedar), balanced.
// NX1 network 174.8k km | NX2 National Roads Project | NX3 bridges/axes | NX4 ranking 118 -> 18 | POP Ibrahim + Hamada
// NX5 "roads alone aren't enough" | NX6 CAPMAS 2024 numbers | NX7 causes | NX8 solutions | NX9 drive calmly, seat belt | DX2 CTA
// =====================================================================
const SL = LINES.filter(l => l.s === 'son'); const SX2 = (i) => SL[i - 1];
const POP = [DX(1).t0 - 0.55, SX2(1).t1 + 0.45];
const T_HOME = DX(2).t0 - 0.3;
const sceneAt = (t) => t < NX(2).t0 - 0.2 ? 'map' : t < NX(3).t0 - 0.2 ? 'build' : t < NX(4).t0 - 0.2 ? 'bridge' : t < NX(5).t0 - 0.2 ? 'rank' : t < NX(6).t0 - 0.2 ? 'night' : t < NX(7).t0 - 0.2 ? 'stats' : t < NX(8).t0 - 0.2 ? 'causes' : t < NX(9).t0 - 0.2 ? 'solutions' : t < T_HOME ? 'belt' : 'home';
// ---------- 3D map of Egypt (x = 2600) ----------
const MPX = 2600; const map = new THREE.Group(); map.position.x = MPX; scene.add(map);
const LL = (lon, lat) => V((lon - 30.5) * 4, 0, -(lat - 26.8) * 4);
{ const sea = mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshPhongMaterial({ color: 0x1f5a8a, shininess: 60 }), 0, -0.05, 0, map); sea.rotation.x = -Math.PI / 2;
  const outline = [[25, 31.6], [29, 30.9], [30.6, 31.5], [31.9, 31.5], [32.3, 31.25], [34.2, 31.3], [34.9, 29.5], [34.25, 27.75], [32.6, 29.9], [32.7, 28.8], [33.6, 27.1], [35.5, 23.9], [36.9, 22], [25, 22]];
  const sh = new THREE.Shape(); outline.forEach(([lo, la], i) => { const p = LL(lo, la); if (i === 0) sh.moveTo(p.x, -p.z); else sh.lineTo(p.x, -p.z); }); sh.closePath();
  const land = new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.15, bevelSegments: 2 }); land.rotateX(-Math.PI / 2); mesh(land, P(0xf0c860), 0, 0, 0, map);
  for (const [lo0, la0, w2, d2] of [[22, 26, 12, 40], [37.5, 22, 10, 30]]) { const n = mesh(box(w2 * 4, 0.2, d2 * 4), P(0x6a6458), (lo0 - 30.5) * 4, 0.0, 0, map); } // neighbours (muted)
  const nile = [[31.3, 22], [32.9, 24.1], [32.6, 25.7], [31.2, 27.2], [31.2, 30.0], [30.5, 31.45]]; mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(nile.map(([a, b]) => LL(a, b).add(V(0, 0.72, 0)))), 40, 0.18, 6), M(0x2a8ad8), 0, 0, 0, map);
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([LL(31.2, 30.0), LL(31.9, 31.45)].map(p => p.add(V(0, 0.72, 0)))), 10, 0.14, 6), M(0x2a8ad8), 0, 0, 0, map);
  for (const [lo, la] of [[31.24, 30.04], [29.9, 31.2], [32.3, 31.26], [32.9, 24.09], [32.64, 25.69], [33.8, 27.25], [34.33, 27.9]]) mesh(cyl(0.25, 0.25, 0.3, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }), LL(lo, la).x, 0.85, LL(lo, la).z, map); }
const ROUTES = [[[31.24, 30.04], [29.9, 31.2]], [[31.24, 30.04], [32.3, 31.26]], [[31.24, 30.04], [32.55, 29.97], [33.8, 27.25], [34.33, 27.9]], [[31.24, 30.04], [31.2, 27.2], [32.64, 25.69], [32.9, 24.09]], [[29.9, 31.2], [27.2, 31.35], [25.2, 31.55]], [[31.24, 30.04], [28.6, 29.0], [28.9, 25.5]], [[32.64, 25.69], [33.8, 26.2]], [[32.3, 31.26], [33.8, 31.1], [34.2, 31.25]], [[32.55, 29.97], [34.25, 28.4], [34.8, 29.5]], [[32.9, 24.09], [35.4, 23.9]], [[31.24, 30.04], [31.7, 30.6], [31.8, 31.35]], [[31.2, 27.2], [30.0, 27.0], [28.9, 25.5]]];
const roadMeshes = ROUTES.map((r, i) => { const pts = r.map(([a, b]) => LL(a, b).add(V(0, 0.78, 0))); const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.12, 5), new THREE.MeshBasicMaterial({ color: 0xffb03a }), 0, 0, 0, map); m.userData.i = i; return m; });
const globe = new THREE.Group(); scene.add(globe); mesh(new THREE.SphereGeometry(6, 24, 16), P(0x2a6aa8, { shininess: 40 }), 0, 0, 0, globe); for (let i = 0; i < 9; i++) { const c = mesh(new THREE.IcosahedronGeometry(1.4 + hash(i) * 1.2, 0), P(0x5a9a4a), 0, 0, 0, globe); const a = hash(i + 3) * 6.28, b = (hash(i + 7) - 0.5) * 2.2; c.position.set(Math.cos(a) * Math.cos(b) * 5.4, Math.sin(b) * 5.4, Math.sin(a) * Math.cos(b) * 5.4); }
const rings = []; for (let i = 0; i < 4; i++) { const r = mesh(new THREE.TorusGeometry(6.25 + i * 0.12, 0.06, 6, 64), new THREE.MeshBasicMaterial({ color: 0xffb03a }), 0, 0, 0, globe); r.rotation.set(Math.PI / 2 + i * 0.35, i * 0.6, 0); rings.push(r); }
// ---------- a highway (x = 3200): construction, interchange, night, causes, solutions ----------
const HWX = 3200; const hw = new THREE.Group(); hw.position.x = HWX; scene.add(hw);
const sandT = canvasTex(32, 32, (g) => { g.fillStyle = '#d8c090'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#c8b080'; for (let i = 0; i < 30; i++) g.fillRect((i * 7) % 32, (i * 13) % 32, 2, 1); }); sandT.wrapS = sandT.wrapT = THREE.RepeatWrapping; sandT.repeat.set(60, 60);
mesh(new THREE.PlaneGeometry(600, 600), M(0xffffff, { map: sandT }), 0, -0.02, 0, hw).rotation.x = -Math.PI / 2;
const asphaltT = canvasTex(32, 32, (g) => { g.fillStyle = '#34343a'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#3c3c42'; for (let i = 0; i < 20; i++) g.fillRect((i * 7) % 32, (i * 13) % 32, 1, 1); }); asphaltT.wrapS = asphaltT.wrapT = THREE.RepeatWrapping; asphaltT.repeat.set(3, 100);
const road = new THREE.Group(); hw.add(road); mesh(new THREE.PlaneGeometry(16, 600), M(0xffffff, { map: asphaltT }), 0, 0.01, -200, road).rotation.x = -Math.PI / 2;
const dashT = canvasTex(4, 32, (g) => { g.fillStyle = '#e8e8d8'; g.fillRect(0, 0, 4, 14); }); dashT.wrapS = dashT.wrapT = THREE.RepeatWrapping; dashT.repeat.set(1, 100);
for (const x of [-4, 0, 4]) mesh(new THREE.PlaneGeometry(0.15, 600), M(0xffffff, { map: dashT, transparent: true }), x, 0.02, -200, road).rotation.x = -Math.PI / 2;
for (const s of [-1, 1]) { mesh(box(0.4, 0.9, 600), P(0xc8c8c0), s * 8.3, 0.45, -200, road); for (let i = 0; i < 40; i++) { mesh(cyl(0.08, 0.1, 7, 6), P(0x777777), s * 9, 3.5, 80 - i * 15, road); mesh(box(1.6, 0.1, 0.3), new THREE.MeshBasicMaterial({ color: 0xffe0a0 }), s * 8.3, 7, 80 - i * 15, road); } }
// construction: the unfinished stretch (dirt, cones, rollers) that "paves" itself during NX2
const paveT = mesh(new THREE.PlaneGeometry(16, 1), M(0xffffff, { map: asphaltT }), 0, 0.03, 0, hw); paveT.rotation.x = -Math.PI / 2;
const cones = []; for (let i = 0; i < 10; i++) { const c = mesh(new THREE.ConeGeometry(0.25, 0.7, 8), P(0xff6a1a), -7 + i * 1.5, 0.35, 0, hw); cones.push(c); }
const roller = new THREE.Group(); hw.add(roller); mesh(box(2.4, 1.4, 2.0), P(0xffd020), 0, 1.4, 0, roller); mesh(cyl(0.8, 0.8, 2.4, 14), P(0x5a5a5a), 0, 0.8, -1.6, roller).rotation.z = Math.PI / 2; mesh(box(1.4, 1.0, 1.0), P(0x2a3a4a, { shininess: 120 }), 0, 2.4, 0.3, roller);
const crew = [0, 1, 2].map(i => makePerson(scene, { seed: 30 + i, coat: 0xff7a1a, legs: 0x2a3a5a, hat: (h, t2, reg) => mesh(new THREE.SphereGeometry(0.29, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.45), reg(M(0xffd020)), 0, 0.04, 0, h) }));
// interchange: a flyover crossing above the highway
const fly = new THREE.Group(); fly.position.set(HWX, 0, -60); scene.add(fly);
{ mesh(box(70, 0.8, 14), P(0x9a9a92), 0, 7, 0, fly); mesh(new THREE.PlaneGeometry(70, 13), M(0xffffff, { map: asphaltT }), 0, 7.42, 0, fly).rotation.x = -Math.PI / 2; for (const s of [-1, 1]) mesh(box(70, 0.8, 0.3), P(0xc8c8c0), 0, 7.8, s * 6.8, fly); for (const x of [-30, -18, 18, 30]) mesh(box(2, 7, 3), P(0x8a8a82), x, 3.5, 0, fly);
  for (const s of [-1, 1]) { const ramp = mesh(box(8, 0.6, 40), P(0x9a9a92), s * 22, 3.5, 20 * -s, fly); ramp.rotation.x = s * 0.17; } }
const flyCars = [0xd8231b, 0xf0f0f0, 0x2a6ad8, 0xd8a020].map((c, i) => ({ c: carMesh(c), off: i * 17 }));
const hwCars = [0x2a6ad8, 0xf0f0f0, 0x3a3a3a, 0x8a2a2a, 0xd8a020, 0x3a8a4a, 0xf0f0f0, 0x6a6a70].map((c, i) => ({ c: i === 5 ? truckMesh(0x3a8a4a) : carMesh(c), x: [-6, -2, 2, 6][i % 4], z0: 60 - i * 22, v: 12 + (i % 3) * 4 }));
const speeder = carMesh(0xd8231b); const bigTruck = truckMesh(0x8a6a2a);
// solutions: radar camera, pedestrian bridge, ambulance point
const radar = new THREE.Group(); scene.add(radar); mesh(cyl(0.12, 0.14, 6, 8), P(0x777777), 0, 3, 0, radar); mesh(box(1.6, 0.12, 0.12), P(0x777777), -0.7, 5.8, 0, radar); const camBox = mesh(box(0.6, 0.4, 0.8), P(0xf0f0f0), -1.4, 5.5, 0, radar); const flashL = mesh(box(0.2, 0.2, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff }), -1.4, 5.5, -0.42, radar);
const pbridge = new THREE.Group(); scene.add(pbridge); { mesh(box(20, 0.4, 2.6), P(0x2a6aa8), 0, 6.5, 0, pbridge); for (const s of [-1, 1]) { mesh(box(20, 1.1, 0.1), P(0xc8ccd2), 0, 7.2, s * 1.3, pbridge); mesh(box(2.6, 6.5, 2.6), P(0x8a8a82), s * 11, 3.25, 0, pbridge); for (let i = 0; i < 8; i++) mesh(box(2.4, 0.2, 0.6), P(0x9a9a92), s * (12.3 + i * 0.1), 0.4 + i * 0.8, -1.3 + i * 0.33, pbridge); } }
const walkers = [0, 1, 2, 3].map(i => makePerson(scene, { seed: 40 + i, coat: [0x2a6ad8, 0xd86a8a, 0x3a8a4a, 0x8a6a2a][i], legs: 0x2a2a3a }));
const amb = vanMesh(0xf4f4f4, 0xd8231b); const ambLight = [mesh(box(0.5, 0.16, 0.3), new THREE.MeshBasicMaterial({ color: 0x2a6aff }), -0.4, 2.35, -1.4, amb.body), mesh(box(0.5, 0.16, 0.3), new THREE.MeshBasicMaterial({ color: 0xff2a2a }), 0.4, 2.35, -1.4, amb.body)];
const jaywalker = makePerson(scene, { seed: 50, coat: 0x6a5a48, legs: 0x3a3a3a });
// seat-belt scene: Ibrahim inside a car (x = 3700)
const CIX = 3700; const cabin = new THREE.Group(); cabin.position.x = CIX; scene.add(cabin);
{ mesh(box(2.2, 0.1, 3), P(0x2a2a30), 0, 0.3, 0, cabin); mesh(box(0.8, 0.7, 0.8), P(0x3a3a40), -0.45, 0.65, 0.2, cabin); mesh(box(0.8, 0.9, 0.2), P(0x3a3a40), -0.45, 1.25, 0.6, cabin); mesh(box(2.2, 0.6, 0.6), P(0x2a2a30), 0, 1.0, -0.9, cabin);
  const sw = mesh(new THREE.TorusGeometry(0.22, 0.03, 6, 18), P(0x111111), -0.45, 1.25, -0.55, cabin); sw.rotation.x = 0.4; mesh(box(2.0, 0.9, 0.04), P(0x16202c, { shininess: 200, specular: 0xbfd0e0 }), 0, 1.75, -1.2, cabin).rotation.x = -0.5; }
const belt = mesh(box(0.1, 0.95, 0.03), P(0x3a3a44, { shininess: 60 }), 0, 0, 0, scene);
const sirenPool = spritePool(puffTex, 10);
let SNOW = null;
function stateAt(t) {
  const S = sceneAt(t);
  room.visible = S === 'home'; balcony.visible = kitchen.visible = hallway.visible = false; dad.root.visible = false; son.root.visible = false;
  map.visible = S === 'map'; globe.visible = S === 'map' && t > NX(1).t0 + (NX(1).t1 - NX(1).t0) * 0.55;
  const onHw = ['build', 'bridge', 'rank', 'night', 'causes', 'solutions'].includes(S); hw.visible = onHw; fly.visible = S === 'bridge' || S === 'rank';
  paveT.visible = S === 'build'; cones.forEach(c => c.visible = S === 'build'); roller.visible = S === 'build'; crew.forEach(c => c.root.visible = S === 'build');
  flyCars.forEach(v => v.c.g.visible = S === 'bridge' || S === 'rank'); hwCars.forEach(v => v.c.g.visible = ['bridge', 'rank', 'night', 'causes'].includes(S)); speeder.g.visible = bigTruck.g.visible = jaywalker.root.visible = S === 'causes';
  radar.visible = pbridge.visible = amb.g.visible = S === 'solutions'; walkers.forEach(w => w.root.visible = S === 'solutions'); cabin.visible = belt.visible = S === 'belt';
  // map: roads light up one by one, globe spins with the rings
  roadMeshes.forEach((m, i) => { m.visible = t > NX(1).t0 + i * 0.25; }); globe.position.set(MPX + 18, 8, -6); globe.rotation.y = t * 0.6; rings.forEach((r, i) => r.scale.setScalar(Math.min(1, Math.max(0.01, (t - NX(1).t0 - (NX(1).t1 - NX(1).t0) * 0.55 - i * 0.4) * 1.5))));
  // construction: the asphalt grows under the roller
  if (S === 'build') { const k = seg(t, NX(2).t0, NX(2).t1); const len = 4 + 50 * k; paveT.scale.set(1, len, 1); paveT.position.set(0, 0.03, 20 - len / 2); roller.position.set(0, 0, 20 - len); roller.rotation.y = Math.PI; cones.forEach((c, i) => c.position.set(-7 + i * 1.5, 0.35, 20 - len - 4));
    crew.forEach((c, i) => { c.root.position.set(HWX + 9.5, 0, 20 - len + 2 - i * 2.4); c.root.rotation.set(0, -Math.PI / 2, 0); applyPose(c, { ...POSE0, aRx: 0.6 + Math.sin(t * 3 + i) * 0.4, eR: 0.6, aLz: i === 0 ? 2.2 : 0.2 }); setFace(c, 'flat', 'smile', {}); }); }
  if (S === 'bridge' || S === 'rank') flyCars.forEach((v, i) => { const x = ((t * 16 + v.off) % 80) - 40; v.c.g.position.set(HWX + (i % 2 ? x : -x), 7.4, -60 + (i % 2 ? 2.5 : -2.5)); v.c.g.rotation.set(0, i % 2 ? -Math.PI / 2 : Math.PI / 2, 0); });
  hwCars.forEach((v) => { const z = (((v.z0 - v.v * t) % 200) + 200) % 200 - 140; v.c.g.position.set(HWX + v.x, 0, z); v.c.g.rotation.set(0, 0, 0); if (v.c.wl) v.c.wl.forEach(w => w.rotation.x = -t * 30); });
  if (S === 'causes') { const k = seg(t, NX(7).t0, NX(7).t1); speeder.g.position.set(HWX + VL(V(-2, 0, 0), V(-6, 0, 0), easeInOut(seg(k, 0.15, 0.35))).x, 0, 30 - k * 160); speeder.g.rotation.set(0, Math.sin(seg(k, 0.15, 0.35) * Math.PI) * 0.15, 0);
    bigTruck.g.position.set(HWX + 2, 0, -10 - k * 20); jaywalker.root.position.set(HWX + 8 - 16 * seg(k, 0.65, 1.0), 0, -30); jaywalker.root.rotation.set(0, -Math.PI / 2, 0); const st = Math.sin(t * 7); applyPose(jaywalker, { ...POSE0, lL: Math.max(0, st) * 0.5, lR: Math.max(0, -st) * 0.5 }); setFace(jaywalker, 'flat', 'flat', {}); }
  if (S === 'solutions') { const k = seg(t, NX(8).t0, NX(8).t1); radar.position.set(HWX + 9.2, 0, 10); flashL.material.color.setHex(Math.floor(t * 3) % 3 === 0 ? 0xffffff : 0x555555); pbridge.position.set(HWX, 0, -20);
    walkers.forEach((w, i) => { const x = -9 + ((t * 1.2 + i * 4.5) % 18); w.root.position.set(HWX + x, 6.7, -20 + (i % 2 ? 0.5 : -0.5)); w.root.rotation.set(0, i % 2 ? Math.PI / 2 : -Math.PI / 2, 0); const st = Math.sin(t * 6 + i); applyPose(w, { ...POSE0, lL: Math.max(0, st) * 0.5, lR: Math.max(0, -st) * 0.5 }); setFace(w, 'flat', 'smile', {}); });
    amb.g.position.set(HWX + 11, 0, -40); amb.g.rotation.set(0, 0, 0); const fl = Math.floor(t * 4) % 2; ambLight[0].material.color.setHex(fl ? 0x2a6aff : 0x0a1a44); ambLight[1].material.color.setHex(fl ? 0x440a0a : 0xff2a2a); }
  if (S === 'belt') { dad.root.visible = true; dad.root.position.set(CIX - 0.45, 0.05, 0.25); dad.root.rotation.set(0, Math.PI, 0); const k = easeInOut(seg(t, NX(9).t0 + 1.2, NX(9).t0 + 2.4)); applyPose(dad, { ...POSE0, y: -0.38, lL: 1.45, lR: 1.45, aLx: 1.0 + (1 - k) * 0.8, eL: 1.0, aLz: 0.3 + (1 - k) * 0.6, aRx: 1.1, eR: 0.8 }); setFace(dad, 'smug', 'smile', { stache: true });
    const sh = dad.torso.localToWorld(V(0.18, 0.6, 0.22)), hip = dad.torso.localToWorld(V(-0.2, 0.05, 0.25)); const end = VL(sh.clone().add(V(0.3, -0.2, 0.3)), hip, k); belt.position.copy(VL(sh, end, 0.5)); belt.lookAt(end); belt.rotateX(Math.PI / 2); belt.scale.y = sh.distanceTo(end) / 0.95; }
  if (S === 'home') { dad.root.visible = true; dad.root.position.set(0.2, 0, -1.0); dad.root.rotation.set(0, -0.15, 0); applyPose(dad, talkPose({ ...POSE0, aRx: 1.3, aRz: 0.5, eR: 0.4 }, t, 'dad', 0.3)); setFace(dad, 'flat', talkMouth(t, 'dad') || 'smile', { stache: true }); homeLight(); return; }
  if (S === 'map') fixedLight(V(MPX, 0, 0), 0xe8f0ff, 0x506070, 0.85, 0xfff4e0, 1.0, 0x0e2a48, null);
  else if (S === 'build') fixedLight(V(HWX, 0, 0), 0xfff0d8, 0x806040, 0.9, 0xfff0d0, 1.1, 0x9fc8ec, 0xd8d0b8, 80, 400);
  else if (S === 'bridge') fixedLight(V(HWX, 0, -40), 0xe8f0ff, 0x706050, 0.85, 0xfff4e0, 1.0, 0x8fc4ec, 0xc8d8e8, 80, 400);
  else if (S === 'rank') fixedLight(V(HWX, 0, -40), 0xffc890, 0x504030, 0.8, 0xffa060, 1.0, 0xe8a070, 0xd89a70, 80, 400);
  else if (S === 'night' || S === 'causes') fixedLight(V(HWX, 0, 0), 0x5a6a90, 0x101018, 0.6, 0x9aa8c8, 0.35, 0x0a1020, 0x0a1020, 40, 250);
  else if (S === 'stats') fixedLight(V(HWX, 0, 0), 0x202020, 0x000000, 0.2, 0xffffff, 0, 0x050505, null);
  else if (S === 'solutions') fixedLight(V(HWX, 0, -10), 0xe8f0ff, 0x706050, 0.85, 0xfff4e0, 1.0, 0x8fc4ec, 0xc8d8e8, 80, 400);
  else fixedLight(V(CIX, 0, 0), 0xfff0e0, 0x403028, 0.85, 0xfff0d8, 0.6, 0x9fc8ec, null);
}
function shotAt(t) {
  const S = sceneAt(t);
  if (S === 'map') { const k = easeInOut(seg(t, 0, NX(2).t0)); if (globe.visible) { cam(V(MPX + 18 + 6, 14, 18), V(MPX + 18, 8, -6), 50); return; } cam(V(MPX + 2, 120 - 30 * k, 40 - 10 * k), V(MPX + 2, 0, 2), 52); return; }
  if (S === 'build') { const r = roller.getWorldPosition(V()); cam(V(r.x + 12, 6, r.z + 16), r.clone().add(V(0, 1, 2)), 55); return; }
  if (S === 'bridge') { const k = easeInOut(seg(t, NX(3).t0 - 0.2, NX(4).t0)); cam(V(HWX + 30 - 20 * k, 16 + 6 * k, -20 - 10 * k), V(HWX, 5, -60), 55); return; }
  if (S === 'rank') { cam(V(HWX + 6, 3, 30), V(HWX, 6, -60), 55); return; }
  if (S === 'night') { cam(V(HWX - 7.5, 2.2, 20), V(HWX, 1, -40), 55); return; }
  if (S === 'stats') { cam(V(HWX, 2, 20), V(HWX, 1, -40), 55); return; }
  if (S === 'causes') { const k = seg(t, NX(7).t0, NX(7).t1); if (k < 0.62) { const sp = speeder.g.position; cam(V(sp.x + 5, 3, sp.z + 12), sp.clone().add(V(0, 1, -5)), 55); return; } cam(V(HWX + 10, 3.5, -20), V(HWX, 1, -30), 55); return; }
  if (S === 'solutions') { const k = seg(t, NX(8).t0, NX(8).t1); if (k < 0.33) { cam(V(HWX + 5, 4, 18), V(HWX + 8.5, 5, 10), 55); return; } if (k < 0.7) { cam(V(HWX + 6, 9, -6), V(HWX, 7, -20), 55); return; } cam(V(HWX + 6, 3, -30), amb.g.position.clone().add(V(0, 1.2, 0)), 55); return; }
  if (S === 'belt') { cam(V(CIX + 0.5, 1.65, -1.05), V(CIX - 0.4, 1.15, 0.3), 62); return; }
  faceCam(dad, 2.1 - 0.2 * seg(t, T_HOME, DUR), -0.2, 0.1, 56, -0.14);
}
function particles(t) { emit([], sirenPool); emit([], starPool); emit([], puffPool); emit([], trailPool); emit([], sweatPool); }
function drawRank(g, t) { if (sceneAt(t) !== 'rank') return; const k = easeInOut(seg(t, NX(4).t0 + 1.5, NX(4).t1 - 0.4)); const n = Math.round(118 - 100 * k); g.save(); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(70, 240, W - 140, 150); arText(g, 'ترتيب جودة الطرق', W / 2, 246, 26, '#fff', 'center'); pxText(g, '#' + n, W / 2, 300, 40, n < 30 ? '#3df05a' : '#ffd400', 'center'); g.font = '12px PS2P'; arText(g, 'وفقًا لوزارة النقل', W / 2, 352, 18, '#ccc', 'center'); g.restore(); }
function drawKm(g, t) { if (sceneAt(t) !== 'build' && sceneAt(t) !== 'map') return; const S = sceneAt(t); g.save(); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(70, 470, W - 140, 110);
  if (S === 'map') { const k = easeOut(seg(t, NX(1).t0 + 0.5, NX(1).t0 + 4)); pxText(g, Math.round(174800 * k).toLocaleString('en-US') + ' KM', W / 2, 488, 22, '#ffb03a', 'center'); arText(g, 'طول شبكة الطرق', W / 2, 530, 24, '#fff', 'center'); }
  else { const k = easeOut(seg(t, NX(2).t0 + 2, NX(2).t1 - 1)); pxText(g, '+' + Math.round(6000 * k).toLocaleString('en-US') + ' KM', W / 2, 488, 22, '#3df05a', 'center'); arText(g, 'طرق جديدة • وفقًا لوزارة النقل', W / 2, 530, 22, '#fff', 'center'); } g.restore(); }
function drawStats(g, t) { if (sceneAt(t) !== 'stats') return; const k = easeOut(seg(t, NX(6).t0 + 1.2, NX(6).t1 - 1)); g.save(); g.fillStyle = 'rgba(0,0,0,0.85)'; g.fillRect(0, 0, W, H); pxText(g, Math.round(5260 * k).toLocaleString('en-US'), W / 2, 280, 40, '#ff5a4a', 'center'); arText(g, 'حالة وفاة', W / 2, 340, 30, '#fff', 'center'); pxText(g, Math.round(76362 * k).toLocaleString('en-US'), W / 2, 430, 28, '#ffd890', 'center'); arText(g, 'مصاب', W / 2, 476, 28, '#fff', 'center'); arText(g, 'الجهاز المركزي للتعبئة العامة والإحصاء • ٢٠٢٤', W / 2, 560, 18, '#aaa', 'center'); g.restore(); }
window.renderFrame = function (t) {
  const pop = t >= POP[0] && t < POP[1]; const ts = pop ? POP[0] : t;
  stateAt(ts); shotAt(ts); aimShadow(); particles(ts);
  if (pop) { dad.root.visible = false; son.root.visible = false; renderer.render(scene, camera);
    placeInFront(dad, t, POP[0], POP[1], -0.35); applyPose(dad, talkPose({ ...POSE0, aRx: 1.2, eR: 0.4, aRz: 0.5, aLz: 1.0 + Math.sin(t * 5) * 0.2, eL: 0.6 }, t, 'dad', 0.35)); setFace(dad, 'sparkle', talkMouth(t, 'dad', 'grin') || 'grin', { stache: true });
    const list = [dad]; if (t > SX2(1).t0 - 0.35) { placeInFront(son, t, SX2(1).t0 - 0.35, POP[1], 0.55, 2.8); applyPose(son, talkPose({ ...POSE0, aLz: 0.4, aRz: 0.4, eL: 2.0, eR: 2.0, aLx: 0.6, aRx: 0.6 }, t, 'son', 0.3)); setFace(son, 'tired', talkMouth(t, 'son') || 'flat', {}); list.push(son); }
    renderOverlay(list);
  } else renderer.render(scene, camera);
  ctx.clearRect(0, 0, W, H); ctx.drawImage(glCanvas, 0, 0);
  h.clearRect(0, 0, W, H);
  if (pop) drawPause(h);
  drawStats(h, t); drawKm(h, t); drawRank(h, t);
  if (sceneAt(t) === 'home' || pop) drawDialogueV(h, t); else drawSub(h, t);
  drawTitleCard(h, t, NX(1).t0 + 3.2, 'طرق مصر: وصلنا لفين؟', 'الإنجاز • المشاكل • الحلول');
  drawTags(h, t, [[NX(2).t0 - 0.2, 'المشروع القومي للطرق • ٢٠١٤', 'NATIONAL ROADS PROJECT'], [NX(5).t0 - 0.2, 'بس...', 'THE OTHER SIDE'], [NX(7).t0 - 0.2, 'الأسباب', 'CAUSES'], [NX(8).t0 - 0.2, 'الحلول', 'SOLUTIONS']]);
  drawCTAbox(h, t, DX(2).t0, 'أكبر مشكلة في الطرق عندك؟ 👇', 'اكتبولي في الكومنتات');
  ctx.drawImage(hud, 0, 0); vignette(ctx, 0.35);
  if (t > DUR - 0.8) { ctx.fillStyle = `rgba(0,0,0,${clamp((t - DUR + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return true;
};
window.frameData = () => out.toDataURL('image/png');
window.DUR = DUR;
document.fonts.load('10px PS2P').then(() => document.fonts.load('20px Lalezar', 'ع')).then(() => document.fonts.load('700 20px ReemKufi', 'ع')).then(() => { enableShadows(); window.READY = true; });
