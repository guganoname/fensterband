// Lucys Körper: Posen, Gangarten, Mimik. Alles prozedural, damit sich Verhalten frei mischen lässt.
import * as THREE from 'three';
import { buildLucy } from './lucymesh.js';
import { U } from './paint.js';
const V3 = THREE.Vector3, Q = THREE.Quaternion, X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

const BASE = { hy: 0, hz: 0, hx: 0, hp: 0, hr: 0, ha: 0, s1: 0, s2: 0, s3: 0, sy: 0, sr: 0, n1: 0, n2: 0, hd: 0, ny: 0, hY: 0, hR: 0,
  ffx: .13, ffy: 0, ffz: .318, hfx: .13, hfy: 0, hfz: -.445, fpp: 0, hm: 0, loc: 0, lfx: 0, lfy: -.40, lfz: .1, lhx: 0, lhy: -.40, lhz: .1,
  tp: .1, tc: 0, ty: 0, look: 1, breath: 1 };
const P = (o) => Object.assign({}, BASE, o);
export const POSES = {
  stand: P({ hy: -.012 }),
  sit: P({ hy: -.46, hz: .07, hp: -.80, s1: -.05, s2: .12, s3: .16, n1: .22, n2: .22, hd: .22, ffz: .20, ffx: .105, hfx: .19, hfz: -.09, hm: 1, tp: 1.25, tc: -.10 }),
  lie: P({ hy: -.475, hp: -.03, s3: -.08, ffz: .56, ffx: .14, hfx: .215, hfz: -.24, hm: 1, tp: .72, tc: -.12, n1: -.1 }),
  liehead: P({ hy: -.475, hp: .02, s3: .04, ffz: .58, ffx: .17, hfx: .215, hfz: -.24, hm: 1, tp: .72, tc: -.12, n1: 1.05, n2: .55, hd: -1.50, look: .35 }),
  curl: P({ hy: -.475, hx: -.38, hz: .30, hr: .12, hp: .02, sy: .70, sr: .04, n1: 1.0, n2: .25, hd: -1.05, ny: .66, hY: .35, hR: -.25, loc: 1, lfx: .0, lfy: -.17, lfz: .20, lhx: .0, lhy: -.13, lhz: .26, hm: .9, tp: .55, tc: -.02, ty: -.60, look: 0 }),
  back: P({ hy: -.545, hr: 2.85, sr: .03, s3: .10, loc: 1, lfx: .02, lfy: -.26, lfz: .14, lhx: .05, lhy: -.30, lhz: .12, n1: .62, n2: .22, hd: -.55, tp: .3, look: .35 }),
  side: P({ hy: -.56, hr: 1.45, loc: 1, lfx: 0, lfy: -.37, lfz: .16, lhx: 0, lhy: -.36, lhz: .14, n1: .05, hd: .1, tp: .15, look: .2 }),
  bow: P({ hy: .03, hz: -.10, hp: .50, s1: .06, s2: .02, s3: -.06, n1: -.40, n2: -.38, hd: -.10, ffz: .62, ffx: .16, hfz: -.50, hfx: .16, tp: .75, tc: .16 }),
  sniff: P({ hy: -.05, hp: .16, s3: .10, n1: .92, n2: .42, hd: -.42, ffz: .36, tp: .25, tc: .05, look: .15 }),
  lick: P({ hy: -.08, hp: .20, s3: .13, n1: 1.0, n2: .50, hd: -.72, ffz: .42, ffx: .15, tp: .25, tc: .05, look: .1 }),
  eat: P({ hy: -.05, hp: .14, s3: .10, n1: .92, n2: .42, hd: -.10, ffz: .40, ffx: .15, tp: .2, tc: .05, look: 0 }),
  dig: P({ hy: .0, hp: .42, s3: .12, n1: .55, n2: .45, hd: .1, ffz: .50, ffx: .10, tp: .6, tc: .12, look: .2 }),
  crouch: P({ hy: -.21, hp: .06, n1: .52, n2: .22, hd: -.62, ffz: .42, hfz: -.36, hfx: .17, ffx: .16, tp: .3, look: .6 }),
  up: P({ hy: -.12, hz: -.10, hp: -1.22, n1: .35, n2: .30, hd: .5, loc: .0, ffz: .32, ffy: .78, ffx: .13, hfz: -.36, hfx: .17, tp: .9, tc: -.2 }),
  air: P({ hy: 0, hp: 0, loc: 1, lfx: 0, lfy: -.20, lfz: .30, lhx: 0, lhy: -.34, lhz: -.20, tp: .6, tc: .05, n1: -.15 }),
  swim: P({ hy: -.10, hp: -.16, loc: 1, lfx: 0, lfy: -.30, lfz: .14, lhx: 0, lhy: -.32, lhz: .02, n1: .12, n2: .1, hd: .1, tp: .35 }),
  basket: P({ hy: -.46, hp: -.80, n1: .22, n2: .22, hd: .2, ffz: .20, hfx: .19, hfz: -.09, hm: 1, tp: 1.2 })
};
const KEYS = Object.keys(BASE);

export class Lucy {
  constructor(o = {}) {
    const m = this.m = buildLucy(o); this.obj = m.group; this.B = m.B; this.scale = o.scale || 1; this.obj.scale.setScalar(this.scale);
    this.B.head.scale.setScalar(1.13);
    this.p = Object.assign({}, POSES.stand); this.v = {}; KEYS.forEach(k => this.v[k] = 0); this.t = POSES.stand; this.pose = 'stand'; this.rate = 9;
    this.pos = this.obj.position; this.head = 0; this.vel = 0; this.phase = 0; this.time = 0;
    this.wagT = .3; this.wag = .3; this.wagPh = 0; this.lookP = null; this.ly = 0; this.lp = 0; this.gx = 0; this.gy = 0;
    this.ex = { up: .92, lo: .85, happy: 0, sad: .25, pup: .6, jaw: 0, tongue: .1, droop: 0, ear: 0, earA: 0 }; this.exT = Object.assign({}, this.ex);
    this.blinkT = 2; this.blink = 0; this.pant = 0; this.lickA = 0; this.lickPh = 0; this.barkT = 0; this.shake = 0; this.shakePh = 0; this.pawT = 0; this.paw = 0; this.pawSide = 1; this.digging = 0; this.wiggle = 0; this.headN = 0; this.earV = { L: 0, R: 0 }; this.earX = { L: 0, R: 0 };
    this.lastHead = 0; this.lean = 0; this.bump = 0; this.jumpY = 0; this.jumpV = 0; this.squash = 0; this.accessories = {}; this.kick = 0; this.sleep = 0; this.tilt = 0; this.tiltT = 0; this.eyeWide = 0;
    this._w = new V3(); this.off = {}; this.nose = new V3(); this.snap = 0; this.target = null; this.stride = 1;
    const r = this.rest = {}; for (const n in m.B) r[n] = m.B[n].userData.rp;
    const wp = n => m.B[n].userData.wp;
    this.legs = {}; for (const s of ['L', 'R']) { this.legs['f' + s] = legRest(wp('fu' + s), wp('fl' + s), wp('fp' + s), new V3(0, 0, -1)); this.legs['h' + s] = legRest(wp('hu' + s), wp('hl' + s), wp('hm' + s), new V3(0, 0, 1)); }
   
    this.update(0.0001);
  }
  set(name, rate) { if (this.pose !== name) { this.pose = name; this.t = POSES[name]; } if (rate) this.rate = rate; else this.rate = name === 'curl' || name === 'back' ? 5 : 9; return this; }
  snapPose(name) { this.pose = name; this.t = POSES[name]; KEYS.forEach(k => { this.p[k] = this.t[k]; this.v[k] = 0; }); return this; }
  face(o) { Object.assign(this.exT, { up: .92, lo: .85, happy: 0, sad: .25, pup: .6, ear: 0, earA: 0 }, o); return this; }
  look(p) { this.lookP = p; return this; }
  hop(v = 3) { if (this.jumpY <= 0) { this.jumpV = v; this.jumpY = .001; } }
  bark() { this.barkT = .26; }
  shakeOff(t = 1.1) { this.shake = t; }
  give(side = 1, t = 1.5) { this.pawT = t; this.pawSide = side; }
  // Weltposition eines Knochens
  at(n, out = new V3(), o) { if (o) out.copy(o); else out.set(0, 0, 0); return this.B[n].localToWorld(out); }
  nosePos(out = new V3()) { return this.B.head.localToWorld(out.set(0, .03, .52)); }
  mouthPos(out = new V3()) { return this.B.head.localToWorld(out.set(0, -.06, .47)); }

  // Treffer-Test fürs Streicheln: Kugeln an Knochen statt teurer Dreiecke
  hit(ray) {
    const Zs = [['nase', 'head', 0, .02, .47, .10], ['schnauze', 'head', 0, .0, .30, .14], ['kopf', 'head', 0, .12, .05, .24], ['ohrL', 'e1L', 0, .05, 0, .12], ['ohrR', 'e1R', 0, .05, 0, .12], ['hals', 'nk1', 0, .03, 0, .24], ['brust', 'chest', 0, -.10, .18, .22], ['bauch', 'sp2', 0, -.14, 0, .20], ['ruecken', 'sp2', 0, .04, .05, .25], ['ruecken', 'sp1', 0, .02, 0, .24], ['po', 'hips', 0, 0, -.05, .26], ['schwanz', 't2', 0, 0, 0, .14], ['schwanz', 't4', 0, 0, 0, .12], ['pfote', 'fpL', 0, -.03, .02, .11], ['pfote', 'fpR', 0, -.03, .02, .11], ['pfote', 'hpL', 0, 0, .04, .11], ['pfote', 'hpR', 0, 0, .04, .11]];
    let best = null, bd = 1e9; const c = this._w, s = this.scale * this.obj.scale.x / this.scale;
    for (const z of Zs) { this.B[z[1]].localToWorld(c.set(z[2], z[3], z[4])); const r = z[5] * s; const t = c.clone().sub(ray.origin); const d = t.dot(ray.direction); const h = t.lengthSq() - d * d; if (d > 0 && h < r * r) { const q = d - Math.sqrt(r * r - h); if (q < bd) { bd = q; best = { zone: z[0], bone: z[1], point: ray.origin.clone().addScaledVector(ray.direction, q), n: null }; best.n = best.point.clone().sub(c).normalize(); } } }
    return best;
  }

  update(dt) {
    dt = Math.min(dt, .05); this.time += dt; const T = this.time, B = this.B, p = this.p, t = this.t, R = this.rest;
    // gedämpfte Federn zwischen Posen
    const w = this.rate; for (const k of KEYS) { const x = p[k], v = this.v[k], a = w * w * (t[k] - x) - 2 * w * v; this.v[k] = v + a * dt; p[k] = x + this.v[k] * dt; }
    for (const k in this.ex) this.ex[k] += (this.exT[k] - this.ex[k]) * (1 - Math.exp(-dt * 10));
    const ex = this.ex, sp = this.vel, moving = Math.abs(sp) > .05;
    this.obj.rotation.y = this.head;
    // Sprung
    if (this.jumpY > 0 || this.jumpV > 0) { this.jumpV -= 13 * dt; this.jumpY += this.jumpV * dt; if (this.jumpY <= 0) { this.jumpY = 0; this.jumpV = 0; this.squash = 1; } }
    this.squash *= Math.exp(-dt * 9); const air = clamp(this.jumpY * 3, 0, 1);
    this.pos.y = (this.groundY || 0) + this.jumpY * this.scale;
    // Schwanz + der ganze Po wedelt mit
    this.wag += (this.wagT - this.wag) * (1 - Math.exp(-dt * 5)); const wg = this.wag; this.wagPh += dt * (7 + 13 * Math.min(1.2, wg)); const ws = Math.sin(this.wagPh), butt = clamp((wg - .35) * 1.5, 0, 1.2) * (this.t.loc ? .25 : 1) * (moving ? .5 : 1);
    // Gang
    const run = clamp((Math.abs(sp) - 2.6) / 1.6, 0, 1), trot = clamp((Math.abs(sp) - .9) / .8, 0, 1); const freq = lerp(lerp(1.35, 2.3, trot), 2.6, run); if (moving) this.phase = (this.phase + dt * freq * Math.sign(sp || 1) + 10) % 1; const ph = this.phase; const gait = this.gaitW = lerp(this.gaitW || 0, moving ? 1 : 0, 1 - Math.exp(-dt * 10));
    const duty = lerp(.62, .42, Math.max(trot * .7, run)); const amp = clamp(Math.abs(sp) * duty / freq / 2, 0, .34);
    const off = { fL: lerp(lerp(.25, .5, trot), .08, run), fR: lerp(lerp(.75, 0, trot), 0, run), hL: lerp(lerp(0, 0, trot), .55, run), hR: lerp(.5, lerp(.5, .47, run), 1) };
    const br = Math.sin(T * (this.pant > .1 ? 11 : lerp(2.2, 1.3, this.sleep))) * (this.pant > .1 ? .4 : 1);
    // Wirbelsäule
    const sh = this.shake > 0 ? Math.min(1, this.shake * 3) : 0; if (sh) { this.shake -= dt; this.shakePh += dt * 46; } const shs = Math.sin(this.shakePh) * sh, shs2 = Math.sin(this.shakePh - .9) * sh, shs3 = Math.sin(this.shakePh - 1.9) * sh;
    const gal = Math.sin(ph * 6.283) * run * gait, bob = Math.sin(ph * 12.566 + .6) * gait * lerp(.010, .022, trot) * (1 - run) + gal * .055; const hSway = Math.sin(ph * 6.283) * gait * (1 - run);
    const hips = B.hips; const dg = this.digging; 
    hips.position.set(R.hips.x + p.hx + butt * ws * .045 + (this.wiggle ? Math.sin(T * 9) * .02 * this.wiggle : 0), R.hips.y + p.hy + bob - this.squash * .09 - Math.abs(ws) * butt * .008, R.hips.z + p.hz);
    const pitchG = gal * .10 + (air ? clamp(-this.jumpV * .10, -.45, .45) * air : 0);
    hips.rotation.set(p.hp + pitchG, p.ha + butt * ws * .36, p.hr + butt * ws * -.16 + hSway * .035 + shs3 * .28 + this.lean * .3, 'YXZ');
    const bz = -butt * ws * .20;
    B.sp1.rotation.set(p.s1 + gal * .16, p.sy + bz + this.lean * .2, p.sr + shs * .06 - shs3 * .1); B.sp2.rotation.set(p.s2 + gal * .16, p.sy + bz * .8, p.sr - shs3 * .1 + shs2 * .1); B.chest.rotation.set(p.s3 - gal * .20, p.sy - hSway * .04, p.sr - shs3 * .08 + shs2 * .22);
    const bs = 1 + br * .012 * p.breath; B.sp2.scale.set(bs, bs, 1); B.chest.scale.set(1 / bs, 1 / bs, 1);
    // Blick
    let ty = 0, tp = 0; if (this.lookP) { const e = this._w.copy(this.lookP.isVector3 ? this.lookP : this.lookP.position); B.nk1.getWorldPosition(this.nose); e.sub(this.nose); const yaw = Math.atan2(e.x, e.z); ty = angDiff(this.head, yaw); if (Math.abs(ty) > 2.3) ty = 0; tp = -Math.atan2(e.y - .16 * this.scale, Math.hypot(e.x, e.z)); }
    const lw = p.look; ty = clamp(ty, -1.35, 1.35) * lw; tp = clamp(tp, -.95, .9) * lw; const kl = 1 - Math.exp(-dt * 6.5); const ey = ty - this.ly, ep = tp - this.lp; this.ly += ey * kl; this.lp += ep * kl;
    this.gx += (clamp(ey * 1.6, -.42, .42) - this.gx) * (1 - Math.exp(-dt * 22)); this.gy += (clamp(-ep * 1.4, -.3, .3) - this.gy) * (1 - Math.exp(-dt * 22));
    if (this.tiltT > 0) this.tiltT -= dt; this.tilt += ((this.tiltT > 0 ? this.tiltS || .42 : 0) - this.tilt) * (1 - Math.exp(-dt * 8));
    const bk = this.barkT > 0 ? Math.sin((1 - this.barkT / .26) * Math.PI) : 0; if (this.barkT > 0) this.barkT -= dt;
    const walkNod = Math.sin(ph * 12.566) * gait * (1 - run) * .035; const hb = this.lickA > .01 ? Math.sin(this.lickPh) * .10 * this.lickA : 0; const sn = this.snap > 0 ? Math.sin(this.snap * 12) * .5 : 0; if (this.snap > 0) this.snap -= dt;
    const digS = Math.sin(T * 17); 
    // Hals: Drehung immer um die Senkrechte, erst danach die Neigung (sonst verkantet der Kopf beim Einrollen)
    const y1 = p.ny + this.ly * .27, y2 = y1 + p.ny + this.ly * .27, y3 = y2 + p.hY + this.ly * .46 + hb * .4;
    const p1 = p.n1 + this.lp * .28 + walkNod - bk * .20 - gal * .1 + dg * digS * .05, p2 = p1 + p.n2 + this.lp * .28 - bk * .10, p3 = p2 + p.hd + this.lp * .44 - bk * .18 + hb * .8 + br * .006 + sn * -.3 + (this.pant > .1 ? br * .02 : 0) + this.kick; this.hp3 = p.hd + this.lp * .44 - bk * .18 + hb * .8 + this.kick;
    const O = (y, x, z, q) => q.setFromEuler(_eu.set(x, y, z, 'YXZ')); O(y1, p1, shs2 * .20, _o1); O(y2, p2, shs2 * .35, _o2); O(y3, p3, p.hR + this.tilt + shs * .75 + hSway * -.02 + this.lean * -.35, _o3);
    B.nk1.quaternion.copy(_o1); B.nk2.quaternion.copy(_o1.invert().multiply(_o2)); B.head.quaternion.copy(_o2.invert().multiply(_o3));
    // Schwanz
    const lift = clamp(wg, 0, 1) * (this.t === POSES.curl ? 0 : 1); for (let i = 0; i < 5; i++) { const b = B['t' + i]; const d = Math.sin(this.wagPh - .35 - i * .55); const am = (.16 + .30 * Math.min(1.15, wg)) * (i === 0 ? 1.1 : 1) * (wg > .03 ? 1 : 0) * (1 - this.sleep); b.rotation.set((i === 0 ? p.tp + lift * (p.tp > .5 ? .18 : .95) + trot * gait * .55 : p.tc + lift * .13 + trot * gait * .08) + Math.sin(T * 1.1 + i) * .02, (i === 0 ? p.ty * 1.6 : p.ty) + d * am + shs3 * .3, 0); }
    // Kiefer, Zunge
    if (this.lickA > .01) this.lickPh += dt * 15; const lk = this.lickA; const pn = this.pant * (.5 + .5 * Math.sin(T * 13)); const chew = this.chew ? (.5 + .5 * Math.sin(T * 14)) * .24 : 0;
    const jaw = Math.max(ex.jaw + this.pant * .26 + pn * .10, bk * .62, lk * (.24 + .10 * Math.sin(this.lickPh)), chew, this.snap > 0 ? Math.abs(Math.sin(this.snap * 12)) * .6 : 0, sh * .12); B.jaw.rotation.x = jaw;
    const tout = lk > .01 ? lk * (.75 + .55 * Math.sin(this.lickPh)) : Math.max(ex.tongue, this.pant * (.95 + pn * .12)); if (tout > .12 || this._to > .12) this.m.tongue.userData.set(tout, lk > .01 ? .30 - .55 * Math.cos(this.lickPh) * .5 : Math.max(ex.droop, this.pant * .85), this.pant * .25 + shs * .8, lk * .35 * (1 + Math.sin(this.lickPh))); this._to = tout; this.m.tongue.visible = jaw > .05;
    // Ohren: Grundhaltung Kippohr, plus Trägheit
    const hv = this.hp3 + this.lp - this.lastHead; this.lastHead = this.hp3 + this.lp; const eb = ex.ear, ea = ex.earA;
    for (const [s, x] of [['L', 1], ['R', -1]]) {
      const acc = -hv * 7 - (bob - (this._lb || 0)) * 10 + shs * .5 * x - this.jumpV * .012; this.earV[s] += (acc - this.earX[s] * 90 - this.earV[s] * 9) * Math.min(dt, .033); this.earX[s] += this.earV[s] * dt * 8; const j = clamp(this.earX[s], -.6, .6), asym = s === 'L' ? .10 : -.04;
      const al = Math.max(0, eb), bc = Math.max(0, -eb), tw = Math.max(0, Math.sin(T * .7 + x) - .97) * 8 * Math.sin(T * 40) * .12;
      B['e0' + s].rotation.set(-.10 - bc * .75 + al * .05 + j * .4 + tw + ea * x * .2, x * (.10 - bc * .7 + al * .35), -x * (.92 - al * .40 + bc * .42 + asym)); B['e1' + s].rotation.set(.32 - al * .20 - bc * .2 + j, 0, -x * (.20 - al * .1)); B['e2' + s].rotation.set(.86 - al * .42 - bc * .5 + j * 1.6, 0, -x * (.45 - al * .2));
    } this._lb = bob;
    B.brL.position.y = R.brL.y + (this.ex.sad - .25) * .012 + this.eyeWide * .01; B.brR.position.y = R.brR.y + (this.ex.sad - .25) * .012 + this.eyeWide * .01 + (this.tilt > .1 ? .008 : 0);
    // Augen
    this.blinkT -= dt; if (this.blinkT < 0) { this.blinkT = 1.6 + Math.random() * 3.6; this.blink = 1; } this.blink = Math.max(0, this.blink - dt * 7.5); const bl = this.blink > 0 ? Math.sin(this.blink * Math.PI) : 0; const cl = Math.max(bl, sh * .8, bk * .25) * (1 - ex.happy);
    for (const [s, x] of [['L', 1], ['R', -1]]) { const u = this.m.eyes[s].material.uniforms; u.uUp.value = ex.up * (1 - cl) * (1 - this.sleep); u.uLo.value = ex.lo * (1 - cl * .8) * (1 - this.sleep * .9); u.uHappy.value = ex.happy; u.uTilt.value = ex.sad; u.uPup.value = ex.pup; const a = this.gx - .28 * x; u.uGaze.value.set(Math.sin(a), Math.sin(this.gy), Math.cos(a)).normalize(); }
    // Beine
    const Qh = _q1.setFromEuler(hips.rotation), Ph = _v1.copy(hips.position); chainTo(B, ['sp1', 'sp2', 'chest'], R, Ph, Qh, _v2, _q2);
    if (this.pawT > 0) this.pawT -= dt; this.paw += ((this.pawT > 0 ? 1 : 0) - this.paw) * (1 - Math.exp(-dt * 9));
    for (const k of ['fL', 'fR', 'hL', 'hR']) {
      const fr = k[0] === 'f', s = k[1], x = s === 'L' ? 1 : -1, L = this.legs[k]; const PP = fr ? _v2 : Ph, QQ = fr ? _q2 : Qh; const f = _v3;
      f.set(x * (fr ? p.ffx : p.hfx), fr ? p.ffy : p.hfy, fr ? p.ffz : p.hfz); let fp = fr ? p.fpp : 0;
      if (gait > .01) { let c = (ph + off[k]) % 1; let dz, dy = 0; if (c < duty) dz = lerp(1, -1, c / duty); else { const q = (c - duty) / (1 - duty); dz = -Math.cos(q * Math.PI); dy = Math.sin(q * Math.PI); fp += dy * .9 * gait * (1 - q); } f.z += dz * amp * gait; f.y += dy * lerp(.07, .13, Math.max(trot * .6, run)) * gait; f.x *= lerp(1, .72, gait * trot); }
      if (dg && fr) { const q = Math.sin(T * 17 + (x > 0 ? 0 : Math.PI)); f.y += Math.max(0, q) * .14 * dg; f.z += q * .14 * dg; fp += Math.max(0, q) * .8; }
      if (this.steps) f.y += Math.max(0, Math.sin(T * 12 + (s === 'L' ? 0 : 3.14))) * .04 * this.steps;
      const loc = Math.max(p.loc, air); 
      if (loc > .001) { const g = _v4; if (fr) g.set(x * (.01 + (air && !p.loc ? 0 : p.lfx)), air && !p.loc ? POSES.air.lfy : p.lfy, air && !p.loc ? POSES.air.lfz : p.lfz); else g.set(x * (.02 + (air && !p.loc ? 0 : p.lhx)), air && !p.loc ? POSES.air.lhy : p.lhy, air && !p.loc ? POSES.air.lhz : p.lhz); if (this.paddle) { const q = T * 11 + (x > 0 ? 0 : Math.PI) + (fr ? 0 : 1.6); g.z += Math.sin(q) * .13 * this.paddle; g.y += Math.cos(q) * .07 * this.paddle; } g.add(L.S0off); g.applyQuaternion(QQ).add(PP); f.lerp(g, loc); }
      if (fr && this.paw > .01 && ((this.pawSide > 0) === (s === 'L'))) { const a = this.paw; const g = _v4.set(x * .12, .50 + Math.sin(T * 7) * .02, .80 + p.hz); f.lerp(g, a); fp = lerp(fp, -.5, a); }
      const Qf = _q3.setFromAxisAngle(X, fp); if (loc > .001) { _q4.copy(QQ).multiply(_q5.setFromAxisAngle(X, fr ? .5 : .4)); Qf.slerp(_q4, loc); }
      if (fr) { const wr = _v5.copy(L.footOff).applyQuaternion(Qf).add(f); solve(this, 'fu' + s, 'fl' + s, L, PP, QQ, wr); _q4.copy(QQ).multiply(B['fu' + s].quaternion).multiply(B['fl' + s].quaternion).invert(); B['fp' + s].quaternion.copy(_q4.multiply(Qf)); }
      else { const pj = _v5.set(0, .07, -.05).applyQuaternion(Qf).add(f); const a = -(p.hm * 1.22) - (gait > .01 ? 0 : 0) + fp * .3; const Qm = _q6.copy(Qf).multiply(_q5.setFromAxisAngle(X, a)); if (loc > .001 && !p.hm) Qm.multiply(_q5.setFromAxisAngle(X, -.5 * loc)); const hk = _v6.set(0, .145, -.03).applyQuaternion(Qm).add(pj); solve(this, 'hu' + s, 'hl' + s, L, PP, QQ, hk); _q4.copy(QQ).multiply(B['hu' + s].quaternion).multiply(B['hl' + s].quaternion).invert(); B['hm' + s].quaternion.copy(_q4.multiply(Qm)); B['hp' + s].quaternion.copy(_q5.copy(Qm).invert().multiply(Qf)); }
    }
    this.obj.updateMatrixWorld(true);
  }
  // Fortbewegung zu einem Punkt; liefert true, wenn angekommen
  go(target, speed, dt, stop = .25) {
    const dx = target.x - this.pos.x, dz = target.z - this.pos.z, d = Math.hypot(dx, dz); if (d < stop) { this.vel += (0 - this.vel) * (1 - Math.exp(-dt * 9)); if (Math.abs(this.vel) < .08) this.vel = 0; return true; }
    const want = Math.atan2(dx, dz), a = angDiff(this.head, want); this.head += clamp(a, -dt * 6, dt * 6); const s = this.scale; const sp = Math.min(speed, d * 3.2 + .3) * Math.max(.12, Math.cos(clamp(a, -1.5, 1.5))); this.vel += (sp / s - this.vel) * (1 - Math.exp(-dt * 7));
    this.pos.x += Math.sin(this.head) * this.vel * s * dt; this.pos.z += Math.cos(this.head) * this.vel * s * dt; return false;
  }
  stop(dt) { this.vel += (0 - this.vel) * (1 - Math.exp(-dt * 10)); if (Math.abs(this.vel) < .06) this.vel = 0; }
  turn(want, dt, r = 6) { const a = angDiff(this.head, want); this.head += clamp(a, -dt * r, dt * r); return Math.abs(a); }
  furLOD(f) { const m = this.m.parts.fur; m.geometry.setDrawRange(0, Math.floor(m.userData.full / 9 * f) * 9); }
}
const _eu = new THREE.Euler(), _o1 = new Q(), _o2 = new Q(), _o3 = new Q();
const _v1 = new V3(), _v2 = new V3(), _v3 = new V3(), _v4 = new V3(), _v5 = new V3(), _v6 = new V3(), _q1 = new Q(), _q2 = new Q(), _q3 = new Q(), _q4 = new Q(), _q5 = new Q(), _q6 = new Q();
function chainTo(B, names, R, p0, q0, po, qo) { po.copy(p0); qo.copy(q0); for (const n of names) { po.add(_v6.copy(R[n]).applyQuaternion(qo)); qo.multiply(B[n].quaternion); } }
function legRest(S, E, W, pole) {
  const a = E.clone().sub(S), b = W.clone().sub(E), t = W.clone().sub(S), dir = t.clone().normalize(), n = new V3().crossVectors(dir, pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize());
  const front = pole.z < 0; return { L1: a.length(), L2: b.length(), pole, qa: basis(a.clone().normalize(), n).invert(), qb: basis(b.clone().normalize(), n).invert(), S0off: new V3(), footOff: new V3(0, .115, -.031), front };
}
const _m = new THREE.Matrix4(), _bx = new V3(), _by = new V3(), _bz = new V3();
function basis(d, n, out = new Q()) { _bx.copy(d); _bz.copy(n).addScaledVector(d, -n.dot(d)).normalize(); _by.crossVectors(_bz, _bx); _m.makeBasis(_bx, _by, _bz); return out.setFromRotationMatrix(_m); }
const s1 = new V3(), s2 = new V3(), s3 = new V3(), s4 = new V3(), s5 = new V3(), qi = new Q(), qx = new Q(), qy = new Q();
function solve(self, up, lo, L, PP, QQ, target) {
  qi.copy(QQ).invert(); const t = s1.copy(target).sub(PP).applyQuaternion(qi).sub(self.rest[up]); let d = t.length(); const mx = L.L1 + L.L2 - .003, mn = Math.abs(L.L1 - L.L2) + .02; const dir = s2.copy(t).divideScalar(d || 1); d = clamp(d, mn, mx);
  const c = (L.L1 * L.L1 + d * d - L.L2 * L.L2) / (2 * L.L1 * d), sA = Math.sqrt(Math.max(0, 1 - c * c)); const pp = s3.copy(L.pole).addScaledVector(dir, -L.pole.dot(dir)); if (pp.lengthSq() < 1e-4) pp.set(0, L.front ? -1 : 1, 0).addScaledVector(dir, -dir.y * (L.front ? -1 : 1)); pp.normalize(); const n = s4.crossVectors(dir, pp);
  const E = s5.copy(dir).multiplyScalar(c * L.L1).addScaledVector(pp, sA * L.L1); const e2 = s1.copy(dir).multiplyScalar(d).sub(E).normalize(); E.normalize();
  basis(E, n, qx).multiply(L.qa); basis(e2, n, qy).multiply(L.qb); self.B[up].quaternion.copy(qx); self.B[lo].quaternion.copy(qx).invert().multiply(qy);
}
