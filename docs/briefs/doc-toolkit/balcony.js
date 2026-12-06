// =====================================================================
// الشقة اللي نورها مبيطفيش — a street mystery told like a documentary (Schedar). The 4th-floor light has been on since 2006.
// L01 NX1 intro | L02 DX1 Ibrahim (PAUSE pop) | L03 NX2 the investigation | L04 samir L05 hoda L06 mom L07 son (theories, in the action)
// L08 NX3 the meter, the bills, one signature | L09 DX2 «عم سيد؟!» | L10 NX4 flashback 2006 (sepia) | L11 sayed
// L12 NX5 ten years... the light goes off | silence | L13 NX6 the street stops / next morning: a suitcase | L14 DX3 CTA
// =====================================================================
NAMES.hoda = ['حودة', 'HOODA', '#c8a000'];
scene.add(samir.root);
const LN = (i) => LINES[i - 1];
const POP = [LN(2).t0 - 0.5, LN(2).t1 + 0.35];
const vx = (i, j) => LN(i).vox[j];                       // voiced chunk j of line i
const T_OFF = vx(12, 6)[0] + 0.25;                       // «النور اطفى»
const T_MORN = vx(13, 1)[0] - 0.15;                      // «وتاني يوم الصبح»
const sceneAt = (t) => t < POP[0] ? 'intro' : t < POP[1] ? 'pop' : t < LN(4).t0 - 0.2 ? 'out' : t < LN(5).t0 - 0.2 ? 'th1' : t < LN(6).t0 - 0.2 ? 'th2' : t < LN(7).t0 - 0.2 ? 'th3' : t < LN(8).t0 - 0.2 ? 'th4'
  : t < LN(9).t0 - 0.25 ? 'meter' : t < LN(10).t0 - 0.2 ? 'shock' : t < LN(11).t0 - 0.25 ? 'flash' : t < LN(12).t0 - 0.2 ? 'sayed' : t < LN(13).t0 - 0.1 ? 'night2' : t < T_MORN ? 'stop' : t < LN(14).t0 - 0.3 ? 'morning' : 'end';
// ---------- the street (x = 4000). B1 = the mystery building (facade z = -7, faces +z), B2 = Ibrahim's building (facade z = +7, faces -z) ----------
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
const B1 = building(SX - 6, SX + 6, -7, 1, 6, 0xd8c8a8, 3, { '1,0': 'door', '2,0': 'door', '2,4': 'skip', '2,5': 'skip' });
building(SX - 18, SX - 6, -7.3, 1, 5, 0xc8a898, 5); building(SX + 6, SX + 18, -6.9, 1, 7, 0xb8b4ac, 9);
const B2 = building(SX - 9, SX + 9, 7, -1, 5, 0xd8b898, 11, { '2,0': 'door', '1,3': 'balcony', '4,3': 'balcony', '1,2': 'skip' });
building(SX - 21, SX - 9, 7.2, -1, 4, 0xa8a090, 13); building(SX + 9, SX + 21, 6.9, -1, 6, 0xc8b8a0, 17);
// B1 entrance: arched doorway, step, the bench, the electricity meter
{ const g = B1; mesh(box(2.0, 2.9, 0.1), P(0x2a1e14), SX, 1.45, -6.94, g); mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.1, 12, 1, false, 0, Math.PI), P(0x2a1e14), SX, 2.9, -6.94, g).rotation.set(Math.PI / 2, Math.PI / 2, 0);
  for (const s of [-1, 1]) { const dd = mesh(box(0.9, 2.6, 0.06), P(0x6a4a2a), SX + s * 0.47, 1.3, -6.86, g); mesh(box(0.7, 1.0, 0.02), P(0x9fb8c8, { shininess: 120 }), SX + s * 0.47, 1.9, -6.82, g); mesh(box(0.05, 0.25, 0.05), P(0xd8b040, { shininess: 120 }), SX + s * 0.1, 1.2, -6.8, g); }
  mesh(box(2.4, 0.15, 0.6), P(0x9a9a92), SX, 0.25, -6.7, g); mesh(box(2.6, 0.12, 0.25), P(0x6a5a4a), SX, 3.25, -6.85, g);
  const lampB = mesh(box(0.25, 0.3, 0.2), new THREE.MeshBasicMaterial({ color: 0xfff0c0 }), SX, 3.6, -6.85, g); glow(g, 0xffe0a0, 0.9, SX, 3.6, -6.7); }
const bench = new THREE.Group(); bench.position.set(SX + 2.0, 0.18, -6.45); street.add(bench); mesh(box(1.4, 0.08, 0.45), P(0x7a5a3a), 0, 0.42, 0, bench); for (const s of [-1, 1]) mesh(box(0.08, 0.42, 0.4), P(0x5a3a22), s * 0.6, 0.21, 0, bench); mesh(box(1.4, 0.4, 0.06), P(0x7a5a3a), 0, 0.68, -0.22, bench);
mesh(cyl(0.11, 0.09, 0.06, 10), P(0xf0f0e8), 0.45, 0.49, 0.05, bench); // tea glass on the bench
const meter = new THREE.Group(); meter.position.set(SX - 1.55, 1.55, -6.88); street.add(meter); mesh(box(0.5, 0.65, 0.18), P(0x8a8e92), 0, 0, 0, meter); mesh(box(0.4, 0.46, 0.02), P(0xb8d0e0, { shininess: 150, transparent: true, opacity: 0.45 }), 0, 0.04, 0.1, meter);
const meterDisc = mesh(cyl(0.11, 0.11, 0.015, 16), P(0xc8ccd2, { shininess: 120 }), 0, -0.06, 0.06, meter); meterDisc.rotation.x = Math.PI / 2; const discMark = mesh(box(0.03, 0.015, 0.018), new THREE.MeshBasicMaterial({ color: 0xd81818 }), 0.08, 0, 0, meterDisc);
const meterDigits = canvasTex(64, 16, (g) => { g.fillStyle = '#111'; g.fillRect(0, 0, 64, 16); g.fillStyle = '#f0f0f0'; g.font = '11px PS2P'; g.fillText('0846', 6, 13); g.fillStyle = '#d81818'; g.fillText('7', 50, 13); }); mesh(new THREE.PlaneGeometry(0.28, 0.07), M(0xffffff, { map: meterDigits }), 0, 0.14, 0.095, meter);
// the 4th-floor window (column 2 of B1 → x = SX + 1.5): warm light, a half-drawn blCurtain that never moves, a dusty balcony with a dead plant
const WX = SX + 1.5, WY = 13.7, WZ = -7; const winG = new THREE.Group(); street.add(winG);
mesh(box(1.5, 1.8, 0.1), frameM, WX, WY, WZ + 0.04, winG);
const winPane = mesh(new THREE.PlaneGeometry(1.25, 1.55), new THREE.MeshBasicMaterial({ color: 0xffd27a }), WX, WY, WZ + 0.1, winG);
const blCurtT = canvasTex(16, 32, (g) => { g.fillStyle = '#8a2a2a'; g.fillRect(0, 0, 16, 32); g.fillStyle = '#6a1a1a'; for (let i = 0; i < 16; i += 3) g.fillRect(i, 0, 1, 32); g.fillStyle = '#c8a040'; for (let j = 4; j < 32; j += 8) g.fillRect(0, j, 16, 1); });
const blCurtain = mesh(new THREE.PlaneGeometry(0.62, 1.5), M(0xffffff, { map: blCurtT }), WX - 0.3, WY, WZ + 0.12, winG); mesh(box(1.3, 0.04, 0.04), P(0xc8a040), WX, WY + 0.75, WZ + 0.13, winG);
const lampShade = mesh(new THREE.ConeGeometry(0.14, 0.14, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff4d0, side: THREE.DoubleSide }), WX + 0.25, WY + 0.5, WZ + 0.11, winG);
const winGlow = glow(winG, 0xffc860, 3.2, WX, WY, WZ + 0.35);
balconyAt(winG, WX, 12.25, WZ, 1, 2.0, 0.9, false); { const pot = mesh(cyl(0.13, 0.1, 0.24, 7), P(0x8a5a3a), WX - 0.6, 12.45, WZ + 0.5, winG); for (let i = 0; i < 4; i++) { const st = mesh(box(0.02, 0.3, 0.02), P(0x5a4a2a), WX - 0.6 + (i - 1.5) * 0.04, 12.7, WZ + 0.5, winG); st.rotation.z = (i - 1.5) * 0.4; } }
const winLight = new THREE.PointLight(0xffc070, 0, 9, 1.5); winLight.position.set(WX, WY, WZ + 1.2); scene.add(winLight);
// street lamps (sodium) and sagging electric wires
const LAMPS = [[SX - 8, -5.4], [SX + 9, -5.4], [SX - 2, 5.4], [SX + 12, 5.4]]; const lampLights = [];
for (const [x, z] of LAMPS) { const s = Math.sign(z); mesh(cyl(0.08, 0.11, 6.2, 7), P(0x4a4a4e), x, 3.1, z, street); mesh(box(0.08, 0.08, 1.2), P(0x4a4a4e), x, 6.15, z - s * 0.55, street); mesh(box(0.45, 0.14, 0.3), new THREE.MeshBasicMaterial({ color: 0xffc070 }), x, 6.05, z - s * 1.1, street); glow(street, 0xffa040, 2.6, x, 5.9, z - s * 1.1);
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
// people and props
const fouad = makePerson(scene, { seed: 7, coat: 0x5a5a66, legs: 0x4a4a52, skin: 0xd8a878, buttons: true, hat: (h, t2, reg) => { const wh = reg(M(0xeeeeee)); for (const s of [-1, 1]) mesh(box(0.08, 0.16, 0.3), wh, s * 0.26, 0.02, -0.04, h); mesh(box(0.5, 0.1, 0.12), wh, 0, 0.02, -0.24, h); mesh(box(0.2, 0.05, 0.02), reg(M(0x2a2a2a)), 0, 0.22, 0.1, t2); } });
const suitT = canvasTex(32, 32, (g) => { g.fillStyle = '#7a4a24'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#5a3418'; g.fillRect(0, 9, 32, 2); g.fillRect(0, 21, 32, 2); g.fillStyle = '#f4e8c8'; g.fillRect(4, 13, 11, 6); g.fillStyle = '#1a6a3a'; g.fillRect(19, 12, 9, 7); g.fillStyle = '#d82a2a'; g.fillRect(5, 15, 9, 1); g.fillStyle = '#fff'; g.fillRect(21, 14, 5, 3); });
function suitcase() { const g = new THREE.Group(); scene.add(g); mesh(box(0.72, 0.52, 0.24), M(0xffffff, { map: suitT }), 0, 0.26, 0, g); mesh(box(0.24, 0.05, 0.04), P(0x3a2210), 0, 0.56, 0, g); for (const x of [-0.3, 0.3]) mesh(box(0.06, 0.06, 0.26), P(0xc8a040, { shininess: 120 }), x, 0.46, 0, g); return g; }
const caseA = suitcase(), caseB = suitcase(); // A: carried in 2006, B: at the door next morning
const keyEnv = new THREE.Group(); scene.add(keyEnv); mesh(box(0.22, 0.13, 0.01), P(0xe8dcc0), 0, 0, 0, keyEnv); mesh(box(0.05, 0.12, 0.015), P(0xd8b040, { shininess: 140 }), 0.14, 0.02, 0.01, keyEnv);
const taxi06 = carMesh(0x141414, undefined, undefined, undefined, 'taxi'); taxi06.g.position.set(SX - 2.5, 0, -3.8); taxi06.g.rotation.y = -Math.PI / 2;
const binoc = new THREE.Group(); scene.add(binoc); for (const s of [-1, 1]) mesh(cyl(0.045, 0.05, 0.16, 8), P(0x1a1a1a), s * 0.055, 0, 0, binoc).rotation.x = Math.PI / 2;
const magGlass = new THREE.Group(); scene.add(magGlass); mesh(new THREE.TorusGeometry(0.1, 0.015, 6, 14), P(0xc8a040, { shininess: 120 }), 0, 0.12, 0, magGlass); mesh(cyl(0.015, 0.015, 0.16, 6), P(0x3a2210), 0, -0.04, 0, magGlass);
const headset = new THREE.Group(); son.head.add(headset); mesh(new THREE.TorusGeometry(0.28, 0.03, 5, 12, Math.PI), P(0x1a1a1a), 0, 0.02, 0, headset); for (const s of [-1, 1]) mesh(cyl(0.09, 0.09, 0.07, 10), P(0x2a2a2a), s * 0.28, -0.04, 0, headset).rotation.z = Math.PI / 2; headset.visible = false;
const phoneGlow = new THREE.PointLight(0x5a8aff, 0, 3, 1.5); scene.add(phoneGlow);
const sayedPos = V(SX + 2.0, 0.18, -6.35);
// ---------- spots ----------
const P_IB_BALC = V(SX - 4.5, 9.0 + 0.08, 6.45), P_MOM = V(SX - 4.5, 9.08, 6.45), P_SON = V(SX + 4.5, 9.08, 6.5);
const P_SAMIR = V(SX - 7.4, 0, 2.15), P_HOODA = V(SX + 3.1, 0, 0.0);
function pose(c, p, rotY, ps, eyes, mouth, opts, who) { c.root.visible = true; c.root.position.copy(p); c.root.rotation.set(0, rotY, 0); applyPose(c, who ? talkPose({ ...POSE0, ...ps }, LAST_T, who, 0.35) : { ...POSE0, ...ps }); setFace(c, eyes, (who && talkMouth(LAST_T, who)) || mouth, opts || {}); }
const faceTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const walk = (t, a = 0.55, f = 6.5) => { const s = Math.sin(t * f); return { lL: Math.max(0, s) * a, lR: Math.max(0, -s) * a, aLx: -s * 0.35, aRx: s * 0.35 }; };
const SIT = { y: -0.38, lL: 1.45, lR: 1.45 };
let LAST_T = 0;
const ALL = () => [dad, mom, son, samir, hoda, sayed, fouad];
function nightLight(dim = 0) { fixedLight(V(SX, 0, 0), 0x4a5a90, 0x18182a, 0.72 - dim * 0.2, 0x8a98d0, 0.3, 0x0c1634, 0x0c1634, 30, 170); lampLights.forEach(l => l.intensity = 1.5); }
function dayLight(warm = false) { fixedLight(V(SX, 0, 0), warm ? 0xfff0d0 : 0xe8f0ff, 0x706050, 0.85, warm ? 0xffe8c0 : 0xfff4e0, 1.05, 0x9cc8ec, 0xc8d8e8, 60, 260); lampLights.forEach(l => l.intensity = 0); }
function stateAt(t) {
  LAST_T = t; const S = sceneAt(t);
  room.visible = balcony.visible = kitchen.visible = hallway.visible = false; ALL().forEach(c => c.root.visible = false);
  [caseA, caseB, keyEnv, binoc, magGlass].forEach(o => o.visible = false); taxi06.g.visible = S === 'flash'; headset.visible = false; phoneGlow.intensity = 0;
  const lit = t < T_OFF || S === 'flash'; winPane.material.color.setHex(S === 'flash' ? 0x3a3428 : lit ? 0xffd27a : 0x14181f); winGlow.visible = lit && S !== 'flash'; lampShade.visible = lit && S !== 'flash';
  const day = S === 'flash' || S === 'morning' || S === 'end';
  // the «day and night» timelapse during «عشرين سنة... ليل ونهار»
  const tl0 = vx(1, 3)[0], tl1 = vx(1, 7)[1]; const u = seg(t, tl0, tl1); const kd = S === 'intro' ? (1 - Math.cos(u * Math.PI * 2)) / 2 : 0;
  if (day) dayLight(S === 'flash'); else if (kd > 0.001) { const lc = (a, b) => new THREE.Color(a).lerp(new THREE.Color(b), kd).getHex(); fixedLight(V(SX, 0, 0), lc(0x3a4a80, 0xe8f0ff), lc(0x101018, 0x706050), 0.72 + 0.13 * kd, lc(0x8a98d0, 0xfff4e0), 0.3 + 0.75 * kd, lc(0x0c1634, 0x9cc8ec), lc(0x0c1634, 0xc8d8e8), 30 + 30 * kd, 170 + 90 * kd); lampLights.forEach(l => l.intensity = 1.5 * (1 - kd)); }
  else nightLight();
  winLight.intensity = lit && S !== 'flash' ? 1.3 : 0;
  // Sayed is on his bench most of the night
  const sayedTalk = S === 'sayed';
  const sayStand = (S === 'night2' && t < vx(12, 4)[0] - 0.2) || S === 'stop'; if (sayStand) pose(sayed, S === 'stop' ? V(SX + 1.6, 0, -0.9) : V(SX + 1.6, 0, -1.2), Math.PI, { hx: -0.55, aLz: 0.2, aRz: 0.2 }, S === 'stop' ? 'wide' : 'sad', S === 'stop' ? 'o' : 'flat', { stache: true });
  else if (['intro', 'out', 'meter', 'shock', 'sayed', 'night2'].includes(S)) { const lookUp = false; pose(sayed, sayedPos, lookUp ? Math.PI : 0, { ...SIT, aLx: 0.9, eL: 1.2, aRx: 0.9, eR: 1.2, hx: lookUp ? -0.5 : 0 }, S === 'intro' ? 'closed' : S === 'stop' ? 'wide' : S === 'shock' ? 'side' : 'tired', S === 'stop' ? 'o' : 'flat', { stache: true }, sayedTalk ? 'sayed' : null); }
  if (S === 'intro' && t > vx(1, 12)[0] - 0.3) { pose(dad, P_IB_BALC, Math.PI, { aLx: 1.5, eL: 1.6, aRx: 1.5, eR: 1.6, aLz: 0.3, aRz: 0.3, hx: -0.25 }, 'side', 'flat', { stache: true }); binoc.visible = true; binoc.position.copy(dad.head.localToWorld(V(0, 0.0, 0.34))); binoc.rotation.set(-0.25, Math.PI, 0); }
  if (S === 'pop') { pose(dad, P_IB_BALC, Math.PI, { aLx: 1.5, eL: 1.6, aRx: 1.5, eR: 1.6, hx: -0.25 }, 'side', 'flat', { stache: true }); dad.root.visible = false; }
  if (S === 'out') { const k = seg(t, LN(3).t0 - 0.2, LN(4).t0); const p = VL(V(SX - 1.5, 0.18, 6.2), V(SX - 4.6, 0, 1.0), easeInOut(k)); pose(dad, p, faceTo(V(SX - 1.5, 0, 6.2), V(SX - 4.6, 0, 1.0)), { ...walk(t), aRx: 1.3, eR: 0.9 }, 'smug', 'smile', { stache: true }); magGlass.visible = true; magGlass.position.copy(dad.arms[1].hand.getWorldPosition(V()).add(V(0, 0.1, 0))); }
  if (S === 'th1') { pose(samir, P_SAMIR, faceTo(P_SAMIR, V(SX - 6.3, 0, 1.2)), { aLx: 0.4, aLz: 0.9, eL: 0.6, aRz: 0.2 }, 'menace', 'frown', { stache: true, stacheColor: '#eeeeee' }, 'samir'); pose(dad, V(SX - 6.3, 0, 1.2), faceTo(V(SX - 6.3, 0, 1.2), P_SAMIR), { aRx: 1.3, eR: 0.9 }, 'wide', 'flat', { stache: true }); }
  if (S === 'th2') { const pd = V(SX + 1.85, 0, -0.75); pose(hoda, P_HOODA, faceTo(P_HOODA, pd), { aLz: 0.9, aLx: 0.8, eL: 0.4, aRx: 1.0, eR: 1.2 }, 'smug', 'grin', {}, 'hoda'); pose(dad, pd, faceTo(pd, P_HOODA), { aRx: 1.3, eR: 0.9 }, 'side', 'flat', { stache: true }); }
  if (S === 'th3') pose(mom, P_MOM, Math.PI, { aLx: 1.5, eL: 1.7, aRx: 0.6, eR: 1.4, aRz: 0.3, hz: 0.12 }, 'sad', 'frown', {}, 'mom');
  if (S === 'th4') { pose(son, P_SON, Math.PI + 0.25, { aLx: 1.3, eL: 1.7, aRx: 1.3, eR: 1.7, hx: 0.1 }, 'tired', 'flat', {}, 'son'); headset.visible = true; phoneGlow.intensity = 1.2; phoneGlow.position.copy(son.root.position).add(V(0.1, 1.3, -0.5)); }
  if (S === 'meter') { const pm = V(SX - 2.15, 0.18, -6.0); pose(dad, pm, faceTo(pm, V(SX - 1.55, 0, -6.9)), { aRx: 1.6, eR: 1.0, aLx: 0.3, hx: -0.1 }, 'side', 'flat', { stache: true }); magGlass.visible = true; magGlass.position.copy(dad.arms[1].hand.getWorldPosition(V()).add(V(0, 0.12, 0))); }
  meterDisc.rotation.y = t * 4;
  if (S === 'shock') { const pd = V(SX + 0.6, 0.18, -5.7); pose(dad, pd, 0.45, { aLz: 1.4, aRz: 1.4, eL: 0.5, eR: 0.5, hx: 0.1 }, 'wide', 'scream', { stache: true }, 'dad'); }
  if (S === 'flash') { const k = seg(t, LN(10).t0, LN(10).t1); const young = { ...SIT, aLx: 0.9, eL: 1.2, aRx: 0.9, eR: 1.2 };
    const fp = VL(V(SX, 0.18, -6.6), V(SX + 0.8, 0.18, -5.6), easeInOut(seg(k, 0, 0.18))); const handing = inT(t, vx(10, 2)[0] - 0.2, vx(10, 3)[1]);
    pose(sayed, V(SX + 1.55, 0.18, -5.75), faceTo(V(SX + 1.55, 0, -5.75), fp) + 0.75, handing || k > 0.45 ? { aRx: 1.2, eR: 0.5 } : { aRx: 0.2 }, 'flat', 'smile', { stache: true });
    const pointing = t > vx(10, 5)[0] - 0.2; pose(fouad, fp, k < 0.18 ? 0 : faceTo(fp, V(SX + 1.55, 0, -5.75)) - 0.75, k < 0.18 ? { ...walk(t, 0.45) } : pointing ? { aRx: 2.2, eR: 0.1, aRz: 1.0, hx: -0.3 } : handing ? { aLx: 1.2, eL: 0.4 } : {}, 'flat', pointing ? 'o' : 'smile', { stache: true, stacheColor: '#eeeeee' });
    caseA.visible = true; caseA.position.copy(fouad.root.position).add(V(0.45, 0, 0.12).applyAxisAngle(V(0, 1, 0), fouad.root.rotation.y)); caseA.rotation.y = fouad.root.rotation.y + Math.PI / 2; if (k < 0.18) caseA.position.y += 0.18;
    if (handing) { keyEnv.visible = true; const kk = easeInOut(seg(t, vx(10, 3)[0], vx(10, 3)[1] - 0.2)); keyEnv.position.copy(VL(fouad.arms[0].hand.getWorldPosition(V()), sayed.arms[1].hand.getWorldPosition(V()), kk)); keyEnv.rotation.set(0, fouad.root.rotation.y, 0); } }
  if (S === 'sayed') pose(dad, V(SX + 0.5, 0.18, -5.6), faceTo(V(SX + 0.5, 0, -5.6), sayedPos), { aLx: 0.3, aRx: 0.3 }, 'sad', 'flat', { stache: true });
  if (S === 'night2' && t > vx(12, 4)[0] - 0.2) { pose(dad, P_IB_BALC, Math.PI, { aLx: 1.5, eL: 1.6, aRx: 1.5, eR: 1.6, hx: -0.25 }, t > T_OFF ? 'wide' : 'flat', t > T_OFF ? 'o' : 'flat', { stache: true }); }
  if (S === 'stop') { const up = { hx: -0.5 }; pose(mom, P_MOM, Math.PI, { ...up, aLx: 1.5, eL: 1.7 }, 'wide', 'o', {}); pose(son, P_SON, Math.PI, up, 'wide', 'o', {}); headset.visible = true;
    pose(dad, V(SX - 0.7, 0, -0.5), Math.PI, { ...up, aLz: 0.6, aRz: 0.6 }, 'wide', 'o', { stache: true }); pose(samir, V(SX - 1.9, 0, 0.5), Math.PI - 0.3, up, 'wide', 'o', { stache: true, stacheColor: '#eeeeee' }); pose(hoda, V(SX + 0.6, 0, 0.3), Math.PI + 0.3, up, 'wide', 'o', {}); }
  if (S === 'morning' && t > vx(13, 3)[0] - 0.5) { caseB.visible = true; caseB.position.set(SX + 0.25, 0.33, -6.15); caseB.rotation.set(0, 0.15, 0); }
  if (S === 'end') { caseB.visible = true; caseB.position.set(SX + 0.25, 0.33, -6.15); caseB.rotation.set(0, 0.15, 0); pose(dad, V(SX - 0.75, 0.18, -5.75), 0.35, { aLx: 0.5, aLz: 0.6, eL: 0.6, aRx: 1.2, eR: 0.5, aRz: 0.4 }, 'sparkle', 'smile', { stache: true }, 'dad'); }
}
function shotAt(t) {
  const S = sceneAt(t);
  if (S === 'intro') {
    if (t < vx(1, 3)[0]) { const k = easeInOut(seg(t, 0, vx(1, 3)[0])); cam(V(SX + 1.5 + 2 * (1 - k), 1.6 + 11.5 * k, 4.5 - 0.5 * k), V(WX, 1.5 + 12.2 * k, -7), 55); return; }
    if (t < vx(1, 8)[0]) { cam(V(SX + 7, 2.0, 4.6), V(WX, 11.5, -7), 50); return; }                                     // timelapse: the building, day and night
    if (t < vx(1, 9)[0]) { cam(V(SX - 1.6, 1.6, -1.4), V(SX + 1.0, 1.3, -6.6), 54); return; }                              // «محدش شاف حد بيدخلها»: the door, Sayed asleep
    if (t < vx(1, 12)[0] - 0.3) { const k = seg(t, vx(1, 9)[0], vx(1, 12)[0]); cam(V(WX + 0.3, WY - 0.6 + 0.2 * k, WZ + 4.2 - 1.0 * k), V(WX - 0.1, WY, WZ), 42); return; } // the blCurtain
    const k = easeInOut(seg(t, vx(1, 12)[0] - 0.3, LN(1).t1)); cam(V(SX - 4.5 + 1.4, 10.1 + 0.3 * k, 6.45 - 4.6 + 0.8 * k), V(SX - 4.5, 10.5, 6.45), 52 - 6 * k); return; }   // Ibrahim on his balcony
  if (S === 'pop') { cam(V(SX - 3.3, 10.2, 3.45), V(SX - 4.5, 10.6, 6.45), 44); return; }
  if (S === 'out') { const p = dad.root.position; cam(V(p.x + 2.4, 1.9, p.z - 2.6), p.clone().add(V(0, 1.2, 0)), 52); return; }
  if (S === 'th1') { cam(V(SX - 9.4, 1.8, -2.6), V(SX - 6.85, 1.2, 1.7), 50); return; }
  if (S === 'th2') { cam(V(SX + 4.4, 1.8, -4.9), V(SX + 2.45, 1.2, -0.3), 50); return; }
  if (S === 'th3') { faceCam(mom, 3.4, 0.6, 0.2, 50, 0.1); return; }
  if (S === 'th4') { faceCam(son, 3.2, -0.6, 0.2, 50, 0.1); return; }
  if (S === 'meter') { if (t < vx(8, 2)[0] - 0.2) { cam(V(SX, 6, 6.3), V(SX, 2.5, -3), 58); return; } const k = seg(t, vx(8, 2)[0], LN(8).t1); cam(V(SX - 0.55, 1.7, -5.3 + 0.2 * (1 - k)), V(SX - 1.55, 1.52, -6.9), 46 - 10 * k); return; }
  if (S === 'shock') { cam(V(SX + 2.3, 1.45, -2.4), V(SX + 1.2, 1.25, -6.0), 54); return; }
  if (S === 'flash') { const k = seg(t, LN(10).t0, LN(10).t1);
    if (k < 0.3) { cam(V(SX + 5, 2.0, 1.5), V(SX + 0.4, 1.2, -6), 52); return; }
    if (t < vx(10, 5)[0] - 0.2) { cam(V(SX + 1.4, 1.55, -2.5), V(SX + 1.1, 1.2, -5.7), 52); return; }
    const k2 = easeInOut(seg(t, vx(10, 5)[0] + 0.6, LN(10).t1)); cam(V(SX + 0.6, 1.5 + 0.6 * k2, -3.2), VL(fouad.root.position.clone().add(V(0, 1.5, 0)), V(WX, WY, WZ), k2), 52); return; }
  if (S === 'sayed') { faceCam(sayed, 1.9, 0.35, 0.05, 54, 0.25); return; }
  if (S === 'night2') {
    if (t < vx(12, 4)[0] - 0.2) { cam(V(SX + 2.4, 0.9, 1.6), V(WX, 9.0, -7), 60); return; }                         // behind Sayed, looking up at the lit window
    if (t < vx(12, 6)[0] - 0.4) { cam(V(SX + 10, 3.0, 4.2), V(SX, 6.5, -4), 55); return; }                            // the street, everyone at home
    const k = seg(t, vx(12, 6)[0] - 0.4, LN(13).t0); cam(V(WX + 0.4, WY - 0.5, WZ + 5.0 - 1.4 * k), V(WX, WY, WZ), 40); return; }  // the window... goes dark
  if (S === 'stop') { cam(V(SX - 0.2, 0.9, -5.7), V(SX - 0.2, 2.6, 1.0), 64); return; }
  if (S === 'morning') { if (t < vx(13, 3)[0] - 0.5) { cam(V(SX + 7, 2.0, 4.6), V(WX, 9.5, -7), 50); return; } const k = easeInOut(seg(t, vx(13, 3)[0] - 0.5, LN(13).t1 + 0.4)); cam(V(SX + 0.4 + 0.6 * (1 - k), 1.2 + 0.6 * (1 - k), -2.0 - 2.4 * k), V(SX + 0.25, 0.45, -6.15), 50); return; }
  faceCam(dad, 2.2, -0.45, 0.1, 54, -0.12);
}
// ---------- 2D: theory cards, the four suspects, bills flipping, the signature ----------
function drawTheory(g, t) { const map = { th1: ['النظرية ١', 'عفاريت 👻'], th2: ['النظرية ٢', 'جاسوس 🕵️'], th3: ['النظرية ٣', 'مستنية جوزها 💔'], th4: ['النظرية ٤', 'بيلعب أونلاين 🎮'] }; const S = sceneAt(t); if (!map[S]) return;
  const a0 = { th1: LN(4).t0, th2: LN(5).t0, th3: LN(6).t0, th4: LN(7).t0 }[S] - 0.2; const k = easeBack(seg(t, a0, a0 + 0.35)); g.save(); g.translate(W / 2, 150); g.scale(k, k); g.rotate(-0.04);
  g.fillStyle = '#f4ecd8'; g.fillRect(-170, -50, 340, 100); g.strokeStyle = '#2a1a0a'; g.lineWidth = 3; g.strokeRect(-170, -50, 340, 100); g.fillStyle = '#d8231b'; g.fillRect(-170, -50, 340, 8);
  arText(g, map[S][0], 0, -44, 24, '#7a5a3a', 'center'); arText(g, map[S][1], 0, -10, 34, '#111', 'center'); g.restore(); }
function drawSuspects(g, t) { if (sceneAt(t) !== 'meter' || t > vx(8, 2)[0] - 0.2) return; const a = LN(8).t0; const who = ['samir', 'hoda', 'mom', 'son'], lab = ['عفاريت', 'جاسوس', 'مستنية', 'أونلاين'];
  g.save(); g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 150, W, 230); arText(g, '٤ نظريات... ولا شاهد واحد', W / 2, 156, 30, '#ffe8b0', 'center', 'ReemKufi');
  who.forEach((w, i) => { const k = easeBack(seg(t, a + i * 0.18, a + i * 0.18 + 0.3)); if (k <= 0) return; const x = 28 + i * 124; g.save(); g.translate(x + 50, 260); g.scale(k, k); portrait(g, -45, -45, w, t, 90); arText(g, lab[i], 0, 50, 20, '#fff', 'center'); g.restore();
    if (t > vx(8, 1)[0] + i * 0.25) { g.save(); g.translate(x + 50, 255); g.rotate(-0.3); g.strokeStyle = '#ff3a2a'; g.lineWidth = 5; g.beginPath(); g.moveTo(-40, -40); g.lineTo(40, 40); g.moveTo(40, -40); g.lineTo(-40, 40); g.stroke(); g.restore(); } }); g.restore(); }
function drawBills(g, t) { if (sceneAt(t) !== 'meter') return; const a = vx(8, 4)[0] - 0.2, b = vx(8, 8)[0] - 0.3; if (t < a) return;
  const k = seg(t, a, b); const m = Math.min(239, Math.floor(easeIn(k) * 240)); const yr = 2006 + Math.floor(m / 12), mo = (m % 12) + 1; const sig = t > b;
  g.save(); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, 0, W, H); const zoom = sig ? 1 + 0.35 * easeInOut(seg(t, b, b + 1.2)) : 1; g.translate(W / 2, 470); g.scale(zoom, zoom); g.translate(0, sig ? -60 * easeInOut(seg(t, b, b + 1.2)) : 0);
  for (let i = 3; i >= 0; i--) { g.save(); g.rotate((i - 1.5) * 0.05 + (sig ? 0 : Math.sin(m * 1.7) * 0.03)); g.fillStyle = i ? '#e8e2d0' : '#fbf8ee'; g.fillRect(-190 + i * 4, -230 + i * 4, 380, 400); g.restore(); }
  g.fillStyle = '#1a4a8a'; g.fillRect(-190, -230, 380, 48); arText(g, 'فاتورة كهرباء', 0, -228, 30, '#fff', 'center', 'ReemKufi');
  arText(g, 'الشقة: الدور الرابع', 170, -168, 24, '#222'); pxText(g, `${String(mo).padStart(2, '0')}/${yr}`, -170, -160, 18, '#222', 'left', false);
  arText(g, 'الحالة:', 170, -118, 26, '#222'); g.save(); g.translate(-60, -96); g.rotate(-0.15); g.strokeStyle = '#1a8a3a'; g.lineWidth = 4; g.strokeRect(-80, -26, 160, 52); arText(g, 'مدفوعة ✓', 0, -28, 32, '#1a8a3a', 'center'); g.restore();
  for (let i = 0; i < 4; i++) { g.fillStyle = '#c8c2b0'; g.fillRect(-170, -40 + i * 26, 340 - i * 40, 8); }
  arText(g, 'التوقيع:', 170, 90, 26, '#222'); g.save(); g.translate(-30, 112); g.rotate(-0.08); arText(g, 'سيد', 0, -30, 44, '#1a2a8a', 'center', 'ReemKufi'); g.restore();
  if (sig) { const kc = seg(t, b + 0.3, b + 0.9); g.strokeStyle = '#e8231b'; g.lineWidth = 5; g.beginPath(); g.ellipse(-30, 108, 80, 42, -0.1, -Math.PI / 2, -Math.PI / 2 + kc * Math.PI * 2); g.stroke(); }
  g.restore(); if (!sig) { pxText(g, String(yr), W / 2, 150, 46, '#ffd400', 'center'); arText(g, 'كل شهر... متدفعة', W / 2, 205, 28, '#fff', 'center'); } else arText(g, 'عشرين سنة... نفس التوقيع', W / 2, H - 290, 32, '#ffe8b0', 'center'); }

// narration subtitles: one phrase at a time, following the voice
drawSub = function (g, t) {
  const l = LINES.find(l => l.s === 'anno' && t >= l.t0 - 0.05 && t < l.t1 + 0.3); if (!l || !l.ar) return;
  const ph = l.ar.split(/(?<=\.\.\.|[.؟?!:])\s+/).filter(x => x.trim()); const tot = l.vox.reduce((a, [p, q]) => a + q - p, 0); let done = 0; for (const [p, q] of l.vox) done += Math.max(0, Math.min(t, q) - p);
  const lens = ph.map(x => x.length), all = lens.reduce((a, b) => a + b, 0); let c = 0, idx = 0; const f = done / tot * all; for (let i = 0; i < ph.length; i++) { c += lens[i]; idx = i; if (f < c - 0.5) break; }
  const s = ph[idx]; const a = Math.min(1, (t - l.t0 + 0.05) / 0.2, (l.t1 + 0.3 - t) / 0.25); g.save(); g.globalAlpha = a; const rows = wrapAr(g, s, 30, W - 80); const hh = 22 + rows.length * 42;
  g.fillStyle = 'rgba(0,0,0,0.62)'; g.fillRect(24, H - 110 - hh, W - 48, hh); rows.forEach((r, i) => arText(g, r, W / 2, H - 110 - hh + 6 + i * 42, 30, '#fff', 'center')); g.restore();
};
const _portrait = portrait;
portrait = function (g, x, y, who, t, S = 64) { if (who !== 'hoda') return _portrait(g, x, y, who, t, S); const u = S / 64; g.save(); g.translate(x, y); g.scale(u, u);
  g.fillStyle = '#123'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(0, 0, 64, 64); g.beginPath(); g.rect(2, 2, 60, 60); g.clip();
  g.fillStyle = '#ffd400'; g.fillRect(8, 52, 48, 12); g.fillStyle = '#111'; g.fillRect(8, 57, 48, 2); g.fillStyle = '#a87048'; g.beginPath(); g.arc(32, 32, 20, 0, 7); g.fill();
  g.fillStyle = '#120c08'; g.fillRect(12, 10, 40, 9); for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(13 + i * 7, 12); g.lineTo(16 + i * 7, 3); g.lineTo(19 + i * 7, 12); g.fill(); }
  const fc = document.createElement('canvas'); fc.width = 32; fc.height = 32; const fg = fc.getContext('2d'); const e = envAt(t); const mouth = speakerAt(t) === 'hoda' ? (e < 0.1 ? 'closed' : e < 0.4 ? 'talk1' : 'talk2') : 'closed'; drawFace(fg, 32, 'smug', mouth, {}); g.imageSmoothingEnabled = false; g.drawImage(fc, 14, 20, 36, 36); g.restore(); };
window.renderFrame = function (t) {
  const pop = t >= POP[0] && t < POP[1]; const ts = pop ? POP[0] : t; const S = sceneAt(t);
  stateAt(ts); shotAt(ts); aimShadow();
  if (pop) { renderer.render(scene, camera); placeInFront(dad, t, POP[0], POP[1], 0.0, 2.4); applyPose(dad, talkPose({ ...POSE0, aRx: 1.2, eR: 0.4, aRz: 0.5, aLz: 1.0 + Math.sin(t * 5) * 0.2, eL: 0.6 }, t, 'dad', 0.35)); setFace(dad, 'angry', talkMouth(t, 'dad', 'grin') || 'grin', { stache: true }); renderOverlay([dad]); }
  else renderer.render(scene, camera);
  ctx.clearRect(0, 0, W, H);
  if (S === 'flash') { ctx.filter = 'sepia(0.85) contrast(1.08) brightness(1.02)'; ctx.drawImage(glCanvas, 0, 0); ctx.filter = 'none'; ctx.fillStyle = 'rgba(0,0,0,0.06)'; for (let i = 0; i < 6; i++) ctx.fillRect((hash(Math.floor(t * 15) + i) * W) | 0, 0, 1, H); }
  else ctx.drawImage(glCanvas, 0, 0);
  h.clearRect(0, 0, W, H);
  if (pop) drawPause(h);
  drawTheory(h, t); drawSuspects(h, t); drawBills(h, t);
  const cur = LINES.find(l => t >= l.t0 - 0.05 && t < l.t1 + 0.3); if (cur && cur.s !== 'anno') drawDialogueV(h, t); else drawSub(h, t);
  drawTitleCard(h, t, vx(1, 3)[0] + 0.4, 'الشقة اللي نورها مبيطفيش', 'حصلت إزاي؟ • لغز من الشارع المصري');
  if (sceneAt(t) === 'intro' && inT(t, vx(1, 3)[0], vx(1, 8)[0])) { const k = seg(t, vx(1, 3)[0], vx(1, 7)[1]); h.save(); h.fillStyle = 'rgba(0,0,0,0.5)'; h.fillRect(W / 2 - 110, 120, 220, 64); pxText(h, String(2006 + Math.floor(k * 20)), W / 2, 136, 30, '#ffd27a', 'center'); h.restore(); }
  drawTags(h, t, [[LN(3).t0 - 0.2, 'التحقيق', 'THE INVESTIGATION'], [LN(10).t0 - 0.2, '٢٠٠٦', 'FLASHBACK'], [T_MORN, 'تاني يوم الصبح', 'NEXT MORNING']]);
  drawCTAbox(h, t, LN(14).t0, 'عندكم شقة زي دي؟ 👇', 'اكتبولي في الكومنتات');
  ctx.drawImage(hud, 0, 0); vignette(ctx, S === 'flash' ? 0.6 : 0.35);
  if (t < 0.6) { ctx.fillStyle = `rgba(0,0,0,${1 - t / 0.6})`; ctx.fillRect(0, 0, W, H); }
  if (t > DUR - 0.8) { ctx.fillStyle = `rgba(0,0,0,${clamp((t - DUR + 0.8) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return true;
};
window.frameData = () => out.toDataURL('image/png');
window.DUR = DUR;
document.fonts.load('10px PS2P').then(() => document.fonts.load('20px Lalezar', 'ع')).then(() => document.fonts.load('700 20px ReemKufi', 'ع')).then(() => { enableShadows(); window.READY = true; });
