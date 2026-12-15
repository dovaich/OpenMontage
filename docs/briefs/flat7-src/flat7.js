// =====================================================================
// جوابات شقة ٧ — horror mystery told like a true story (Schedar narrates). vertical 9:16
// hook (no voice) | L01 narr street+mailbox | L02 sayed | L03 narr box | L04 son | L05 samir (lift 2008, sepia) | L06 narr letters
// L07 mom | L08 sayed (1996 sepia) | L09 narr roof + bricks + room | L10 dad paper | L11 narr next month | L12 dad «إلى إبراهيم»
// L13/L14 narr 3 AM knocks | L15 dad «شكرًا» | L16 narr wall sealed again | L17 mom | L18 sayed bricks | L19/L20 narr «إلى اللي بيتفرج» | end + loop
// =====================================================================
NAMES.narr = ['الراوي', 'NARRATOR', '#5a5a66'];
cane.visible = false;
const LN = (i) => LINES[i - 1];
const vx = (i, j) => LN(i).vox[j - 1];
const AX = 6000, RX = 8000, FX = 10000, LX = 12000;
// knocks (same times are rebuilt in sfx.py)
const K_HOOK = [0.5, 1.05, 1.6], T_LOOP = DUR - 3.0, K_LOOP = K_HOOK.map(k => T_LOOP + k), K_DOOR = [0.45, 1.0, 1.55].map(k => LN(13).t1 + k);
const T_HITS = [0, 1, 2, 3, 4, 5].map(i => vx(9, 3)[0] + 0.25 + i * 0.68);
const T_FALL = vx(5, 2)[0] + 0.2;
const sceneAt = (t) => t < LN(1).t0 - 0.15 ? 'hook' : t < vx(1, 6)[0] - 0.3 ? 'street' : t < LN(2).t0 - 0.3 ? 'mail1' : t < LN(3).t0 - 0.3 ? 'sayed1'
  : t < vx(3, 6)[0] - 0.2 ? 'box' : t < LN(4).t0 - 0.2 ? 'boxopen' : t < LN(5).t0 - 0.2 ? 'read' : t < vx(5, 3)[0] - 0.25 ? 'lift' : t < LN(6).t0 - 0.3 ? 'samirNow'
  : t < LN(7).t0 - 0.2 ? 'letters' : t < LN(8).t0 - 0.2 ? 'mom1' : t < vx(8, 2)[0] - 0.2 ? 'sayed2' : t < vx(8, 7)[0] - 0.3 ? 'f96room' : t < vx(8, 9)[0] - 0.3 ? 'f96gone'
  : t < vx(8, 10)[0] - 0.3 ? 'f96brick' : t < LN(9).t0 - 0.4 ? 'f96mail' : t < vx(9, 3)[0] - 0.2 ? 'roofwalk' : t < vx(9, 6)[0] - 0.5 ? 'smash' : t < vx(9, 15)[0] - 0.2 ? 'inside'
  : t < LN(10).t0 - 0.3 ? 'nowin' : t < LN(11).t0 - 0.3 ? 'paper' : t < LN(12).t0 - 0.3 ? 'mail2' : t < LN(13).t0 - 0.3 ? 'toIb' : t < vx(14, 3)[0] - 0.3 ? 'door'
  : t < vx(14, 4)[0] - 0.2 ? 'dopen' : t < vx(14, 5)[0] - 0.2 ? 'empty' : t < LN(15).t0 - 0.3 ? 'under' : t < LN(16).t0 - 0.3 ? 'thanks' : t < vx(16, 3)[0] - 0.2 ? 'morning'
  : t < vx(16, 7)[0] - 0.2 ? 'wet' : t < LN(17).t0 - 0.2 ? 'faces' : t < LN(18).t0 - 0.3 ? 'mom2' : t < LN(19).t0 - 0.3 ? 'bricks' : t < vx(19, 8)[0] - 0.1 ? 'mail3'
  : t < LN(20).t1 + 0.4 ? 'viewer' : t < T_LOOP ? 'endq' : 'loop';
const SEPIA = new Set(['lift', 'f96room', 'f96gone', 'f96brick', 'f96mail']);
const STAIR = new Set(['mail1', 'sayed1', 'box', 'boxopen', 'read', 'samirNow', 'letters', 'mom1', 'sayed2', 'f96mail', 'mail2', 'toIb', 'bricks', 'mail3']);
const ROOF = new Set(['f96room', 'f96gone', 'f96brick', 'roofwalk', 'smash', 'inside', 'nowin', 'paper', 'morning', 'wet', 'faces', 'mom2']);
const DOORS = new Set(['door', 'dopen', 'empty', 'under', 'thanks']);
// ---------- helpers ----------
function pose(c, p, rotY, ps, eyes, mouth, opts, who) { c.root.visible = true; c.root.position.copy(p); c.root.rotation.set(0, rotY, 0); applyPose(c, who ? talkPose({ ...POSE0, ...ps }, LAST_T, who, 0.35) : { ...POSE0, ...ps }); setFace(c, eyes, (who && talkMouth(LAST_T, who)) || mouth, opts || {}); }
const faceTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const walk = (t, a = 0.55, f = 6.5) => { const s = Math.sin(t * f); return { lL: Math.max(0, s) * a, lR: Math.max(0, -s) * a, aLx: -s * 0.35, aRx: s * 0.35 }; };
const SIT = { y: -0.38, lL: 1.45, lR: 1.45 };
let LAST_T = 0;
const handW = (c, r = 1) => c.arms[r].hand.getWorldPosition(V());
const knockK = (t, ks) => { let k = 0; for (const a of ks) if (t >= a && t < a + 0.35) k = Math.max(k, Math.exp(-(t - a) * 14)); return k; };
// ---------- cast extras ----------
const sayed = makeChar({
  seed: 41, skin: 0x8a5a3a, hipY: 0.84, legX: 0.12, legColor: 0x6b5a48, shoe: 0x3a2a1a, hand: 0x8a5a3a,
  torsoGeo: cyl(0.28, 0.34, 0.66, 7), torsoTex: null, torsoColor: 0x6b5a48, torsoY: 0.33,
  skirt: cyl(0.34, 0.44, 0.75, 7), sleeve: true, sleeveColor: 0x6b5a48, shoulderX: 0.34, shoulderY: 0.6, neckY: 0.66, headR: 0.28,
  build(head, torso, reg) { const tw = reg(M(0xf4f2ea)); const turban = mesh(new THREE.TorusGeometry(0.24, 0.09, 5, 10), tw, 0, 0.2, -0.02, head); turban.rotation.x = Math.PI / 2; mesh(new THREE.SphereGeometry(0.2, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), tw, 0, 0.22, -0.02, head); mesh(box(0.62, 0.1, 0.05), reg(M(0xd8d0b8)), 0, 0.45, 0.24, torso); return {}; }
}, scene);
const man96 = makePerson(scene, { seed: 3, coat: 0x3a3a3a, legs: 0x2a2a2a, skin: 0xb98058, buttons: false });
const owner96 = makePerson(scene, { seed: 5, coat: 0x6a5a40, legs: 0x4a4030, skin: 0xc8946a, hat: (hd, t2, reg) => { mesh(cyl(0.17, 0.2, 0.2, 8), reg(M(0x8a1a1a)), 0, 0.3, 0, hd); } });
const CAST = () => [dad, mom, son, samir, sayed, man96, owner96];
// ---------- textures ----------
function envTexture(text) { return canvasTex(128, 80, (g) => { g.fillStyle = '#d9cba8'; g.fillRect(0, 0, 128, 80); g.strokeStyle = '#a89878'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 38); g.lineTo(128, 0); g.stroke(); g.fillStyle = 'rgba(90,60,20,0.18)'; g.fillRect(90, 50, 20, 14); g.fillStyle = '#1a1a3a'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText(text, 64, 64); }); }
const envT7 = envTexture('إلى ساكن شقة ٧'), envTIb = envTexture('إلى إبراهيم... شقة ٧'), envTV = envTexture('إلى اللي بيتفرج');
function makeEnv(tex, s = 1) { const g = new THREE.Group(); scene.add(g); mesh(box(0.22 * s, 0.005, 0.14 * s), M(0xd9cba8), 0, 0, 0, g); const f = mesh(new THREE.PlaneGeometry(0.22 * s, 0.14 * s), M(0xffffff, { map: tex }), 0, 0.004, 0, g); f.rotation.x = -Math.PI / 2; return g; }
const concT = canvasTex(32, 32, (g) => { g.fillStyle = '#7a766e'; g.fillRect(0, 0, 32, 32); for (let i = 0; i < 70; i++) { g.fillStyle = hash(i) > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'; g.fillRect((i * 13) % 32, (i * 7) % 32, 2, 2); } g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(0, 31, 32, 1); g.fillRect(31, 0, 1, 32); }, [8, 8]);
const plasterT = canvasTex(32, 32, (g) => { g.fillStyle = '#8c8270'; g.fillRect(0, 0, 32, 32); for (let i = 0; i < 50; i++) { g.fillStyle = hash(i * 3) > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(40,30,10,0.12)'; g.fillRect((i * 11) % 32, (i * 5) % 32, 3, 2); } g.fillStyle = 'rgba(40,30,10,0.18)'; g.fillRect(4, 18, 1, 9); g.fillRect(5, 26, 6, 1); }, [3, 2]);
const terrT = canvasTex(32, 32, (g) => { g.fillStyle = '#8a8478'; g.fillRect(0, 0, 32, 32); for (let i = 0; i < 90; i++) { g.fillStyle = ['#6a645a', '#a8a294', '#5a4a3a', '#9a8a70'][i % 4]; g.fillRect((i * 13) % 32, (i * 29) % 32, 1, 1); } g.fillStyle = '#5a564e'; g.fillRect(0, 0, 32, 1); g.fillRect(0, 0, 1, 32); }, [6, 6]);
// =====================================================================
// SET A: the stairwell / entrance hall of the building across the street (x = AX)
// =====================================================================
const stair = new THREE.Group(); scene.add(stair);
mesh(box(6.4, 0.1, 5.2), M(0xffffff, { map: terrT }), AX, -0.05, 0.2, stair);
mesh(box(6.4, 3.6, 0.2), M(0xffffff, { map: plasterT }), AX, 1.8, -2.3, stair);
for (const s of [-1, 1]) mesh(box(0.2, 3.6, 5.2), M(0xffffff, { map: plasterT }), AX + s * 3.1, 1.8, 0.2, stair);
mesh(box(6.4, 0.1, 5.2), M(0x4a463e), AX, 3.6, 0.2, stair);
mesh(box(6.2, 0.9, 0.03), M(0x3a4a3a), AX, 0.45, -2.19, stair); // old dado paint
// stairs going up along the right wall, open underneath
const ST_X0 = AX + 1.35, ST_W = 1.5;
for (let k = 0; k < 12; k++) { const z = 1.6 - k * 0.3, y = (k + 1) * 0.2; mesh(box(ST_W, 0.06, 0.32), M(0x9a9488), ST_X0 + ST_W / 2, y, z - 0.15, stair); mesh(box(ST_W, 0.2, 0.04), M(0x7a746a), ST_X0 + ST_W / 2, y - 0.1, z, stair); }
{ const len = Math.hypot(3.6, 2.4); const sl = mesh(box(ST_W, 0.08, len), M(0x5a564e), ST_X0 + ST_W / 2, 1.15, -0.2, stair); sl.rotation.x = Math.atan2(2.4, 3.6); }
for (let k = 0; k < 12; k += 2) mesh(box(0.03, 0.9, 0.03), P(0x2a2a2e), ST_X0 + 0.02, (k + 1) * 0.2 + 0.45, 1.6 - k * 0.3 - 0.15, stair);
{ const r = mesh(box(0.05, 0.05, 4.3), P(0x5a3a22), ST_X0 + 0.02, 1.55, -0.1, stair); r.rotation.x = Math.atan2(2.4, 3.6); }
// lift doors (old grille) on the left wall
mesh(box(0.06, 2.3, 1.2), P(0x2a2a2a), AX - 2.98, 1.15, -0.6, stair); for (let i = 0; i < 9; i++) mesh(box(0.08, 2.2, 0.025), P(0x6a6a6a), AX - 2.95, 1.15, -1.15 + i * 0.137, stair);
// the mailbox on the back wall
const MB = V(AX - 0.6, 1.35, -2.1);
{ const g = new THREE.Group(); g.position.copy(MB); stair.add(g); mesh(box(0.56, 0.66, 0.2), P(0x5a3a1e, { shininess: 30 }), 0, 0, 0.0, g); mesh(box(0.4, 0.03, 0.02), P(0x111111), 0, 0.22, 0.105, g);
  const lab = canvasTex(64, 16, (c) => { c.fillStyle = '#c8b070'; c.fillRect(0, 0, 64, 16); c.fillStyle = '#2a1a0a'; c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; c.direction = 'rtl'; c.fillText('البريد', 32, 12); });
  mesh(new THREE.PlaneGeometry(0.26, 0.065), M(0xffffff, { map: lab }), 0, 0.05, 0.102, g); mesh(box(0.05, 0.05, 0.03), P(0xc8a040, { shininess: 120 }), 0.18, -0.18, 0.11, g); }
const mailEnv = makeEnv(envT7, 1.0); // pokes out of the slot
const mailEnvIb = makeEnv(envTIb, 1.0), mailEnvV = makeEnv(envTV, 1.0);
function slotEnv(e, k) { e.visible = k > 0; e.position.set(MB.x, MB.y + 0.22 + 0.01, MB.z + 0.105 + 0.03 * k); e.rotation.set(Math.PI / 2 - 0.25, 0, 0); e.position.y -= 0.07 * (1 - k); }
// bulb on a cable
const BULB = V(AX - 0.2, 2.75, -0.4);
mesh(cyl(0.006, 0.006, 0.85, 4), P(0x111111), BULB.x, 3.18, BULB.z, stair); const bulbM = new THREE.MeshBasicMaterial({ color: 0xffe0a0 }); mesh(new THREE.SphereGeometry(0.07, 8, 6), bulbM, BULB.x, BULB.y, BULB.z, stair);
const bulbGlow = glow(stair, 0xffc870, 0.8, BULB.x, BULB.y, BULB.z);
const bulbL = new THREE.PointLight(0xffc880, 0, 9, 1.2); bulbL.position.copy(BULB); scene.add(bulbL);
const doorwayL = new THREE.PointLight(0x6a80c0, 0, 7, 1.2); doorwayL.position.set(AX - 0.5, 1.6, 2.4); scene.add(doorwayL);
// Sayed's chair + little table with a tea glass
const S_SAY = V(AX - 1.35, 0, -1.45);
{ const c = new THREE.Group(); c.position.copy(S_SAY); stair.add(c); mesh(box(0.48, 0.05, 0.45), P(0x6a4a2a), 0, 0.46, 0, c); for (const [x, z] of [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]]) mesh(box(0.04, 0.46, 0.04), P(0x4a3018), x, 0.23, z, c); mesh(box(0.48, 0.5, 0.04), P(0x6a4a2a), 0, 0.72, -0.21, c); c.rotation.y = 0.35;
  mesh(box(0.32, 0.04, 0.32), P(0x5a3a1e), -0.55, 0.55, 0.1, c); mesh(box(0.04, 0.55, 0.04), P(0x3a2412), -0.55, 0.27, 0.1, c); mesh(cyl(0.035, 0.03, 0.08, 8), P(0xf0f0e8, { transparent: true, opacity: 0.7 }), -0.55, 0.61, 0.1, c); }
// the carton of letters under the stairs, and the old bricks stacked next to it
const CART = V(AX + 2.15, 0, -1.35), CART2 = V(AX + 0.75, 0, -1.0);
const carton = new THREE.Group(); carton.position.copy(CART); stair.add(carton); carton.rotation.y = -0.2;
const cartT = canvasTex(32, 32, (g) => { g.fillStyle = '#a8804a'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#8a6438'; g.fillRect(0, 14, 32, 3); g.fillStyle = '#3a2a1a'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText('جوابات', 16, 28); });
mesh(box(0.62, 0.46, 0.46), M(0xffffff, { map: cartT }), 0, 0.23, 0, carton);
const flaps = [0, 1].map(i => { const p = new THREE.Group(); p.position.set(i ? 0.31 : -0.31, 0.46, 0); carton.add(p); mesh(box(0.31, 0.015, 0.46), M(0xa8804a), i ? -0.155 : 0.155, 0, 0, p); return p; });
const stackEnv = []; for (let i = 0; i < 14; i++) { const e = mesh(box(0.22, 0.02, 0.14), M([0xd9cba8, 0xc8b890, 0xe0d4b4][i % 3]), (hash(i) - 0.5) * 0.3, 0.36 + (i % 7) * 0.012, (hash(i + 9) - 0.5) * 0.2, carton); e.rotation.y = (hash(i + 3) - 0.5) * 0.8; stackEnv.push(e); }
const brickOldM = P(0x8a4a30, { shininess: 10 }), brickOldM2 = P(0x7a4028, { shininess: 10 }), brickNewM = P(0xb85a38, { shininess: 30 });
const stack = new THREE.Group(); stair.add(stack); stack.position.set(AX + 1.45, 0, -1.75);
for (let l = 0; l < 6; l++) for (let i = 0; i < 4; i++) { const b = mesh(box(0.24, 0.11, 0.15), l % 2 ? brickOldM : brickOldM2, (i - 1.5) * 0.25 + (l % 2 ? 0.06 : 0), 0.06 + l * 0.115, 0, stack); b.rotation.y = (hash(l * 7 + i) - 0.5) * 0.06; }
// =====================================================================
// SET B: the roof and room «٧» (x = RX). front wall z = -1.5, room goes back to z = -4.5
// =====================================================================
const roof = new THREE.Group(); scene.add(roof);
mesh(box(18, 0.2, 18), M(0xffffff, { map: concT }), RX, -0.1, 0, roof);
for (const [x, z, w, d] of [[0, -9, 18, 0.25], [0, 9, 18, 0.25], [-9, 0, 0.25, 18], [9, 0, 0.25, 18]]) mesh(box(w, 1.0, d), M(0x8a867c), RX + x, 0.5, z, roof);
mesh(cyl(0.8, 0.8, 1.4, 10), P(0x2a2a2a), RX + 4.5, 1.6, -4, roof); for (const [x, z] of [[3.9, -4.6], [5.1, -4.6], [3.9, -3.4], [5.1, -3.4]]) mesh(box(0.08, 0.9, 0.08), P(0x3a3a3a), RX + x, 0.45, z, roof);
{ const d = mesh(new THREE.SphereGeometry(0.55, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.35), P(0xd8d8d8), RX - 4.5, 1.2, 2.5, roof); d.rotation.x = 1.0; mesh(cyl(0.04, 0.04, 1.0, 5), P(0x555555), RX - 4.5, 0.5, 2.5, roof); }
for (let i = 0; i < 6; i++) mesh(cyl(0.012, 0.012, 9, 3), P(0x111111), RX - 6 + i * 0.4, 2.5 + i * 0.2, -2 + i, roof).rotation.z = Math.PI / 2;
// distant city: dark blocks with a few lit windows (static)
const cityWin = canvasTex(32, 64, (g) => { g.fillStyle = '#1a1c24'; g.fillRect(0, 0, 32, 64); for (let y = 2; y < 64; y += 6) for (let x = 2; x < 32; x += 6) { const k = hash(x * 13 + y * 7); g.fillStyle = k > 0.86 ? '#d8b060' : k > 0.8 ? '#6a7ab0' : '#121318'; g.fillRect(x, y, 3, 3); } });
for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + 0.2, r = 24 + hash(i) * 10, hh = 10 + hash(i + 5) * 18; const b = mesh(box(7, hh, 7), M(0xffffff, { map: cityWin }), RX + Math.cos(a) * r, hh / 2 - 12, Math.sin(a) * r, roof); b.rotation.y = -a; }
const moonS = glow(roof, 0xdfe8ff, 5, RX - 30, 26, -40); mesh(new THREE.SphereGeometry(1.4, 10, 8), new THREE.MeshBasicMaterial({ color: 0xe8eef8 }), RX - 30, 26, -40, roof);
// the room
const room7 = new THREE.Group(); roof.add(room7); room7.position.set(RX, 0, 0);
const extM = M(0x9a9284), intM = M(0xffffff, { map: plasterT });
mesh(box(3.2, 2.8, 0.2), intM, 0, 1.4, -4.6, room7); for (const s of [-1, 1]) mesh(box(0.2, 2.8, 3.2), intM, s * 1.6, 1.4, -3.0, room7);
mesh(box(3.4, 0.2, 3.4), extM, 0, 2.9, -3.0, room7); mesh(box(3.2, 0.04, 3.0), M(0x5a5248), 0, 0.02, -3.0, room7);
for (const s of [-1, 1]) mesh(box(1.1, 2.8, 0.2), extM, s * 1.05, 1.4, -1.5, room7); mesh(box(1.0, 0.8, 0.2), extM, 0, 2.4, -1.5, room7);
const signT = canvasTex(32, 32, (g) => { g.fillStyle = '#2a3a5a'; g.fillRect(0, 0, 32, 32); g.strokeStyle = '#d8d0b8'; g.lineWidth = 2; g.strokeRect(2, 2, 28, 28); g.fillStyle = '#f0e8d0'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText('٧', 16, 25); });
mesh(new THREE.PlaneGeometry(0.32, 0.32), M(0xffffff, { map: signT }), 0, 2.38, -1.39, room7);
// wooden door (1996 only), hinge at x = -0.5
const door96 = new THREE.Group(); door96.position.set(-0.5, 0, -1.5); room7.add(door96); mesh(box(1.0, 2.0, 0.06), P(0x6a4a2a), 0.5, 1.0, 0, door96); mesh(box(0.05, 0.12, 0.05), P(0xc8a040, { shininess: 120 }), 0.88, 1.0, 0.05, door96);
// furniture: desk, chair, pen, ink, paper, oil lamp
const DESK = V(RX, 0, -4.05);
{ const g = new THREE.Group(); g.position.copy(DESK); roof.add(g); mesh(box(1.2, 0.05, 0.6), P(0x5a3a1e), 0, 0.75, 0, g); for (const [x, z] of [[-0.55, -0.25], [0.55, -0.25], [-0.55, 0.25], [0.55, 0.25]]) mesh(box(0.05, 0.75, 0.05), P(0x3a2412), x, 0.375, z, g);
  mesh(cyl(0.05, 0.06, 0.08, 8), P(0x101018, { shininess: 140 }), 0.4, 0.815, -0.1, g); }
const paperT = canvasTex(64, 80, (g) => { g.fillStyle = '#e8dcb8'; g.fillRect(0, 0, 64, 80); g.strokeStyle = '#1a1a3a'; g.lineWidth = 1.2; for (let i = 0; i < 9; i++) { g.beginPath(); let x = 56; g.moveTo(x, 10 + i * 7); while (x > 8 + (i === 8 ? 26 : 0)) { x -= 3 + hash(i * 31 + x) * 4; g.lineTo(x, 10 + i * 7 + (hash(x * 7 + i) - 0.5) * 2.5); } g.stroke(); } });
const paper7 = mesh(new THREE.PlaneGeometry(0.3, 0.38), M(0xffffff, { map: paperT }), RX - 0.05, 0.779, -4.0, roof); paper7.rotation.x = -Math.PI / 2; paper7.rotation.z = 0.08;
const pen7 = mesh(cyl(0.008, 0.008, 0.16, 6), P(0x101010, { shininess: 120 }), RX + 0.18, 0.79, -3.95, roof); pen7.rotation.set(Math.PI / 2, 0, 0.6);
const inkGlint = glow(roof, 0xbfd8ff, 0.18, RX - 0.02, 0.8, -3.98);
const chair7 = new THREE.Group(); chair7.position.set(RX + 0.75, 0, -3.55); chair7.rotation.y = 0.9; roof.add(chair7);
mesh(box(0.45, 0.05, 0.42), P(0x5a3a1e), 0, 0.46, 0, chair7); for (const [x, z] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) mesh(box(0.04, 0.46, 0.04), P(0x3a2412), x, 0.23, z, chair7); mesh(box(0.45, 0.55, 0.04), P(0x5a3a1e), 0, 0.75, 0.2, chair7);
const oilLamp = new THREE.Group(); oilLamp.position.set(RX - 0.45, 0.78, -4.15); roof.add(oilLamp); mesh(cyl(0.05, 0.07, 0.08, 8), P(0x8a6a2a, { shininess: 100 }), 0, 0.04, 0, oilLamp); mesh(cyl(0.035, 0.045, 0.14, 8), P(0xe8e0d0, { transparent: true, opacity: 0.5 }), 0, 0.15, 0, oilLamp);
const lampG = glow(oilLamp, 0xffb050, 0.6, 0, 0.15, 0); const lamp96L = new THREE.PointLight(0xffb060, 0, 6, 1.3); lamp96L.position.set(RX - 0.45, 1.1, -4.0); scene.add(lamp96L);
const roomFillL = new THREE.PointLight(0x8aa0d8, 0, 5, 1.2); roomFillL.position.set(RX, 2.2, -3.0); scene.add(roomFillL);
// bricks in the doorway: 16 rows, staggered
const BR = []; for (let r = 0; r < 16; r++) { const odd = r % 2; for (let c = 0; c < (odd ? 5 : 4); c++) { const x = odd ? -0.5 + c * 0.25 : -0.375 + c * 0.25, y = 0.0625 + r * 0.125; BR.push({ x, y, r }); } }
BR.forEach((b, i) => { b.m = mesh(box(0.235, 0.112, 0.15), hash(i * 3.1) > 0.5 ? brickOldM : brickOldM2, RX + b.x, b.y, -1.5, roof); b.n = mesh(box(0.235, 0.112, 0.15), brickNewM, RX + b.x, b.y, -1.48, roof); b.d = Math.hypot(b.x * 1.2, b.y - 1.15); });
{ const ord = [...BR].sort((a, b) => a.d - b.d); ord.forEach((b, i) => { b.hit = Math.min(5, Math.floor(i / BR.length * 6)); const k = hash(i * 7.7); b.rest = V(RX + b.x * 1.4 + (k - 0.5) * 0.9, 0.06 + (hash(i * 2.3) > 0.7 ? 0.11 : 0), -1.15 + hash(i * 5.1) * 0.8); b.rr = V((k - 0.5) * 0.4, k * 6, (hash(i) - 0.5) * 0.4); b.lag = hash(i * 9.3) * 0.25; }); }
BR.sort((a, b) => a.r - b.r || a.x - b.x); // build order bottom -> top
const mortarOld = mesh(box(1.0, 2.0, 0.1), M(0x9a9080), RX, 1.0, -1.53, roof), mortarNew = mesh(box(1.0, 2.0, 0.1), P(0x55575a, { shininess: 140, specular: 0xaaaaaa }), RX, 1.0, -1.51, roof);
const wetGlints = [0, 1, 2, 3].map(i => glow(roof, 0xe8f0ff, 0.16, RX - 0.3 + i * 0.2, 0.5 + i * 0.37, -1.4));
// hammer + flashlight props, the beam cone, the spot light
const hammer = new THREE.Group(); scene.add(hammer); mesh(cyl(0.022, 0.022, 0.42, 6), P(0x6a4a2a), 0, 0.12, 0, hammer); mesh(box(0.2, 0.07, 0.07), P(0x5a5e64, { shininess: 120 }), 0, 0.33, 0, hammer);
const torch = new THREE.Group(); scene.add(torch); mesh(cyl(0.035, 0.03, 0.22, 8), P(0x1a1a1a, { shininess: 80 }), 0, 0, 0, torch).rotation.x = Math.PI / 2; mesh(new THREE.CircleGeometry(0.03, 8), new THREE.MeshBasicMaterial({ color: 0xfff6d8 }), 0, 0, 0.112, torch);
const beamM = new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const beam = mesh(new THREE.ConeGeometry(0.55, 3.2, 14, 1, true), beamM, 0, 0, 0, scene);
const spot = new THREE.SpotLight(0xfff2d8, 0, 14, 0.42, 0.55, 1.0); scene.add(spot); scene.add(spot.target);
function aimBeam(from, to, len = 3.2) { const d = to.clone().sub(from).normalize(); beam.visible = true; beam.scale.set(1, len / 3.2, 1); beam.position.copy(from).add(d.clone().multiplyScalar(len / 2)); beam.quaternion.setFromUnitVectors(V(0, -1, 0), d); spot.position.copy(from); spot.target.position.copy(to); }
const letterProp = makeEnv(envT7, 1.25), openLetter = mesh(new THREE.PlaneGeometry(0.26, 0.34), M(0xffffff, { map: paperT, side: THREE.DoubleSide }), 0, 0, 0, scene);
function holdFlat(o, c, up = 0.02, tilt = -0.9) { const a = handW(c, 0), b = handW(c, 1); const m = a.clone().add(b).multiplyScalar(0.5); const ry = c.root.rotation.y; m.add(V(Math.sin(ry) * 0.12, up, Math.cos(ry) * 0.12)); o.visible = true; o.position.copy(m); o.rotation.set(0, ry, 0); o.rotateX(tilt); }
// =====================================================================
// SET C: Ibrahim's front door at 3 AM (x = FX). wall at z = 0, inside is +z, the landing is -z
// =====================================================================
const flatDoor = new THREE.Group(); scene.add(flatDoor);
const tileF = canvasTex(16, 16, (g) => { g.fillStyle = '#8a7a64'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#6a5a48'; g.fillRect(0, 0, 16, 1); g.fillRect(0, 0, 1, 16); g.fillStyle = '#9a8a70'; g.fillRect(5, 6, 4, 3); }, [6, 6]);
mesh(box(5, 0.1, 6), M(0xffffff, { map: tileF }), FX, -0.05, 0.5, flatDoor);
for (const s of [-1, 1]) mesh(box(2.0, 3.0, 0.2), M(0xffffff, { map: wallpaperTex }), FX + s * 1.5, 1.5, 0, flatDoor); mesh(box(1.0, 0.9, 0.2), M(0xffffff, { map: wallpaperTex }), FX, 2.55, 0, flatDoor);
mesh(box(0.2, 3.0, 3.2), M(0xffffff, { map: wallpaperTex }), FX - 2.4, 1.5, 1.6, flatDoor); mesh(box(0.2, 3.0, 3.2), M(0xffffff, { map: wallpaperTex }), FX + 2.4, 1.5, 1.6, flatDoor);
mesh(box(5, 3.0, 0.2), M(0xffffff, { map: plasterT }), FX, 1.5, -2.4, flatDoor); for (const s of [-1, 1]) mesh(box(0.2, 3.0, 2.4), M(0xffffff, { map: plasterT }), FX + s * 2.4, 1.5, -1.2, flatDoor);
for (let i = 0; i < 6; i++) mesh(box(0.03, 0.9, 0.03), P(0x2a2a2e), FX + 1.0 + i * 0.22, 0.45, -1.6, flatDoor); mesh(box(1.4, 0.05, 0.05), P(0x5a3a22), FX + 1.55, 0.92, -1.6, flatDoor);
const fdPiv = new THREE.Group(); fdPiv.position.set(FX - 0.5, 0, 0.0); flatDoor.add(fdPiv); mesh(box(1.0, 2.1, 0.07), P(0x6a3a1a, { shininess: 50 }), 0.5, 1.05, 0, fdPiv);
for (const [y, h2] of [[1.55, 0.7], [0.6, 0.7]]) mesh(box(0.7, h2, 0.02), P(0x5a2e12), 0.5, y, 0.045, fdPiv); mesh(cyl(0.03, 0.03, 0.08, 8), P(0xc8a040, { shininess: 140 }), 0.88, 1.0, 0.07, fdPiv).rotation.x = Math.PI / 2; mesh(cyl(0.02, 0.02, 0.03, 8), P(0x111111), 0.5, 1.55, 0.05, fdPiv).rotation.x = Math.PI / 2;
const landL = new THREE.PointLight(0xc8d890, 0, 6, 1.3); landL.position.set(FX + 0.3, 2.5, -1.4); scene.add(landL); const landBulb = glow(flatDoor, 0xd8e8a0, 0.35, FX + 0.3, 2.6, -1.4);
const moonWinL = new THREE.PointLight(0x5a78c8, 0, 8, 1.1); moonWinL.position.set(FX + 2.0, 2.0, 2.6); scene.add(moonWinL);
const ibChair = new THREE.Group(); ibChair.position.set(FX + 1.3, 0, 2.3); flatDoor.add(ibChair); mesh(box(0.5, 0.06, 0.5), P(0x6a4a2a), 0, 0.46, 0, ibChair); for (const [x, z] of [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]]) mesh(box(0.04, 0.46, 0.04), P(0x3a2412), x, 0.23, z, ibChair); mesh(box(0.5, 0.55, 0.05), P(0x6a4a2a), 0, 0.75, 0.24, ibChair);
const floorEnv = makeEnv(envTIb, 1.3);
// =====================================================================
// SET D: the lift shaft, 2008 (x = LX)
// =====================================================================
const shaft = new THREE.Group(); scene.add(shaft);
mesh(box(2.6, 12, 0.2), M(0xffffff, { map: concT }), LX, 6, -1.3, shaft); for (const s of [-1, 1]) mesh(box(0.2, 12, 2.6), M(0xffffff, { map: concT }), LX + s * 1.3, 6, 0, shaft); mesh(box(2.6, 0.2, 2.6), M(0x4a4a4a), LX, -0.1, 0, shaft);
for (const s of [-1, 1]) mesh(box(0.08, 12, 0.08), P(0x3a3a3a), LX + s * 1.15, 6, -1.1, shaft);
const cabin = new THREE.Group(); shaft.add(cabin);
mesh(box(1.7, 0.08, 1.7), P(0x6a5a40), 0, 0, 0, cabin); mesh(box(1.7, 0.08, 1.7), P(0x6a5a40), 0, 2.3, 0, cabin); mesh(box(1.7, 2.3, 0.05), P(0x8a7a5a), 0, 1.15, -0.85, cabin); for (const s of [-1, 1]) mesh(box(0.05, 2.3, 1.7), P(0x8a7a5a), s * 0.85, 1.15, 0, cabin);
for (let i = 0; i < 9; i++) mesh(box(0.025, 2.2, 0.025), P(0x3a3a3a), -0.8 + i * 0.2, 1.15, 0.84, cabin); for (const y of [0.3, 1.15, 2.0]) mesh(box(1.7, 0.03, 0.03), P(0x3a3a3a), 0, y, 0.84, cabin);
const cables = [-0.3, 0.3].map(x => mesh(cyl(0.015, 0.015, 8, 4), P(0x222222), x, 6.3, 0, cabin)); const cabL = new THREE.PointLight(0xffe0a0, 0, 5, 1.2); scene.add(cabL); mesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicMaterial({ color: 0xfff0c0 }), 0, 2.2, 0, cabin);
// ---------- narrator portrait (mic) ----------
const _portrait = portrait;
portrait = function (g, x, y, who, t, S = 64) { if (who !== 'narr') return _portrait(g, x, y, who, t, S); const u = S / 64; g.save(); g.translate(x, y); g.scale(u, u);
  g.fillStyle = '#14141c'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(0, 0, 64, 64);
  const on = speakerAt(t) === 'narr' && envAt(t) > 0.1; g.fillStyle = on ? '#d8d8e0' : '#a8a8b0'; g.beginPath(); g.ellipse(32, 24, 11, 15, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 0; i < 4; i++) g.fillRect(22, 14 + i * 5, 20, 1.5);
  g.strokeStyle = '#ccc'; g.lineWidth = 3; g.beginPath(); g.arc(32, 28, 16, 0.1, Math.PI - 0.1); g.stroke(); g.fillStyle = '#888'; g.fillRect(30, 44, 4, 10); g.fillRect(22, 54, 20, 4); if (on) { g.strokeStyle = '#fff'; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.arc(32, 24, 22, s > 0 ? -0.5 : Math.PI - 0.5, s > 0 ? 0.5 : Math.PI + 0.5); g.stroke(); } } g.restore(); };
// =====================================================================
// state
// =====================================================================
function nightRoof() { fixedLight(V(RX, 0, 0), 0x4a5a98, 0x141428, 0.95, 0x8090d0, 0.35, 0x0a1230, 0x0a1230, 18, 70); }
function stairLight(b = 1.5) { fixedLight(V(AX, 0, 0), 0x40507a, 0x141418, 0.22, 0x000000, 0, 0x050505, null); bulbL.intensity = b; doorwayL.intensity = 0.6; const k = Math.min(1, b / 1.5); bulbM.color.setRGB(1 * (0.35 + 0.65 * k), 0.88 * (0.3 + 0.7 * k), 0.63 * (0.25 + 0.75 * k)); bulbGlow.material.opacity = 0.15 + 0.85 * k; }
function stateAt(t) {
  LAST_T = t; const S = sceneAt(t);
  CAST().forEach(c => c.root.visible = false);
  room.visible = hallway.visible = balcony.visible = kitchen.visible = false;
  const onStreet = S === 'street'; street.visible = onStreet; SC.g.visible = onStreet; tuk.g.visible = onStreet; parked.forEach(c => c.g.visible = onStreet);
  stair.visible = STAIR.has(S); roof.visible = ROOF.has(S); flatDoor.visible = DOORS.has(S); shaft.visible = S === 'lift';
  [mailEnv, mailEnvIb, mailEnvV, hammer, torch, beam, letterProp, openLetter, floorEnv].forEach(o => o.visible = false);
  bulbL.intensity = doorwayL.intensity = 0; spot.intensity = 0; lamp96L.intensity = 0; lampG.visible = false; roomFillL.intensity = 0; landL.intensity = 0; moonWinL.intensity = 0; cabL.intensity = 0; inkGlint.visible = false;
  wetGlints.forEach(g => g.visible = false); stack.visible = false; door96.visible = false; mortarNew.visible = false; mortarOld.visible = true; flaps.forEach(f => f.rotation.z = 0); stackEnv.forEach(e => e.visible = false); paper7.visible = true; pen7.visible = true;
  // bricks: default = the sealed wall (old bricks in place)
  BR.forEach(b => { b.m.visible = true; b.m.position.set(RX + b.x, b.y, -1.5); b.m.rotation.set(0, 0, 0); b.n.visible = false; });
  lampLights.forEach(l => l.intensity = 0);
  if (onStreet) { fixedLight(V(SX, 0, 0), 0x5a6aa8, 0x202034, 0.95, 0x8a98d0, 0.4, 0x0a1430, 0x0a1430, 30, 170); lampLights.forEach(l => l.intensity = 1.3); SC.g.position.set(SX - 7.5, 0, 3.5); }
  if (STAIR.has(S)) {
    let b = 1.5; if (S === 'sayed1') b = 1.5 - 1.05 * easeInOut(seg(t, LN(2).t0, LN(2).t1)); if (['box', 'boxopen', 'read', 'samirNow', 'letters', 'mom1', 'sayed2'].includes(S)) b = 1.3; if (S === 'mail2' || S === 'toIb' || S === 'mail3') b = 0.6; if (S === 'bricks') b = 1.5; if (S === 'f96mail') b = 1.6;
    stairLight(b); if (S === 'boxopen' || S === 'read') { spot.intensity = 6; }
  }
  if (S === 'mail1') slotEnv(mailEnv, easeOut(seg(t, vx(1, 6)[0] + 0.35, vx(1, 6)[0] + 1.1)));
  if (S === 'sayed1') { const sleepy = t > vx(2, 2)[0]; const woke = t > vx(2, 3)[0] + 0.35; pose(sayed, S_SAY.clone().add(V(0, 0, 0.05)), 0.35, { ...SIT, hx: woke ? -0.05 : sleepy ? 0.35 + Math.sin(t * 1.3) * 0.05 : 0.05, aLz: 0.15, aRz: 0.15, aLx: 0.5, aRx: 0.5, eL: 0.6, eR: 0.6 }, woke ? 'wide' : sleepy ? 'closed' : 'tired', woke ? 'o' : 'flat', { stache: true, stacheColor: '#eeeeee' }, 'sayed');
    slotEnv(mailEnv, easeOut(seg(t, vx(2, 3)[0] - 0.2, vx(2, 3)[0] + 0.3))); }
  if (S === 'box' || S === 'boxopen') { stackEnv.forEach(e => e.visible = true); const ko = S === 'boxopen' ? easeOut(seg(t, vx(3, 7)[0] - 0.1, vx(3, 7)[0] + 0.6)) : 0; carton.position.copy(S === 'boxopen' ? CART2 : CART); carton.rotation.y = S === 'boxopen' ? 0 : -0.2; flaps[0].rotation.z = ko * 2.2; flaps[1].rotation.z = -ko * 2.2;
    if (S === 'box') pose(sayed, V(AX + 1.05, 0, -1.85), 1.0, { aLx: 0.9, eL: 0.4, aRx: 0.9, eR: 0.4, bend: 0.25, hx: 0.2 }, 'tired', 'flat', { stache: true, stacheColor: '#eeeeee' });
    if (S === 'boxopen') { const sp = CART2.clone().add(V(0, 0, -0.55)); pose(son, sp, 0, { ...SIT, y: -0.42, bend: 0.35, aLx: 1.1, eL: 0.3, aRx: 1.2 + ko * 0.4, eR: 0.3, hx: 0.25 }, ko > 0.5 ? 'wide' : 'side', ko > 0.5 ? 'o' : 'flat');
      aimBeam(headOf(son).add(V(0.1, -0.3, 0.1)), CART.clone().add(V(0, 0.4, 0)), 1.2); beam.visible = false; } }
  if (S === 'read' || S === 'samirNow' || S === 'mom1' || S === 'letters') { stackEnv.forEach(e => e.visible = true); flaps[0].rotation.z = 2.2; flaps[1].rotation.z = -2.2; }
  if (S === 'read') { const sp = V(AX + 0.55, 0, -0.35), dp = V(AX - 0.35, 0, -0.55); pose(son, sp, faceTo(sp, dp) + 1.0, { aLx: 1.2, eL: 1.0, aRx: 1.2, eR: 1.0, hx: 0.25 }, 'wide', 'o', {}, 'son'); holdFlat(openLetter, son, 0.05, -0.6);
    pose(dad, dp, faceTo(dp, sp) - 0.5, { aLz: 0.2, aRz: 0.2, hx: 0.1 }, t > vx(4, 3)[0] ? 'wide' : 'side', 'flat', { stache: true }); spot.position.copy(V(AX + 0.6, 2.6, 1.4)); spot.target.position.copy(sp.clone().add(V(0, 1.2, 0))); }
  if (S === 'samirNow') pose(samir, V(AX - 0.2, 0, -0.2), 0.15, { aLz: 0.9 + Math.sin(t * 8) * 0.15, eL: 0.6, aRx: 1.3, eR: 0.4 }, 'wide', 'scream', { stache: true, stacheColor: '#eeeeee' }, 'samir');
  if (S === 'mom1') { const mp = V(AX - 0.3, 0, 0.1), dp = V(AX + 0.6, 0, -0.5); pose(mom, mp, faceTo(mp, dp) - 0.7, { aRx: 1.2, eR: 1.4, aRz: -0.3, aLz: 0.3, hx: 0.05 }, 'sad', 'frown', {}, 'mom'); pose(dad, dp, faceTo(dp, CART) - 0.6, { aLx: 0.9, eL: 0.6, aRz: 0.2 }, 'side', 'flat', { stache: true }); holdFlat(openLetter, dad, 0.05, -0.7); }
  if (S === 'sayed2') pose(sayed, S_SAY.clone().add(V(0, 0, 0.05)), 0.35, { ...SIT, hx: 0.05, aLx: 0.5, aRx: 0.6, eL: 0.6, eR: 0.6 }, 'sad', 'flat', { stache: true, stacheColor: '#eeeeee' }, 'sayed');
  // ----- 1996 (sepia) -----
  if (S === 'f96room' || S === 'f96gone' || S === 'f96brick') {
    fixedLight(V(RX, 0, 0), 0x7a7a8a, 0x282828, 0.95, 0x9a9aaa, 0.35, 0x101418, 0x101418, 18, 70);
    BR.forEach(b => b.m.visible = false); mortarOld.visible = false; door96.visible = true; paper7.visible = true;
    if (S === 'f96room') { door96.rotation.y = 1.35; lamp96L.intensity = 3.0; lampG.visible = true; const wr = Math.sin(t * 9) * 0.12; pose(man96, V(RX + 0.75, 0, -3.55), Math.PI + 0.9, { ...SIT, bend: 0.35, hx: 0.35, aRx: 1.3 + wr, eR: 0.9, aLx: 1.0, eL: 0.8 }, 'closed', 'flat'); }
    if (S === 'f96gone') { const inside = t < vx(8, 8)[0] - 0.2; door96.rotation.y = inside ? 0.0 : 0.0; lamp96L.intensity = inside ? 2.2 : 0; lampG.visible = inside; roomFillL.intensity = inside ? 0.3 : 0; }
    if (S === 'f96brick') { door96.rotation.y = 0; const n = Math.floor(BR.length * seg(t, vx(8, 9)[0] - 0.3, vx(8, 10)[0] - 0.35)); mortarOld.visible = n > 0; BR.forEach((b, i) => b.m.visible = i < n); const top = BR[Math.max(0, n - 1)];
      pose(owner96, V(RX + 0.75, 0, -0.75), faceTo(V(RX + 0.75, 0, -0.75), V(RX, 0, -1.5)), { aRx: 1.2 + Math.sin(t * 7) * 0.25, eR: 0.5, aLx: 0.8, eL: 0.5, bend: 0.2, hx: 0.15 + (top ? (1.0 - top.y) * 0.2 : 0) }, 'angry', 'flat', { stache: true }); }
  }
  if (S === 'f96mail') slotEnv(mailEnv, easeOut(seg(t, vx(8, 11)[0] - 0.2, vx(8, 11)[0] + 0.4)));
  // ----- 2008 lift (sepia) -----
  if (S === 'lift') { fixedLight(V(LX, 0, 0), 0x8a8a8a, 0x2a2a2a, 0.35, 0x000000, 0, 0x050505, null); const u = seg(t, T_FALL, T_FALL + 0.75); const y = t < T_FALL ? 6.0 + 0.1 * Math.sin(t * 2) : 6.0 - 5.95 * easeIn(u); cabin.position.set(LX, y, 0); cabL.position.set(LX, y + 2.0, 0.6); cabL.intensity = 4.0;
    const landed = t > T_FALL + 0.75; pose(samir, V(LX + 0.1, y + 0.04, 0.0), 0.1, landed ? { ...SIT, y: -0.5, aLz: 1.0, aRz: 1.0, eL: 0.4, eR: 0.4 } : t > T_FALL ? { aLz: 2.6, aRz: 2.6, eL: 0.3, eR: 0.3, y: 0.25 * u } : { aLz: 0.2, aRz: 0.2 }, landed ? 'dizzy' : t > T_FALL - 0.2 ? 'wide' : 'tired', t > T_FALL ? 'scream' : 'flat', { stache: true, stacheColor: '#eeeeee' }, 'samir'); }
  // ----- the roof at night -----
  if (S === 'roofwalk' || S === 'smash' || S === 'inside' || S === 'nowin' || S === 'paper') {
    nightRoof(); roomFillL.intensity = S === 'inside' || S === 'nowin' || S === 'paper' ? 0.25 : 0;
    BR.forEach(b => { const th = T_HITS[b.hit] + b.lag; if (t < th) return; const u = t - th; const fallT = Math.sqrt(2 * Math.max(0.05, b.y - b.rest.y) / 9.8) * 1.0; const k = Math.min(1, u / fallT);
      b.m.position.set(RX + b.x + (b.rest.x - RX - b.x) * k, b.y + (b.rest.y - b.y) * k * k, -1.5 + (b.rest.z + 1.5) * k); b.m.rotation.set(b.rr.x * k, b.rr.y * k, b.rr.z * k); });
    mortarOld.visible = t < T_HITS[2];
  }
  if (S === 'roofwalk') { const z = 4.6 - 4.0 * seg(t, LN(9).t0 - 0.3, vx(9, 3)[0] - 0.1); const p = V(RX + 0.25, 0, z); pose(dad, p, Math.PI, { ...walk(t, 0.45, 6), aLx: 1.35, eL: 0.2, aRz: 0.15, aRx: 0.3 }, 'wide', 'flat', { stache: true });
    hammer.visible = true; hammer.position.copy(handW(dad, 1)); hammer.rotation.set(0.6, Math.PI, 0); torch.visible = true; const tp = handW(dad, 0); torch.position.copy(tp); torch.lookAt(V(RX, 1.2, -1.5)); spot.intensity = 14; aimBeam(tp, V(RX, 1.1, -1.5), Math.max(1.2, tp.z + 1.4)); }
  if (S === 'smash') { const p = V(RX + 0.3, 0, -0.62); let sw = 0; for (const h of T_HITS) { const d = t - h; if (d > -0.35 && d < 0.25) sw = d < 0 ? 1 - Math.abs(d) / 0.35 * 0 + (-d / 0.35) : Math.max(0, 1 - d / 0.25) * 0; }
    const lift = T_HITS.reduce((a, h) => { const d = t - h; return d > -0.38 && d < 0 ? Math.max(a, 1 + d / 0.38) : a; }, 0);
    pose(dad, p, Math.PI - 0.5, { aRx: 0.9 + 1.7 * lift, eR: 0.3, aLx: 1.2, eL: 0.4, bend: 0.1 + 0.15 * (1 - lift), hx: 0.1 }, t > vx(9, 5)[0] ? 'wide' : 'angry', 'clench', { stache: true });
    hammer.visible = true; hammer.position.copy(handW(dad, 1)); hammer.rotation.set(-0.4 - lift * 1.6 + Math.PI, Math.PI - 0.5, 0); torch.visible = true; const tp = handW(dad, 0); torch.position.copy(tp); torch.lookAt(V(RX, 1.0, -1.6)); spot.intensity = 14; aimBeam(tp, V(RX, 1.0, -2.2), 2.0); }
  if (S === 'inside' || S === 'nowin') { spot.intensity = 9; beam.visible = false; const k = seg(t, vx(9, 15)[0] - 0.2, vx(9, 17)[1]); inkGlint.visible = t > vx(9, 13)[0]; inkGlint.material.opacity = 0.5 + 0.3 * Math.sin(t * 2.2); }
  if (S === 'paper') { const p = V(RX + 0.05, 0, -2.75); pose(dad, p, 0.2, { aLx: 1.2, eL: 0.6, aRx: 1.0, eR: 0.9, hx: 0.25 }, 'pin', 'o', { stache: true }, 'dad'); torch.visible = true; const tp = handW(dad, 0); torch.position.copy(tp); torch.lookAt(V(RX, 0.78, -4.0)); spot.intensity = 9; spot.position.copy(tp); spot.target.position.set(RX, 0.78, -4.0); inkGlint.visible = true; BR.forEach(b => b.m.visible = false); }
  // ----- next month: the name changed -----
  if (S === 'mail2') slotEnv(mailEnvIb, easeOut(seg(t, vx(11, 2)[0] - 0.2, vx(11, 2)[0] + 0.5)));
  if (S === 'toIb') { const p = V(AX - 0.45, 0, -1.15); pose(dad, p, 0.15, { aLx: 1.25, eL: 0.9, aRx: 1.25, eR: 0.9, hx: 0.3 }, t > vx(12, 3)[0] - 0.2 ? 'pin' : 'wide', 'o', { stache: true }, 'dad'); holdFlat(letterProp, dad, 0.02, -1.1); }
  // ----- 3 AM -----
  if (DOORS.has(S)) { fixedLight(V(FX, 0, 0), 0x3a4a80, 0x101018, 0.55, 0x000000, 0, 0x050505, null); moonWinL.intensity = 3.5; landL.intensity = 0; fdPiv.rotation.y = 0;
    const kk = knockK(t, K_DOOR); fdPiv.rotation.y = -kk * 0.012; fdPiv.position.z = -kk * 0.01;
    if (S === 'door') { const sp = ibChair.position.clone().add(V(0, 0, -0.05)); pose(dad, sp, faceTo(sp, V(FX, 0, 0)), { ...SIT, aLx: 0.6, eL: 0.8, aRx: 0.6, eR: 0.8, hx: t > K_DOOR[0] ? -0.05 : 0.15 }, t > K_DOOR[0] ? 'pin' : 'tired', t > K_DOOR[0] ? 'o' : 'flat', { stache: true }); }
    if (S === 'dopen' || S === 'empty' || S === 'under') { const ko = easeInOut(seg(t, vx(14, 3)[0] - 0.05, vx(14, 3)[1] + 0.5)); fdPiv.rotation.y = -1.45 * ko; landL.intensity = 0.25 + 1.0 * ko; floorEnv.visible = true; floorEnv.position.set(FX + 0.05, 0.004, 0.32); floorEnv.rotation.set(0, 0.3, 0); }
    if (S === 'dopen') { const p = V(FX + 0.55, 0, 0.62); pose(dad, p, 1.9, { aLx: 1.3, eL: 0.3, aLz: 0.1, aRz: 0.2, hx: 0.05 }, 'pin', 'flat', { stache: true }); }
    if (S === 'thanks') { landL.intensity = 1.2; fdPiv.rotation.y = -1.45; const p = V(FX + 0.4, 0, 0.75); pose(dad, p, 0.1, { aLx: 1.25, eL: 0.9, aRx: 1.25, eR: 0.9, hx: 0.3, hz: Math.sin(t * 13) * 0.02 }, 'pin', 'o', { stache: true }, 'dad'); holdFlat(openLetter, dad, 0.08, -1.25); }
  }
  // ----- the next morning on the roof -----
  if (S === 'morning' || S === 'wet' || S === 'faces' || S === 'mom2') {
    fixedLight(V(RX, 0, 0), 0xd8dce8, 0x605850, 0.85, 0xfff0e0, 0.55, 0x9aaabb, 0xb8c0c8, 40, 140); moonS.visible = false;
    BR.forEach(b => { b.m.visible = false; b.n.visible = true; }); mortarOld.visible = false; mortarNew.visible = true; wetGlints.forEach((g, i) => { g.visible = true; g.material.opacity = 0.35 + 0.2 * Math.sin(t * 1.7 + i * 1.3); });
    const G = [[dad, V(RX - 0.2, 0, 0.35), { stache: true }], [mom, V(RX - 1.1, 0, 0.75), {}], [son, V(RX + 0.75, 0, 0.7), {}], [sayed, V(RX + 1.6, 0, 1.0), { stache: true, stacheColor: '#eeeeee' }], [samir, V(RX - 1.95, 0, 1.15), { stache: true, stacheColor: '#eeeeee' }]];
    for (const [c, p, o] of G) { const who = c === dad ? 'dad' : c === mom ? 'mom' : c === son ? 'son' : c === sayed ? 'sayed' : 'samir'; const look = S === 'mom2' && c !== mom ? mom.root.position : V(RX, 1.0, -1.5);
      pose(c, p, faceTo(p, c === mom && S === 'mom2' ? V(RX - 0.2, 0, 2.6) : look), { aLz: 0.2, aRz: 0.2, hx: -0.05 }, c === mom && S === 'mom2' ? 'sad' : 'wide', 'flat', o, who); }
  } else moonS.visible = true;
  if (S === 'bricks') { stack.visible = true; stackEnv.forEach(e => e.visible = true); const p = V(AX + 0.35, 0, -0.7); pose(sayed, p, 0.55, { aRx: 1.3, eR: 0.1, aRz: -0.2, aLz: 0.2 }, 'wide', 'flat', { stache: true, stacheColor: '#eeeeee' }, 'sayed'); }
  if (S === 'mail3') { stairLight(0.45); slotEnv(mailEnvV, easeOut(seg(t, vx(19, 5)[0] - 0.1, vx(19, 5)[0] + 0.6))); }
}
// =====================================================================
// cameras
// =====================================================================
const FILL = { street: 0, mail1: 1.2, mail2: 1.2, mail3: 1.0, f96mail: 1.2, inside: 0.5, nowin: 0.5, wet: 1.2, morning: 1.5, faces: 1.5, mom2: 2.0 };
function shotAt(t) {
  const S = sceneAt(t); fill.intensity = FILL[S] ?? 3.0; fill.distance = 6;
  if (S === 'street') { const k = easeInOut(seg(t, LN(1).t0 - 0.15, vx(1, 6)[0] - 0.3)); cam(V(SX + 1.2, 1.7 + 0.6 * (1 - k), 4.6 - 2.4 * k), V(SX, 9.5 - 7.2 * k, -7), 62); return; }
  if (S === 'mail1' || S === 'mail2' || S === 'mail3' || S === 'f96mail') { const a = S === 'mail1' ? LN(2).t0 - 0.3 : S === 'mail2' ? LN(12).t0 : S === 'mail3' ? vx(19, 8)[0] : LN(9).t0; const k = easeInOut(seg(t, a - 6, a)); cam(V(MB.x + 0.35 - 0.2 * k, MB.y + 0.15, MB.z + 1.9 - 0.9 * k), V(MB.x, MB.y + 0.05, MB.z), 50); return; }
  if (S === 'sayed1') { cam(V(AX - 0.75, 1.3, 1.35), V(AX - 0.95, 1.0, -1.7), 50); return; }
  if (S === 'sayed2') { faceCam(sayed, 2.5, 0.4, 0.05, 50, 0.0); return; }
  if (S === 'box') { const k = easeInOut(seg(t, LN(3).t0 - 0.3, vx(3, 6)[0])); cam(V(AX + 0.2 + 0.3 * k, 1.35 - 0.15 * k, 0.5 - 0.4 * k), V(CART.x - 0.4, 0.55, CART.z), 54); return; }
  if (S === 'boxopen') { cam(V(AX + 0.95, 1.25, 0.95), V(AX + 0.75, 0.75, -1.3), 52); return; }
  if (S === 'read') { cam(V(AX + 0.25, 1.35, 2.7), V(AX + 0.15, 1.85, -0.45), 52); return; }
  if (S === 'samirNow') { faceCam(samir, 2.7, 0.35, 0.05, 50, -0.05); return; }
  if (S === 'letters') { cam(V(AX + 1.4, 1.2, 0.6), V(CART.x, 0.4, CART.z), 50); return; }
  if (S === 'mom1') { faceCam(mom, 3.0, -0.6, 0.05, 52, -0.1); return; }
  if (S === 'lift') { const y = cabin.position.y; const sh = t > T_FALL + 0.75 && t < T_FALL + 1.3 ? shake(t, 0.08) : V(0, 0, 0); cam(V(LX + 0.2, Math.max(1.3, y + 1.3), 3.4).add(sh), V(LX, Math.max(0.9, y + 1.0), 0), 55); return; }
  if (S === 'f96room') { const k = easeInOut(seg(t, vx(8, 5)[0], vx(8, 7)[0])); cam(V(RX + 0.15, 1.45, 1.4 - 1.6 * k), V(RX + 0.05, 1.0, -3.6), 46); return; }
  if (S === 'f96gone') { if (t < vx(8, 8)[0] - 0.2) { cam(V(RX - 0.6, 1.5, -2.1), V(RX + 0.1, 0.6, -3.6), 52); return; } const k = seg(t, vx(8, 8)[0], vx(8, 9)[0]); cam(V(RX + 0.3, 1.4, 1.6 - 0.6 * k), V(RX, 1.15, -1.5), 50); return; }
  if (S === 'f96brick') { cam(V(RX + 1.9, 1.5, 0.9), V(RX + 0.1, 1.0, -1.4), 52); return; }
  if (S === 'roofwalk') { cam(V(RX - 1.5, 1.45, -0.7), V(RX + 0.2, 1.3, dad.root.position.z), 54); return; }
  if (S === 'smash') { if (t < vx(9, 5)[1] + 0.2) { const sh = T_HITS.some(h => t > h && t < h + 0.15) ? shake(t, 0.03) : V(0, 0, 0); cam(V(RX + 3.0, 1.7, -1.4).add(sh), V(RX + 0.1, 1.2, -0.85), 56); return; }
    const k = easeInOut(seg(t, vx(9, 5)[1] + 0.2, vx(9, 6)[0] - 0.5)); cam(V(RX + 0.55 - 0.45 * k, 1.75 - 0.2 * k, 0.4 - 1.2 * k), V(RX, 1.15, -3.0), 52); return; }
  if (S === 'inside') { const p = VL(V(RX + 0.05, 1.55, -1.3), V(RX + 0.1, 1.4, -2.55), easeInOut(seg(t, vx(9, 6)[0] - 0.5, vx(9, 9)[0])));
    const T = [[vx(9, 8)[0], V(RX - 1.2, 1.3, -4.3)], [vx(9, 9)[0], V(RX, 0.75, -4.05)], [vx(9, 10)[0], V(RX + 0.75, 0.55, -3.55)], [vx(9, 11)[0], V(RX + 0.18, 0.79, -3.95)], [vx(9, 12)[0], V(RX - 0.05, 0.78, -4.0)]];
    let look = V(RX, 1.2, -3.8); for (let i = 0; i < T.length; i++) { if (t >= T[i][0]) { const nx = T[i]; const pv = i ? T[i - 1][1] : V(RX, 1.2, -3.8); look = VL(pv, nx[1], easeInOut(seg(t, nx[0] - 0.1, nx[0] + 0.6))); } }
    let pp = p; if (t > vx(9, 12)[0]) pp = VL(p, V(RX + 0.05, 1.3, -3.35), easeInOut(seg(t, vx(9, 12)[0], vx(9, 14)[0])));
    cam(pp, look, 50); spot.position.copy(pp.clone().add(V(0.1, -0.15, 0))); spot.target.position.copy(look); return; }
  if (S === 'nowin') { const u = easeInOut(seg(t, vx(9, 15)[0] - 0.2, LN(10).t0 - 0.3)); const a = Math.PI * (1 + 1.6 * u); const p = V(RX, 1.45, -3.0); const look = p.clone().add(V(Math.sin(a) * 2, -0.15, Math.cos(a) * 2)); cam(p, look, 56); spot.position.copy(p); spot.target.position.copy(look); return; }
  if (S === 'paper') { faceCam(dad, 1.5, 0.25, 0.0, 56, -0.2); return; }
  if (S === 'toIb') { faceCam(dad, 2.2, 0.35, 0.0, 52, -0.22); return; }
  if (S === 'door') { if (t < vx(13, 3)[0] - 0.15) { faceCam(dad, 2.0, 0.4, 0.05, 50, 0.0); return; } const sh = knockK(t, K_DOOR) > 0.3 ? shake(t, 0.01) : V(0, 0, 0); cam(V(FX + 0.55, 1.45, 3.0).add(sh), V(FX, 1.15, 0), 50); return; }
  if (S === 'dopen') { cam(V(FX + 2.2, 1.55, 2.0), V(FX + 0.15, 1.25, 0.2), 54); return; }
  if (S === 'empty') { const k = easeInOut(seg(t, vx(14, 4)[0] - 0.2, vx(14, 5)[0])); cam(V(FX + 0.1, 1.62, 0.7 - 0.3 * k), V(FX + 0.4 + 0.5 * Math.sin(k * 3), 1.1, -2.2), 58); return; }
  if (S === 'under') { const k = easeInOut(seg(t, vx(14, 5)[0] - 0.2, vx(14, 5)[1] + 0.3)), k2 = easeInOut(seg(t, vx(14, 6)[0] - 0.1, vx(14, 6)[1] + 0.4)); cam(V(FX + 0.1, 1.62 - 0.7 * k2, 0.7 + 0.2 * k2), VL(V(FX + 0.1, 1.3, -2.2), V(FX + 0.05, 0.0, 0.32), k), 54 - 10 * k2); return; }
  if (S === 'thanks') { faceCam(dad, 2.2, 0.3, 0.0, 52, -0.22); return; }
  if (S === 'morning') { cam(V(RX + 2.1, 1.75, -1.05), V(RX - 0.4, 1.2, 0.75), 56); return; }
  if (S === 'wet') { const k = easeInOut(seg(t, vx(16, 3)[0] - 0.2, vx(16, 6)[1])); cam(VL(V(RX + 0.35, 1.45, 0.6), V(RX + 0.15, 1.0, -1.0), k), V(RX, 0.95 - 0.1 * k, -1.5), 52 - 8 * k); return; }
  if (S === 'faces') { const k = easeInOut(seg(t, vx(16, 7)[0] - 0.2, LN(17).t0)); cam(V(RX + 1.3 - 2.2 * k, 1.65, -1.25), V(RX - 0.2 - 0.9 * k, 1.35, 0.85), 56); return; }
  if (S === 'mom2') { faceCam(mom, 2.3, 0.3, 0.05, 50, -0.05); return; }
  if (S === 'bricks') { const k = easeInOut(seg(t, vx(18, 2)[0] - 0.3, vx(18, 3)[0])); const a = headOf(sayed); cam(VL(a.clone().add(V(-0.4, 0.05, 2.5)), V(AX + 1.2, 0.85, 0.2), k), VL(a.clone().add(V(0, -0.05, 0)), V(AX + 1.7, 0.35, -1.6), k), 50); return; }
  cam(V(AX, 1.5, 2), V(AX, 1.2, -2), 50);
}
// =====================================================================
// 2D: paper, envelopes, captions, hook, end
// =====================================================================
function inkText(g, s, x, y, size, col = '#1a1a3a') { g.font = `700 ${size}px ReemKufi`; g.textAlign = 'center'; g.textBaseline = 'top'; g.direction = 'rtl'; g.fillStyle = col; g.fillText(s, x, y); }
function paperCard(g, cx, cy, w, hh, rot, a, date, rows, wet = 0, t = 0) {
  g.save(); g.globalAlpha = a; g.translate(cx, cy); g.rotate(rot); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(-w / 2 + 8, -hh / 2 + 10, w, hh);
  const gr = g.createLinearGradient(0, -hh / 2, 0, hh / 2); gr.addColorStop(0, '#e9ddb6'); gr.addColorStop(1, '#d8c89a'); g.fillStyle = gr; g.fillRect(-w / 2, -hh / 2, w, hh);
  g.fillStyle = 'rgba(120,80,20,0.12)'; g.beginPath(); g.arc(-w / 4, hh / 5, 34, 0, 7); g.fill(); g.beginPath(); g.arc(w / 3, -hh / 4, 20, 0, 7); g.fill();
  g.strokeStyle = 'rgba(60,70,120,0.25)'; g.lineWidth = 1; for (let y = -hh / 2 + 56; y < hh / 2 - 10; y += 34) { g.beginPath(); g.moveTo(-w / 2 + 14, y); g.lineTo(w / 2 - 14, y); g.stroke(); }
  if (date) inkText(g, date, w / 2 - 54, -hh / 2 + 12, 18, '#3a2a1a');
  rows.forEach(([s, size, y, at]) => { if (t < at) return; const k = Math.min(1, (t - at) / 0.5); g.save(); g.globalAlpha = a * k; inkText(g, s, 0, y, size, wet ? '#141a40' : '#1a1a3a'); g.restore(); });
  if (wet) { const x = ((t * 0.35) % 1.6 - 0.3) * w - w / 2; const sh = g.createLinearGradient(x - 40, 0, x + 40, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(200,220,255,0.28)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(-w / 2, -hh / 2 + 40, w, hh - 60); }
  g.restore();
}
function envCard(g, cx, cy, s, text, a, o = {}) {
  g.save(); g.globalAlpha = a; g.translate(cx, cy); g.scale(s, s); g.rotate(o.rot || 0); const w = 360, hh = 230;
  g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(-w / 2 + 10, -hh / 2 + 12, w, hh); g.fillStyle = '#d9cba8'; g.fillRect(-w / 2, -hh / 2, w, hh);
  g.strokeStyle = '#a89878'; g.lineWidth = 3; g.beginPath(); g.moveTo(-w / 2, -hh / 2); g.lineTo(0, -10); g.lineTo(w / 2, -hh / 2); g.stroke();
  g.fillStyle = 'rgba(110,70,20,0.15)'; g.beginPath(); g.arc(-w / 3, hh / 4, 30, 0, 7); g.fill();
  g.setLineDash([6, 5]); g.strokeStyle = '#7a6a4a'; g.lineWidth = 2; g.strokeRect(w / 2 - 78, -hh / 2 + 14, 62, 72); g.setLineDash([]);
  if (o.noStamp) { const k = o.noStamp; g.strokeStyle = `rgba(200,20,20,${k})`; g.lineWidth = 4; g.beginPath(); g.arc(w / 2 - 47, -hh / 2 + 50, 30, 0, 7); g.moveTo(w / 2 - 68, -hh / 2 + 71); g.lineTo(w / 2 - 26, -hh / 2 + 29); g.stroke(); }
  if (text) inkText(g, text, 0, 30, o.size || 34); g.restore();
}
function stamp(g, x, y, k) { if (k <= 0) return; const s = 1 + 0.6 * (1 - easeOut(k)); g.save(); g.globalAlpha = Math.min(1, k * 2); g.translate(x, y); g.rotate(-0.22); g.scale(s, s); g.strokeStyle = '#c81818'; g.lineWidth = 4; g.strokeRect(-56, -24, 112, 48); inkText(g, 'حصل', 0, -20, 30, '#c81818'); g.restore(); }
function cap(g, ar, en, a, y = 70) { if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, y, W, 74); arText(g, ar, W / 2, y + 2, 32, '#e8e0c8', 'center', 'ReemKufi'); if (en) pxText(g, en, W / 2, y + 50, 10, '#aab', 'center', false); g.restore(); }
const fadeA = (t, a, b, f = 0.35) => Math.max(0, Math.min(1, (t - a) / f, (b - t) / f));
function hookImg(g, tt, text) { // the envelope under the door in a flashlight beam (also the loop end)
  const kk = knockK(tt, K_HOOK); const jx = kk * 5 * Math.sin(tt * 90), jy = kk * 3;
  g.save(); g.fillStyle = '#030305'; g.fillRect(0, 0, W, H); g.translate(jx, jy);
  g.fillStyle = '#0c0b0a'; g.fillRect(0, 300, W, 18); const gl = g.createLinearGradient(0, 318, 0, 330); gl.addColorStop(0, 'rgba(200,190,120,0.25)'); gl.addColorStop(1, 'rgba(200,190,120,0)'); g.fillStyle = gl; g.fillRect(0, 318, W, 14); // light under the door
  g.fillStyle = '#16130f'; g.fillRect(0, 330, W, H - 330);
  const bx = W / 2 + 10, by = 560; const rg = g.createRadialGradient(bx, by, 20, bx, by, 300); rg.addColorStop(0, 'rgba(255,240,200,0.55)'); rg.addColorStop(0.55, 'rgba(255,240,200,0.12)'); rg.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = rg; g.fillRect(0, 300, W, H - 300);
  g.save(); g.translate(bx, by); g.scale(1, 0.62); envCard(g, 0, 0, 0.95, 'إلى ساكن شقة ٧', 1, { rot: -0.06 }); g.restore();
  g.restore();
  if (text) { cap(g, 'القصة دي حصلت في عمارة في مصر...', '', fadeA(tt, 0.15, 1e9, 0.4), 120); cap(g, '...ولسه بتحصل لحد النهارده', '', fadeA(tt, 2.0, 1e9, 0.4), 196); }
}
function clock(g, cx, cy, r, t) { g.save(); g.translate(cx, cy); g.fillStyle = '#e8e0cc'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.strokeStyle = '#2a2a2a'; g.lineWidth = 6; g.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillStyle = '#222'; g.fillRect(Math.sin(a) * r * 0.8 - 3, -Math.cos(a) * r * 0.8 - 3, 6, 6); }
  const hand = (a, l, w2, c) => { g.save(); g.rotate(a); g.fillStyle = c; g.fillRect(-w2 / 2, -l, w2, l); g.restore(); };
  hand(Math.PI * 2 * (3 / 12), r * 0.5, 8, '#111'); hand(0, r * 0.75, 5, '#111'); hand(Math.floor(t) / 60 * Math.PI * 2, r * 0.85, 2, '#c81818'); g.fillStyle = '#111'; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); g.restore(); }
function overlay2D(g, t) {
  const S = sceneAt(t);
  if (S === 'street') { cap(g, '١٩٩٦', 'SINCE 1996', fadeA(t, vx(1, 4)[0], vx(1, 6)[0] - 0.3), 70); }
  if (S === 'mail1') { const a = fadeA(t, vx(1, 8)[0] - 0.2, vx(1, 10)[1] + 0.9, 0.3); if (a > 0) { envCard(g, W / 2, 380, 1.15, 'إلى ساكن شقة ٧', a, { noStamp: seg(t, vx(1, 9)[0] - 0.1, vx(1, 9)[0] + 0.3) }); }
    if (t > vx(1, 11)[0] - 0.2) cap(g, 'محدش عمره شافه', 'NO ONE HAS EVER SEEN WHO', fadeA(t, vx(1, 11)[0] - 0.2, 1e9), 70); }
  if (S === 'sayed1') cap(g, 'عم سيد... البواب', 'UNCLE SAYED, THE DOORMAN', fadeA(t, LN(2).t0 - 0.2, LN(2).t0 + 3), 70);
  if (S === 'box') { const a = fadeA(t, vx(3, 2)[0] - 0.2, vx(3, 6)[0] - 0.4); if (a > 0) { const n = Math.round(360 * easeOut(seg(t, vx(3, 2)[0], vx(3, 4)[1]))); cap(g, `${n.toLocaleString('ar-EG')} جواب`, 'LETTERS. NEVER OPENED.', a, 70); } }
  if (S === 'read') { const a = fadeA(t, vx(4, 2)[0] - 0.2, 1e9, 0.3); if (a > 0) paperCard(g, W / 2, 215, 440, 240, 0.03, a, '٣ / ٢٠٠٨', [['الشهر ده...', 34, -60, vx(4, 4)[0] - 0.2], ['الأسانسير هيقع.', 40, -14, vx(4, 4)[0] + 0.5], ['ومحدش هيتعور.', 40, 42, vx(4, 5)[0] - 0.1]], 0, t); }
  if (S === 'lift') cap(g, '٢٠٠٨', 'THE LIFT, 2008', fadeA(t, LN(5).t0 - 0.2, 1e9), 70);
  if (S === 'letters') { const C = [['٤ / ١٩٩٩', 'المية هتقطع تلات أيام.', vx(6, 1)[0] - 0.1, -0.08, 210], ['٨ / ٢٠٠٣', 'هيتولد ولد في الدور التاني.', vx(6, 2)[0], 0.06, 390], ['١ / ٢٠١٥', 'الدش هيقع من على السطوح.', vx(6, 3)[0], -0.03, 570]];
    for (const [d, s, at, r, y] of C) { if (t < at) continue; const k = easeBack(seg(t, at, at + 0.35)); g.save(); g.translate(W / 2, y); g.scale(k, k); paperCard(g, 0, 0, 430, 150, r, 1, d, [[s, 30, -8, 0]], 0, t); g.restore(); }
    const ks = seg(t, vx(6, 4)[0] - 0.1, vx(6, 4)[0] + 0.25); C.forEach(([, , , , y], i) => stamp(g, W / 2 - 150, y + 42, seg(t, vx(6, 4)[0] - 0.1 + i * 0.18, vx(6, 4)[0] + 0.25 + i * 0.18))); }
  if (SEPIA.has(S) && S !== 'lift') cap(g, '١٩٩٦', 'ROOM 7, 1996', fadeA(t, vx(8, 2)[0] - 0.2, LN(9).t0 - 0.4), 70);
  if (S === 'roofwalk') cap(g, 'السطوح... بالليل', 'THE ROOF, AT NIGHT', fadeA(t, LN(9).t0 - 0.3, vx(9, 2)[1]), 70);
  if (S === 'paper') { const a = fadeA(t, vx(10, 1)[0] - 0.1, 1e9, 0.3); if (a > 0) paperCard(g, W / 2, 210, 420, 220, -0.02, a, '', [['الشهر ده...', 36, -40, vx(10, 2)[0] - 0.1], ['حد هيفتح الباب.', 44, 14, vx(10, 3)[0] - 0.1]], 1, t); }
  if (S === 'mail2') { cap(g, 'أول الشهر اللي بعده', 'THE FIRST OF THE NEXT MONTH', fadeA(t, LN(11).t0 - 0.2, vx(11, 3)[0]), 70); const a = fadeA(t, vx(11, 4)[0] - 0.05, 1e9, 0.25); if (a > 0) envCard(g, W / 2, 360, 1.12 + 0.05 * easeOut(seg(t, vx(11, 4)[0], vx(11, 4)[0] + 0.4)), 'إلى إبراهيم... شقة ٧', a, {}); }
  if (S === 'toIb') { if (t < vx(12, 3)[0] - 0.4) envCard(g, W / 2, 215, 1.0, 'إلى إبراهيم... شقة ٧', 1, {}); else paperCard(g, W / 2, 215, 430, 200, 0.02, fadeA(t, vx(12, 3)[0] - 0.4, 1e9, 0.25), '', [['متطلعش السطوح', 40, -40, 0], ['الليلة.', 44, 14, 0]], 0, t); }
  if (S === 'door') { const a = fadeA(t, vx(13, 2)[0] - 0.1, 1e9); if (a > 0) { g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(0,0,0,0.65)'; g.fillRect(W / 2 - 110, 80, 220, 74); pxText(g, '03:00', W / 2, 96, 34, '#ff3a2a', 'center'); g.restore(); } }
  if (S === 'thanks') paperCard(g, W / 2, 215, 430, 200, -0.03, fadeA(t, LN(15).t0 - 0.2, 1e9, 0.25), '', [['شكرًا...', 40, -40, LN(15).t0 - 0.1], ['إنك سمعت الكلام.', 40, 14, vx(15, 2)[0] - 0.1]], 0, t);
  if (S === 'morning') cap(g, 'تاني يوم الصبح', 'THE NEXT MORNING', fadeA(t, LN(16).t0 - 0.2, 1e9), 70);
  if (S === 'mail3') { const yr = Math.floor(1996 + 0 * t); const a1 = fadeA(t, vx(19, 1)[0] - 0.1, vx(19, 4)[0] - 0.2); if (a1 > 0) cap(g, 'الصندوق فاضي', 'THE BOX STAYED EMPTY', a1, 70); const a2 = fadeA(t, vx(19, 4)[0] - 0.1, 1e9); if (a2 > 0) cap(g, 'امبارح', 'YESTERDAY', a2, 70);
    if (t > vx(19, 6)[0] - 0.15) envCard(g, W / 2, 380, 1.1, '', fadeA(t, vx(19, 6)[0] - 0.15, 1e9, 0.25), {}); }
  if (S === 'viewer') { const k = easeInOut(seg(t, vx(19, 8)[0] - 0.1, vx(19, 8)[1] + 0.3)); const fade = 1 - 0.6 * easeInOut(seg(t, LN(20).t0, LN(20).t1)); g.save(); g.fillStyle = `rgba(0,0,0,${0.85 * k})`; g.fillRect(0, 0, W, H); g.restore();
    const s = 1.1 + 0.42 * k + 0.012 * Math.sin(t * 1.4); envCard(g, W / 2, 380 - 20 * k, s, 'إلى اللي بيتفرج دلوقتي', fade, { size: 30 }); }
  if (S === 'endq') { g.fillStyle = '#040406'; g.fillRect(0, 0, W, H); clock(g, W / 2, 330, 105, t); const a = fadeA(t, LN(20).t1 + 0.4, T_LOOP - 0.1, 0.4); g.save(); g.globalAlpha = a; arText(g, 'لو جالك الجواب ده...', W / 2, 500, 40, '#e8e0c8', 'center', 'ReemKufi'); arText(g, 'تفتحه؟', W / 2, 560, 64, '#ff3a2a', 'center', 'ReemKufi');
    const ay = 680 + 10 * Math.sin(t * 4); g.fillStyle = '#e8e0c8'; g.beginPath(); g.moveTo(W / 2 - 26, ay); g.lineTo(W / 2 + 26, ay); g.lineTo(W / 2, ay + 32); g.fill(); g.restore(); }
}
// narrator subtitles: same clean style as the earlier documentary episodes (phrase by phrase, centred)
function drawNarr(g, t) {
  const l = LINES.find(l => l.s === 'narr' && t >= l.t0 - 0.05 && t < l.t1 + 0.3); if (!l || !l.ar) return;
  const ph = l.ar.split(/(?<=\.\.\.|[.،؟?!:])\s+/).filter(x => x.trim()); const tot = l.vox.reduce((a, [p, q]) => a + q - p, 0); let done = 0; for (const [p, q] of l.vox) done += Math.max(0, Math.min(t, q) - p);
  const lens = ph.map(x => x.length), all = lens.reduce((a, b) => a + b, 0); let c = 0, idx = 0; const f = done / tot * all; for (let i = 0; i < ph.length; i++) { c += lens[i]; idx = i; if (f < c - 0.5) break; }
  const s = ph[idx]; const a = Math.min(1, (t - l.t0 + 0.05) / 0.2, (l.t1 + 0.3 - t) / 0.25); g.save(); g.globalAlpha = a; const rows = wrapAr(g, s, 30, W - 80); const hh = 22 + rows.length * 42;
  g.fillStyle = 'rgba(0,0,0,0.62)'; g.fillRect(24, H - 110 - hh, W - 48, hh); rows.forEach((r, i) => arText(g, r, W / 2, H - 110 - hh + 6 + i * 42, 30, '#fff', 'center')); g.restore();
}
window.renderFrame = function (t) {
  const S = sceneAt(t);
  if (S === 'hook' || S === 'loop') { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); h.clearRect(0, 0, W, H); hookImg(h, S === 'hook' ? t : t - T_LOOP, S === 'hook'); ctx.drawImage(hud, 0, 0); vignette(ctx, 0.6);
    if (S === 'hook' && t > LN(1).t0 - 0.5) { ctx.fillStyle = `rgba(0,0,0,${seg(t, LN(1).t0 - 0.5, LN(1).t0 - 0.15)})`; ctx.fillRect(0, 0, W, H); } return true; }
  stateAt(t); shotAt(t); aimShadow(); renderer.render(scene, camera);
  ctx.clearRect(0, 0, W, H);
  if (SEPIA.has(S)) ctx.filter = 'sepia(0.85) contrast(1.08) brightness(1.04)'; else if (S === 'letters' || S === 'viewer') ctx.filter = 'blur(3px) brightness(0.5)'; else ctx.filter = 'brightness(1.12) saturate(0.88) contrast(1.03)';
  ctx.drawImage(glCanvas, 0, 0); ctx.filter = 'none';
  h.clearRect(0, 0, W, H);
  overlay2D(h, t);
  if (S !== 'endq') { const cur = LINES.find(l => t >= l.t0 - 0.05 && t < l.t1 + Math.min(0.45, l.gap_after)); if (cur && cur.s === 'narr') drawNarr(h, t); else drawDialogueV(h, t); }
  ctx.drawImage(hud, 0, 0); vignette(ctx, SEPIA.has(S) ? 0.45 : 0.4);
  // soft cuts: a short fade from black when the scene changes
  const prev = sceneAt(t - 0.2); if (prev !== S && !(prev === 'hook')) { const k = 1 - seg(t - 0.2, 0, 0.2) ; }
  return true;
};
window.renderCover = function () { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); h.clearRect(0, 0, W, H); hookImg(h, 3.0, false);
  h.save(); h.fillStyle = 'rgba(0,0,0,0.7)'; h.fillRect(0, 110, W, 190); arText(h, 'جوابات شقة ٧', W / 2, 118, 58, '#e8e0c8', 'center', 'ReemKufi'); arText(h, 'محدش عارف مين بيكتبها', W / 2, 205, 40, '#ff3a2a', 'center', 'ReemKufi'); h.restore();
  ctx.drawImage(hud, 0, 0); vignette(ctx, 0.5); return true; };
window.frameData = () => out.toDataURL('image/png');
window.DUR = DUR;
document.fonts.load('10px PS2P').then(() => document.fonts.load('20px Lalezar', 'ع')).then(() => document.fonts.load('700 20px ReemKufi', 'ع')).then(() => { enableShadows(); BR.forEach(b => { b.m.castShadow = false; b.n.castShadow = false; }); window.READY = true; });
