// Magpye Map VR (Meta Quest browser, WebXR) — two rooms:
//  1. Map: a round table map of the Wigan area with a pin for every public place. Point and pull the trigger to read about it.
//  2. Cinema: a big screen showing the story films we host ourselves (/api/file/...). AI pictures and narrators are labelled.
// Works without a headset too (drag to look around, click to choose). Data comes from /vr/places.json and /vr/films.json,
// written by site/build.mjs. Bundled with esbuild into vr/vr.bundle.js (see vr/README.md).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { VRButton } from 'three/examples/jsm/webxr/VRButton.js';

const CENTRE = { lat: 53.545, lng: -2.632 }; // Wigan town centre
const RADIUS_KM = 30, TABLE_R = 1.2, M_PER_KM = TABLE_R / RADIUS_KM;
const CAT_COLOURS = { 'Quest site': 0xb3261e, Heritage: 0x8d6e63, 'Mining heritage': 0x424242, Memorial: 0x5c6bc0, Museum: 0x7b1fa2, 'Parks and nature': 0x2e7d32, 'Public art': 0xef6c00, 'Suggested by locals': 0x00838f };
const ZOOM_MIN = 1, ZOOM_MAX = 8;

const app = document.getElementById('vr');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(app.clientWidth, app.clientHeight);
renderer.xr.enabled = true;
app.appendChild(renderer.domElement);
const vrb = VRButton.createButton(renderer); document.getElementById('vrbtn').appendChild(vrb);
if (!('xr' in navigator)) vrb.hidden = true; // no headset support in this browser: the page still works as a 3D view
else navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (!ok) vrb.hidden = true; }).catch(() => { vrb.hidden = true; });

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x10151f);
const camera = new THREE.PerspectiveCamera(70, app.clientWidth / app.clientHeight, 0.05, 100);
camera.position.set(0, 1.9, 0.9);
scene.add(new THREE.HemisphereLight(0xffffff, 0x334455, 2.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.2); sun.position.set(2, 5, 2); scene.add(sun);

const orbit = new OrbitControls(camera, renderer.domElement);
orbit.target.set(0, 0.85, -1.2); orbit.enableDamping = true; orbit.maxDistance = 6; orbit.minDistance = 0.3; orbit.update();

// ---------- text panels drawn on a canvas
function wrap(ctx, text, maxW) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const w of para.split(' ')) {
      const t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
    }
    out.push(line);
  }
  return out;
}
function panel(w, h, px = 1024) {
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  mesh.userData.draw = (fn) => { const ctx = c.getContext('2d'); ctx.clearRect(0, 0, c.width, c.height); fn(ctx, c.width, c.height); tex.needsUpdate = true; };
  return mesh;
}
function roundRect(ctx, x, y, w, h, r, fill) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); }

const clickable = [];
function button(label, w, h, onPress, colour = '#b3261e') {
  const b = panel(w, h, 512);
  let hovering = false;
  const paint = (hover) => (hovering = hover, b.userData.draw((ctx, W, H) => {
    roundRect(ctx, 4, 4, W - 8, H - 8, H / 3, hover ? '#ffffff' : colour);
    ctx.fillStyle = hover ? colour : '#ffffff'; ctx.font = `bold ${Math.round(H * 0.42)}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, W / 2, H / 2 + 2);
  }));
  paint(false);
  b.userData.hover = paint; b.userData.press = onPress;
  b.userData.setLabel = (t) => { label = t; paint(hovering); };
  clickable.push(b);
  return b;
}

// ---------- room switcher (always in view, low on the left)
const switcher = new THREE.Group(); switcher.position.set(-0.95, 1.05, -0.75); switcher.rotation.y = 0.6; scene.add(switcher);
const mapBtn = button('🗺  Map', 0.42, 0.12, () => setRoom('map')); mapBtn.position.y = 0.08; switcher.add(mapBtn);
const cineBtn = button('🎬  Cinema', 0.42, 0.12, () => setRoom('cinema'), '#1f2a44'); cineBtn.position.y = -0.08; switcher.add(cineBtn);

// ---------- MAP ROOM
const mapRoom = new THREE.Group(); scene.add(mapRoom);
const floor = new THREE.Mesh(new THREE.CircleGeometry(8, 48), new THREE.MeshStandardMaterial({ color: 0x1b2333 }));
floor.rotation.x = -Math.PI / 2; mapRoom.add(floor);
const table = new THREE.Group(); table.position.set(0, 0.85, -1.2); mapRoom.add(table);
const top = new THREE.Mesh(new THREE.CylinderGeometry(TABLE_R + 0.06, TABLE_R + 0.06, 0.05, 64), new THREE.MeshStandardMaterial({ color: 0x5d4037 }));
top.position.y = -0.03; table.add(top);
const zoomable = new THREE.Group(); table.add(zoomable);
const land = new THREE.Mesh(new THREE.CircleGeometry(TABLE_R, 64), new THREE.MeshStandardMaterial({ color: 0x3f6b3a }));
land.rotation.x = -Math.PI / 2; land.position.y = 0.001; zoomable.add(land);
for (const km of [5, 10, 20]) { // distance rings
  const ring = new THREE.Mesh(new THREE.RingGeometry(km * M_PER_KM - 0.002, km * M_PER_KM + 0.002, 96), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.002; zoomable.add(ring);
}
const toXZ = (lat, lng) => ({ x: (lng - CENTRE.lng) * 111.32 * Math.cos(CENTRE.lat * Math.PI / 180) * M_PER_KM, z: -(lat - CENTRE.lat) * 110.57 * M_PER_KM });

const info = panel(1.0, 0.62); info.position.set(0, 1.62, -2.0); mapRoom.add(info);
function showPlace(p) {
  info.userData.draw((ctx, W, H) => {
    roundRect(ctx, 0, 0, W, H, 28, 'rgba(255,255,255,0.96)');
    ctx.fillStyle = '#b3261e'; ctx.font = 'bold 30px sans-serif'; ctx.fillText((p.cat || 'Place').toUpperCase(), 40, 62);
    ctx.fillStyle = '#10151f'; ctx.font = 'bold 54px Georgia, serif';
    let y = 130; for (const l of wrap(ctx, p.name, W - 80).slice(0, 2)) { ctx.fillText(l, 40, y); y += 62; }
    ctx.font = '32px sans-serif'; ctx.fillStyle = '#333';
    for (const l of wrap(ctx, p.about || '', W - 80).slice(0, 8)) { ctx.fillText(l, 40, y + 10); y += 42; }
    ctx.fillStyle = '#b3261e'; ctx.font = '26px sans-serif'; ctx.fillText('More: themagpyemap.co.uk/places/' + p.slug, 40, H - 34);
  });
}
function showWelcome() {
  info.userData.draw((ctx, W, H) => {
    roundRect(ctx, 0, 0, W, H, 28, 'rgba(255,255,255,0.96)');
    ctx.fillStyle = '#b3261e'; ctx.font = 'bold 30px sans-serif'; ctx.fillText('THE MAGPYE MAP IN VR', 40, 62);
    ctx.fillStyle = '#10151f'; ctx.font = 'bold 54px Georgia, serif'; ctx.fillText('Wigan and around', 40, 130);
    ctx.font = '32px sans-serif'; ctx.fillStyle = '#333';
    let y = 190;
    for (const l of wrap(ctx, 'Point at a pin and pull the trigger to read about it. Right thumbstick up and down to zoom, left thumbstick to slide the map. Rings show 5, 10 and 20 km from Wigan town centre.', W - 80)) { ctx.fillText(l, 40, y); y += 42; }
  });
}
showWelcome();

const hoverTag = panel(0.5, 0.08, 512); hoverTag.visible = false; scene.add(hoverTag);
const headGeo = new THREE.SphereGeometry(0.012, 12, 8), stemGeo = new THREE.CylinderGeometry(0.0025, 0.0025, 0.05, 6);
const stemMat = new THREE.MeshStandardMaterial({ color: 0xdddddd });
async function loadPlaces() {
  const list = await (await fetch('/vr/places.json')).json();
  for (const [name, slug, lat, lng, cat, about] of list) {
    const { x, z } = toXZ(lat, lng);
    const pin = new THREE.Group(); pin.position.set(x, 0, z);
    const stem = new THREE.Mesh(stemGeo, stemMat); stem.position.y = 0.025; pin.add(stem);
    const head = new THREE.Mesh(headGeo, new THREE.MeshStandardMaterial({ color: CAT_COLOURS[cat] || 0xb3261e, emissive: 0x000000 }));
    head.position.y = 0.055; pin.add(head);
    const place = { name, slug, cat, about };
    head.userData.place = place;
    head.userData.hover = (on) => {
      head.material.emissive.setHex(on ? 0x664400 : 0x000000); head.scale.setScalar(on ? 1.6 : 1);
      hoverTag.visible = on;
      if (on) {
        head.getWorldPosition(hoverTag.position); hoverTag.position.y += 0.06;
        hoverTag.userData.draw((ctx, W, H) => { roundRect(ctx, 0, 0, W, H, 18, 'rgba(16,21,31,0.9)'); ctx.fillStyle = '#fff'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(name.length > 26 ? name.slice(0, 25) + '…' : name, W / 2, H / 2 + 2); });
      }
    };
    head.userData.press = () => showPlace(place);
    clickable.push(head);
    zoomable.add(pin);
  }
  const centre = panel(0.18, 0.05, 256); centre.position.set(0, 0.11, 0); centre.userData.draw((ctx, W, H) => { roundRect(ctx, 0, 0, W, H, 14, '#b3261e'); ctx.fillStyle = '#fff'; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Wigan', W / 2, H / 2 + 2); });
  zoomable.add(centre);
}
let zoom = 1;
function setZoom(z) { zoom = THREE.MathUtils.clamp(z, ZOOM_MIN, ZOOM_MAX); zoomable.scale.set(zoom, zoom, zoom); hoverTag.visible = false; }
const zoomRow = new THREE.Group(); zoomRow.position.set(0.95, 1.05, -0.75); zoomRow.rotation.y = -0.6; mapRoom.add(zoomRow);
const zin = button('＋ Zoom in', 0.42, 0.12, () => setZoom(zoom * 1.5)); zin.position.y = 0.08; zoomRow.add(zin);
const zout = button('－ Zoom out', 0.42, 0.12, () => { setZoom(zoom / 1.5); if (zoom === 1) zoomable.position.set(0, 0, 0); }, '#1f2a44'); zout.position.y = -0.08; zoomRow.add(zout);

// ---------- CINEMA ROOM
const cinema = new THREE.Group(); cinema.visible = false; scene.add(cinema);
const hall = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 14), new THREE.MeshStandardMaterial({ color: 0x2a0f12, side: THREE.BackSide }));
hall.position.set(0, 3, -3); cinema.add(hall);
const video = document.createElement('video');
video.playsInline = true; video.preload = 'metadata'; video.crossOrigin = 'anonymous';
const vtex = new THREE.VideoTexture(video); vtex.colorSpace = THREE.SRGBColorSpace;
const SCREEN_H = 3.4;
const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN_H * 9 / 16, SCREEN_H), new THREE.MeshBasicMaterial({ color: 0x000000 }));
screen.position.set(0, 2.6, -4.5); cinema.add(screen);
const frame = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN_H * 9 / 16 + 0.12, SCREEN_H + 0.12), new THREE.MeshStandardMaterial({ color: 0x111111 }));
frame.position.set(0, 2.6, -4.51); cinema.add(frame);
const title = panel(1.4, 0.36); title.position.set(0, 0.7, -2.2); title.rotation.x = -0.45; cinema.add(title);
let films = [], current = 0;
const playBtn = button('▶  Play', 0.36, 0.12, () => togglePlay());
function drawTitle() {
  const f = films[current]; if (!f) return;
  title.userData.draw((ctx, W, H) => {
    roundRect(ctx, 0, 0, W, H, 24, 'rgba(16,21,31,0.92)');
    ctx.fillStyle = '#ffcf6b'; ctx.font = 'bold 30px sans-serif'; ctx.fillText(`FILM ${current + 1} OF ${films.length}`, 36, 56);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 50px Georgia, serif'; ctx.fillText(f.t.length > 38 ? f.t.slice(0, 37) + '…' : f.t, 36, 122);
    ctx.fillStyle = '#c9cfdb'; ctx.font = '28px sans-serif'; ctx.fillText(f.ai ? 'AI pictures and AI narrator. Facts from the Magpye Map.' : 'The Cross Community Network', 36, 172);
  });
}
function loadFilm(i) {
  current = (i + films.length) % films.length;
  video.pause(); video.src = films[current].v; video.load();
  screen.material.map = null; screen.material.color.setHex(0x000000); screen.material.needsUpdate = true;
  if (films[current].c) new THREE.TextureLoader().load(films[current].c, (t) => { if (video.paused) { t.colorSpace = THREE.SRGBColorSpace; screen.material.map = t; screen.material.color.setHex(0xffffff); screen.material.needsUpdate = true; } });
  setPlayLabel(false); drawTitle();
}
function setPlayLabel(playing) { playBtn.userData.setLabel(playing ? '❚❚  Pause' : '▶  Play'); }
function togglePlay() {
  if (!films.length) return;
  if (video.paused) {
    screen.material.map = vtex; screen.material.color.setHex(0xffffff); screen.material.needsUpdate = true;
    video.play().then(() => setPlayLabel(true)).catch(() => { video.muted = true; video.play().then(() => setPlayLabel(true)); });
  } else { video.pause(); setPlayLabel(false); }
}
video.addEventListener('ended', () => loadFilm(current + 1));
const controlsRow = new THREE.Group(); controlsRow.position.set(0, 0.95, -2.2); controlsRow.rotation.x = -0.35; cinema.add(controlsRow);
const prevBtn = button('◀  Back', 0.36, 0.12, () => loadFilm(current - 1), '#1f2a44'); prevBtn.position.x = -0.42; controlsRow.add(prevBtn);
controlsRow.add(playBtn);
const nextBtn = button('Next  ▶', 0.36, 0.12, () => loadFilm(current + 1), '#1f2a44'); nextBtn.position.x = 0.42; controlsRow.add(nextBtn);
async function loadFilms() { films = await (await fetch('/vr/films.json')).json(); if (films.length) loadFilm(0); }

function setRoom(name) {
  const isMap = name === 'map';
  mapRoom.visible = isMap; cinema.visible = !isMap; hoverTag.visible = false;
  if (isMap) { video.pause(); setPlayLabel(false); orbit.target.set(0, 0.85, -1.2); } else orbit.target.set(0, 2.0, -4.5);
  orbit.update();
}

// ---------- pointing: controllers in VR, mouse or finger on screens
const ray = new THREE.Raycaster(), tmp = new THREE.Matrix4();
const visibleHits = () => clickable.filter(o => { let n = o; while (n) { if (!n.visible) return false; n = n.parent; } return true; });
let hovered = null;
function setHover(o) { if (o === hovered) return; hovered?.userData.hover?.(false); hovered = o; hovered?.userData.hover?.(true); }
const controllers = [0, 1].map(i => {
  const c = renderer.xr.getController(i);
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: 0xffffff }));
  line.scale.z = 4; c.add(line);
  c.addEventListener('selectstart', () => { const hit = pick(c); hit?.userData.press?.(); });
  c.addEventListener('connected', (e) => { c.userData.gamepad = e.data.gamepad; c.userData.hand = e.data.handedness; });
  scene.add(c);
  return c;
});
function pick(c) {
  tmp.identity().extractRotation(c.matrixWorld);
  ray.ray.origin.setFromMatrixPosition(c.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(tmp);
  return ray.intersectObjects(visibleHits(), false)[0]?.object || null;
}
const pointer = new THREE.Vector2(); let downAt = null;
renderer.domElement.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointermove', (e) => {
  const r = renderer.domElement.getBoundingClientRect();
  pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(pointer, camera); setHover(ray.intersectObjects(visibleHits(), false)[0]?.object || null);
});
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return; // a drag, not a tap
  const r = renderer.domElement.getBoundingClientRect();
  pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(pointer, camera); ray.intersectObjects(visibleHits(), false)[0]?.object.userData.press?.();
});

addEventListener('resize', () => { camera.aspect = app.clientWidth / app.clientHeight; camera.updateProjectionMatrix(); renderer.setSize(app.clientWidth, app.clientHeight); });
renderer.xr.addEventListener('sessionstart', () => { orbit.enabled = false; });
renderer.xr.addEventListener('sessionend', () => { orbit.enabled = true; camera.position.set(0, 1.9, 0.9); orbit.update(); });

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (renderer.xr.isPresenting) {
    let best = null;
    for (const c of controllers) { const h = pick(c); if (h) best = h; }
    setHover(best);
    for (const c of controllers) { // thumbsticks: right zooms, left slides the map
      const gp = c.userData.gamepad; if (!gp || !mapRoom.visible) continue;
      const [, , sx = 0, sy = 0] = gp.axes;
      if (c.userData.hand === 'right' && Math.abs(sy) > 0.2) setZoom(zoom * (1 - sy * dt * 1.5));
      if (c.userData.hand === 'left' && (Math.abs(sx) > 0.2 || Math.abs(sy) > 0.2)) { zoomable.position.x -= sx * dt * 0.6; zoomable.position.z -= sy * dt * 0.6; }
    }
  } else orbit.update();
  renderer.render(scene, camera);
});

loadPlaces().catch(() => showPlace({ name: 'Could not load the places', cat: 'Sorry', about: 'Please check your connection and reload the page.', slug: '' }));
loadFilms().catch(() => {});
