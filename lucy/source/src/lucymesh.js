import * as THREE from 'three';
import { paint, U, rnd } from './paint.js';
import META from './gen/dog.json';
import BIN from './gen/dog.bin';
const ab = BIN.buffer.slice(BIN.byteOffset, BIN.byteOffset + BIN.byteLength);

const EYE_VS = `varying vec3 vP; varying vec3 vNV; varying vec3 vNW; varying vec3 vWP;
#include <common>
void main(){ vP=normalize(position); vNV=normalize(normalMatrix*vP); vNW=inverseTransformDirection(vNV,viewMatrix); vWP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
// Lider werden im Shader gezeichnet: so bleibt die Mandelform weich und jede Mimik möglich
const EYE_FS = `varying vec3 vP; varying vec3 vNV; varying vec3 vNW; varying vec3 vWP;
uniform float uSide,uUp,uLo,uHappy,uTilt,uPup,uT; uniform vec3 uGaze; uniform vec3 uSun,uSunCol,uShade,uSheen,uFogCol; uniform vec2 uFog; uniform sampler2D tBrush;
void main(){
  vec3 p=vP; float u=p.x*uSide; float v=p.y;
  float br=texture2D(tBrush,vP.xy*1.3).r-.5;
  float w=.88; float t=(u+.01)/w; float e=max(0.,1.-t*t); float e2=pow(e,.72);
  float base=.045*t;                                  // äußerer Winkel leicht höher
  float up=base+e2*mix(-.10,.72,uUp) - (1.-e)*.02 + uTilt*(-t)*.16*e;
  float lo=base-e2*mix(.10,.56,uLo);
  up=mix(up, base+e2*.42-.16, uHappy); lo=mix(lo, base+e2*.40-.17, uHappy);
  float d=min(up-v, v-lo); if(p.z<.0||abs(t)>1.) d=-1.;
  vec3 N=normalize(vNW); vec3 V=normalize(cameraPosition-vWP);
  // Lid
  float l=dot(N,uSun)+br*.6; float lit=smoothstep(-.1,.25,l); float hi=smoothstep(.45,.8,l);
  vec3 lid=vec3(.10,.095,.125)*mix(uShade,uSunCol,lit); float fr=1.-max(dot(N,V),0.); lid+=uSheen*(hi*.17+lit*.06+smoothstep(.5,1.,fr)*.2);
  float edge=smoothstep(-.105,-.06,d)*(1.-smoothstep(-.045,-.015,d));
  lid=mix(lid, vec3(.40,.36,.41), edge*(.26+.62*(1.-uUp)+.45*uHappy));
  lid=mix(lid, vec3(.025,.02,.03), smoothstep(-.05,-.02,d));
  // Augapfel
  float a=acos(clamp(dot(p,normalize(uGaze)),-1.,1.));
  vec3 q=p-normalize(uGaze)*dot(p,normalize(uGaze)); float ang=atan(q.y,q.x);
  float IR=.74; float PR=mix(.28,.46,uPup);
  vec3 sc=vec3(.93,.90,.87); sc=mix(sc,vec3(.80,.62,.60),smoothstep(.45,.85,-t)*.6); sc*= .92+br*.25;
  float fib=.5+.5*sin(ang*22.+sin(ang*9.)*2.); 
  float rr=a/IR;
  vec3 ir=mix(vec3(.60,.31,.12),vec3(.36,.165,.07),smoothstep(.45,.92,rr));
  ir=mix(ir, vec3(.84,.50,.20), smoothstep(.1,-.55,q.y/ .6)*.62*(1.-smoothstep(.75,.95,rr)));
  ir*=.86+.22*fib*(1.-rr); ir=mix(ir,vec3(.13,.055,.03),smoothstep(.80,.97,rr));
  vec3 eye=mix(ir,sc,smoothstep(.97,1.04,rr));
  eye=mix(vec3(.018,.012,.018),eye,smoothstep(PR-.03,PR+.035,a));
  eye*=mix(.55,1.,smoothstep(0.,.22,up-v));            // Schatten vom Oberlid
  eye*=mix(.75,1.,smoothstep(0.,.08,v-lo));
  // Lichtreflexe: Fensterlicht + kleiner Gegenpunkt (bildschirmfest, dadurch wirkt der Blick lebendig)
  vec3 nv=normalize(vNV); vec2 h=nv.xy-vec2(-.26,.36); float g1=1.-smoothstep(.185,.215,length(h*vec2(1.,1.12))); 
  vec2 h2=nv.xy-vec2(.27,-.20); float g2=1.-smoothstep(.07,.10,length(h2));
  eye=mix(eye,vec3(1.),g1*.97); eye=mix(eye,vec3(.86,.93,1.),g2*.75);
  float wl=smoothstep(.02,.055,d); eye=mix(vec3(.10,.06,.07),eye,wl);
  vec3 col=mix(lid,eye,smoothstep(-.012,.012,d));
  col=mix(col,uFogCol,smoothstep(uFog.x,uFog.y,length(cameraPosition-vWP)));
  gl_FragColor=vec4(col,1.);
}`;

export function buildLucy(opt = {}) {
  const group = new THREE.Group(); group.name = 'lucy';
  const bones = [], B = {}, rest = [];
  META.bones.forEach(([n, p, x, y, z], i) => {
    const b = new THREE.Bone(); b.name = n; const pp = p >= 0 ? META.bones[p] : [0, 0, 0, 0, 0];
    b.position.set(x - (p >= 0 ? pp[2] : 0), y - (p >= 0 ? pp[3] : 0), z - (p >= 0 ? pp[4] : 0)); b.userData.rp = b.position.clone(); b.userData.wp = new THREE.Vector3(x, y, z);
    bones.push(b); B[n] = b; if (p >= 0) bones[p].add(b); else group.add(b);
  });
  group.updateMatrixWorld(true);
  const skel = new THREE.Skeleton(bones);
  const mats = { fur: paint({ vc: 1, fur: 1, br: 1.9 }), tuft: paint({ vc: 1, fur: 1, br: 1.2, side: THREE.DoubleSide }), nose: paint({ vc: 1, gloss: .55, br: 3 }) };
  const f16 = (o, n) => { const a = new Int16Array(ab, o, n), f = new Float32Array(n); for (let i = 0; i < n; i++) f[i] = a[i] / 16384; return f; };
  const parts = {};
  const mk = (geo, mat, name) => { const m = new THREE.SkinnedMesh(geo, mat); m.name = name; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; group.add(m); m.bind(skel, new THREE.Matrix4()); parts[name] = m; return m; };
  // alle Körperteile in ein Mesh
  let nv = 0, ni = 0; META.parts.forEach(p => { if (p.k !== 'nose') { nv += p.nv; ni += p.ni; } });
  const P = new Float32Array(nv * 3), N = new Int8Array(nv * 3), C = new Uint8Array(nv * 3), J = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), I = new Uint16Array(ni); let vo = 0, io = 0;
  META.parts.forEach(p => {
    const pp = f16(p.p, p.nv * 3), nn = new Int8Array(ab, p.n, p.nv * 3), cc = new Uint8Array(ab, p.c, p.nv * 3), jj = new Uint8Array(ab, p.j, p.nv * 4), ww = new Uint8Array(ab, p.w, p.nv * 4), ii = new Uint16Array(ab, p.i, p.ni);
    if (p.k === 'nose') { const g = new THREE.BufferGeometry(); geoSet(g, pp, nn.slice(), cc.slice(), jj.slice(), ww.slice(), ii.slice()); mk(g, mats.nose, 'nose'); return; }
    P.set(pp, vo * 3); N.set(nn, vo * 3); C.set(cc, vo * 3); J.set(jj, vo * 4); W.set(ww, vo * 4); for (let i = 0; i < p.ni; i++) I[io + i] = ii[i] + vo; vo += p.nv; io += p.ni;
  });
  const g = new THREE.BufferGeometry(); geoSet(g, P, N, C, J, W, I); mk(g, mats.fur, 'skin');
  // Pinselstrich-Fell
  {
    const T = META.tufts, n = T.n, tp = f16(T.p, n * 3), tn = new Int8Array(ab, T.nn, n * 3), td = new Int8Array(ab, T.d, n * 3), tl = f16(T.l, n * 3), tc = new Uint8Array(ab, T.c, n * 3), tj = new Uint8Array(ab, T.j, n * 4), tw = new Uint8Array(ab, T.w, n * 4);
    const ord = [...Array(n).keys()], r = rnd(5); for (let i = n - 1; i > 0; i--) { const k = (r() * (i + 1)) | 0; const t = ord[i]; ord[i] = ord[k]; ord[k] = t; }
    const P = new Float32Array(n * 15), N = new Int8Array(n * 15), C = new Uint8Array(n * 15), J = new Uint8Array(n * 20), W = new Uint8Array(n * 20), I = new Uint16Array(n * 9);
    const p = new THREE.Vector3(), nn = new THREE.Vector3(), d = new THREE.Vector3(), s = new THREE.Vector3(), q = new THREE.Vector3(), m = new THREE.Vector3();
    for (let k = 0; k < n; k++) {
      const i = ord[k]; p.fromArray(tp, i * 3); nn.fromArray(tn, i * 3).normalize(); d.fromArray(td, i * 3).normalize(); s.crossVectors(d, nn).normalize();
      const L = tl[i * 3], w = tl[i * 3 + 1], lift = tl[i * 3 + 2] * 4, curl = (r() - .5) * .5;
      const pts = [[-.12, .10, -.55], [-.12, .10, .55], [.48, lift * .62, -1], [.48, lift * .62, 1], [1, lift * .72, curl * 1.2]];
      for (let j = 0; j < 5; j++) {
        const o = pts[j]; q.copy(p).addScaledVector(d, o[0] * L).addScaledVector(nn, o[1] * L).addScaledVector(s, o[2] * w * (j === 4 ? 1 : .5));
        const v = k * 5 + j; q.toArray(P, v * 3); m.copy(nn).addScaledVector(d, j === 4 ? .35 : .1).addScaledVector(s, o[2] * .18).normalize(); N[v * 3] = m.x * 127; N[v * 3 + 1] = m.y * 127; N[v * 3 + 2] = m.z * 127;
        const sc = j < 2 ? .86 : j < 4 ? 1 : 1.10; for (let c = 0; c < 3; c++) C[v * 3 + c] = Math.min(255, tc[i * 3 + c] * sc);
        for (let c = 0; c < 4; c++) { J[v * 4 + c] = tj[i * 4 + c]; W[v * 4 + c] = tw[i * 4 + c]; }
      }
      const a = k * 5, e = k * 9; I[e] = a; I[e + 1] = a + 2; I[e + 2] = a + 1; I[e + 3] = a + 1; I[e + 4] = a + 2; I[e + 5] = a + 3; I[e + 6] = a + 2; I[e + 7] = a + 4; I[e + 8] = a + 3;
    }
    const g = new THREE.BufferGeometry(); geoSet(g, P, N, C, J, W, I); const t = mk(g, mats.tuft, 'fur'); t.castShadow = false; t.userData.full = n * 9;
  }
  // Augen
  const eyes = {}; const H = new THREE.Vector3().fromArray(META.H), E = META.eye;
  for (const [s, sx] of [['L', 1], ['R', -1]]) {
    const mat = new THREE.ShaderMaterial({ vertexShader: EYE_VS, fragmentShader: EYE_FS, uniforms: { uSide: { value: sx }, uUp: { value: .8 }, uLo: { value: .8 }, uHappy: { value: 0 }, uTilt: { value: 0 }, uPup: { value: .55 }, uGaze: { value: new THREE.Vector3(-.28 * sx, 0, 1).normalize() } } });
    for (const k of ['uSun', 'uSunCol', 'uShade', 'uSheen', 'uFogCol', 'uFog', 'uT', 'tBrush']) mat.uniforms[k] = U[k];
    const m = new THREE.Mesh(new THREE.SphereGeometry(META.er, 26, 20), mat); m.position.set(H.x + E[0] * sx, H.y + E[1], H.z + E[2]).sub(B.head.userData.wp); m.rotation.set(-.06, .42 * sx, 0, 'YXZ'); B.head.add(m); eyes[s] = m;
  }
  // Zunge
  const tongue = makeTongue(); tongue.position.set(0, .004, .06); B.jaw.add(tongue);
  return { group, bones, B, skel, mats, parts, eyes, tongue, H };
}
function geoSet(g, p, n, c, j, w, i) {
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 3, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(j, 4)); const wf = new Float32Array(w.length); for (let k = 0; k < w.length; k += 4) { const s = w[k] + w[k + 1] + w[k + 2] + w[k + 3] || 1; for (let q = 0; q < 4; q++) wf[k + q] = w[k + q] / s; }
  g.setAttribute('skinWeight', new THREE.BufferAttribute(wf, 4)); g.setIndex(new THREE.BufferAttribute(i, 1));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.length / 3 * 2), 2));
}
function makeTongue() {
  const nu = 9, nw = 5, g = new THREE.BufferGeometry(), P = new Float32Array(nu * nw * 3), C = new Float32Array(nu * nw * 3), I = [];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nw; j++) { const k = (i * nw + j) * 3, mid = j === 2; C[k] = mid ? .80 : .93; C[k + 1] = mid ? .34 : .47; C[k + 2] = mid ? .42 : .53; if (i < nu - 1 && j < nw - 1) { const a = i * nw + j; I.push(a, a + nw, a + 1, a + 1, a + nw, a + nw + 1); } }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nu * nw * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nu * nw * 2), 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, paint({ vc: 1, br: 4, side: THREE.DoubleSide, flip: 1, gloss: .18 })); m.frustumCulled = false;
  m.userData.set = (out, droop, side = 0, curl = 0) => { // out 0..1.6, droop 0..1
    let y = 0, z = -.02, x = 0, a = 0; const L = .20 + .25 * out, st = L / (nu - 1);
    for (let i = 0; i < nu; i++) {
      const t = i / (nu - 1), free = Math.max(0, (z - .255) / .04); if (i) { a += free > 0 ? (droop * .62 - curl * .9 * t) : 0; a = Math.min(a, 1.75); y -= Math.sin(a) * st; z += Math.cos(a) * st; x += side * st * Math.min(1, free) * .5; }
      const w = .036 * (t < .7 ? 1 : Math.sqrt(Math.max(0, 1 - ((t - .7) / .3) ** 2)) * .95 + .05);
      for (let j = 0; j < nw; j++) { const s = j / (nw - 1) * 2 - 1, k = (i * nw + j) * 3; P[k] = x + s * w; P[k + 1] = y + s * s * .010 - (1 - Math.abs(s)) * .003; P[k + 2] = z; }
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  m.userData.set(.2, 0); return m;
}
