// =====================================================================
// الريموت النووي — family comedy with a narrator (Schedar). vertical 9:16
// L01 mom | L02 narr (crime doc) | L03 son | L04 dad (invention) | L05 narr (TV + Abu Samir's car) | L06 samir | L07 mom
// L08 narr (mute on Om Hamada) | L09/L10 dad | L11 narr — cut dead | silence | L12 son | L13 mom | L14 narr | L15 dad | L16 anno
// =====================================================================
NAMES.narr = ['الراوي', 'NARRATOR', '#5a5a66'];
cane.visible = false;
const LN = (i) => LINES[i - 1];
const vx = (i, j) => LN(i).vox[j - 1];
const T_PRESS = vx(5, 1)[1] - 0.3, T_TVON = vx(5, 2)[0], T_STREET = vx(5, 4)[0] - 0.15, T_CARON = vx(5, 4)[0] + 0.35;
const T_MUTE = vx(8, 3)[0], T_CUT = LN(11).t1, T_BONK = vx(13, 2)[0] + 0.1;
const sceneAt = (t) => t < LN(2).t0 - 0.2 ? 'chaos' : t < LN(3).t0 - 0.15 ? 'crime' : t < LN(4).t0 - 0.15 ? 'sofa' : t < T_STREET ? 'remote' : t < LN(7).t0 - 0.15 ? 'street'
  : t < LN(8).t0 - 0.15 ? 'shake' : t < LN(12).t0 - 0.1 ? 'mute' : t < LN(14).t0 - 0.2 ? 'pocket' : 'balc';
// ---------- helpers ----------
function pose(c, p, rotY, ps, eyes, mouth, opts, who) { c.root.visible = true; c.root.position.copy(p); c.root.rotation.set(0, rotY, 0); applyPose(c, who ? talkPose({ ...POSE0, ...ps }, LAST_T, who, 0.35) : { ...POSE0, ...ps }); setFace(c, eyes, (who && talkMouth(LAST_T, who)) || mouth, opts || {}); }
const faceTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const walk = (t, a = 0.55, f = 6.5) => { const s = Math.sin(t * f); return { lL: Math.max(0, s) * a, lR: Math.max(0, -s) * a, aLx: -s * 0.35, aRx: s * 0.35 }; };
let LAST_T = 0;
const handW = (c, r = 1) => c.arms[r].hand.getWorldPosition(V());
// ---------- living-room props ----------
const ctable = new THREE.Group(); ctable.position.set(-0.4, 0, 0.55); room.add(ctable); mesh(box(1.2, 0.06, 0.7), M(0x8a5a2a), 0, 0.45, 0, ctable); for (const [x, z] of [[-0.52, -0.28], [0.52, -0.28], [-0.52, 0.28], [0.52, 0.28]]) mesh(box(0.06, 0.42, 0.06), M(0x6a4220), x, 0.21, z, ctable);
const chalkT = canvasTex(64, 64, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 2; g.setLineDash([4, 2]); g.strokeRect(22, 6, 20, 52); g.beginPath(); g.arc(32, 16, 4, 0, 7); g.stroke(); g.setLineDash([]); g.fillStyle = '#ffd400'; g.font = 'bold 9px sans-serif'; g.fillText('١', 6, 12); });
const chalk = mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ map: chalkT, transparent: true }), 0.15, 0.485, 0, ctable); chalk.rotation.x = -Math.PI / 2;
mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ color: 0x5a3a1a, transparent: true, opacity: 0.35 }), -0.32, 0.484, 0.05, ctable).rotation.x = -Math.PI / 2;
const tapeT = canvasTex(128, 16, (g) => { g.fillStyle = '#ffd400'; g.fillRect(0, 0, 128, 16); g.fillStyle = '#111'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.fillText('مسرح الجريمة  •  CRIME SCENE  •  ممنوع', 64, 12); });
const tapes = []; for (const [x, z, r, y] of [[-0.4, 0.15, 0.25, 0.62], [-0.4, 0.95, -0.15, 0.55]]) { const tp = mesh(new THREE.PlaneGeometry(2.4, 0.13), new THREE.MeshBasicMaterial({ map: tapeT, side: THREE.DoubleSide }), x, y, z, room); tp.rotation.y = r; tapes.push(tp); }
const cushA = [0, 1, 2].map(i => mesh(box(0.42, 0.14, 0.42), M([0xd8231b, 0xe0a020, 0x2a6ad8][i]), 0, 0, 0, room));
// hanging lamp (swings when the building shakes)
const lampPiv = new THREE.Group(); lampPiv.position.set(0.3, 3.2, -0.6); room.add(lampPiv); mesh(cyl(0.008, 0.008, 0.7, 4), M(0x222222), 0, -0.35, 0, lampPiv); mesh(new THREE.ConeGeometry(0.25, 0.22, 8, 1, true), M(0x2a8a5a, { side: THREE.DoubleSide }), 0, -0.78, 0, lampPiv); mesh(new THREE.SphereGeometry(0.07, 6, 4), new THREE.MeshBasicMaterial({ color: 0xfff0c0 }), 0, -0.84, 0, lampPiv);
// THE NUCLEAR REMOTE 3000 (big), the old remote (in Ibrahim's pocket)
const nuke = new THREE.Group(); scene.add(nuke); mesh(box(0.13, 0.46, 0.06), P(0x8a8e96, { shininess: 100 }), 0, 0.12, 0, nuke); mesh(box(0.1, 0.12, 0.012), new THREE.MeshBasicMaterial({ color: 0x3df05a }), 0, 0.24, 0.033, nuke);
for (let i = 0; i < 6; i++) mesh(cyl(0.012, 0.012, 0.012, 6), P([0xffd400, 0x2a6ad8, 0xf0f0f0][i % 3]), -0.03 + (i % 3) * 0.03, 0.08 - Math.floor(i / 3) * 0.04, 0.034, nuke).rotation.x = Math.PI / 2;
const nukeBtn = mesh(cyl(0.035, 0.035, 0.025, 10), new THREE.MeshBasicMaterial({ color: 0xff2020 }), 0, -0.02, 0.035, nuke); nukeBtn.rotation.x = Math.PI / 2;
mesh(cyl(0.008, 0.008, 0.35, 4), P(0xcccccc), 0.04, 0.52, 0, nuke); mesh(new THREE.SphereGeometry(0.02, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff3a2a }), 0.04, 0.7, 0, nuke); const nukeGlow = glow(nuke, 0x3df05a, 0.6, 0, 0.2, 0.05);
const oldRem = new THREE.Group(); dad.hips.add(oldRem); oldRem.position.set(0.21, 0.02, 0.1); oldRem.rotation.z = -0.15; mesh(box(0.05, 0.2, 0.025), P(0x1a1a1a), 0, 0, 0, oldRem); for (let i = 0; i < 3; i++) mesh(box(0.012, 0.012, 0.01), M(0xd8231b), 0, 0.06 - i * 0.025, 0.014, oldRem);
const slipper = new THREE.Group(); scene.add(slipper); mesh(box(0.11, 0.03, 0.27), M(0x2a6ad8), 0, 0, 0, slipper); mesh(box(0.11, 0.04, 0.05), M(0xd8231b), 0, 0.03, 0.05, slipper);
const spoon = new THREE.Group(); scene.add(spoon); mesh(box(0.02, 0.16, 0.01), P(0xd8d8d8, { shininess: 120 }), 0, 0, 0, spoon); mesh(new THREE.SphereGeometry(0.03, 6, 4), P(0xd8d8d8, { shininess: 120 }), 0, 0.09, 0, spoon);
const sock = mesh(box(0.08, 0.2, 0.05), M(0xf0f0f0), 0, 0, 0, scene);
const stars = []; for (let i = 0; i < 5; i++) stars.push(mesh(new THREE.OctahedronGeometry(0.05, 0), new THREE.MeshBasicMaterial({ color: 0xffe14a }), 0, 0, 0, scene));
const blanketT = canvasTex(16, 16, (g) => { g.fillStyle = '#8a2a2a'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#c8a040'; g.fillRect(0, 6, 16, 2); g.fillRect(6, 0, 2, 16); g.fillStyle = '#5a1a1a'; g.fillRect(0, 12, 16, 1); });
const dadBlanket = new THREE.Group(); dad.root.add(dadBlanket); mesh(cyl(0.3, 0.46, 1.25, 8), M(0xffffff, { map: blanketT }), 0, 0.85, 0, dadBlanket); mesh(new THREE.SphereGeometry(0.36, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), M(0xffffff, { map: blanketT }), 0, 1.42, -0.06, dadBlanket); dadBlanket.visible = false;
// ---------- the TV ----------
function myTV(t) { const g = tvTex.userData.g; g.imageSmoothingEnabled = false;
  if (t < T_TVON || t > LN(12).t0 + 9) { for (let i = 0; i < 300; i++) { const v = (hash(Math.floor(t * 12) * 977 + i) * 255) | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect((i * 37) % 128, ((i * 53) % 96), 8, 6); } }
  else { g.fillStyle = '#5a2a3a'; g.fillRect(0, 0, 128, 96); g.fillStyle = '#d8a878'; g.beginPath(); g.arc(44, 42, 12, 0, 7); g.arc(86, 46, 12, 0, 7); g.fill(); g.fillStyle = '#1a1a1a'; g.fillRect(32, 54, 24, 30); g.fillStyle = '#f4f4f0'; g.fillRect(74, 58, 24, 30);
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 80, 128, 16); g.fillStyle = '#ffd400'; g.font = '11px sans-serif'; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText('المسلسل • الحلقة ٣٠', 64, 92); }
  tvTex.needsUpdate = true; }
// ---------- street (Abu Samir's car runs away) ----------
const carGlow = [glow(SC.g, 0xfff4c0, 1.4, 2.95, 0.82, -0.75), glow(SC.g, 0xfff4c0, 1.4, 2.95, 0.82, 0.75)]; const carL = new THREE.PointLight(0xfff0c0, 0, 9, 1.5); carL.position.set(3.6, 0.9, 0); SC.g.add(carL);
const balcL = new THREE.PointLight(0xffd8a0, 0, 6, 1.4); balcL.position.set(1.2, 2.3, 1.6); scene.add(balcL);
const P_HOME = V(0.55, 0, -0.75), P_MOM = V(-0.75, 0, -0.55);
function streetLight() { fixedLight(V(SX, 0, 0), 0x4a5a90, 0x18182a, 0.72, 0x8a98d0, 0.3, 0x0c1634, 0x0c1634, 30, 170); lampLights.forEach(l => l.intensity = 1.5); }
function stateAt(t) {
  LAST_T = t; const S = sceneAt(t);
  [dad, mom, son, samir].forEach(c => c.root.visible = false); [nuke, slipper, spoon, sock, ...cushA, ...stars, ...tapes].forEach(o => o.visible = false); chalk.visible = false; dadBlanket.visible = false; oldRem.visible = true; lampPiv.rotation.z = 0; nukeGlow.visible = false;
  const home = S !== 'street' && S !== 'balc'; room.visible = home; balcony.visible = S === 'balc'; street.visible = S === 'street'; SC.g.visible = S === 'street'; tuk.g.visible = parked.forEach ? S === 'street' : false; parked.forEach(c => c.g.visible = S === 'street');
  if (home) { homeLight(); tvLight.intensity = 2.5; myTV(t); } else if (S === 'street') streetLight(); else { fixedLight(V(0, 0, 0), 0x5a6aa0, 0x202030, 1.05, 0x8a98d0, 0.4, 0x0c1634, 0x0c1634, 20, 120); }
  balcL.intensity = S === 'balc' ? 1.4 : 0; laundry.forEach(l => l.visible = false);
  const holdN = (c) => { nuke.visible = true; nukeGlow.visible = true; nuke.position.copy(handW(c)); nuke.rotation.set(0, c.root.rotation.y, 0); };
  if (S === 'chaos') { pose(mom, V(-0.2, 0, -0.9), 0.15, { aLz: 1.2 + Math.sin(t * 7) * 0.4, eL: 0.6, aRx: 1.4 + Math.sin(t * 9) * 0.5, eR: 0.4, hx: -0.1 }, 'angry', 'scream', {}, 'mom');
    cushA.forEach((c, i) => { c.visible = true; const u = ((t * 0.9 + i * 0.33) % 1); c.position.set(-0.2 + (i - 1) * 1.4 * u, 1.5 + 1.6 * u - 2.6 * u * u, -0.9 + 1.2 * u); c.rotation.set(t * 5 + i, t * 4, 0); }); }
  if (S === 'crime') { chalk.visible = true; tapes.forEach(o => o.visible = true); }
  if (S === 'sofa') { const k = easeOut(seg(t, LN(3).t0 - 0.15, LN(3).t0 + 0.6)); const p = V(-1.0, 0, 1.25 - 0.55 * k); pose(son, p, Math.PI, { bend: 1.3 * (1 - k), y: -0.5 * (1 - k), aLx: 1.0, eL: 1.0, aRx: 1.0, eR: 1.0, aLz: 0.3, aRz: 0.3 }, 'tired', 'flat', {}, 'son');
    slipper.visible = spoon.visible = sock.visible = true; slipper.position.copy(handW(son, 0)).add(V(0, 0.08, 0)); slipper.rotation.set(1.2, 0, 0.3); spoon.position.copy(handW(son)).add(V(0.05, 0.08, 0)); sock.position.copy(handW(son)).add(V(-0.06, 0.1, 0.02)); sock.rotation.z = 0.4;
    pose(mom, V(0.4, 0, -0.6), faceTo(V(0.4, 0, -0.6), p), { aLz: 0.9, eL: 1.6, aRz: 0.9, eR: 1.6 }, 'angry', 'frown', {}); }
  if (S === 'remote' || S === 'shake' || S === 'mute' || S === 'pocket') {
    const pressing = (S === 'remote' && inT(t, T_PRESS - 0.3, T_PRESS + 0.4)) || (S === 'mute' && inT(t, vx(8, 2)[0], T_MUTE + 0.3));
    const aiming = S === 'mute' && t > LN(10).t0 - 0.1; const bliss = S === 'mute' && inT(t, LN(9).t0 - 0.15, LN(10).t0 - 0.1);
    let dp = { aRx: 1.25, eR: 0.7, aLz: 0.4 }; let eyes = 'sparkle', mouth = 'grin';
    if (S === 'remote' && t < LN(4).t1 && t > LN(4).t0) dp = { aRx: 1.9, eR: 0.3, aLz: 1.0, eL: 0.5 };
    if (pressing) { dp = { aRx: 1.35, eR: 0.9, hx: 0.25 }; eyes = 'menace'; mouth = 'grin'; }
    if (S === 'shake') { dp = { aRx: 1.3, eR: 0.7, aLz: 0.6, hy: Math.sin(t * 25) * 0.08 }; eyes = 'wide'; mouth = 'grin'; }
    if (bliss) { dp = { aRx: 0.6, eR: 0.9, aLz: 0.3, hx: -0.15, hz: 0.12 }; eyes = 'closed'; mouth = 'smile'; }
    if (aiming) { dp = { aRx: 1.55, eR: 0.0, hx: t < LN(11).t0 ? -0.45 : -0.05 }; eyes = 'angry'; mouth = 'flat'; }
    if (S === 'pocket') { dp = t < T_BONK ? { aLz: 0.3, aRx: 0.9, eR: 0.6 } : { aLz: 0.8, aRz: 0.8, hz: 0.2 + Math.sin(t * 6) * 0.1 }; eyes = t < T_BONK ? 'wide' : 'dizzy'; mouth = t < T_BONK ? 'o' : 'flat'; }
    pose(dad, P_HOME, Math.PI * 0 + (S === 'pocket' ? 0.25 : 0), dp, eyes, mouth, { stache: true }, 'dad'); holdN(dad);
    // Om Hamada: shouting, then muted (mouth goes on, no sound), then the slipper
    const muted = t > T_MUTE && t < LN(12).t0 - 0.1; const momTalk = muted ? (Math.sin(t * 17) > 0 ? 'scream' : 'frown') : null;
    let mp = { aLz: 0.9, eL: 1.6, aRz: 0.9, eR: 1.6 }; if (S === 'shake') mp = { aLz: 1.3 + Math.sin(t * 9) * 0.2, eL: 0.5, aRx: 1.3, eR: 0.3, hy: Math.sin(t * 22) * 0.1 }; if (muted) mp = { aLx: 1.1 + Math.sin(t * 6) * 0.5, eL: 0.5, aRz: 1.4 + Math.sin(t * 8) * 0.3, eR: 0.6 };
    if (S === 'pocket' && t > LN(13).t0 - 0.2) { const k = seg(t, T_BONK - 0.35, T_BONK); mp = { aRx: 2.6 - 1.4 * easeIn(k), eR: 0.4, aRz: -0.2, aLz: 0.6 }; }
    if (!(S === 'remote' && t < LN(4).t1)) pose(mom, P_MOM, faceTo(P_MOM, P_HOME) + (S === 'mute' && !muted ? 0 : 0) - 0.5, mp, S === 'remote' ? 'side' : 'angry', momTalk || 'frown', {}, muted ? null : 'mom');
    if (S === 'pocket' && t > LN(13).t0 - 0.2) { slipper.visible = true; slipper.position.copy(handW(mom)).add(V(0, 0.12, 0)); slipper.rotation.set(0.3, mom.root.rotation.y, 0); }
    if (S === 'pocket' && t > T_BONK) stars.forEach((s, i) => { s.visible = true; const a = t * 5 + i * 1.256; const h = headOf(dad); s.position.set(h.x + Math.cos(a) * 0.38, h.y + 0.38, h.z + Math.sin(a) * 0.38); s.rotation.y = t * 6; });
    if (S === 'pocket') pose(son, V(1.45, 0, -0.35), faceTo(V(1.45, 0, -0.35), P_HOME), { aRx: 1.5, eR: 0.1, aRz: -0.15 }, 'tired', 'flat', {}, 'son');
    if (S === 'shake') lampPiv.rotation.z = Math.sin(t * 6) * 0.5;
  }
  if (S === 'street') { SC.lamps.forEach(l => l.material.color.setHex(t > T_CARON ? 0xfff6c0 : 0x5a5a4a)); carGlow.forEach(g => g.visible = t > T_CARON); carL.intensity = t > T_CARON ? 2 : 0;
    const go = Math.max(0, t - (LN(6).t0 - 0.3)); SC.g.position.set(SX - 7.5 + 1.2 * go * go * 0.5 + 1.0 * go, 0, 3.5); SC.g.rotation.y = 0;
    if (t > LN(6).t0 - 0.5) { const sp = V(SX - 10.2 + 2.6 * go, 0, 2.2); pose(samir, sp, Math.PI / 2, { ...walk(t, 0.7, 10), aLz: 1.6 + Math.sin(t * 9) * 0.3, eL: 0.5, aRz: 1.3, eR: 0.5, bend: 0.2 }, 'wide', 'scream', { stache: true, stacheColor: '#eeeeee' }, 'samir'); } }
  if (S === 'balc') { pose(dad, V(0.3, 0, 0.55), 0, { aLx: 0.9, eL: 1.4, aRx: 0.9, eR: 1.4, hy: Math.sin(t * 30) * 0.03 }, t > LN(15).t0 - 0.1 ? 'smug' : 'tired', t > LN(15).t0 - 0.1 ? 'smile' : 'frown', { stache: true }, 'dad'); dadBlanket.visible = true; oldRem.visible = false; }
}
function shotAt(t) {
  const S = sceneAt(t); const sh = (a) => V(Math.sin(t * 41) * a, Math.sin(t * 37 + 1) * a, 0);
  if (S === 'chaos') { faceCam(mom, 2.3, 0.3, 0.1, 54, -0.05); return; }
  if (S === 'crime') { const k = easeInOut(seg(t, LN(2).t0 - 0.2, LN(2).t1)); cam(V(-0.1 - 0.3 * k, 1.7 - 0.5 * k, 2.4 - 1.0 * k), V(-0.25, 0.45, 0.55), 50); return; }
  if (S === 'sofa') { cam(V(-0.4, 1.3, -1.9), V(-0.9, 0.85, 0.9), 54); return; }
  if (S === 'remote') { if (t < LN(5).t0 - 0.2) { faceCam(dad, 2.3, -0.3, 0.1, 52, -0.1); return; } if (t < T_TVON) { faceCam(dad, 1.7, 0.55, 0.0, 48, 0.2); return; } cam(V(-2.4, 1.6, -0.6), V(-0.05, 1.0, -3.24), 52); return; }
  if (S === 'street') { if (t < LN(6).t0 - 0.3) { cam(V(SX - 3.5, 1.4, -1.2), V(SX - 6.5, 0.9, 3.5), 54); return; } const c = SC.g.position; cam(V(c.x - 5.5, 1.7, -2.8), V(c.x - 2.5, 0.9, 3.0), 58); return; }
  if (S === 'shake') { const p = V(0.0, 1.7, 2.6).add(sh(0.06)); cam(p, V(-0.1, 1.5, -0.6).add(sh(0.04)), 58); return; }
  if (S === 'mute') { if (t < T_MUTE - 0.1) { faceCam(dad, 1.6, 0.55, 0.0, 46, 0.22); return; }
    if (t < LN(9).t0 - 0.15) { faceCam(mom, 2.0, 0.2, 0.1, 52, -0.05); return; }
    if (t < LN(10).t0 - 0.1) { cam(V(1.3, 1.6, 2.2), V(0.0, 1.45, -0.6), 52); return; }
    const h = headOf(dad); cam(h.clone().add(V(0.1, 0.0, 1.9)), h.clone().add(V(0, -0.15, 0)), 52); return; }
  if (S === 'pocket') { if (t < LN(13).t0 - 0.2) { const p = oldRem.getWorldPosition(V()); cam(p.clone().add(V(0.55, 0.3, 1.0)), p.clone().add(V(0, 0.1, 0)), 44); return; } cam(V(0.0, 1.6, 2.5), V(-0.1, 1.35, -0.6), 54); return; }
  if (S === 'balc') { if (t < LN(15).t0 - 0.2) { const k = easeInOut(seg(t, LN(14).t0 - 0.2, LN(15).t0)); cam(V(0.3 + 1.5 * (1 - k), 1.6 + 0.6 * (1 - k), 4.2 - 1.0 * k), V(0.3, 1.2, 0), 52); return; } faceCam(dad, 2.3, -0.2, 0.1, 54, -0.12); return; }
}
// ---------- 2D ----------
function drawMute(g, x, y, s, col = '#ff3a2a') { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = 'rgba(0,0,0,0.7)'; g.beginPath(); g.arc(0, 0, 40, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(-22, -10, 12, 20); g.beginPath(); g.moveTo(-10, -10); g.lineTo(6, -24); g.lineTo(6, 24); g.lineTo(-10, 10); g.fill(); g.strokeStyle = col; g.lineWidth = 6; g.beginPath(); g.moveTo(12, -12); g.lineTo(30, 12); g.moveTo(30, -12); g.lineTo(12, 12); g.stroke(); g.restore(); }
function toScr(p) { const v = p.clone().project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }
const _portrait = portrait;
portrait = function (g, x, y, who, t, S = 64) { if (who !== 'narr') return _portrait(g, x, y, who, t, S); const u = S / 64; const angry = LN(11) && t > LN(11).t0 - 0.1 && t < T_CUT + 2; g.save(); g.translate(x + (angry ? Math.sin(t * 60) * 3 : 0), y); g.scale(u, u);
  g.fillStyle = angry ? '#8a0a0a' : '#1a1a22'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(0, 0, 64, 64);
  const on = speakerAt(t) === 'narr' && envAt(t) > 0.1; g.fillStyle = angry ? '#ff5a4a' : on ? '#d8d8e0' : '#a8a8b0'; g.beginPath(); g.ellipse(32, 24, 11, 15, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 0; i < 4; i++) g.fillRect(22, 14 + i * 5, 20, 1.5);
  g.strokeStyle = '#ccc'; g.lineWidth = 3; g.beginPath(); g.arc(32, 28, 16, 0.1, Math.PI - 0.1); g.stroke(); g.fillStyle = '#888'; g.fillRect(30, 44, 4, 10); g.fillRect(22, 54, 20, 4); if (on) { g.strokeStyle = angry ? '#ffd400' : '#fff'; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.arc(32, 24, 22, s > 0 ? -0.5 : Math.PI - 0.5, s > 0 ? 0.5 : Math.PI + 0.5); g.stroke(); } } g.restore(); };
function drawCrime(g, t) { if (sceneAt(t) !== 'crime') return; g.save(); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 70, W, 74); arText(g, 'ملف القضية رقم ١', W / 2, 72, 32, '#ffd400', 'center', 'ReemKufi'); pxText(g, 'CASE FILE: THE REMOTE', W / 2, 118, 10, '#ddd', 'center', false); g.restore(); }
window.renderFrame = function (t) {
  const S = sceneAt(t); const frozen = t >= T_CUT && t < LN(12).t0 - 0.1; const ts = frozen ? T_CUT - 0.02 : t;
  stateAt(ts); shotAt(ts); aimShadow(); renderer.render(scene, camera);
  ctx.clearRect(0, 0, W, H);
  if (S === 'crime') { ctx.filter = 'grayscale(0.85) contrast(1.15) brightness(0.9)'; ctx.drawImage(glCanvas, 0, 0); ctx.filter = 'none'; } else if (frozen) { ctx.filter = 'grayscale(1) brightness(0.7)'; ctx.drawImage(glCanvas, 0, 0); ctx.filter = 'none'; } else ctx.drawImage(glCanvas, 0, 0);
  h.clearRect(0, 0, W, H);
  drawCrime(h, t);
  drawInventionV(h, t, LN(4).t0 + 0.9, LN(5).t0 - 0.2, 'الريموت النووي ٣٠٠٠', [['RANGE', 10, '#3df05a'], ['POWER', 10, '#ff3a2a'], ['SAFETY', 1, '#ffd400']]);
  // mute icon over Om Hamada while she is muted
  if (t > T_MUTE && t < LN(12).t0 - 0.1 && (S === 'mute') && mom.root.visible && !frozen) { const [x, y] = toScr(headOf(mom).add(V(0, 0.55, 0))); drawMute(h, x, y, 0.7 + 0.1 * easeBack(seg(t, T_MUTE, T_MUTE + 0.3))); }
  if (frozen) { drawMute(h, W / 2, 330, 1.6); pxText(h, 'NARRATOR: MUTED', W / 2, 420, 14, '#ff3a2a', 'center'); }
  const cur = LINES.find(l => t >= l.t0 - 0.05 && t < l.t1 + Math.min(0.45, l.gap_after));
  if (frozen) drawDialogueV(h, T_CUT - 0.02); else if (cur && cur.s !== 'anno') drawDialogueV(h, t);
  if (t >= LN(14).t0 - 0.2 && t < LN(16).t0) { const k = easeBack(seg(t, LN(14).t0, LN(14).t0 + 0.35)); h.save(); h.translate(W / 2, 140); h.scale(k, k); h.fillStyle = 'rgba(0,0,30,0.85)'; h.fillRect(-170, -40, 340, 80); h.strokeStyle = '#ffd400'; h.lineWidth = 2; h.strokeRect(-170, -40, 340, 80); arText(h, 'ليالي البلكونة', 40, -38, 28, '#fff', 'center'); const n = t > vx(14, 4)[0] ? 48 : 47; pxText(h, String(n), -110, -14, 26, n > 47 ? '#3df05a' : '#ffd400', 'center'); if (n > 47) pxText(h, '+1', -60, -30, 12, '#3df05a', 'center'); h.restore(); }
  drawEndV(h, t, LN(16).t0, 'REMOTE: FOUND', 'الريموت النووي', [['REMOTE', 'اتلقى', vx(16, 1)[0], '#3df05a'], ['NARRATOR', 'زعلان', vx(16, 3)[0], '#ff3a2a'], ['IBRAHIM', 'ميوت', vx(16, 5)[0], '#ffd400']], DUR);
  ctx.drawImage(hud, 0, 0); vignette(ctx, S === 'crime' ? 0.55 : 0.3);
  if (t < 0.4) { ctx.fillStyle = `rgba(0,0,0,${1 - t / 0.4})`; ctx.fillRect(0, 0, W, H); }
  return true;
};
window.frameData = () => out.toDataURL('image/png');
window.DUR = DUR;
document.fonts.load('10px PS2P').then(() => document.fonts.load('20px Lalezar', 'ع')).then(() => document.fonts.load('700 20px ReemKufi', 'ع')).then(() => { enableShadows(); window.READY = true; });
