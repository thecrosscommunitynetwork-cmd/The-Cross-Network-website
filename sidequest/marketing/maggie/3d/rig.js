// Maggie from Steve's own drawing, given real depth: each drawn part is a 3D surface that can turn and beat.
import * as THREE from 'three';
const R = await (await fetch('rig/rig.json')).json();
const [PXW, PXH] = R.size; const S = 4 / PXW, DZ = 0.4;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(PXW, PXH); renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 0); renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(24, PXW / PXH, 0.1, 100); camera.position.set(0, 0, 7.2); camera.lookAt(0, 0, 0);
scene.add(new THREE.AmbientLight(0xffffff, 0.45));
const sun = new THREE.DirectionalLight(0xffffff, 0.75); sun.position.set(-2, 3, 4); scene.add(sun);
const img = (u) => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = u; });
const dimg = await img('rig/depth.png'); const dc = document.createElement('canvas'); dc.width = PXW; dc.height = PXH;
const dctx = dc.getContext('2d'); dctx.drawImage(dimg, 0, 0); const DD = dctx.getImageData(0, 0, PXW, PXH).data;
const depthAt = (px, py) => { const x = Math.max(0, Math.min(PXW - 1, Math.round(px))), y = Math.max(0, Math.min(PXH - 1, Math.round(py))); return DD[(y * PXW + x) * 4] / 255; };
const toX = (px) => (px - PXW / 2) * S, toY = (py) => -(py - PXH / 2) * S;
const loader = new THREE.TextureLoader();
async function tex(u) { const t = await loader.loadAsync(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function mat(t) { return new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.8, color: 0x606060, alphaTest: 0.45, side: THREE.DoubleSide }); }
function surface(t, zOff, pivot) {        // a plane bent to the depth of the drawing, offset so it turns about `pivot`
  const g = new THREE.PlaneGeometry(PXW * S, PXH * S, 240, 185); const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) { const px = uv.getX(i) * PXW, py = (1 - uv.getY(i)) * PXH; pos.setZ(i, depthAt(px, py) * DZ + zOff); }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat(t)); const grp = new THREE.Group();
  if (pivot) { const pz = depthAt(pivot[0], pivot[1]) * DZ; grp.position.set(toX(pivot[0]), toY(pivot[1]), pz); m.position.set(-toX(pivot[0]), -toY(pivot[1]), -pz); }
  grp.add(m); return { grp, m };
}
const T = {}; for (const n of ['body', 'lwing', 'rwing', 'lleg', 'rleg', 'head', 'head_blink', 'jaw', 'back']) T[n] = await tex(`rig/${n}.png`);
const bird = new THREE.Group(); scene.add(bird);
const back = surface(T.back, -0.06, null); bird.add(back.grp);
const lwing = surface(T.lwing, -0.03, R.lw); bird.add(lwing.grp);
const lleg = surface(T.lleg, -0.02, R.ll); bird.add(lleg.grp);
const rleg = surface(T.rleg, -0.02, R.rl); bird.add(rleg.grp);
const body = surface(T.body, 0, null); bird.add(body.grp);
const rwing = surface(T.rwing, 0.02, R.rw); bird.add(rwing.grp);
const headPivot = [R.headAxis[0], R.neck[1]];
const head = surface(T.head, 0.012, headPivot); bird.add(head.grp);
// jaw hangs off the head so it turns with it
const jawSurf = surface(T.jaw, 0.02, R.jaw); jawSurf.grp.position.sub(head.grp.position); head.grp.add(jawSurf.grp);
const D2R = Math.PI / 180;
window.renderPose = (p) => {
  bird.rotation.set((p.bodyPitch || 0) * D2R, (p.bodyYaw || 0) * D2R, 0);
  head.grp.rotation.set((p.headNod || 0) * D2R, (p.headYaw || 0) * D2R, (p.headTilt || 0) * D2R);
  head.m.material.map = head.m.material.emissiveMap = p.blink ? T.head_blink : T.head; head.m.material.needsUpdate = true;
  jawSurf.grp.rotation.z = 34 * (1 - (p.mouth || 0)) * D2R;
  lwing.grp.rotation.set((p.lwingOut || 0) * D2R, (p.lwingTwist || 0) * D2R, (p.lwing || 0) * -D2R);
  rwing.grp.rotation.set((p.rwingOut || 0) * D2R, (p.rwingTwist || 0) * D2R, (p.rwing || 0) * D2R);
  lleg.grp.rotation.set(0, (p.llegYaw || 0) * D2R, (p.lleg || 0) * D2R);
  rleg.grp.rotation.set(0, (p.rlegYaw || 0) * D2R, (p.rleg || 0) * D2R);
  renderer.render(scene, camera);
};
window.ready = true;
