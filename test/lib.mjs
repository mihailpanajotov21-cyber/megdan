// Общи неща за симулациите без картина
import fs from 'fs';
import { STAGES, makePath, makeThings, STEP } from '../js/track.js';
import * as R from '../js/race.js';
import { drive, rubber } from '../js/ai.js';
import { CARS } from '../js/cars.js';

export const dims = JSON.parse(fs.readFileSync(new URL('./dims.json', import.meta.url), 'utf8'));
export const stage = c => {
  const P = makePath(c);
  return { cfg: c, P, h: P.w / 2, wall: P.w / 2 + (c.sh ?? 4.4), bank: i => Math.max(-.065, Math.min(.065, P.k[P.at(i)] * 5)), things: makeThings(P, c) };
};

// Груб модел на човек със стрелки: вижда със закъснение, натиска или пуска, сам дава газ и спирачка
export const PEOPLE = { сръчен: { dly: .16, noise: .6, margin: .80, thr: .32 }, обикновен: { dly: .22, noise: 1.0, margin: .66, thr: .36 }, несръчен: { dly: .28, noise: 1.6, margin: .52, thr: .40 }, плъзгач: { dly: .16, noise: .6, margin: .80, thr: .32, dr: 1 } };
export function human(m, S, p, cars = []) {
  const P = S.P, H = (m.hu ||= { hist: [], nx: 0, rnd: 0, act: { s: 0, b: 0, n: 0 } }), { clamp: cl, wrapA: wr, gapS } = R;
  H.hist.push({ x: m.x, z: m.z, i: m.i, vd: m.vd + (m.yaw || 0) * p.dly * .8, h: m.h, sp: m.sp, l: m.l });
  if (H.hist.length > 60) H.hist.shift();
  if (m.t >= H.nx) {
    H.nx = m.t + 1 / 15;
    const q = H.hist[Math.max(0, H.hist.length - 1 - Math.round(p.dly * 120))];
    H.rnd += (Math.random() * 2 - 1 - H.rnd) * .15;
    const Ld = 7 + q.sp * .55, j = P.at(q.i + Math.round(Ld / 4)), k = P.k[P.at(q.i + Math.round((10 + q.sp * .5) / 4))];
    let tl = cl(k * 120, -1, 1) * (S.h - 4) + H.rnd * p.noise, slow = 0;
    for (const r of cars) { // заобикаля кола отпред
      if (r === m) continue;
      const d = gapS(r, m);
      if (d > 0 && d < 9 + Math.max(0, m.sp - r.sp) * 1.4 && Math.abs(r.l - m.l) < 2.4) { const a = r.l + 3.1, b = r.l - 3.1; tl = Math.abs(a) > S.h - 1 ? b : Math.abs(b) > S.h - 1 ? a : Math.abs(a - m.l) < Math.abs(b - m.l) ? a : b; if (d < 7) slow = 1; }
    }
    const tx = P.x[j] + Math.cos(P.h[j]) * tl, tz = P.z[j] - Math.sin(P.h[j]) * tl, dir = q.sp > 4 ? q.vd : q.h, e = wr(Math.atan2(tx - q.x, tz - q.z) - dir);
    const need = (((2 * Math.sin(e)) / Ld) * q.sp) / Math.min(q.sp / 5.6 + .01, m.lat() / Math.max(q.sp, 8)), A = H.act;
    A.s = need > p.thr ? 1 : need < -p.thr ? -1 : 0;
    const vs = m.safe(70 + q.sp * 2.4, p.margin);
    A.b = q.sp > vs * 1.03 || slow ? 1 : 0;
    if (p.dr && Math.abs(k) > .012 && A.s && q.sp > 22 && q.sp < 48) A.b = m.dr ? 0 : 1;
    A.n = m.boost > .7 && Math.abs(k) < .002 ? 1 : m.burn && Math.abs(k) < .004 ? 1 : 0;
  }
  const A = H.act;
  m.inp.s = A.s;
  m.inp.d = 1; // завива със стрелки
  m.inp.b = A.b;
  m.inp.g = A.b && !(p.dr && Math.abs(P.k[P.at(m.i + 3)]) > .009) ? 0 : 1;
  m.inp.n = A.n;
}
export { CARS, STAGES, STEP, drive, rubber, R };
