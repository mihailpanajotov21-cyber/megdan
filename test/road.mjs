// Симулация на „Между колите“: шофьор с различна дързост, колко точки и време изкарва
import * as THREE from 'three';
import { makePath, STAGES, STEP } from '../js/track.js';
import { Racer, clamp } from '../js/race.js';
import { drive } from '../js/ai.js';
import { Traffic } from '../js/traffic.js';
import { CARS } from '../js/cars.js';
const cfg = STAGES.find(s => s.id === (process.env.ST || 'magistralata')), P = makePath(cfg);
const S = { cfg, P, h: P.w / 2, wall: P.w / 2 + cfg.sh, bank: i => clamp(P.k[i] * 5, -.065, .065), things: [], scene: { add() {} }, at: (i, l, u = 0) => new THREE.Vector3(P.x[i] + Math.cos(P.h[i]) * l, P.y[i] + u, P.z[i] - Math.sin(P.h[i]) * l) };
const run = (nerve, react) => {
  const m = new Racer(CARS[0], { L: 4.5, wb: 2.6 }, S, 0); m.put(200, -2, 27); m.boost = .3;
  const T = new Traffic(S, false), dt = 1 / 120; let n = 0, tl = -2, look = 0, crash = null, hits = 0, t = 0;
  while (t < 400 && !crash) {
    if (n++ % 4 === 0) {
      drive(m, [m], 2, dt * 4);
      // избира просвет: място между колите напред
      if ((look -= dt * 4) < 0) {
        look = react; let best = -1e9;
        for (let l = -7; l <= 7; l += .5) {
          let q = -Math.abs(l - m.l) * .55;
          for (const c of T.list) { if (c.d < -6 || c.d > (c.dir < 0 ? 340 : 130)) continue; const tt = Math.max(0, c.d) / Math.max(4, m.sp - c.v * c.dir), dl = Math.abs(c.l - l), need = 1.95 + (1 - nerve) * 1.1; if (tt < 2.6 && dl < need) q -= (need - dl) * 22 / (.35 + tt); else if (tt < 2 && dl < need + 1) q += nerve * 1.2; }
          if (q > best) { best = q; tl = l; }
        }
      }
      const e = tl - m.l, a = clamp(e * .5, -1, 1) * 9; m.inp.s = clamp((a - (m.vx * Math.cos(m.rh) - m.vz * Math.sin(m.rh))) * .35 + m.k * m.sp * .12, -1, 1);
      let b = 0; for (const c of T.list) if (c.d > 0 && Math.abs(c.l - m.l) < 2.0) { const cl = m.sp - c.v * c.dir; if (cl > 0 && c.d - 5 < cl * cl / 26 + cl * .15) b = 1; }
      m.inp.b = b; m.inp.g = b ? 0 : 1; m.inp.n = !b && m.boost > .5 ? 1 : 0;
    }
    m.step(dt, { go: true, hands: true, rubber: 0 }); t += dt; if (m.s > P.loop + 260) { m.z -= P.loop; m.i -= P.loop / STEP; m.locate(); }
    for (const e of T.step(dt, m)) { if (e.k === 'crash') crash = e; if (e.k === 'hit') hits++; }
  }
  return { t, anti: T.anti / 1000, km: T.dist / 1000, score: T.score, near: T.near, best: T.best, hits, avg: T.dist / t * 3.6, on: T.list.length };
};
for (const [nm, nv, rc] of [['плах', .1, .45], ['среден', .5, .3], ['дързък', .95, .18]]) {
  const R = Array.from({ length: 12 }, () => run(nv, rc)), a = k => R.reduce((s, r) => s + r[k], 0) / R.length;
  console.log(nm.padEnd(8), 'сек', a('t').toFixed(0), 'км', a('km').toFixed(1), 'насрещно', a('anti').toFixed(1), 'точки', a('score').toFixed(0), 'монети', ((a('score') / 45) * (cfg.two ? 2 : 1)).toFixed(0), 'разминавания', a('near').toFixed(0), 'най-дълга', a('best').toFixed(1), 'остъргвания', a('hits').toFixed(1), 'ср.км/ч', a('avg').toFixed(0), 'коли', a('on').toFixed(0), ' мин/макс сек', Math.min(...R.map(r => r.t)).toFixed(0), Math.max(...R.map(r => r.t)).toFixed(0));
}
