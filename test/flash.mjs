// Присветване в „Между колите“: кара направо с пълна газ, без и с присветване отблизо. node test/flash.mjs [коли...]
import * as THREE from 'three';
import { makePath, STAGES, STEP } from '../js/track.js';
import { Racer, clamp } from '../js/race.js';
import { drive } from '../js/ai.js';
import { Traffic } from '../js/traffic.js';
import { AUTOS } from '../js/autos.js';
import { carOf } from '../js/cars.js';
const cfg = STAGES.find(s => s.id === (process.env.ST || 'magistralata')), P = makePath(cfg), dt = 1 / 120;
const S = { cfg, P, h: P.w / 2, wall: P.w / 2 + cfg.sh, bank: () => 0, things: [], scene: { add() {} }, at: (i, l, u = 0) => new THREE.Vector3(P.x[i] + l, u, P.z[i]) };
function run(id, flash, l0) {
  const m = new Racer(carOf(id), { L: 4.5, wb: 2.6 }, S, 0); m.put(200, l0, 27);
  const T = new Traffic(S, false); let t = 0, n = 0, crash = 0, hits = 0, over = 0, shown = 0, gap = 0, cur = null; const seen = new Set();
  while (t < 90 && !crash) {
    if (n++ % 4 === 0) { drive(m, [m], 2, dt * 4); m.inp.s = clamp(((l0 - m.l) * 1.1 - (m.vx * Math.cos(m.rh) - m.vz * Math.sin(m.rh))) * .3, -1, 1); m.inp.g = 1; m.inp.b = 0; m.inp.n = 0; }
    const a = T.aim(m);
    if (flash && a && a !== cur) { cur = a; shown++; gap += a.d - AUTOS[a.t].L / 2 - 2.25; T.flash(m); }
    m.step(dt, { go: true, hands: true, rubber: 0 }); t += dt;
    if (m.s > P.loop + 260) { m.z -= P.loop; m.i -= P.loop / STEP; m.locate(); }
    for (const e of T.step(dt, m)) { if (e.k === 'crash') crash = t; if (e.k === 'hit') hits++; }
    if (n % 12 === 0) for (const a of T.list) for (const b of T.list) if (a !== b && a.d < b.d && b.d - a.d < 3.4 && Math.abs(a.l - b.l) < 1.5 && !seen.has(a)) { seen.add(a); over++; } // две чужди коли една в друга
  }
  return { t, km: T.dist / 1000, near: T.near, hits, over, avg: T.dist / t * 3.6, crash: crash ? 1 : 0, shown, gap };
}
for (const id of process.argv.length > 2 ? process.argv.slice(2) : ['vihren', 'musala']) for (const flash of [0, 1]) for (const l0 of [6, 2, -2, 4]) {
  const R = Array.from({ length: 24 }, () => run(id, flash, l0)), a = k => R.reduce((s, r) => s + r[k], 0) / R.length;
  console.log(id.padEnd(7), flash ? 'с фарове' : 'без     ', l0 === 4 ? 'между две ленти' : 'лента на ' + l0, ' | кара', a('t').toFixed(0).padStart(3), 'сек,', a('km').toFixed(1), 'км', 'ср.', a('avg').toFixed(0), 'км/ч, остъргвания', a('hits').toFixed(1), 'на косъм', a('near').toFixed(1), 'застъпени коли', a('over').toFixed(2), flash ? `| един удар на ${(a('shown') / Math.max(.01, a('crash'))).toFixed(0)} присветвания, от ${(a('gap') / a('shown')).toFixed(0)} м` : '');
}
