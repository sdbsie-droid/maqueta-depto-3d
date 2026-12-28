import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import skylineUrl from './skyline.jpg';

/* ============ Escala del plano: 150 px = 1 m. Origen: esquina NO interior del living ============ */
const PX = 150, OX = 407, OZ = 892, H = 2.8, EYE = 1.65;
const mx = p => (p - OX) / PX, mz = p => (p - OZ) / PX;

const cv = document.getElementById('gl');
const mobile = matchMedia('(pointer:coarse)').matches;
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
const HAZE = new THREE.Color('#dfe6ee');
scene.background = HAZE; scene.fog = new THREE.FogExp2(HAZE, 0.0058);

const ext = new THREE.Group(); scene.add(ext);   // todo lo de afuera (se oculta en la vista general)
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.4;

/* ---------- Cielo ---------- */
{
  const k = document.createElement('canvas'); k.width = 4; k.height = 256; const x = k.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#3f86d6'); g.addColorStop(0.5, '#8fbdea'); g.addColorStop(0.78, '#d9e6f2'); g.addColorStop(1, '#dfe6ee');
  x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace;
  ext.add(new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, toneMapped: false })));
}

/* ---------- Luces ---------- */
scene.add(new THREE.HemisphereLight(0xe4efff, 0xe9e1d4, 1.35));
const sun = new THREE.DirectionalLight(0xfff0d6, 3.1);
const SUNT = new THREE.Vector3(3.6, 0, -0.8);
sun.position.copy(SUNT).add(new THREE.Vector3(0.82, 0.46, 0.34).multiplyScalar(70));
sun.target.position.copy(SUNT); scene.add(sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(mobile ? 2048 : 4096, mobile ? 2048 : 4096);
Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 5, far: 140 });
sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03;
scene.add(sun);

/* ---------- Texturas procedurales ---------- */
let seed = 99; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function canvasTex(w, h, draw, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep);
  t.anisotropy = 8; return t;
}
const woodBase = canvasTex(1024, 1024, (x, w, h) => {            // 2 m x 2 m: tablones de laminado roble de 19 cm
  const rows = 10, ph = h / rows; const cols = [[156, 96, 48], [146, 89, 43], [166, 107, 58], [138, 83, 40], [152, 94, 50]];
  for (let r = 0; r < rows; r++) { let px = -rnd() * 600;
    while (px < w) { const len = 520 + rnd() * 220, c = cols[Math.floor(rnd() * cols.length)], j = (rnd() - 0.5) * 12, y0 = r * ph;
      x.save(); x.beginPath(); x.rect(px, y0, len, ph); x.clip();
      x.fillStyle = `rgb(${c[0] + j},${c[1] + j},${c[2] + j})`; x.fillRect(px, y0, len, ph);
      const g = x.createLinearGradient(0, y0, 0, y0 + ph); g.addColorStop(0, 'rgba(255,225,185,.10)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(60,30,10,.12)'); x.fillStyle = g; x.fillRect(px, y0, len, ph);
      for (let i = 0; i < 30; i++) { x.strokeStyle = `rgba(96,54,22,${0.05 + rnd() * 0.13})`; x.lineWidth = 0.6 + rnd() * 1.4; x.beginPath();
        const yy = y0 + rnd() * ph, wv = 2 + rnd() * 5; x.moveTo(px, yy); x.bezierCurveTo(px + len * 0.3, yy + (rnd() - 0.5) * wv, px + len * 0.65, yy + (rnd() - 0.5) * wv, px + len, yy + (rnd() - 0.5) * wv); x.stroke(); }
      const nf = 1 + Math.floor(rnd() * 2);                                         // vetas en "V" (catedral)
      for (let k = 0; k < nf; k++) { const cx = px + rnd() * len, cy = y0 + ph * (0.3 + rnd() * 0.4);
        for (let m = 1; m <= 5; m++) { x.strokeStyle = `rgba(104,58,24,${0.26 - m * 0.04})`; x.lineWidth = 1; x.beginPath(); x.ellipse(cx, cy, 26 * m + rnd() * 8, 2.2 * m, 0, 0, Math.PI * 2); x.stroke(); } }
      x.restore();
      x.fillStyle = 'rgba(52,30,14,.55)'; x.fillRect(px, y0, 2, ph); x.fillStyle = 'rgba(255,220,180,.18)'; x.fillRect(px + 2, y0, 1, ph); px += len; }
    x.fillStyle = 'rgba(52,30,14,.55)'; x.fillRect(0, r * ph, w, 2); x.fillStyle = 'rgba(255,220,180,.16)'; x.fillRect(0, r * ph + 2, w, 1); }
});
const woodMat = (w, d) => { const t = woodBase.clone(); t.needsUpdate = true; t.repeat.set(w / 2, d / 2); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.42, metalness: 0 }); };
const graniteTex = canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#9b9a99'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { const v = Math.floor(rnd() * 255); x.fillStyle = `rgba(${v},${v},${v},${0.25 + rnd() * 0.5})`; const s = 1 + rnd() * 3.5; x.fillRect(rnd() * w, rnd() * h, s, s); }
}, [2, 2]);
const tileTex = canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#f4f6f6'; x.fillRect(0, 0, w, h); x.strokeStyle = '#cfd6d8'; x.lineWidth = 3;
  for (let i = 0; i <= 2; i++) { x.beginPath(); x.moveTo(0, i * 128); x.lineTo(w, i * 128); x.stroke(); x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, h); x.stroke(); }
});
const marbleTex = canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#e9eaec'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) { x.strokeStyle = `rgba(120,125,135,${0.18 + rnd() * 0.25})`; x.lineWidth = 1 + rnd() * 3; x.beginPath(); let px = rnd() * w, py = 0; x.moveTo(px, py);
    while (py < h) { px += (rnd() - 0.5) * 50; py += 20 + rnd() * 30; x.lineTo(px, py); } x.stroke(); }
});
const doorTex = canvasTex(256, 512, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#a35314'); g.addColorStop(0.5, '#b0611a'); g.addColorStop(1, '#9a4d12'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 190; i++) { const xx = rnd() * w, tone = rnd() < 0.5 ? '70,32,8' : '235,160,70'; x.strokeStyle = `rgba(${tone},${0.05 + rnd() * 0.16})`; x.lineWidth = 0.6 + rnd() * 2.4;
    x.beginPath(); x.moveTo(xx, 0); x.bezierCurveTo(xx + (rnd() - 0.5) * 16, h * 0.3, xx + (rnd() - 0.5) * 16, h * 0.7, xx + (rnd() - 0.5) * 10, h); x.stroke(); }
  for (let k = 0; k < 4; k++) { const cx = 30 + rnd() * (w - 60), cy = h * (0.15 + rnd() * 0.7);
    for (let m = 1; m <= 7; m++) { x.strokeStyle = `rgba(88,40,10,${0.3 - m * 0.034})`; x.lineWidth = 1.4; x.beginPath(); x.ellipse(cx, cy, 5 * m, 26 * m, 0, 0, Math.PI * 2); x.stroke(); } }
  const v = x.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(255,200,120,.10)'); v.addColorStop(1, 'rgba(40,18,4,.12)'); x.fillStyle = v; x.fillRect(0, 0, w, h);
});
const tileTexK = canvasTex(256, 256, (x, w, h) => {              // revestimiento blanco rectangular (0,60 x 0,30 m)
  x.fillStyle = '#f6f6f3'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d9dad5'; x.lineWidth = 3;
  for (let i = 0; i <= 2; i++) { x.beginPath(); x.moveTo(0, i * 128); x.lineTo(w, i * 128); x.stroke(); } x.beginPath(); x.moveTo(1, 0); x.lineTo(1, h); x.stroke();
});
const M = {
  wall: new THREE.MeshStandardMaterial({ color: 0xfbf9f4, roughness: 0.95 }),
  skirt: new THREE.MeshStandardMaterial({ color: 0xfefdfa, roughness: 0.55 }),
  wallOut: new THREE.MeshStandardMaterial({ color: 0xd9d5cc, roughness: 1 }),
  grey: new THREE.MeshStandardMaterial({ color: 0xa5a29b, roughness: 1 }),
  ceil: new THREE.MeshStandardMaterial({ color: 0xfaf7f0, roughness: 1, emissive: 0xfaf3e6, emissiveIntensity: 0.32 }),
  slab: new THREE.MeshStandardMaterial({ color: 0xb9b4aa, roughness: 1 }),
  balc: new THREE.MeshStandardMaterial({ color: 0x8e8d8a, roughness: 0.9 }),
  black: new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.5, metalness: 0.3 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xcfe6f5, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false }),
  door: new THREE.MeshStandardMaterial({ color: 0xb8651c, roughness: 0.55 }),
  doorW: new THREE.MeshStandardMaterial({ color: 0xf7f6f2, roughness: 0.6 }),
  cab: new THREE.MeshStandardMaterial({ color: 0xf4f0e5, roughness: 0.5 }),
  granite: new THREE.MeshStandardMaterial({ map: graniteTex, roughness: 0.35 }),
  tile: new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.3 }),
  marble: new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.25 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xc7cacd, roughness: 0.3, metalness: 0.8 }),
  white: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 }),
  mirror: new THREE.MeshStandardMaterial({ color: 0xcfdde6, roughness: 0.05, metalness: 0.9 }),
  bulb: new THREE.MeshBasicMaterial({ color: 0xfff6d8 }),
};

/* ---------- Helpers de geometría (todo en px del plano → metros) ---------- */
const colliders = [];
const labelsGroup = new THREE.Group(); scene.add(labelsGroup);
function box(x0, y0, x1, y1, h0, h1, mat, collide = false, cast = true) {
  const X0 = mx(Math.min(x0, x1)), X1 = mx(Math.max(x0, x1)), Z0 = mz(Math.min(y0, y1)), Z1 = mz(Math.max(y0, y1));
  const me = new THREE.Mesh(new THREE.BoxGeometry(X1 - X0, h1 - h0, Z1 - Z0), mat);
  me.position.set((X0 + X1) / 2, (h0 + h1) / 2, (Z0 + Z1) / 2); me.castShadow = cast; me.receiveShadow = true; scene.add(me);
  if (collide) colliders.push({ x0: X0, x1: X1, z0: Z0, z1: Z1 });
  return me;
}
function cyl(px, py, r, h0, h1, mat, collide = false) {
  const me = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h1 - h0, 20), mat); me.position.set(mx(px), (h0 + h1) / 2, mz(py));
  me.castShadow = true; me.receiveShadow = true; scene.add(me);
  if (collide) colliders.push({ x0: mx(px) - r, x1: mx(px) + r, z0: mz(py) - r, z1: mz(py) + r }); return me;
}
function wall(x0, y0, x1, y1, ops = [], mat = M.wall) {
  const horiz = (x1 - x0) > (y1 - y0), a0 = horiz ? x0 : y0, a1 = horiz ? x1 : y1;
  const seg = (s, e, h0, h1, col) => { const m = horiz ? box(s, y0, e, y1, h0, h1, mat, col) : box(x0, s, x1, e, h0, h1, mat, col);
    if (mat === M.wall && h0 === 0 && h1 === H) { const cxp = horiz ? (s + e) / 2 : (x0 + x1) / 2, cyp = horiz ? (y0 + y1) / 2 : (s + e) / 2;
      const inBath = cxp > 470 && cxp < 920 && cyp > 620 && cyp < 885, inBalc = cxp > 1290 && cyp > 892; const gp = 1.8;
      if (!inBath && !inBalc) { if (horiz) box(s - gp, y0 - gp, e + gp, y1 + gp, 0, 0.085, M.skirt, false, false); else box(x0 - gp, s - gp, x1 + gp, e + gp, 0, 0.085, M.skirt, false, false); } }
    return m; };
  let cur = a0; for (const o of [...ops].sort((p, q) => p.a - q.a)) {
    if (o.a > cur) seg(cur, o.a, 0, H, true);
    if (o.sill > 0) seg(o.a, o.b, 0, o.sill, o.sill > 0.15);
    if (o.top < H) seg(o.a, o.b, o.top, H, false); cur = o.b; }
  if (cur < a1) seg(cur, a1, 0, H, true);
}
/* Ventana: marco negro + vidrio. n = paños. */
function windowFrame(horiz, a, b, c0, c1, sill, top, n, glassOn = null) {
  const cc = (c0 + c1) / 2, t = 0.035 * PX, mw = 0.05 * PX / 2;
  const B = (s, e, h0, h1) => horiz ? box(s, cc - t, e, cc + t, h0, h1, M.black, false) : box(cc - t, s, cc + t, e, h0, h1, M.black, false);
  B(a, b, sill, sill + 0.05); B(a, b, top - 0.05, top);
  for (let i = 0; i <= n; i++) { const p = a + (b - a) * i / n; B(p - mw, p + mw, sill, top); }
  for (let i = 0; i < n; i++) {
    if (glassOn && !glassOn(i)) continue;
    const s = a + (b - a) * i / n + mw, e = a + (b - a) * (i + 1) / n - mw;
    const w = (e - s) / PX, hgt = top - sill - 0.1;
    const g = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt), M.glass);
    if (horiz) g.position.set(mx((s + e) / 2), (sill + top) / 2, mz(cc)); else { g.rotation.y = Math.PI / 2; g.position.set(mx(cc), (sill + top) / 2, mz((s + e) / 2)); }
    scene.add(g);
  }
}
function floorRect(x0, y0, x1, y1, mat, ceilMat = M.ceil, ceil = true) {
  const w = (x1 - x0) / PX, d = (y1 - y0) / PX, cx = mx((x0 + x1) / 2), cz = mz((y0 + y1) / 2);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); f.rotation.x = -Math.PI / 2; f.position.set(cx, 0.001, cz); f.receiveShadow = true; scene.add(f);
  const s = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.28, d + 0.3), M.slab); s.position.set(cx, -0.14, cz); s.receiveShadow = true; scene.add(s);
  if (ceil) { const c = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ceilMat); c.rotation.x = Math.PI / 2; c.position.set(cx, H, cz); scene.add(c); }
}
function tilePanel(px0, py0, px1, py1, face) {     // revestimiento blanco sobre una pared (face: 'n','s','e','w' = hacia dónde mira)
  const horiz = face === 'n' || face === 's', len = (horiz ? px1 - px0 : py1 - py0) / PX;
  const t = tileTex.clone(); t.needsUpdate = true; t.repeat.set(len / 0.6, H / 0.6);
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.3 });
  const g = new THREE.Mesh(new THREE.PlaneGeometry(len, H), m); g.receiveShadow = true;
  if (face === 'n') { g.position.set(mx((px0 + px1) / 2), H / 2, mz(py0) + 0.005); }
  if (face === 's') { g.rotation.y = Math.PI; g.position.set(mx((px0 + px1) / 2), H / 2, mz(py0) - 0.005); }
  if (face === 'e') { g.rotation.y = Math.PI / 2; g.position.set(mx(px0) + 0.005, H / 2, mz((py0 + py1) / 2)); }
  if (face === 'w') { g.rotation.y = -Math.PI / 2; g.position.set(mx(px0) - 0.005, H / 2, mz((py0 + py1) / 2)); }
  scene.add(g);
}

/* ============ PISOS ============ */
floorRect(407, 892, 1275, 1360, woodMat((1275 - 407) / PX, (1360 - 892) / PX));                 // living
floorRect(792, 645, 1475, 892, woodMat((1475 - 792) / PX, (892 - 645) / PX));                   // paso + cocina
floorRect(495, 645, 895, 870, woodMat(400 / PX, 225 / PX));                                    // baño
floorRect(815, 358, 1475, 645, woodMat(660 / PX, 287 / PX));                                    // dormitorio (parte baja)
floorRect(915, 180, 1475, 358, woodMat(560 / PX, 178 / PX));                                    // dormitorio (parte alta)
floorRect(1297, 892, 1490, 1360, M.balc, new THREE.MeshStandardMaterial({ color: 0xcfcbc3, roughness: 1 }));  // balcón (con losa arriba)

/* ============ PAREDES ============ */
wall(385, 1360, 1497, 1385);                                  // sur (living + balcón)
wall(385, 1040, 407, 1385);                                   // oeste del living
wall(385, 870, 792, 892);                                     // norte del living / fondo del baño
wall(770, 825, 913, 848); wall(770, 848, 792, 892);           // escalón del baño
wall(893, 622, 913, 690); wall(893, 800, 913, 880, [], M.wall); // jambas de la puerta del baño
wall(472, 622, 940, 645);                                     // baño norte / dormitorio sur (izq.)
wall(472, 622, 495, 892);                                     // baño oeste
wall(792, 340, 815, 645); wall(792, 335, 915, 358); wall(893, 158, 915, 358); // dormitorio oeste y retranqueo
wall(893, 158, 1497, 180);                                    // dormitorio norte
wall(1055, 622, 1078, 738);                                   // pilar de la cocina
wall(1055, 622, 1497, 645);                                   // dormitorio sur (der.) / cocina norte
// Este: ventana corrida del dormitorio y ventana de la cocina
wall(1475, 158, 1497, 892, [{ a: 195, b: 615, sill: 0.85, top: 2.2 }, { a: 700, b: 812, sill: 1.0, top: 2.1 }], M.wallOut);
windowFrame(false, 195, 615, 1475, 1497, 0.85, 2.2, 3);
windowFrame(false, 700, 812, 1475, 1497, 1.0, 2.1, 1);
// Cocina → balcón (ventana)
wall(1275, 870, 1497, 892, [{ a: 1345, b: 1432, sill: 1.0, top: 2.1 }], M.grey);
windowFrame(true, 1345, 1432, 870, 892, 1.0, 2.1, 1);
// Living ↔ balcón: puerta corrediza de 3 paños, el del medio abierto
wall(1275, 892, 1297, 1360, [{ a: 910, b: 1350, sill: 0, top: 2.2 }]);
windowFrame(false, 910, 1350, 1275, 1297, 0.0, 2.2, 3, i => i !== 1);
colliders.push({ x0: mx(1275), x1: mx(1297), z0: mz(910), z1: mz(1057) }, { x0: mx(1275), x1: mx(1297), z0: mz(1203), z1: mz(1350) });
// Entrada: puerta de madera (chapa de cedro), marco blanco, manija y cerradura
box(385, 895, 407, 1040, 2.05, H, M.wall, false);
box(393, 897, 399, 1038, 0, 2.05, M.door, true);
{ const dm = new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.38 }); const pl = new THREE.Mesh(new THREE.PlaneGeometry((1038 - 897) / PX, 2.05), dm);
  pl.rotation.y = Math.PI / 2; pl.position.set(mx(399) + 0.003, 1.025, mz(967.5)); pl.receiveShadow = true; scene.add(pl); }
box(397, 889, 409, 897, 0, 2.1, M.doorW, false, false); box(397, 1038, 409, 1046, 0, 2.1, M.doorW, false, false); box(397, 889, 409, 1046, 2.05, 2.1, M.doorW, false, false);
{ const lev = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 1, roughness: 0.22 });
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 24), lev); rose.rotation.z = Math.PI / 2; rose.position.set(mx(399) + 0.012, 1.0, mz(1021)); scene.add(rose);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.12, 12), lev); bar.rotation.x = Math.PI / 2; bar.position.set(mx(399) + 0.05, 1.0, mz(1021) - 0.045); scene.add(bar);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.045, 12), lev); neck.rotation.z = Math.PI / 2; neck.position.set(mx(399) + 0.03, 1.0, mz(1021)); scene.add(neck);
  const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.01, 20), lev); lock.rotation.z = Math.PI / 2; lock.position.set(mx(399) + 0.008, 0.9, mz(1021)); scene.add(lock);
  const key = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.014, 0.003), M.black); key.position.set(mx(399) + 0.014, 0.9, mz(1021)); scene.add(key); }
// Portero eléctrico, tablero y llave de luz junto a la entrada
box(462, 890, 476, 892, 1.2, 1.5, M.white, false, false); box(466, 888, 473, 890, 1.43, 1.5, M.white, false, false);
box(458, 890, 482, 892, 1.72, 1.85, M.black, false, false);
box(405, 1066, 407, 1078, 1.05, 1.17, M.white, false, false);
box(405, 1100, 407, 1112, 2.0, 2.1, M.skirt, false, false);

// Dinteles y viga baja sobre el paso a la cocina
box(940, 622, 1055, 645, 2.05, H, M.wall, false);                // puerta dormitorio
box(893, 690, 913, 800, 2.05, H, M.wall, false);                 // puerta baño
box(792, 848, 1275, 892, 2.2, H, M.wall, false);                 // viga
// Hojas de puerta abiertas
box(938, 517, 944, 632, 0, 2.05, M.doorW, false);
box(805, 784, 900, 790, 0, 2.05, M.doorW, false);
// Baranda del balcón
box(1484, 892, 1490, 1360, 0.98, 1.02, M.black, false); box(1484, 892, 1490, 1360, 0, 0.05, M.black, false);
for (let y = 896; y < 1360; y += 18) box(1485, y, 1489, y + 3, 0.05, 0.98, M.black, false);
colliders.push({ x0: mx(1482), x1: mx(1492), z0: mz(892), z1: mz(1360) });

/* ============ COCINA (según las fotos): cocina eléctrica + cajonera contra la pared oeste; mesada en L con bacha doble contra la norte ============ */
const steelBrushed = new THREE.MeshStandardMaterial({ color: 0xbcbfc3, metalness: 0.9, roughness: 0.34 });
const blackGloss = new THREE.MeshPhysicalMaterial({ color: 0x0b0c0e, roughness: 0.1, clearcoat: 1 });
const bowlMat = new THREE.MeshStandardMaterial({ color: 0x3a3e41, metalness: 0.85, roughness: 0.38 });
const kTile = (face, px0, py0, px1, py1, h0, h1) => {
  const horiz = face === 'n' || face === 's', len = (horiz ? px1 - px0 : py1 - py0) / PX, hh = h1 - h0;
  const t = tileTexK.clone(); t.needsUpdate = true; t.repeat.set(len / 0.6, hh / 0.6); t.offset.set(0, 0);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(len, hh), new THREE.MeshStandardMaterial({ map: t, roughness: 0.25 })); g.receiveShadow = true; const hy = (h0 + h1) / 2;
  if (face === 's') { g.rotation.y = Math.PI; g.position.set(mx((px0 + px1) / 2), hy, mz(py0) + 0.004); }
  if (face === 'e') { g.rotation.y = Math.PI / 2; g.position.set(mx(px0) + 0.004, hy, mz((py0 + py1) / 2)); }
  if (face === 'w') { g.rotation.y = -Math.PI / 2; g.position.set(mx(px0) - 0.004, hy, mz((py0 + py1) / 2)); }
  scene.add(g);
};
const outlet = (face, a, b, h) => {                                      // tomacorriente doble blanco
  if (face === 's') { box(a - 6, b, a + 6, b + 2, h - 0.04, h + 0.04, M.white, false, false); box(a - 3.6, b + 1.6, a - 2.4, b + 2.5, h - 0.01, h + 0.025, M.black, false, false); box(a + 2.4, b + 1.6, a + 3.6, b + 2.5, h - 0.01, h + 0.025, M.black, false, false); }
  else { const xx = face === 'e' ? b : b - 2, sg = face === 'e' ? 1 : -1; box(xx, a - 6, xx + 2, a + 6, h - 0.04, h + 0.04, M.white, false, false); const x2 = face === 'e' ? b + 1.6 : b - 2.5; box(x2, a - 3.6, x2 + 0.9, a - 2.4, h - 0.01, h + 0.025, M.black, false, false); box(x2, a + 2.4, x2 + 0.9, a + 3.6, h - 0.01, h + 0.025, M.black, false, false); }
};
const NY = 645, FY = 735;                                     // pared norte y frente de los muebles (0,60 m de fondo)
// Tramo largo contra la pared NORTE, de izquierda a derecha: [lugar libre para heladera] [cajonera] [cocina] [bajomesada de esquina con pileta]
// (el vértice de la L es la esquina noreste; el brazo corto corre por la pared este, debajo de la ventana)
box(1170, NY, 1253, FY, 0, 0.85, M.cab, true);                           // cajonera de 4 cajones
box(1170, NY, 1253, FY, 0.85, 0.88, M.granite, false);
for (let i = 0; i < 4; i++) { const h0 = 0.035 + i * 0.205;
  box(1172, FY, 1251, FY + 2.5, h0, h0 + 0.2, M.cab, false); box(1176, FY + 2.5, 1248, FY + 4, h0 + 0.165, h0 + 0.2, steelBrushed, false, false); box(1172, FY, 1251, FY + 2.6, h0 + 0.198, h0 + 0.204, M.black, false, false); }
// Cocina eléctrica DOMEC de 4 hornallas (frente al sur)
box(1253, NY, 1328, FY - 2, 0, 0.88, steelBrushed, true);
box(1253, NY, 1328, FY, 0.88, 0.905, steelBrushed, false);
box(1253, NY, 1328, NY + 7, 0.905, 1.03, steelBrushed, false);
for (const [bx, by, r] of [[1272, 668, 0.088], [1309, 668, 0.072], [1272, 703, 0.072], [1309, 703, 0.088]]) { cyl(bx, by, r + 0.012, 0.905, 0.912, steelBrushed); cyl(bx, by, r, 0.912, 0.925, blackGloss); cyl(bx, by, 0.02, 0.925, 0.929, steelBrushed); }
box(1255, FY - 2, 1326, FY + 2, 0.73, 0.88, steelBrushed, false);
for (let i = 0; i < 6; i++) { const k = cyl(1260 + i * 11.5, FY, 0.015, 0, 0.026, M.white); k.rotation.x = Math.PI / 2; k.position.set(mx(1260 + i * 11.5), 0.815, mz(FY + 3.5)); }
box(1258, FY - 2, 1323, FY + 2, 0.14, 0.725, blackGloss, false);
box(1261, FY + 2, 1320, FY + 4.5, 0.65, 0.675, steelBrushed, false, false); box(1261, FY + 2, 1264, FY + 4.5, 0.6, 0.675, steelBrushed, false, false); box(1317, FY + 2, 1320, FY + 4.5, 0.6, 0.675, steelBrushed, false, false);
box(1258, FY - 2, 1323, FY + 2, 0.0, 0.135, steelBrushed, false); box(1263, FY + 2, 1318, FY + 3.5, 0.06, 0.085, steelBrushed, false, false);
// Bajomesada de esquina (2 puertas) + brazo corto en voladizo bajo la ventana
box(1328, NY, 1475, FY, 0, 0.85, M.cab, true);
box(1331, FY, 1372, FY + 2.5, 0.04, 0.84, M.cab, false); box(1376, FY, 1472, FY + 2.5, 0.04, 0.84, M.cab, false);
box(1334, FY + 2.5, 1369, FY + 4, 0.80, 0.83, steelBrushed, false, false); box(1380, FY + 2.5, 1469, FY + 4, 0.80, 0.83, steelBrushed, false, false);
box(1328, NY, 1475, FY + 3, 0.85, 0.88, M.granite, false);
box(1385, FY, 1475, 812, 0.85, 0.88, M.granite, true);
box(1170, NY, 1475, NY + 5, 0.88, 0.955, M.granite, false);             // zócalo/respaldo de granito (norte)
box(1469, NY, 1475, 812, 0.88, 0.955, M.granite, false);                // respaldo este (bajo la ventana)
box(1385, 809, 1475, 812.5, 0.805, 0.85, M.cab, false, false);
// Pileta en el vértice: bacha grande en el tramo norte, bacha chica en el brazo este, canilla en el medio
box(1338, 662, 1404, 722, 0.878, 0.884, bowlMat, false, false); box(1411, 744, 1466, 792, 0.878, 0.884, bowlMat, false, false);
{ const fx = mx(1424), fz = mz(728), crv = new THREE.CatmullRomCurve3([new THREE.Vector3(fx, 0.88, fz), new THREE.Vector3(fx, 1.12, fz), new THREE.Vector3(fx - 0.03, 1.26, fz + 0.01), new THREE.Vector3(fx - 0.1, 1.26, fz + 0.04), new THREE.Vector3(fx - 0.13, 1.12, fz + 0.07)]);
  const sp = new THREE.Mesh(new THREE.TubeGeometry(crv, 30, 0.0125, 10), M.steel); sp.castShadow = true; scene.add(sp);
  const bs = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.06, 18), M.steel); bs.position.set(fx, 0.91, fz); scene.add(bs);
  const lv = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.016, 0.02), M.steel); lv.position.set(fx + 0.05, 0.94, fz + 0.01); scene.add(lv); }
// Revestimiento blanco, tomas y canillas del lavarropas (bajo el brazo este)
kTile('s', 1078, NY, 1475, NY, 0.88, 1.5); kTile('e', 1078, NY, 1078, 738, 0.88, 1.5); kTile('w', 1475, NY, 1475, 700, 0.88, 1.5);
outlet('s', 1125, NY, 1.1); outlet('s', 1215, NY, 1.62); outlet('s', 1370, NY, 1.18); outlet('s', 1110, NY, 0.45);
outlet('e', 690, 1078, 1.1);
outlet('w', 806, 1475, 0.5); outlet('w', 845, 1475, 1.2);
{ const v = cyl(1472, 766, 0.014, 0, 0.05, new THREE.MeshStandardMaterial({ color: 0x1f8c9e, metalness: 0.5, roughness: 0.4 })); v.rotation.z = Math.PI / 2; v.position.set(mx(1475) - 0.025, 0.55, mz(766));
  const c = cyl(1472, 788, 0.013, 0, 0.035, new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 0.85, roughness: 0.4 })); c.rotation.z = Math.PI / 2; c.position.set(mx(1475) - 0.02, 0.55, mz(788)); }

/* ============ BAÑO ============ */
tilePanel(495, 645, 895, 645, 'n'); tilePanel(495, 870, 770, 870, 's'); tilePanel(495, 645, 495, 870, 'e');
tilePanel(770, 825, 895, 825, 's'); tilePanel(895, 645, 895, 690, 'w'); tilePanel(895, 800, 895, 825, 'w');

const ceramic = new THREE.MeshPhysicalMaterial({ color: 0xfbfbfa, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide });
const chrome = new THREE.MeshStandardMaterial({ color: 0xeef1f3, metalness: 1, roughness: 0.1 });
const shade = m => { m.castShadow = true; m.receiveShadow = true; return m; };
const rbox = (w, h, d, r, mat) => shade(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 5, r), mat));
const lathe = (pts, mat, sx = 1, sz = 1) => { const m = shade(new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 56), mat)); m.scale.set(sx, 1, sz); return m; };
const cylM = (r, h, mat) => shade(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), mat));
function ovalSlab(rx, rz, depth, hole, mat) {                           // asiento / tapa
  const sh = new THREE.Shape(); sh.absellipse(0, 0, rx, rz, 0, Math.PI * 2);
  if (hole) { const hh = new THREE.Path(); hh.absellipse(0, 0, hole[0], hole[1], 0, Math.PI * 2, true); sh.holes.push(hh); }
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 40 });
  g.rotateX(-Math.PI / 2); return shade(new THREE.Mesh(g, mat));
}
function toilet(px, py) {                                               // frente hacia el norte, fondo contra la pared sur
  const g = new THREE.Group(); g.position.set(mx(px), 0, mz(py));
  const tank = rbox(0.38, 0.4, 0.19, 0.04, ceramic); tank.position.set(0, 0.6, -0.1); g.add(tank);
  const lid = rbox(0.4, 0.03, 0.21, 0.014, ceramic); lid.position.set(0, 0.815, -0.105); g.add(lid);
  const b1 = rbox(0.06, 0.012, 0.035, 0.005, chrome); b1.position.set(-0.05, 0.835, -0.1); g.add(b1);
  const b2 = rbox(0.06, 0.012, 0.035, 0.005, chrome); b2.position.set(0.05, 0.835, -0.1); g.add(b2);
  const ped = rbox(0.24, 0.4, 0.2, 0.06, ceramic); ped.position.set(0, 0.2, -0.12); g.add(ped);
  const bowl = lathe([[0.001, 0.2], [0.1, 0.2], [0.15, 0.245], [0.175, 0.32], [0.182, 0.405], [0.172, 0.418], [0.152, 0.408], [0.13, 0.335], [0.1, 0.27], [0.001, 0.255]], ceramic, 1, 1.4);
  bowl.position.set(0, 0, -0.3); g.add(bowl);
  const seat = ovalSlab(0.19, 0.24, 0.02, [0.125, 0.175], ceramic); seat.position.set(0, 0.405, -0.3); g.add(seat);
  const cover = ovalSlab(0.182, 0.232, 0.016, null, ceramic); cover.position.set(0, 0.428, -0.3); g.add(cover);
  for (const sx of [-0.115, 0.115]) { const h = cylM(0.013, 0.03, chrome); h.rotation.z = Math.PI / 2; h.position.set(sx, 0.45, -0.075); g.add(h); }
  const v = cylM(0.011, 0.05, chrome); v.rotation.x = Math.PI / 2; v.position.set(-0.26, 0.22, -0.03); g.add(v);   // llave de paso
  const vh = cylM(0.014, 0.012, chrome); vh.rotation.x = Math.PI / 2; vh.position.set(-0.26, 0.22, -0.06); g.add(vh);
  scene.add(g); colliders.push({ x0: g.position.x - 0.2, x1: g.position.x + 0.2, z0: g.position.z - 0.66, z1: g.position.z });
}
function bidet(px, py) {
  const g = new THREE.Group(); g.position.set(mx(px), 0, mz(py));
  const ped = rbox(0.2, 0.3, 0.2, 0.05, ceramic); ped.position.set(0, 0.15, -0.12); g.add(ped);
  const bowl = lathe([[0.001, 0.18], [0.1, 0.18], [0.15, 0.225], [0.172, 0.3], [0.18, 0.375], [0.17, 0.388], [0.15, 0.378], [0.125, 0.31], [0.09, 0.245], [0.001, 0.222]], ceramic, 1, 1.38);
  bowl.position.set(0, 0, -0.27); g.add(bowl);
  const rim = shade(new THREE.Mesh(new THREE.TorusGeometry(0.176, 0.012, 14, 56), ceramic)); rim.rotation.x = Math.PI / 2; rim.scale.set(1, 1.38, 1); rim.position.set(0, 0.383, -0.27); g.add(rim);
  const base = cylM(0.028, 0.03, chrome); base.position.set(0, 0.4, -0.05); g.add(base);
  const body = cylM(0.019, 0.07, chrome); body.position.set(0, 0.44, -0.05); g.add(body);
  const lever = cylM(0.007, 0.075, chrome); lever.rotation.z = Math.PI / 2; lever.position.set(0.04, 0.46, -0.05); g.add(lever);
  const jet = cylM(0.01, 0.03, chrome); jet.rotation.x = Math.PI / 2; jet.position.set(0, 0.395, -0.12); g.add(jet);
  scene.add(g); colliders.push({ x0: g.position.x - 0.19, x1: g.position.x + 0.19, z0: g.position.z - 0.62, z1: g.position.z });
}
toilet(731, 870); bidet(667, 870);

// Mesada de granito suspendida con bacha de apoyo, canilla de pico alto y espejo
box(640, 645, 790, 716, 0.8, 0.85, M.granite, true);
box(640, 716, 790, 719, 0.78, 0.85, M.granite, false);
{ const sink = lathe([[0.001, 0.02], [0.09, 0.02], [0.165, 0.055], [0.205, 0.12], [0.212, 0.155], [0.2, 0.162], [0.185, 0.152], [0.155, 0.095], [0.09, 0.058], [0.001, 0.05]], ceramic);
  sink.position.set(mx(715), 0.85, mz(683)); scene.add(sink);
  const drain = cylM(0.022, 0.004, steelBrushed); drain.position.set(mx(715), 0.9, mz(683)); scene.add(drain);
  const body = cylM(0.016, 0.22, chrome); body.position.set(mx(715), 0.96, mz(660)); scene.add(body);
  const spout = cylM(0.011, 0.12, chrome); spout.rotation.x = Math.PI / 2; spout.position.set(mx(715), 1.065, mz(660) + 0.05); scene.add(spout);
  const lever = cylM(0.008, 0.07, chrome); lever.rotation.z = Math.PI / 2; lever.position.set(mx(715) + 0.035, 1.03, mz(660)); scene.add(lever); }
const mir = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.05), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.03 }));
mir.position.set(mx(715), 1.62, mz(645) + 0.012); scene.add(mir);
box(715 - 66, 645, 715 + 66, 648, 1.08, 1.1, M.black, false); box(715 - 66, 645, 715 + 66, 648, 2.15, 2.17, M.black, false);

// Ducha: receptáculo símil mármol, monocomando con pico, hand shower con manguera
box(495, 645, 630, 870, 0, 0.045, M.marble, false, false);
box(630, 645, 633, 870, 0, 0.05, steelBrushed, false, false);
{ const plate = rbox(0.2, 0.07, 0.03, 0.01, chrome); plate.position.set(mx(560), 1.05, mz(645) + 0.02); scene.add(plate);
  for (const kx of [-0.055, 0.055]) { const k = cylM(0.022, 0.03, chrome); k.rotation.x = Math.PI / 2; k.position.set(mx(560) + kx, 1.05, mz(645) + 0.05); scene.add(k); }
  const sp = cylM(0.012, 0.12, chrome); sp.rotation.x = Math.PI / 2; sp.position.set(mx(560), 0.96, mz(645) + 0.08); scene.add(sp);
  const rail = cylM(0.009, 0.9, chrome); rail.position.set(mx(497) + 0.02, 1.45, mz(790)); scene.add(rail);
  const hs = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.012, 0.16, 16), chrome)); hs.position.set(mx(497) + 0.05, 1.95, mz(790)); hs.rotation.z = 0.35; scene.add(hs);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(mx(560) + 0.06, 1.0, mz(645) + 0.05), new THREE.Vector3(mx(540), 0.62, mz(668)), new THREE.Vector3(mx(520), 0.9, mz(730)), new THREE.Vector3(mx(500), 1.4, mz(786))]);
  const hose = shade(new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.008, 8), new THREE.MeshStandardMaterial({ color: 0xaeb3b8, metalness: 0.9, roughness: 0.25 }))); scene.add(hose);
  const soap = shade(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.012, 0.12), new THREE.MeshStandardMaterial({ color: 0xe9f0f2, roughness: 0.2, transparent: true, opacity: 0.8 }))); soap.position.set(mx(590), 0.9, mz(645) + 0.07); }
// Toallero de aro (como en la foto)
{ const ring = shade(new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.007, 10, 32), chrome)); ring.position.set(mx(790) , 0.95, mz(716) + 0.06); ring.rotation.y = 0; scene.add(ring); }

/* ============ Lamparitas desnudas (como en las fotos) ============ */
for (const [px, py] of [[700, 1050], [1000, 1180], [1190, 410], [1000, 780], [1250, 770], [640, 740]]) {
  const x = mx(px), z = mz(py);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.4, 6), M.black); cable.position.set(x, H - 0.2, z); scene.add(cable);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), M.bulb); b.position.set(x, H - 0.46, z); scene.add(b);
}

/* ============ Rótulos de planta (se ven en la vista general) ============ */
function label(txt, sub, px, py) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d');
  x.fillStyle = 'rgba(255,255,255,.0)'; x.fillRect(0, 0, 512, 160); x.textAlign = 'center';
  x.fillStyle = '#1b1b1d'; x.font = '800 54px "Segoe UI",Arial'; x.fillText(txt, 256, 70); x.fillStyle = '#d6001c'; x.font = '700 40px "Segoe UI",Arial'; x.fillText(sub, 256, 122);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.75), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(mx(px), 0.02, mz(py)); labelsGroup.add(m);
}
label('LIVING COMEDOR', '5,90 × 3,10 m', 850, 1130); label('DORMITORIO', '3,60 × 2,90 m', 1195, 430);
label('COCINA', '2,50 × 1,55 m', 1290, 805); label('BAÑO', '3,10 × 1,50 m', 700, 755);
{ const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d'); x.textAlign = 'center';
  x.fillStyle = '#fff'; x.font = '800 44px "Segoe UI",Arial'; x.fillText('BALCÓN', 128, 70); x.fillStyle = '#ffd1d6'; x.font = '700 34px "Segoe UI",Arial'; x.fillText('3,10 × 1,25 m', 128, 118);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.75), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.set(mx(1390), 0.02, mz(1125)); labelsGroup.add(m); }

/* ---------- Cuerpo del edificio bajo el departamento ---------- */
{ const bx0 = mx(385) - 0.2, bx1 = mx(1497) + 0.2, bz0 = mz(158) - 0.2, bz1 = mz(1385) + 0.2;
  const b = new THREE.Mesh(new THREE.BoxGeometry(bx1 - bx0, 15.7, bz1 - bz0), M.wallOut); b.position.set((bx0 + bx1) / 2, -0.3 - 7.85, (bz0 + bz1) / 2); b.castShadow = true; b.receiveShadow = true; ext.add(b);
  const t = new THREE.Mesh(new THREE.PlaneGeometry(bx1 - bx0, bz1 - bz0), new THREE.MeshStandardMaterial({ color: 0x9a9892, roughness: 1 })); t.rotation.x = -Math.PI / 2; t.position.set((bx0 + bx1) / 2, -0.29, (bz0 + bz1) / 2); t.receiveShadow = true; ext.add(t); }

/* ============ Ciudad alrededor (vista desde el balcón) ============ */
{
  const geos = []; const pal = [0xc9c3b6, 0xb9b3a4, 0xcfc8b8, 0xaaa598, 0xbfae92, 0xa7aab0, 0xd6cfc0];
  const roofs = [0xb4b2ac, 0xa3a19b, 0xc2beb4, 0x9a978f, 0xa9553d, 0x2f5fa8, 0xb9b6ac, 0xa8a49a];
  const col = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), cc = new THREE.Color(c); for (let i = 0; i < n; i++) { a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  for (let gx = -260; gx < 280; gx += 15) for (let gz = -200; gz < 200; gz += 15) {
    const X = gx + (rnd() - 0.5) * 3, Z = gz + (rnd() - 0.5) * 3;
    if (X > -9 && X < 14 && Z > -13 && Z < 11) continue;
    const tower = false; if (X > 62 && Math.abs(Z) < 90) continue;
    const top = tower ? 4 + rnd() * (east ? 40 : 26) : -11 + rnd() * 7, bot = -16, w = 11 + rnd() * 3, d = 12 + rnd() * 3;
    const wc = pal[Math.floor(rnd() * pal.length)];
    const b = new THREE.BoxGeometry(w, top - bot, d); b.translate(X, (top + bot) / 2, Z); geos.push(col(b.toNonIndexed(), wc));
    const r = new THREE.BoxGeometry(w * 1.01, 0.25, d * 1.01); r.translate(X, top + 0.12, Z); geos.push(col(r.toNonIndexed(), tower ? 0xb8b8b4 : roofs[Math.floor(rnd() * roofs.length)]));
    for (let k = 0; k < 3; k++) if (rnd() < 0.55) { const a = new THREE.BoxGeometry(0.9 + rnd() * 0.6, 0.7, 0.7); a.translate(X + (rnd() - 0.5) * (w - 3), top + 0.6, Z + (rnd() - 0.5) * (d - 3)); geos.push(col(a.toNonIndexed(), 0xe6e6e2)); }
    { const pw = new THREE.BoxGeometry(w * 1.02, 0.7, 0.3); pw.translate(X, top + 0.45, Z + d / 2); geos.push(col(pw.toNonIndexed(), 0xd9d4c7)); }
    if (!tower && rnd() < 0.5) { const t = new THREE.CylinderGeometry(0.9, 0.9, 1.3, 10); t.translate(X + (rnd() - 0.5) * 6, top + 0.9, Z + (rnd() - 0.5) * 6); geos.push(col(t.toNonIndexed(), 0xd9d1bf)); }
  }
  const city = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  ext.add(city);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.MeshStandardMaterial({ color: 0x8d8b86, roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.position.y = -16.05; ext.add(gr);
}


/* ---------- Panorama real: foto del balcón como fondo (a unos 95 m, hacia el este) ---------- */
{
  const img = new Image(); img.src = skylineUrl;
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'destination-out';                                   // bordes suaves: arriba, izquierda, derecha y abajo
    let g = x.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, c.width, 120);
    g = x.createLinearGradient(0, 0, 90, 0); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 90, c.height);
    g = x.createLinearGradient(c.width, 0, c.width - 90, 0); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(c.width - 90, 0, 90, c.height);
    g = x.createLinearGradient(0, c.height, 0, c.height - 40); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, c.height - 40, c.width, 40);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = -1; tex.offset.x = 1;
    const R = 95, L = THREE.MathUtils.degToRad(76), W = R * L, Hh = W * c.height / c.width, bottom = -9;
    const geo = new THREE.CylinderGeometry(R, R, Hh, 64, 1, true, Math.PI / 2 - L / 2, L);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, transparent: true, fog: false, toneMapped: false, depthWrite: false }));
    m.position.set(mx(1490), bottom + Hh / 2, mz(1050)); m.renderOrder = -1; ext.add(m);
  };
}
/* ---------- Suelo neutro para la vista general (solo el plano) ---------- */
const plain = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ color: 0xeceef1, roughness: 1 }));
plain.rotation.x = -Math.PI / 2; plain.position.set(3.6, -0.285, -0.8); plain.receiveShadow = true; scene.add(plain);
const GENERAL_BG = new THREE.Color('#e9ebef');
function applyMode(walk) {
  ext.visible = walk; plain.visible = !walk; scene.background = walk ? HAZE : GENERAL_BG; scene.fog.density = walk ? 0.0058 : 0;
}

/* ============ CÁMARA, VISTA GENERAL Y CAMINAR ============ */
const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 2500);
const controls = new OrbitControls(camera, cv);
controls.enableDamping = true; controls.dampingFactor = 0.08; controls.target.set(3.6, 0, -0.6);
controls.minDistance = 4; controls.maxDistance = 32; controls.maxPolarAngle = Math.PI / 2 - 0.05;
const ORBIT_HOME = { p: new THREE.Vector3(3.7, 20.5, 4.2), t: new THREE.Vector3(3.6, 0, -0.6) };
camera.position.copy(ORBIT_HOME.p); controls.update();
let walking = null, fly = null; const keys = new Set(); const touch = { f: 0, sx: 0, lx: 0, ly: 0 };
const ease = t => t * t * (3 - 2 * t);
const R = 0.24;
const blocked = (x, z) => colliders.some(c => x > c.x0 - R && x < c.x1 + R && z > c.z0 - R && z < c.z1 + R);

const SPOTS = {
  entrada: [445, 965, -Math.PI / 2], living: [850, 1110, -Math.PI / 2], cocina: [1180, 874, -0.9],
  dormitorio: [980, 540, -Math.PI / 2], bano: [860, 700, Math.PI / 2 - 0.35], balcon: [1380, 1110, -Math.PI / 2],
};
function enterWalk(spot = 'entrada') {
  const [px, py, yaw] = SPOTS[spot]; fly = null; controls.enabled = false;
  walking = { x: mx(px), z: mz(py), yaw, pitch: 0, last: performance.now() };
  document.body.classList.add('walking'); labelsGroup.visible = false; applyMode(true);
}
function exitWalk() {
  if (!walking) return; walking = null; document.body.classList.remove('walking'); labelsGroup.visible = true; applyMode(false);
  fly = { t0: performance.now(), d: 1600, p0: camera.position.clone(), p1: ORBIT_HOME.p.clone() };
  controls.target.copy(ORBIT_HOME.t); controls.enabled = true;
}
function stepWalk() {
  const now = performance.now(), dt = Math.min(0.05, (now - walking.last) / 1000); walking.last = now;
  const run = keys.has('shift') ? 2.2 : 1;
  const f = Math.max(-1, Math.min(1, (keys.has('arrowup') || keys.has('w') ? 1 : 0) - (keys.has('arrowdown') || keys.has('s') ? 1 : 0) + touch.f));
  const t = (keys.has('arrowleft') ? 1 : 0) - (keys.has('arrowright') ? 1 : 0) + 0;
  const sd = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0) + touch.sx;
  walking.yaw += t * 1.6 * dt - touch.lx * 1.3 * dt;
  walking.pitch = Math.max(-1.3, Math.min(1.3, walking.pitch - touch.ly * 1.0 * dt));
  const sp = 1.5 * run * dt, fx = -Math.sin(walking.yaw), fz = -Math.cos(walking.yaw);
  const mvx = (fx * f + -fz * sd) * sp, mvz = (fz * f + fx * sd) * sp;
  if (!blocked(walking.x + mvx, walking.z)) walking.x += mvx;
  if (!blocked(walking.x, walking.z + mvz)) walking.z += mvz;
  camera.position.set(walking.x, EYE + ((f || sd) ? Math.sin(now * 0.008 * run) * 0.012 : 0), walking.z);
  camera.rotation.set(walking.pitch, walking.yaw, 0, 'YXZ');
}
addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (k === 'escape') exitWalk();
  if (walking && ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault(); keys.add(k); });
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
let look = null;
cv.addEventListener('pointerdown', e => { fly = null; if (walking && e.pointerType === 'mouse') look = { x: e.clientX, y: e.clientY }; });
addEventListener('pointerup', () => { look = null; });
addEventListener('pointermove', e => { if (walking && look) { walking.yaw += (e.clientX - look.x) * 0.005;
  walking.pitch = Math.max(-1.3, Math.min(1.3, walking.pitch + (e.clientY - look.y) * 0.004)); look = { x: e.clientX, y: e.clientY }; } });
document.getElementById('walk').onclick = () => enterWalk('entrada');
document.getElementById('general').onclick = exitWalk;
document.getElementById('exitwalk').onclick = exitWalk;
document.querySelectorAll('[data-spot]').forEach(b => b.onclick = () => { if (!walking) enterWalk(b.dataset.spot); else { const [px, py, yaw] = SPOTS[b.dataset.spot]; walking.x = mx(px); walking.z = mz(py); walking.yaw = yaw; walking.pitch = 0; } });
/* ---------- Joysticks táctiles: izquierda = moverse, derecha = mirar ---------- */
if (matchMedia('(pointer:coarse)').matches || /[?&]touch/.test(location.search)) document.body.classList.add('touchui');
function makeStick(id, onMove) {
  const el = document.getElementById(id), knob = el.querySelector('i'); let pid = null, R = 38;
  const set = e => { const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = `translate(${dx}px,${dy}px)`; onMove(dx / R, dy / R); };
  const end = e => { if (e.pointerId !== pid) return; pid = null; knob.style.transform = ''; onMove(0, 0); };
  el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pid = e.pointerId; el.setPointerCapture(pid); set(e); });
  el.addEventListener('pointermove', e => { if (e.pointerId === pid) { e.preventDefault(); set(e); } });
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
const dz = v => Math.abs(v) < 0.12 ? 0 : v;
makeStick('stickL', (x, y) => { touch.sx = dz(x) * 0.67; touch.f = -dz(y) * 0.67; });     // arriba = avanzar, costados = desplazarse
makeStick('stickR', (x, y) => { touch.lx = dz(x); touch.ly = dz(y); });     // mirar: giro y arriba/abajo
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

applyMode(false);
window.__dbg = { enterWalk, exitWalk, walking: () => walking, colliders };
renderer.setAnimationLoop(() => {
  if (walking) stepWalk();
  else { if (fly) { const k = Math.min(1, (performance.now() - fly.t0) / fly.d); camera.position.lerpVectors(fly.p0, fly.p1, ease(k)); if (k >= 1) fly = null; } controls.update(); }
  renderer.render(scene, camera);
});
document.getElementById('loading').remove();
