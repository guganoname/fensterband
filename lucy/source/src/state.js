const KEY = 'lucy-spiel-1';
export const NEEDS = [['satt', 'napf', 'Satt'], ['wach', 'mond', 'Ausgeruht'], ['sauber', 'schwamm', 'Sauber'], ['spass', 'ball', 'Spaß'], ['naehe', 'hand', 'Nähe']];
const RATE = { satt: 7, wach: 5, sauber: 3, spass: 8, naehe: 7 }; // pro Stunde
export const FOOD = { futter: ['Trockenfutter', 0, 26], moehre: ['Möhre', 3, 14, 6], kaese: ['Käse', 6, 18, 12], leberwurst: ['Leberwurst', 9, 30, 16], knochen: ['Knochen', 12, 22, 24] };
export const WEAR = { schal: ['Lucys Schal', 0], halstuch: ['Halstuch', 25], fliege: ['Fliege', 40], muetze: ['Bommelmütze', 60], kranz: ['Blumenkranz', 80], hut: ['Partyhut', 110] };
export const D = { v: 1, needs: { satt: 62, wach: 78, sauber: 70, spass: 48, naehe: 40 }, treats: 15, inv: { moehre: 2, kaese: 1, leberwurst: 0, knochen: 1 }, found: {}, best: {}, wear: null, owned: { schal: 1 }, last: Date.now(), snd: 1, sleep: 0, tut: {}, pos: null, stats: { pets: 0, walks: 0 } };
export function load(o) { let s = o; if (!s) try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { } if (s && s.v === 1) { for (const k in s) { if (s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]) && D[k]) Object.assign(D[k], s[k]); else D[k] = s[k]; } } const h = Math.max(0, Math.min(72, (Date.now() - D.last) / 36e5)); D.away = h; decay(h * .8); if (D.sleep) D.needs.wach = Math.min(100, D.needs.wach + h * 22); D.last = Date.now(); }
export function decay(h) { for (const k in RATE) D.needs[k] = Math.max(8, D.needs[k] - RATE[k] * h * (k === 'wach' && D.sleep ? 0 : 1)); }
export function save() { D.last = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { } }
export function need(k, v) { D.needs[k] = Math.max(0, Math.min(100, D.needs[k] + v)); }
export const mood = () => { const n = D.needs; return (n.satt + n.wach + n.sauber + n.spass + n.naehe) / 500; };
