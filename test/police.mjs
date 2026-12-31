// Полицейско преследване без картина: шофьори с различна дързост, колко издържат и как свършва
import * as THREE from 'three';
import { makePath, STAGES, STEP } from '../js/track.js';
import { Racer, clamp } from '../js/race.js';
import { Traffic } from '../js/traffic.js';
import { Police } from '../js/police.js';
import { CARS, carOf } from '../js/cars.js';
const cfg = STAGES.find(s => s.cop), P = makePath(cfg), ID = process.env.CAR || CARS[0].id;
const S = { cfg, P, h: P.w / 2, wall: P.w / 2 + cfg.sh, bank: () => 0, things: [], scene: { add() {} }, at: (i, l, u = 0) => new THREE.Vector3(P.x[i] + Math.cos(P.h[i]) * l, P.y[i] + u, P.z[i] - Math.sin(P.h[i]) * l) };
export const run = (nerve, react, max = 400) => {
  const m = new Racer(carOf(ID), { L: 4.5, wb: 2.6 }, S, 0);
  m.put(222, -2, 27);
  m.boost = 0.3;
  const T = new Traffic(S, false), Q = new Police(S, null, m.c.v), dt = 1 / 120, ev = {};
  let back = 0, slams = 0, stop = 0, n = 0, tl = -2, look = 0, end = '', t = 0, slow = 0, near = 0, sum = 0, say = null;
  while (t < max && !end) {
    if (n++ % 4 === 0) {
      if ((look -= dt * 4) < 0) {
        look = react;
        let best = -1e9;
        for (let l = -6.6; l <= 6.6; l += 0.5) {
          let q = -Math.abs(l - m.l) * 0.55;
          for (const c of T.list) {
            if (c.bye || c.d < -6 || c.d > 140) continue;
            const tt = Math.max(0, c.d - 4) / Math.max(4, m.sp - c.v * c.dir), dl = Math.abs(c.l - l), need = 1.95 + (1 - nerve) * 1.1;
            if (tt < 2.6 && dl < need) q -= (2.6 - tt) * 9 * (need - dl + 0.4);
          }
          for (const c of Q.list) if (Math.abs(c.l - l) < 2.3) q -= Math.abs(c.d) < 5 ? 4 : c.d > 0 && c.d < 45 ? 7 * nerve + 5 : 0;
          if (Q.block && Q.block.told && Q.block.d > 0) for (const c of Q.block.cars) if (Math.abs(c.l - l) < 3.4) q -= 30 * clamp(1.5 - Q.block.d / 420, 0.3, 1);
          for (const s of Q.spikes) if (s.d > 0 && s.d < 140 && Math.abs(s.l - l) < 3.6) q -= 20 * nerve + 8;
          if (q > best) { best = q; tl = l; }
        }
      }
      const e = tl - m.l, a = clamp(e * 0.5, -1, 1) * 9;
      m.inp.s = clamp((a - (m.vx * Math.cos(m.rh) - m.vz * Math.sin(m.rh))) * 0.35, -1, 1);
      let b = 0;
      for (const c of T.list) if (!c.bye && c.d > 0 && Math.abs(c.l - m.l) < 2) { const cl = m.sp - c.v * c.dir; if (cl > 0 && c.d - 5 < (cl * cl) / 26 + cl * 0.15) b = 1; }
      m.inp.b = b;
      m.inp.g = b ? 0 : 1;
      m.inp.n = !b && m.boost > 0.5 ? 1 : 0;
      // опрян е отпред: дава назад и излиза встрани
      if (back > 0) back -= dt * 4;
      else if (Q.held && Math.abs(m.sp) < 2 && (stop += dt * 4) > react * 1.6) { back = 1.1; stop = 0; }
      if (back > 0) { m.inp.b = 1; m.inp.g = m.inp.n = 0; }
      m.inp.d = 1;
    }
    m.step(dt, { go: true, hands: true, rubber: 0 });
    t += dt;
    if (m.s > P.loop + 260) { m.z -= P.loop; m.i -= P.loop / STEP; m.locate(); }
    for (const e of T.step(dt, m)) { if (e.k === 'crash') end = 'удар'; if (e.k === 'slam') slams++; }
    const EV = Q.step(dt, m, T);
    globalThis.__hook?.(Q, T, m, dt);
    for (const e of EV) {
      ev[e.k] = (ev[e.k] || 0) + 1;
      if (e.k === 'slam') slams++;
      if (e.k === 'bust') end = 'арест';
      if (e.pts) { T.score += e.pts; T.extra += e.pts; m.boost = Math.min(1, m.boost + 0.3); }
    }
    if (Q.near < 14) near += dt;
    sum += m.sp * dt;
    for (const c of Q.list) if (![c.d, c.l, c.v, c.lv].every(Number.isFinite)) throw new Error('NaN ' + JSON.stringify(c));
    void slow; void say;
  }
  return { slams, t, end: end || 'край', ev, near: near / t, avg: (sum / t) * 3.6, coins: T.coins().all, score: T.score, star: Q.star + 1 };
};
if (process.argv[1].endsWith('police.mjs'))
  for (const [nm, nv, rc] of [['плах', 0.1, 0.45], ['среден', 0.5, 0.3], ['дързък', 0.95, 0.18]]) {
    const N = +process.argv[2] || 16, R = Array.from({ length: N }, () => run(nv, rc)), a = f => R.reduce((s, r) => s + f(r), 0) / N, ends = {}, k = q => a(r => r.ev[q] || 0).toFixed(1);
    for (const r of R) ends[r.end] = (ends[r.end] || 0) + 1;
    console.log(nm.padEnd(7), 'сек', a(r => r.t).toFixed(0), R.map(r => Math.round(r.t)).sort((x, y) => x - y).join(' '), '|', JSON.stringify(ends), '| до теб', (a(r => r.near) * 100).toFixed(0) + '%', 'ср. км/ч', a(r => r.avg).toFixed(0), '| удари', k('bump'), 'блъснати', k('smash'), 'блокади', k('pass'), 'избягал', k('lost'), 'силни удари', a(r => r.slams).toFixed(1), 'шипове', k('spikes'), 'спукани', k('flat'), '| монети/мин', ((a(r => r.coins) / a(r => r.t)) * 60).toFixed(0));
  }
