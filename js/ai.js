// Компютърните съперници: линия, спиране, изпреварване в група
import { STEP } from './track.js';
import { clamp, wrapA, gapS } from './race.js';

//               неделен  таксиджия  рали пилот
const CORNER = [0.3, 0.44, 0.62]; // каква част от сцеплението смеят да ползват
const TOP = [-0.14, -0.09, -0.04]; // колко под максималната скорост карат
const EASE = [1, 0.9, 0.65]; // колко чакат, ако са избягали напред
const WOBBLE = [1.3, 0.6, 0.2];
const BOOST = [0.97, 0.72, 0.5];

// Колко пред играча е съперникът: минус е назад. Избягалият кара по-спокойно, изостаналият настъпва.
const lead = (m, me, lvl) => (me ? clamp((m.S - me.S - 16) / 180, -0.4, 1) * EASE[lvl] : 0);
// Добавка към максималната скорост, подава се на Racer.step
export const rubber = (m, me, lvl) => TOP[lvl] - lead(m, me, lvl) * 0.15;

export function drive(m, cars, lvl, dt, me) {
  const P = m.st.P,
    h = m.st.h,
    I = m.inp;
  const A = (m.ai ||= { w: Math.random() * 9, off: m.l, lane: (Math.random() - 0.5) * 2.6, pace: m.pace || 1 - Math.random() * 0.05 }); // в купа всеки съперник е еднакво бърз на всички трасета
  A.w += dt;
  const at = q => P.k[P.at(m.i + Math.round(q / STEP))];
  const ka = (at(16 + m.sp * 0.3) + at(28 + m.sp * 0.4) + at(40 + m.sp * 0.45)) / 3,
    kf = at(66 + m.sp * 1.2);

  // състезателна линия: вътре в завоя, отвън преди него
  let L = clamp(ka * 190, -1, 1) * (h - 2.6);
  if (Math.abs(ka) < 0.0025) L = clamp(-kf * 180, -1, 1) * (h - 2.6);
  L += A.lane * (1 - clamp(Math.abs(ka) * 60, 0, 0.8)) + Math.sin(A.w * 0.55) * WOBBLE[lvl];

  // кола отпред: минава от по-свободната страна
  let block = null,
    bd = 1e9;
  for (const r of cars) {
    if (r === m) continue;
    const ds = gapS(r, m);
    if (ds > 0 && ds < 9 + Math.max(0, m.sp - r.sp) * 1.5 && Math.abs(r.l - m.l) < 2.5 && ds < bd) {
      block = r;
      bd = ds;
    }
  }
  let follow = 200;
  if (block) {
    const room = side => {
      const t = block.l + side * 2.9;
      if (Math.abs(t) > h - 1.1) return -9;
      let q = h - Math.abs(t);
      for (const r of cars) if (r !== m && r !== block && Math.abs(gapS(r, m)) < 9 && Math.abs(r.l - t) < 2.2) q -= 8;
      return q - Math.abs(t - m.l) * 0.5;
    };
    const a = room(1),
      b = room(-1);
    if (Math.max(a, b) > -4) L = block.l + (a > b ? 2.9 : -2.9);
    else if (bd < 9) follow = block.sp + (bd - 6.5) * 1.2;
    if (bd < 6.5 && Math.abs(block.l - m.l) < 1.5) follow = Math.min(follow, block.sp + 0.5);
  }
  // кола отстрани: не се бута в нея
  for (const r of cars) {
    if (r === m || Math.abs(gapS(r, m)) > 5.4) continue;
    const side = m.l >= r.l ? 1 : -1,
      need = r.l + side * 2.35;
    if ((L - need) * side < 0) L = need;
  }
  // предмети по пътя
  if (m.st.things)
    for (const t of m.st.things) {
      let d = t.s - m.s;
      if (P.closed && d < -P.len / 2) d += P.len;
      if (d < 3 || d > 24 + m.sp) continue;
      if (t.k === 'v') {
        if (!t.got && lvl > 0 && m.boost < 0.75 && Math.abs(t.l - L) < 3.5 && !block) {
          L = t.l;
          break;
        }
      } else if ((t.k === 'd' || (t.k === 'l' && lvl > 0)) && Math.abs(t.l - L) < t.r + 1.5) {
        const q = t.r + 1.75,
          a = t.l + q,
          b = t.l - q;
        L = a > h - 1.2 ? b : b < 1.2 - h ? a : Math.abs(a - m.l) < Math.abs(b - m.l) ? a : b;
        break;
      }
    }
  L = clamp(L, 1.2 - h, h - 1.2);
  A.off += clamp(L - A.off, -7 * dt, 7 * dt);

  // към точка напред по линията
  const Ld = 6 + m.sp * 0.34,
    j = P.at(m.i + Math.max(1, Math.round(Ld / STEP)));
  const tx = P.x[j] + Math.cos(P.h[j]) * A.off,
    tz = P.z[j] - Math.sin(P.h[j]) * A.off;
  const e = wrapA(Math.atan2(tx - m.x, tz - m.z) - m.vd),
    need = ((2 * Math.sin(e)) / Ld) * m.sp,
    lim = m.lat() / Math.max(m.sp, 8);
  I.s = m.sp < 4 ? clamp(e * 2, -1, 1) : clamp(need / Math.min(m.sp / 5.6 + 0.01, lim * 1.04), -1, 1);

  const vs = Math.min(m.safe(60 + m.sp * 2.4, CORNER[lvl] * A.pace * (1 - lead(m, me, lvl) * 0.34)), follow);
  I.b = m.sp > vs * 1.02 ? clamp((m.sp - vs) / 6, 0.2, 1) : 0;
  I.g = I.b ? 0 : m.sp > vs ? 0.3 : 1;
  const straight = Math.abs(at(24)) < 0.003 && Math.abs(at(80)) < 0.004;
  I.n = straight && !I.b && follow > 100 && lead(m, me, lvl) < 0.3 && (m.burn ? m.boost > 0.05 : m.boost > BOOST[lvl]) ? 1 : 0;
  if (lvl === 0 && Math.sin(A.w * 0.31) > 0.93) I.g = 0.2;
}
