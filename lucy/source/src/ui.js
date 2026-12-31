// 2D-Maler: Bleistift = noch offen, Farbe = geschafft. Keine Standard-Widgets.
import { ICONS, COL } from './icons.js';
import { rnd } from './paint.js';
const mix = (h, k, t) => { const p = x => [parseInt(x.slice(1, 3), 16), parseInt(x.slice(3, 5), 16), parseInt(x.slice(5, 7), 16)]; const a = p(h), b = p(k); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`; };
export const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
function cv(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

function trace(g, sh, jit) { // legt Pfad an, gibt [Farbe, Linienbreite|0] zurück
  const j = () => jit ? (jit() - .5) * 1.8 : 0; const k = sh[0]; g.beginPath();
  if (k === 'c') { g.ellipse(sh[1] + j(), sh[2] + j(), sh[3], sh[3] * .97, 0, 0, 7); return [sh[4], 0]; }
  if (k === 'e') { g.ellipse(sh[1] + j(), sh[2] + j(), sh[3], sh[4], sh[5], 0, 7); return [sh[6], 0]; }
  const p = sh[1].split(' ').map(s => s.split(',').map(Number)).map(q => [q[0] + j(), q[1] + j()]);
  if (k === 'z') { p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); return [sh[2], 0]; }
  if (k === 's') { const n = p.length; for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n]; if (!i) g.moveTo(b[0], b[1]); g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); } g.closePath(); return [sh[2], 0]; }
  if (k === 'l') { const n = p.length; g.moveTo(p[0][0], p[0][1]); if (n === 2) g.lineTo(p[1][0], p[1][1]); else for (let i = 0; i < n - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n - 1, i + 2)]; g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); } return [sh[3], sh[2]]; }
}
// kleine Verwacklung der Kanten, damit nichts nach Vektor aussieht
function wobble(c, amp, sc, seed) {
  const w = c.width, h = c.height, g = c.getContext('2d'); let a, o; try { a = g.getImageData(0, 0, w, h); } catch (e) { return; } o = g.createImageData(w, h); const A = a.data, O = o.data;
  const s = seed % 97; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / sc, v = y / sc; const dx = (Math.sin(u * 1.7 + v * 2.3 + s) + Math.sin(u * 4.1 - v * 3.3 + s * 2) * .6 + Math.sin(v * 9.7 + u * 5 + s) * .35) * amp, dy = (Math.sin(u * 2.1 - v * 1.9 + s * 3) + Math.sin(u * 3.7 + v * 4.3 + s) * .6 + Math.sin(u * 10.3 - v * 3 + s) * .35) * amp;
    const X = Math.max(0, Math.min(w - 1, (x + dx) | 0)), Y = Math.max(0, Math.min(h - 1, (y + dy) | 0)), i = (y * w + x) * 4, k = (Y * w + X) * 4; O[i] = A[k]; O[i + 1] = A[k + 1]; O[i + 2] = A[k + 2]; O[i + 3] = A[k + 3];
  } g.putImageData(o, 0, 0);
}
export function drawPencil(g, name, S, seed = 1, dark) {
  const r = rnd(seed); g.save(); g.scale(S / 100, S / 100); g.lineCap = g.lineJoin = 'round';
  for (const sh of ICONS[name]) for (let k = 0; k < 2; k++) {
    g.save(); g.translate(50, 50); g.rotate((r() - .5) * .03); g.translate(-50 + (r() - .5) * 1.4, -50 + (r() - .5) * 1.4); const [, lw] = trace(g, sh, r);
    if (lw) { g.strokeStyle = dark || 'rgba(58,52,66,.62)'; g.lineWidth = Math.max(2, lw * .55); g.stroke(); } else { g.strokeStyle = dark || (k ? 'rgba(58,52,66,.42)' : 'rgba(58,52,66,.78)'); g.lineWidth = k ? 1.1 : 1.7; g.stroke(); }
    if (!lw && k) { g.clip(); g.strokeStyle = 'rgba(58,52,66,.20)'; g.lineWidth = 1; for (let i = -20; i < 130; i += 6.5) { g.beginPath(); g.moveTo(i + r() * 3, 100); g.lineTo(i + 34 + r() * 3, 0); g.stroke(); } }
    g.restore();
  } g.restore();
}
export function drawGouache(g, name, S, seed = 1) {
  const c = cv(S, S), q = c.getContext('2d'), r = rnd(seed * 3 + 1); q.scale(S / 100, S / 100); q.lineCap = q.lineJoin = 'round';
  for (const sh of ICONS[name]) {
    q.save(); const [ck, lw] = trace(q, sh, null), col = COL[ck];
    if (lw) { q.strokeStyle = col; q.lineWidth = lw; q.stroke(); q.strokeStyle = mix(col, '#ffffff', .28); q.lineWidth = lw * .28; q.globalAlpha = .7; q.translate(-lw * .16, -lw * .18); q.stroke(); q.restore(); continue; }
    q.fillStyle = col; q.fill(); q.clip(); const a = -.5 + (r() - .5) * .5; q.translate(50, 50); q.rotate(a);
    for (let i = 0; i < 26; i++) { const y = -70 + i * 5.6 + r() * 4, lt = i < 11 ? .24 : -.24, t = Math.abs(lt) * r(); q.globalAlpha = .55; q.strokeStyle = mix(col, lt > 0 ? '#fff6e0' : '#2a2140', t); q.lineWidth = 2 + r() * 6; const x = -60 + r() * 50; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + 30, y + (r() - .5) * 6, x + 40 + r() * 60, y + (r() - .5) * 4); q.stroke(); }
    q.restore();
  }
  wobble(c, S / 100 * .62, S / 15, seed); g.drawImage(c, 0, 0);
}
const cache = {};
export function icon(name, S = 128, mode = 'paint') { // Canvas, zwischengespeichert
  const k = name + S + mode; if (cache[k]) return cache[k]; const c = cv(S, S), g = c.getContext('2d'), sd = hash(name);
  if (mode === 'paint') { drawPencil(g, name, S, sd, 'rgba(58,52,66,.30)'); drawGouache(g, name, S, sd); } else if (mode === 'pencil') drawPencil(g, name, S, sd); else if (mode === 'paper') { g.save(); g.scale(S / 100, S / 100); g.lineCap = g.lineJoin = 'round'; for (const sh of ICONS[name]) { const [, lw] = trace(g, sh, null); g.strokeStyle = g.fillStyle = '#f3ead6'; g.lineWidth = lw ? lw + 5 : 5; g.stroke(); if (!lw) g.fill(); } g.restore(); drawPencil(g, name, S, sd); }
  return cache[k] = c;
}
export function iconEl(name, px, mode = 'paint', cls = '') { const S = Math.round(px * Math.min(2.5, window.devicePixelRatio || 1)); const src = icon(name, S, mode), c = cv(S, S); c.getContext('2d').drawImage(src, 0, 0); c.style.width = c.style.height = px + 'px'; c.className = 'ico ' + cls; return c; }
// Bedürfnis-Bild: Farbe läuft von unten voll, der Rest bleibt Skizze
export function fillIcon(c, name, px, f) {
  const S = Math.round(px * Math.min(2.5, window.devicePixelRatio || 1)); if (c.width !== S) { c.width = c.height = S; c.style.width = c.style.height = px + 'px'; } const g = c.getContext('2d'); g.clearRect(0, 0, S, S); g.drawImage(icon(name, S, 'pencil'), 0, 0);
  const p = icon(name, S, 'paint'), top = S * (1 - (.06 + f * .88)); g.save(); g.beginPath(); g.moveTo(0, S); g.lineTo(0, top); const r = rnd(hash(name)); const n = 9; for (let i = 0; i <= n; i++) g.lineTo(S * i / n, top + (r() - .5) * S * .13 * (f > .97 ? 0 : 1)); g.lineTo(S, S); g.closePath(); g.clip(); g.drawImage(p, 0, 0); g.restore();
}
// Pinselstrich als Fläche für Knöpfe/Balken
export function swatch(w, h, col, seed = 1, o = {}) {
  const d = Math.min(2, window.devicePixelRatio || 1), c = cv(w * d, h * d), g = c.getContext('2d'), r = rnd(seed); g.scale(d, d); g.lineCap = 'round'; const n = Math.round(h / 1.7), rag = o.rag === undefined ? Math.min(w * .07, 16) : o.rag;
  const bow = (r() - .5) * h * .10; const L0 = [], L1 = []; let a = r(), b = r(); for (let i = 0; i < n; i++) { a += (r() - .5) * .55; b += (r() - .5) * .55; a = Math.max(0, Math.min(1, a)); b = Math.max(0, Math.min(1, b)); L0.push(a); L1.push(b); }
  for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const t = i / (n - 1), e = Math.sin(t * Math.PI), y = 2 + t * (h - 4); const x0 = 3 + L0[i] * rag + (1 - Math.pow(e, .35)) * h * .28, x1 = w - 3 - L1[i] * rag * 1.4 - (1 - Math.pow(e, .35)) * h * .28; const dk = r(); g.strokeStyle = mix(col, dk < .5 ? '#1d1730' : '#fff3d6', k ? r() * .17 : r() * .06); g.globalAlpha = k ? .5 : 1; g.lineWidth = k ? 1 + r() * 1.6 : 2.9; g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo(w / 2, y + bow * (1 + t), x1, y + (r() - .5)); g.stroke(); }
  return c;
}
// Birkensperrholz mit Maserung und sichtbaren Schichten an der Kante
let plyTex; export function ply() {
  if (plyTex) return plyTex; const S = 512, c = cv(S, S), g = c.getContext('2d'), r = rnd(21); g.fillStyle = '#e6d2a9'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) { const y = r() * S, a = 2 + r() * 9, f = .004 + r() * .008, p = r() * 9; g.strokeStyle = r() < .55 ? 'rgba(190,146,86,.20)' : 'rgba(255,246,220,.26)'; g.lineWidth = .8 + r() * 5; for (const oy of [-S, 0, S]) { g.beginPath(); for (let x = 0; x <= S; x += 16) { const yy = y + oy + Math.sin(x / S * 6.283 + p) * a + Math.sin(x / S * 12.566 + p * 2) * a * .4; x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); } }
  for (let i = 0; i < 2; i++) { const x = 90 + r() * 330, y = 90 + r() * 330; for (let k = 5; k > 0; k--) { g.strokeStyle = `rgba(150,100,50,${.10 + (5 - k) * .045})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, k * 7, k * 2.6, .05, 0, 7); g.stroke(); } }
  for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(140,96,50,.13)'; g.fillRect(r() * S, r() * S, 3 + r() * 9, .8); } return plyTex = c;
}
export const url = c => `url(${c.toDataURL()})`;
export function edge() { const c = cv(256, 14), g = c.getContext('2d'), r = rnd(4); [['#c99a5c', 0, 3], ['#ecdcb8', 3, 4], ['#a9763f', 7, 2.4], ['#ecdcb8', 9.4, 3], ['#8d6136', 12.4, 1.6]].forEach(([a, y, h]) => { g.fillStyle = a; g.fillRect(0, y, 256, h); }); for (let i = 0; i < 120; i++) { g.fillStyle = r() < .5 ? 'rgba(90,56,24,.18)' : 'rgba(255,248,226,.25)'; g.fillRect(r() * 256, r() * 14, 2 + r() * 12, 1); } return c; }
export function plaid(w = 128) { // Lucys Schal
  const c = cv(w, w), g = c.getContext('2d'), r = rnd(8); g.fillStyle = '#27407f'; g.fillRect(0, 0, w, w); const u = w / 16; for (const [a, b, col] of [[0, 3, '#1c1d33'], [6, 2.4, '#7b45c7'], [11, 1.1, '#8f5bd8']]) { g.globalAlpha = .62; g.fillStyle = col; g.fillRect(a * u, 0, b * u, w); g.fillRect(0, a * u, w, b * u); } g.globalAlpha = .22; for (let i = 0; i < w * 14; i++) { g.fillStyle = r() < .5 ? '#fff' : '#000'; const x = r() * w, y = r() * w; g.fillRect(x, y, r() < .5 ? 2.4 : 1, 1); } g.globalAlpha = 1; return c;
}
// DOM-Helfer
export function el(tag, cls, parent, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; if (parent) parent.appendChild(e); return e; }
export function button(parent, label, col, fn, o = {}) { // Pinselstrich-Knopf
  const b = el('button', 'swatch ' + (o.cls || ''), parent); const t = el('span', '', b, label); const w = o.w || Math.max(120, label.length * (o.fs || 21) * .62 + 56), h = o.h || 56; b.style.width = w + 'px'; b.style.height = h + 'px'; b.style.fontSize = (o.fs || 21) + 'px'; b.style.backgroundImage = url(swatch(w, h, col, hash(label) % 99 + 1)); if (o.dark) b.classList.add('dk'); tap(b, fn); b.label = t; return b;
}
export function tap(b, fn) { let on = 0; b.addEventListener('click', e => { e.stopPropagation(); if (on > performance.now()) return; on = performance.now() + 180; window.__snd && window.__snd('tap'); fn(e); }); }
