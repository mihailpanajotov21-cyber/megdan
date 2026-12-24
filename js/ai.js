// Компютърните съперници: линия, спиране, изпреварване, пазене на мястото
import { STEP } from './track.js';
import { clamp, wrapA, gapS } from './race.js';

// corner: каква част от сцеплението смеят да ползват; top: колко под максималната скорост карат; hold: по-добри гуми от обявените;
// wait: колко изчакват, ако са избягали; push: колко настъпват, ако са изостанали; wob: колко криволичат;
// boost: при колко пълен вихър го пускат; gain: колко бързо го пълнят в завоите; guard: колко бързо се местят, за да те спрат, м/с
export const LEVELS = [
  { corner: 0.55, top: -0.07, hold: 1, wait: 0.7, push: 0.5, wob: 1.1, boost: 0.8, gain: 0.02, guard: 0 }, // неделен шофьор
  { corner: 0.82, top: -0.02, hold: 1, wait: 0.3, push: 0.7, wob: 0.5, boost: 0.5, gain: 0.08, guard: 1.6 }, // таксиджия
  { corner: 0.97, top: 0.01, hold: 1.28, wait: 0, push: 0.9, wob: 0.2, boost: 0.25, gain: 0.2, guard: 3 }, // рали пилот
  { corner: 0.84, top: -0.02, hold: 1, wait: 0.3, push: 0.5, wob: 0.4, boost: 0.5, gain: 0.09, guard: 1.8 }, // бронзова купа
  { corner: 0.95, top: -0.01, hold: 1.05, wait: 0.15, push: 0.5, wob: 0.3, boost: 0.4, gain: 0.12, guard: 2.4 }, // сребърна
  { corner: 0.97, top: 0, hold: 1.24, wait: 0.05, push: 0.7, wob: 0.2, boost: 0.25, gain: 0.22, guard: 3 }, // златна
];

// Колко пред играча е съперникът: минус е назад. Избягалият кара по-спокойно, изостаналият настъпва.
const lead = (m, me, V) => {
  if (!me) return 0;
  const d = (m.S - me.S - 16) / 180;
  return d > 0 ? Math.min(d, 1) * V.wait : Math.max(d, -0.4) * V.push;
};
// Добавка към максималната скорост, подава се на Racer.step
export const rubber = (m, me, lvl) => LEVELS[lvl].top - lead(m, me, LEVELS[lvl]) * 0.15;

const SPREAD = [0.9, -0.9, 0, 0.45, -0.45, 0.7, -0.7]; // всеки си има своя страна от пътя, за да не карат в колона
export function drive(m, cars, lvl, dt, me) {
  const P = m.st.P,
    h = m.st.h,
    I = m.inp,
    V = LEVELS[lvl],
    lim = h - 1.2;
  const A = (m.ai ||= {
    w: Math.random() * 9,
    off: m.l,
    lane: SPREAD[cars.indexOf(m) % 7],
    next: 4 + Math.random() * 6,
    pace: (m.pace || 1 - Math.random() * 0.03) - Math.random() * 0.025,
  }); // m.pace: колко е бърз през цялата купа; на всяко трасе е малко по-добър или по-лош
  m.skill = V.hold;
  m.gain = V.gain;
  A.w += dt;
  if ((A.next -= dt) < 0) {
    A.next = 5 + Math.random() * 6;
    A.lane = clamp(-A.lane * (0.4 + Math.random() * 0.6) + (Math.random() - 0.5) * 0.8, -1, 1);
  } // от време на време сменя страната
  const at = q => P.k[P.at(m.i + Math.round(q / STEP))];
  const ka = (at(16 + m.sp * 0.3) + at(28 + m.sp * 0.4) + at(40 + m.sp * 0.45)) / 3,
    kf = at(66 + m.sp * 1.2),
    K = Math.abs(ka);

  // състезателна линия: вътре в завоя, отвън преди него. Всеки я кара откъм своята страна.
  let want = clamp(ka * 190, -1, 1) * (h - 2.6);
  if (K < 0.0025) want = clamp(-kf * 180, -1, 1) * (h - 2.6);
  const own = 0.72 - 0.34 * clamp(K * 90, 0, 1);
  want = want * (1 - own) + A.lane * (h - 1.9) * own + Math.sin(A.w * 0.55) * V.wob;

  // кой е наоколо
  const near = [];
  for (const r of cars)
    if (r !== m && !r.out) {
      const ds = gapS(r, m);
      if (ds > -30 && ds < 24 + m.sp * 0.4 + Math.max(0, m.sp - r.sp) * 2) near.push([r, ds]);
    }

  // пази се от теб: първият пред теб застава на пътя ти, вторият затваря по-свободната страна
  if (me && V.guard && !me.done && me.sp > 14) {
    const g = gapS(m, me);
    if (g > 5.6 && g < 30) {
      const front = cars.filter(r => r !== me && !r.done && !r.out && r !== m && gapS(r, me) > 4 && gapS(r, me) < g).length;
      if (front === 0) want = me.l;
      else if (front === 1) want = me.l > 0 ? Math.max(-lim, me.l - 4.4) : Math.min(lim, me.l + 4.4);
      if (front < 2) {
        A.g = clamp(A.g ?? m.l, m.l - 3, m.l + 3);
        A.g += clamp(clamp(want, -lim, lim) - A.g, -V.guard * dt, V.guard * dt);
        want = A.g;
      } else A.g = undefined;
    } else A.g = undefined;
  }

  // избира къде да застане: желаното място, а ако там има кола, най-близкото свободно
  const price = t => {
    let c = Math.abs(t - want) * 0.55 + Math.abs(t - m.l) * 0.3;
    for (const [r, ds] of near) {
      const dl = Math.abs(r.l - t),
        dv = m.sp - r.sp;
      if (ds > -5.6 && ds < 5.6) {
        if (dl < 2.35) c += 16;
        else if ((r.l - m.l) * (r.l - t) < 0) c += 12;
      } // до него или от другата му страна
      else if (dl < 2.4) {
        if (ds > 0) c += (dv > -1.5 ? 7 : 1.5) * clamp(1.3 - ds / (14 + m.sp * 0.4 + Math.max(0, dv) * 2), 0, 1);
        else if (dv < -1 && ds > -12) c += 2.5;
      }
    }
    return c;
  };
  want = clamp(want, -lim, lim);
  let L = want,
    best = price(want) - 0.4;
  for (let j = 0; j < 9; j++) {
    const t = -lim + (lim * j) / 4,
      c = price(t);
    if (c < best) {
      best = c;
      L = t;
    }
  }

  // ако все пак има кола точно отпред, не я бута
  let follow = 200,
    busy = false;
  for (const [r, ds] of near) {
    if (ds <= 0 || Math.abs(r.l - m.l) > 2.1) continue;
    if (ds < 9 + Math.max(0, m.sp - r.sp) * 0.55) {
      follow = Math.min(follow, r.sp + (ds - 6.4) * (ds < 6.4 ? 1.5 : 2.2));
      busy = true;
    }
  }
  // стои зад спряла кола (някой не е тръгнал на старта): след малко минава покрай нея, без да се закача
  A.jam = busy && m.sp < 3 && follow < 3 && m.t > 1 ? (A.jam || 0) + dt : 0;
  if (A.jam > 0.7) {
    A.jam = 0;
    A.free = 2.5;
    m.ghost = Math.max(m.ghost || 0, 2.5);
  }
  if (A.free > 0) {
    A.free -= dt;
    follow = 200;
  }
  // вихрушка наблизо
  if (lvl > 0 && !busy && m.boost < 0.75)
    for (const t of m.st.things || []) {
      if (t.got) continue;
      let d = t.s - m.s;
      if (P.closed && d < -P.len / 2) d += P.len;
      if (d > 3 && d < 24 + m.sp && Math.abs(t.l - L) < 3.5) {
        L = t.l;
        break;
      }
    }
  L = clamp(L, -lim, lim);
  A.off += clamp(L - A.off, -6.5 * dt, 6.5 * dt);

  // към точка напред по линията
  const Ld = 6 + m.sp * 0.34,
    j = P.at(m.i + Math.max(1, Math.round(Ld / STEP)));
  const tx = P.x[j] + Math.cos(P.h[j]) * A.off,
    tz = P.z[j] - Math.sin(P.h[j]) * A.off;
  const e = wrapA(Math.atan2(tx - m.x, tz - m.z) - m.vd),
    need = ((2 * Math.sin(e)) / Ld) * m.sp,
    most = m.lat() / Math.max(m.sp, 8);
  I.s = m.sp < 4 ? clamp(e * 2, -1, 1) : clamp(need / Math.min(m.sp / 5.6 + 0.01, most * 1.04), -1, 1);

  const ahead = lead(m, me, V),
    vs = Math.min(m.safe(60 + m.sp * 2.4, V.corner * A.pace * (1 - ahead * 0.34)), follow);
  I.b = m.sp > vs * 1.02 ? clamp((m.sp - vs) / 6, 0.2, 1) : 0;
  I.g = I.b ? 0 : m.sp > vs ? 0.3 : 1;
  const straight = Math.abs(at(24)) < 0.003 && Math.abs(at(80)) < 0.004;
  I.n = straight && !I.b && follow > 100 && ahead < 0.3 && (m.burn ? m.boost > 0.05 : m.boost > V.boost) ? 1 : 0;
  if (lvl === 0 && Math.sin(A.w * 0.31) > 0.93) I.g = 0.2;
}
