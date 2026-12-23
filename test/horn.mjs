// Клаксон в „Между колите“: кара направо с пълна газ, без и със клаксон. node test/horn.mjs
import * as THREE from 'three';
import { makePath, STAGES } from '../js/track.js';
import { Racer, clamp } from '../js/race.js';
import { drive } from '../js/ai.js';
import { Traffic } from '../js/traffic.js';
import { carOf } from '../js/cars.js';
const cfg = STAGES.find(s => s.id === 'magistralata'), P = makePath(cfg), dt = 1 / 120;
const S = { cfg, P, h: P.w / 2, wall: P.w / 2 + 1.7, bank: i => clamp(P.k[i] * 5, -.065, .065), things: [], scene: { add() {} }, at: (i, l, u = 0) => new THREE.Vector3(P.x[i] + Math.cos(P.h[i]) * l, P.y[i] + u, P.z[i] - Math.sin(P.h[i]) * l) };
function run(id, horn, l0) {
  const m = new Racer(carOf(id), { L: 4.5, wb: 2.6 }, S, 0); m.put(200, l0, 27);
  const T = new Traffic(S); let t = 0, n = 0, h = 0, crash = 0, hits = 0, heard = 0, moved = 0, over = 0; const seen = new Set();
  while (t < 90 && !crash) {
    if (n++ % 4 === 0) { drive(m, [m], 2, dt * 4); m.inp.s = clamp(((l0 - m.l) * 1.1 - (m.vx * Math.cos(m.rh) - m.vz * Math.sin(m.rh))) * .3 + m.k * m.sp * .12, -1, 1); m.inp.g = 1; m.inp.b = 0; m.inp.n = 0; }
    if (horn && (h -= dt) < 0) { h = .2; T.honk(m); }
    m.step(dt, { go: true, hands: true, rubber: 0 }); t += dt;
    for (const e of T.step(dt, m)) { if (e.k === 'crash') crash = t; if (e.k === 'hit') hits++; }
    if (n % 12 === 0) for (const a of T.list) for (const b of T.list) if (a !== b && a.d < b.d && b.d - a.d < 3.4 && Math.abs(a.l - b.l) < 1.5 && !seen.has(a)) { seen.add(a); over++; } // две чужди коли една в друга
  }
  return { t, km: T.dist / 1000, near: T.near, hits, over, avg: T.dist / t * 3.6, crash: crash ? 1 : 0 };
}
for (const id of ['vihren', 'smyana']) for (const horn of [0, 1]) for (const l0 of [6, 2, -2, 4]) {
  const R = Array.from({ length: 24 }, () => run(id, horn, l0)), a = k => R.reduce((s, r) => s + r[k], 0) / R.length;
  console.log(id.padEnd(7), horn ? 'с клаксон ' : 'без       ', l0 === 4 ? 'между две ленти' : 'лента на ' + l0, ' | кара', a('t').toFixed(0).padStart(3), 'сек,', a('km').toFixed(1), 'км, ударени', Math.round(a('crash') * 100) + '%', 'остъргвания', a('hits').toFixed(1), 'на косъм', a('near').toFixed(1), 'ср.', a('avg').toFixed(0), 'км/ч, застъпени коли', a('over').toFixed(2));
}
