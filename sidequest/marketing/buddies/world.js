// Mental Health Buddies: our own blocky 3D town and characters (three.js). renderAt(i) draws frame i of film.json.
import * as THREE from 'three';
const W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 400);
const hemi = new THREE.HemisphereLight(0xdff1ff, 0x6a8f4e, 1.15); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff3dc, 2.1); sun.position.set(20, 40, 25); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 140 }); scene.add(sun, sun.target);
// ---- pixel textures, drawn here (16x16, chunky) ----
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function tex(draw, rep = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); draw(g);
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t;
}
const noise = (base, v) => g => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const k = (rnd() - 0.5) * v; g.fillStyle = `rgb(${base.map(b => Math.max(0, Math.min(255, b + k))).join(',')})`; g.fillRect(x, y, 1, 1); } };
const T = {
  grass: tex(noise([96, 168, 72], 34), 100), dirt: tex(noise([134, 96, 64], 30)), stone: tex(noise([132, 132, 136], 36)),
  road: tex(noise([70, 72, 78], 14), 1), leaves: tex(noise([60, 130, 52], 46)), wood: tex(g => { noise([150, 108, 62], 20)(g); g.fillStyle = 'rgba(70,45,20,.6)'; for (let y = 3; y < 16; y += 4) g.fillRect(0, y, 16, 1); }),
  brick: tex(g => { g.fillStyle = '#a5523f'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#d9cbb4'; for (let y = 0; y < 16; y += 4) { g.fillRect(0, y, 16, 1); for (let x = (y / 4) % 2 ? 0 : 4; x < 16; x += 8) g.fillRect(x, y, 1, 4); } }),
  glass: tex(g => { g.fillStyle = '#9fd3ef'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#e8f7ff'; g.fillRect(2, 2, 3, 6); g.fillStyle = '#5c6670'; g.fillRect(0, 0, 16, 1); g.fillRect(0, 15, 16, 1); g.fillRect(0, 0, 1, 16); g.fillRect(15, 0, 1, 16); }),
  door: tex(g => { g.fillStyle = '#2f6fb0'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#9fd3ef'; g.fillRect(3, 2, 10, 5); g.fillStyle = '#f2c14e'; g.fillRect(12, 9, 2, 2); }),
  ramp: tex(noise([176, 176, 186], 16)), rail: tex(noise([214, 82, 54], 20)),
};
const M = k => new THREE.MeshLambertMaterial({ map: T[k] });
function box(w, h, d, mat, x, y, z, parent = scene, cast = true) {
  const geo = new THREE.BoxGeometry(w, h, d);
  if (mat.isMaterial && mat.map && mat.map.repeat.x === 1) { // repeat the 16px texture once per block on each face
    const uv = geo.attributes.uv, n = geo.attributes.normal;
    for (let i = 0; i < uv.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); const sx = nx > .5 ? d : w, sy = ny > .5 ? d : h; uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy); }
  }
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
// ---- the town ----
const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), M('grass')); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
box(400, 0.06, 5, M('road'), 0, 0.03, -10, scene, false);
for (let x = -190; x < 190; x += 4) box(1.6, 0.07, 0.2, new THREE.MeshLambertMaterial({ color: 0xf4f4f4 }), x, 0.04, -10, scene, false);
box(400, 0.12, 2, M('stone'), 0, 0.06, -13.5, scene, false); // pavement
// school
box(16, 8, 9, M('brick'), 7, 4, -24.5); box(16.6, 0.6, 9.6, M('stone'), 7, 8.3, -24.5);
for (const x of [1.5, 4, 10, 12.5]) for (const y of [2.5, 5.8]) box(1.6, 1.6, 0.2, M('glass'), x, y, -19.95);
box(2.2, 3.4, 0.25, M('door'), 7, 1.7, -19.9); box(4, 0.3, 1.2, M('stone'), 7, 3.8, -19.5);
// houses along the road
const house = (x, z, c) => { box(7, 6, 6, new THREE.MeshLambertMaterial({ color: c }), x, 3, z); box(7.4, 1, 6.4, M('wood'), x, 6.5, z); box(1.4, 1.4, 0.2, M('glass'), x - 1.8, 3.6, z + 3.05); box(1.4, 1.4, 0.2, M('glass'), x + 1.8, 3.6, z + 3.05); };
house(-14, -24, 0xe9d8b4); house(26, -24, 0xd8a7a0); house(40, -24, 0xb9d0e6); house(-28, -24, 0xc7e0b0);
// trees
const tree = (x, z, h = 4) => { box(0.9, h, 0.9, M('wood'), x, h / 2, z); box(4, 3, 4, M('leaves'), x, h + 1, z); box(2.4, 1.4, 2.4, M('leaves'), x, h + 3, z); };
tree(34, -3); tree(22, 4); tree(40, 6); tree(-20, -4); tree(-42, 4); tree(16, -16, 3); tree(-6, -16, 3);
// bench by the tree
const bench = new THREE.Group(); scene.add(bench); bench.position.set(30, 0, 0);
box(3.2, 0.2, 0.9, M('wood'), 0, 0.9, 0, bench); box(3.2, 0.8, 0.18, M('wood'), 0, 1.45, -0.45, bench);
for (const x of [-1.4, 1.4]) box(0.2, 0.9, 0.8, M('stone'), x, 0.45, 0, bench);
// skate park
box(16, 0.15, 12, M('ramp'), -30, 0.07, 0, scene, false);
const ramp = (x, z, rot) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g); for (let i = 0; i < 5; i++) box(3, 0.4 * (i + 1), 0.8, M('ramp'), 0, 0.2 * (i + 1), -i * 0.8, g); };
ramp(-36, -3, 0); ramp(-24, -4, 0); box(5, 0.25, 0.25, M('rail'), -30, 0.9, -4, scene); for (const x of [-32, -28]) box(0.2, 0.8, 0.2, M('rail'), x, 0.45, -4);
// clouds
const clouds = []; for (let i = 0; i < 18; i++) { const c = box(6 + rnd() * 6, 1.2, 4 + rnd() * 3, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x777777 }), -80 + rnd() * 160, 30 + rnd() * 8, -60 + rnd() * 70, scene, false); clouds.push(c); }
// ---- characters ----
function faceTex(skin, hair, long) {
  const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d');
  g.fillStyle = skin; g.fillRect(0, 0, 16, 16); g.fillStyle = hair; g.fillRect(0, 0, 16, 4); g.fillRect(0, 4, 2, long ? 8 : 3); g.fillRect(14, 4, 2, long ? 8 : 3);
  g.fillStyle = 'rgba(230,110,110,.45)'; g.fillRect(2, 10, 2, 1); g.fillRect(12, 10, 2, 1);
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const chars = {};
function makeChar(id, cfg) {
  const s = cfg.tall ? 1.15 : 1, root = new THREE.Group(); root.scale.setScalar(s); scene.add(root);
  const col = c => new THREE.MeshLambertMaterial({ color: c });
  const legL = new THREE.Group(), legR = new THREE.Group(); legL.position.set(-0.2, 1.0, 0); legR.position.set(0.2, 1.0, 0); root.add(legL, legR);
  box(0.38, 1.0, 0.4, col(cfg.pants), 0, -0.5, 0, legL); box(0.38, 1.0, 0.4, col(cfg.pants), 0, -0.5, 0, legR);
  box(0.4, 0.14, 0.46, col('#2b2b2b'), 0, -0.95, 0.03, legL); box(0.4, 0.14, 0.46, col('#2b2b2b'), 0, -0.95, 0.03, legR);
  const body = box(0.8, 1.1, 0.44, col(cfg.shirt), 0, 1.55, 0, root);
  const armL = new THREE.Group(), armR = new THREE.Group(); armL.position.set(-0.58, 2.05, 0); armR.position.set(0.58, 2.05, 0); root.add(armL, armR);
  box(0.32, 0.75, 0.36, col(cfg.shirt), 0, -0.3, 0, armL); box(0.32, 0.75, 0.36, col(cfg.shirt), 0, -0.3, 0, armR);
  box(0.3, 0.32, 0.34, col(cfg.skin), 0, -0.84, 0, armL); box(0.3, 0.32, 0.34, col(cfg.skin), 0, -0.84, 0, armR);
  const head = new THREE.Group(); head.position.set(0, 2.1, 0); root.add(head);
  const long = cfg.hairStyle === 'long', hairM = col(cfg.hair), skinM = col(cfg.skin);
  const faceM = new THREE.MeshLambertMaterial({ map: faceTex(cfg.skin, cfg.hair, long) });
  const hb = box(0.84, 0.84, 0.84, [skinM, skinM, hairM, skinM, faceM, hairM], 0, 0.44, 0, head);
  box(0.9, 0.22, 0.9, hairM, 0, 0.9, 0, head); // hair top
  if (long) box(0.9, 0.9, 0.2, hairM, 0, 0.25, -0.46, head);
  const eyeW = col('#ffffff'), eyeP = col('#1c1c24');
  const eyes = []; for (const x of [-0.19, 0.19]) { const e = new THREE.Group(); e.position.set(x, 0.5, 0.425); head.add(e); box(0.17, 0.17, 0.02, eyeW, 0, 0, 0, e, false); box(0.09, 0.12, 0.03, eyeP, 0.02, -0.01, 0.005, e, false); eyes.push(e); }
  for (const x of [-0.19, 0.19]) box(0.2, 0.04, 0.02, hairM, x, 0.65, 0.428, head, false); // brows
  const mouth = box(0.26, 0.05, 0.02, col('#7a1f2b'), 0, 0.22, 0.428, head, false);
  chars[id] = { root, legL, legR, armL, armR, head, eyes, mouth, s };
}
let F = null;
window.loadFilm = film => { F = film; for (const [id, cfg] of Object.entries(F.cast)) makeChar(id, cfg); };
// ---- choreography ----
const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const lineOf = (si, k) => F.lines.filter(l => l.scene === si)[k];
function place(id, x, z, rotY, opt = {}) { const c = chars[id]; c.vis = true; Object.assign(c, { x, z, rotY, walk: 0, sit: 0, wave: 0, ...opt }); }
function walkTo(id, from, to, t0, t1, f, rotY) {
  const u = ease((f - t0) / (t1 - t0)); const moving = f > t0 && f < t1;
  place(id, lerp(from[0], to[0], u), lerp(from[1], to[1], u), moving ? Math.atan2(to[0] - from[0], to[1] - from[1]) : rotY, { walk: moving ? 1 : 0 });
}
function choreo(si, set, f) {
  const sc = F.scenes[si], a = sc.a; for (const c of Object.values(chars)) c.vis = false;
  let cam = [0, 3, 8], look = [0, 2, 0], sky = [0.56, 0.8, 0.98];
  if (set === 'yard') {
    place('alfie', 6.2, -15.5, 0.25);
    walkTo('ruby', [13, -14.8], [8.2, -15.2], a, a + 45, f, -0.35);
    cam = [7.2, 3.7, -5.2]; look = [7.2, 1.7, -15.3];
  } else if (set === 'bench') {
    const r1 = lineOf(si, 1).a, r3 = lineOf(si, 3).b; sky = [lerp(0.62, 0.56, ease((f - r3) / 60)), lerp(0.66, 0.8, ease((f - r3) / 60)), lerp(0.72, 0.98, ease((f - r3) / 60))];
    place('alfie', 29.4, 0.1, 0, { sit: 1 });
    if (f < r1 + 20) walkTo('ruby', [35, 2.5], [30.7, 0.9], r1 - 50, r1 + 10, f, -0.2);
    else place('ruby', 30.7, 0.1, -0.15, { sit: ease((f - r1 - 20) / 12) });
    cam = [30, 3.2, 8.2]; look = [30, 1.4, 0.2];
  } else if (set === 'school') {
    place('ade', 7.9, -17.8, -0.75); place('alfie', 6.1, -17.0, 0.7); place('ruby', 4.9, -17.4, 0.6);
    if (f < lineOf(si, 1).a) { walkTo('alfie', [2.5, -14], [6.1, -17.0], a, a + 40, f, 0.7); walkTo('ruby', [1.5, -14.4], [4.9, -17.4], a, a + 40, f, 0.6); }
    cam = [6.4, 3.7, -8.2]; look = [6.4, 2.0, -17.4];
  } else if (set === 'park') {
    place('alfie', -30.8, 1.2, 0.3); place('ruby', -29.0, 1.0, -0.3);
    const go = lineOf(si, 1).b - 6; if (f > go) { walkTo('ruby', [-29.0, 1.0], [-22, -2], go, go + 40, f, 1.4); chars.ruby.walk = f < go + 40 ? 1.7 : 0; if (f > go + 15) walkTo('alfie', [-30.8, 1.2], [-24, -1.5], go + 15, go + 55, f, 1.4); }
    cam = [-30, 3.6, 10.5]; look = [-29.8, 1.7, 0.6];
  } else if (set === 'end') {
    place('alfie', -30.9, 2.2, 0.15); place('ruby', -29.1, 2.2, -0.15);
    cam = [-30, 2.2, 8.2]; look = [-30, 3.1, 2.2];
  }
  return { cam, look, sky };
}
// ---- draw a frame ----
const $ = id => document.getElementById(id);
window.renderAt = i => {
  const si = F.scenes.findIndex(s => i >= s.a && i < s.b), sc = F.scenes[si < 0 ? F.scenes.length - 1 : si], S = si < 0 ? F.scenes.length - 1 : si;
  const { cam, look, sky } = choreo(S, sc.set, i);
  const T = i / F.fps;
  scene.background = new THREE.Color(...sky); scene.fog = new THREE.Fog(scene.background, 70, 200);
  clouds.forEach((c, k) => c.position.x = ((c.userData.x0 ??= c.position.x) + T * (0.4 + k % 3 * 0.15) + 90) % 180 - 90);
  // gentle camera drift
  camera.position.set(cam[0] + Math.sin(T * 0.3) * 0.25, cam[1] + Math.sin(T * 0.21) * 0.08, cam[2]); camera.lookAt(...look);
  const speaking = F.lines.find(l => i >= l.a && i <= l.b + 4);
  for (const [id, c] of Object.entries(chars)) {
    c.root.visible = !!c.vis; if (!c.vis) continue;
    const ph = T * 9 * (c.walk > 1 ? 1.4 : 1), sw = c.walk ? Math.sin(ph) * 0.7 : 0, sit = c.sit || 0;
    c.root.position.set(c.x, (c.walk ? Math.abs(Math.cos(ph)) * 0.08 : 0) - sit * 0.1 * c.s, c.z);
    c.root.rotation.y = c.rotY;
    c.legL.rotation.x = -sit * Math.PI / 2 + sw; c.legR.rotation.x = -sit * Math.PI / 2 - sw;
    const m = (F.mouths[id] || [])[i] || 0, talk = m > 0.05;
    c.armL.rotation.x = -sw * 0.8 + (sit ? -0.4 : 0); c.armR.rotation.x = sw * 0.8 + (sit ? -0.4 : 0) + (talk ? -0.35 - 0.25 * Math.sin(T * 5) : 0);
    c.armR.rotation.z = talk ? 0.15 : 0;
    // look at whoever is speaking (or the camera), with a little idle movement
    let yaw = 0; if (speaking && speaking.who !== id && chars[speaking.who] && chars[speaking.who].vis) { const o = chars[speaking.who]; yaw = Math.atan2(o.x - c.x, o.z - c.z) - c.rotY; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); yaw = Math.max(-0.9, Math.min(0.9, yaw)); }
    c.head.rotation.y = yaw + Math.sin(T * 1.3 + c.x) * 0.06; c.head.rotation.x = Math.sin(T * 1.7 + c.z) * 0.04 + (talk ? Math.sin(T * 7) * 0.05 : 0);
    c.mouth.scale.y = 1 + m * 4.2; c.mouth.position.y = 0.22 - m * 0.05;
    const blink = ((i + id.length * 17) % 110) < 4; c.eyes.forEach(e => e.scale.y = blink ? 0.12 : 1);
  }
  renderer.render(scene, camera);
  // words on screen: title, who is talking, captions, helplines card
  $('title').textContent = i < 75 ? F.title : ''; $('title').style.opacity = i < 60 ? 1 : Math.max(0, (75 - i) / 15);
  const L = F.lines.find(l => i >= l.a - 2 && i <= l.b + 8);
  $('cap').firstChild.innerHTML = L ? '<b style="color:#ffd23f">' + ({ alfie: 'Alfie', ruby: 'Ruby', ade: 'Mr Ade' }[L.who] || '') + ':</b> ' + L.text.replace(/[<>&]/g, '') : ''; $('cap').style.display = L ? '' : 'none';
  const name = { alfie: 'Alfie', ruby: 'Ruby', ade: 'Mr Ade' };
  $('who').style.display = 'none';
  const endS = F.scenes[F.scenes.length - 1]; $('endc').style.display = i >= endS.a + 20 ? 'block' : 'none';
  $('ai').style.display = i < 150 || i >= endS.a ? '' : 'none';
};
window.ready = true;
