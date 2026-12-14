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
