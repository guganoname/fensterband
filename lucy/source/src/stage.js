import * as THREE from 'three';
import { U, makeBrushTex } from './paint.js';
import { initMats } from './props.js';
export const S = { w: 1, h: 1, t: 0, q: 0, fps: 60, target: new THREE.Vector3(), shR: 3, shake: 0 };
export const LIGHT = {
  tag: { sun: [.45, .85, .55], sunCol: [1.02, .99, .92], shade: [.62, .60, .80], sheen: [.36, .39, .48], fog: '#cfdcec', sky: ['#5f97d3', '#cfdcec'], cl: .8 },
  morgen: { sun: [.75, .55, .45], sunCol: [1.05, .95, .86], shade: [.62, .57, .76], sheen: [.40, .38, .46], fog: '#ecdcd8', sky: ['#7fa9d6', '#ecdcd8'], cl: .7 },
  abend: { sun: [-.62, .58, .55], sunCol: [1.07, .93, .78], shade: [.57, .50, .74], sheen: [.42, .37, .45], fog: '#e9c6ae', sky: ['#6a6fb4', '#e9c6ae'], cl: .6 },
  nacht: { sun: [-.4, .8, .5], sunCol: [.66, .70, .98], shade: [.34, .34, .60], sheen: [.30, .36, .56], fog: '#2f3566', sky: ['#171b40', '#2f3566'], cl: .25 },
  drinnen: { sun: [.50, .72, .62], sunCol: [1.03, .98, .90], shade: [.64, .60, .78], sheen: [.38, .39, .47], fog: '#d5d8ea', sky: ['#9aa2cc', '#d5d8ea'], cl: 0 },
  drinnenabend: { sun: [-.45, .75, .60], sunCol: [1.06, .88, .68], shade: [.55, .46, .64], sheen: [.44, .38, .42], fog: '#c79a78', sky: ['#5a4d80', '#c79a78'], cl: 0 },
  schlaf: { sun: [.5, .8, .5], sunCol: [.42, .45, .74], shade: [.24, .24, .44], sheen: [.24, .28, .46], fog: '#20244a', sky: ['#14173a', '#20244a'], cl: 0 }
};
export function hourLight(inside) { const h = new Date().getHours(); if (inside) return h >= 7 && h < 17 ? 'drinnen' : 'drinnenabend'; return h >= 6 && h < 10 ? 'morgen' : h >= 10 && h < 16 ? 'tag' : h >= 16 && h < 20 ? 'abend' : 'morgen'; }
export function initStage(canvas) {
  let r; const opt = { canvas, antialias: (window.devicePixelRatio || 1) < 2.5, powerPreference: 'high-performance', alpha: false, stencil: false };
  r = S.r = new THREE.WebGLRenderer(opt); r.outputEncoding = THREE.LinearEncoding; r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = true;
  S.scene = new THREE.Scene(); S.cam = new THREE.PerspectiveCamera(45, 1, .08, 220); S.camP = new THREE.Vector3(0, 2, 6); S.camL = new THREE.Vector3(0, .8, 0); S.camF = 45; S.cp = S.camP.clone(); S.cl = S.camL.clone(); S.cf = 45; S.ck = 4;
  const sun = S.sun = new THREE.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0025; sun.shadow.normalBias = .02; S.scene.add(sun, sun.target); U.tBrush.value = makeBrushTex(); initMats(); light('tag', 1); S.pr = Math.min(2, window.devicePixelRatio || 1); resize(); addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 300));
}
export function resize() { const e = document.getElementById('app'); S.w = e.clientWidth || innerWidth; S.h = e.clientHeight || innerHeight; S.r.setPixelRatio(S.pr); S.r.setSize(S.w, S.h, false); S.cam.aspect = S.w / S.h; S.wide = Math.max(1, .52 / S.cam.aspect); S.onresize && S.onresize(); }
const LT = { cur: null }; const Cc = a => Array.isArray(a) ? new THREE.Color(a[0], a[1], a[2]) : new THREE.Color(a);
export function light(name, now) { const L = LIGHT[name]; S.lightName = name; LT.to = { sun: new THREE.Vector3(...L.sun).normalize(), sunCol: Cc(L.sunCol), shade: Cc(L.shade), sheen: Cc(L.sheen), fog: Cc(L.fog) }; if (now) { U.uSun.value.copy(LT.to.sun); U.uSunCol.value.copy(LT.to.sunCol); U.uShade.value.copy(LT.to.shade); U.uSheen.value.copy(LT.to.sheen); U.uFogCol.value.copy(LT.to.fog); } S.scene.background = null; return L; }
export function fog(a, b) { U.uFog.value.set(a, b); }
export function cam(px, py, pz, lx, ly, lz, f, now) { S.camP.set(px, py, pz); S.camL.set(lx, ly, lz); if (f) S.camF = f; if (now) { S.cp.copy(S.camP); S.cl.copy(S.camL); S.cf = S.camF; } }
export function updateStage(dt) {
  S.t += dt; U.uT.value = S.t; const k = 1 - Math.exp(-dt * 2.2); if (LT.to) { U.uSun.value.lerp(LT.to.sun, k).normalize(); U.uSunCol.value.lerp(LT.to.sunCol, k); U.uShade.value.lerp(LT.to.shade, k); U.uSheen.value.lerp(LT.to.sheen, k); U.uFogCol.value.lerp(LT.to.fog, k); }
  const c = 1 - Math.exp(-dt * S.ck); S.cp.lerp(S.camP, c); S.cl.lerp(S.camL, c); S.cf += (S.camF - S.cf) * c; S.cam.position.copy(S.cp); if (S.shake > 0) { S.shake = Math.max(0, S.shake - dt * 1.6); const a = S.shake * S.shake * .16; S.cam.position.x += Math.sin(S.t * 71) * a; S.cam.position.y += Math.sin(S.t * 83) * a; }
  const fv = S.cf * (S.cam.aspect < .5 ? 1 + (.5 - S.cam.aspect) * .5 : 1); if (Math.abs(S.cam.fov - fv) > .01) { S.cam.fov = fv; S.cam.updateProjectionMatrix(); } S.cam.lookAt(S.cl); S.cam.updateMatrixWorld();
  const s = S.sun, sc = s.shadow.camera; s.position.copy(S.target).addScaledVector(U.uSun.value, 16); s.target.position.copy(S.target); s.target.updateMatrixWorld(); if (sc.right !== S.shR) { sc.left = sc.bottom = -S.shR; sc.right = sc.top = S.shR; sc.near = 1; sc.far = 34; sc.updateProjectionMatrix(); }
}
// Leistungsanpassung: Die Auflösung bleibt fest. Bei zu langsamen Bildern werden nur Fell, Gras und Schatten sparsamer.
let acc = 0, n = 0, slow = 0; export function resetQuality() { acc = n = 0; }
export function setQuality(q) { S.q = q; S.lod = [1, .7, .7, .5, .5][q]; if (q >= 2 && S.sun.shadow.mapSize.x > 512) { S.sun.shadow.mapSize.set(512, 512); if (S.sun.shadow.map) { S.sun.shadow.map.dispose(); S.sun.shadow.map = null; } } S.half = q >= 3; S.r.shadowMap.autoUpdate = !S.half; if (q >= 4 && S.pr > 1.5) { S.pr = 1.5; resize(); } S.onq && S.onq(); }
export function autoQuality(ms) { if (S.fixedQ || S.lockQ) return; acc += ms; if (++n < 80) return; const a = acc / n; acc = n = 0; if (a < 30) { slow = 0; return; } if (++slow < 2) return; slow = 0; if (a > 31 && a < 36 && S.lastMs && Math.abs(a - S.lastMs) < 1.4) { S.lockQ = 1; return; } S.lastMs = a; if (S.q < 3 || (S.q === 3 && a > 48)) setQuality(S.q + 1); else S.lockQ = 1; }
let fr = 0; export function render() { if (S.half) S.r.shadowMap.needsUpdate = (++fr & 1) === 0; S.r.render(S.scene, S.cam); }
const rc = new THREE.Raycaster(), v2 = new THREE.Vector2(), pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hv = new THREE.Vector3();
export function ray(x, y) { v2.set(x / S.w * 2 - 1, -(y / S.h) * 2 + 1); rc.setFromCamera(v2, S.cam); return rc.ray; }
export function ground(x, y, h = 0) { const r = ray(x, y); pl.constant = -h; const o = new THREE.Vector3(); return r.intersectPlane(pl, o); }
export function onPlaneZ(x, y, z = 0) { const r = ray(x, y); const t = (z - r.origin.z) / r.direction.z; return r.origin.clone().addScaledVector(r.direction, t); }
export function toScreen(p) { hv.copy(p).project(S.cam); return { x: (hv.x * .5 + .5) * S.w, y: (-hv.y * .5 + .5) * S.h, z: hv.z }; }
// Zeiger: Pointer-Events, sonst Touch/Maus (ältere iPhones)
export const INP = { down: null, move: null, up: null, on: false, x: 0, y: 0 };
export function initInput(e) {
  let id = null, lx = 0, ly = 0, t0 = 0, x0 = 0, y0 = 0; const pos = q => { const b = e.getBoundingClientRect(); return [q.clientX - b.left, q.clientY - b.top]; };
  const D = (q, i) => { if (id !== null) return; id = i; const [x, y] = pos(q); INP.on = true; INP.x = lx = x0 = x; INP.y = ly = y0 = y; t0 = performance.now(); INP.any && INP.any(); INP.down && INP.down({ x, y, dx: 0, dy: 0 }); };
  const M = (q, i) => { if (i !== id) return; const [x, y] = pos(q), dx = x - lx, dy = y - ly; lx = x; ly = y; INP.x = x; INP.y = y; INP.move && INP.move({ x, y, dx, dy, sx: x - x0, sy: y - y0 }); };
  const E = (q, i) => { if (i !== id) return; id = null; INP.on = false; const [x, y] = pos(q); INP.up && INP.up({ x, y, sx: x - x0, sy: y - y0, dt: (performance.now() - t0) / 1000, tap: Math.hypot(x - x0, y - y0) < 14 && performance.now() - t0 < 350 }); };
  if (window.PointerEvent) { e.addEventListener('pointerdown', q => { try { e.setPointerCapture(q.pointerId); } catch (_) { } D(q, q.pointerId); q.preventDefault(); }); e.addEventListener('pointermove', q => M(q, q.pointerId)); e.addEventListener('pointerup', q => E(q, q.pointerId)); e.addEventListener('pointercancel', q => E(q, q.pointerId)); }
  else { const each = (q, f) => { for (const t of q.changedTouches) f(t, t.identifier); q.preventDefault(); }; e.addEventListener('touchstart', q => each(q, D), { passive: false }); e.addEventListener('touchmove', q => each(q, M), { passive: false }); e.addEventListener('touchend', q => each(q, E), { passive: false }); e.addEventListener('touchcancel', q => each(q, E), { passive: false }); e.addEventListener('mousedown', q => D(q, 'm')); addEventListener('mousemove', q => M(q, 'm')); addEventListener('mouseup', q => E(q, 'm')); }
  e.addEventListener('contextmenu', q => q.preventDefault()); document.addEventListener('gesturestart', q => q.preventDefault()); document.addEventListener('touchmove', q => { if (!q.target.closest || !q.target.closest('.scroll')) q.preventDefault(); }, { passive: false });
}
