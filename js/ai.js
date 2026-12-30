// Компютърните съперници: линия, спиране, изпреварване, пазене на мястото
import { STEP } from './track.js';
import { clamp, wrapA, gapS } from './race.js';

// corner: каква част от сцеплението смеят да ползват; top: колко под или над максималната скорост карат; hold: по-добри гуми от обявените;
// wob: колко криволичат; boost: при колко пълен вихър го пускат; gain: колко бързо го пълнят в завоите;
// kick: колко по-рязко тръгват от старта; full: колко вихър имат на старта;
// Завоите решават: там добрият играч дрифти, затова и те държат много, а на правите са малко по-бавни от своята кола.
// wait: колко изчакват, ако са избягали; push: колко настъпват, ако са изостанали. В Solo ги няма: темпото е едно и също от старта до финала
export const LEVELS = [
  { corner: 0.91, top: -0.12, hold: 1.02, wob: 0.4, boost: 0.5, gain: 0.08, kick: 0.97, full: 0.12 }, // Easy: и с безплатна кола обикновен играч печели
  { corner: 0.95, top: -0.07, hold: 1.2, wob: 0.3, boost: 0.35, gain: 0.13, kick: 1.1, full: 0.3 }, // Medium
  { corner: 0.97, top: -0.047, hold: 1.38, wob: 0.2, boost: 0.25, gain: 0.2, kick: 1.25, full: 0.5 }, // Hard
  { corner: 0.97, top: 0, hold: 1.43, wait: 0.08, push: 0.1, late: 1, wob: 0.3, boost: 0.4, gain: 0.12 }, // бронзова купа
  { corner: 0.97, top: 0, hold: 1.42, wait: 0.08, push: 0.1, late: 1, wob: 0.25, boost: 0.35, gain: 0.16 }, // сребърна
  { corner: 0.97, top: 0, hold: 1.44, wait: 0.08, push: 0.1, late: 1, wob: 0.2, boost: 0.25, gain: 0.22 }, // златна
  { corner: 0.9, top: -0.02, hold: 1.1, wob: 0.5, boost: 0.5, gain: 0.08 }, // с това са карани рекордите на Grandpa Pencho (records.js), не се пипа
];
export const TAPE = 6;

// Grandpa Pencho е малко по-бърз от останалите в завоите и на правата. В трофеите, докато друг компютърен съперник е пред него, настъпва още (BOSS_RUN)
// В Solo не настъпва, затова е с малко по-бърз през цялото време (BOSS_SOLO).
const BOSS_PACE = 1.03,
  BOSS_SOLO = 1.06,
  BOSS_TOP = 0.02,
  BOSS_RUN = 0.08,
  BOSS_FAR = 0.08; // от точка до точка има повече прави и по-бързите коли му бягат: и в Solo леко настъпва, докато друг компютър е пред него

// Колко пред играча е съперникът: минус е назад. Избягалият кара по-спокойно, изостаналият настъпва.
const lead = (m, me, V) => {
  if (!me) return 0;
  const d = (m.S - me.S - 16) / 180;
  return d > 0 ? Math.min(d, 1) * (V.wait || 0) : Math.max(d, -0.4) * (V.push || 0);
};
// Добавка към максималната скорост, подава се на Racer.step
export const rubber = (m, me, lvl) =>
  LEVELS[lvl].top -
  (lvl < 3 && !m.st.P.closed ? 0.012 : 0) + // от точка до точка има повече прави, там са с още малко по-бавни
  (m.boss ? BOSS_TOP + (LEVELS[lvl].late ? BOSS_RUN * (m.late || 0) : 0.012 + BOSS_FAR * (m.late || 0)) : 0) - lead(m, me, LEVELS[lvl]) * 0.15;

const SPREAD = [0.9, -0.9, 0, 0.45, -0.45, 0.7, -0.7]; // всеки си има своя страна от пътя, за да не карат в колона
export function drive(m, cars, lvl, dt, me) {
  const P = m.st.P,
    h = m.st.h,
    I = m.inp,
    V = LEVELS[lvl],
    lim = h - 1.2;
  if (!m.ai && V.full) m.boost = V.full;
  const A = (m.ai ||= {
    w: Math.random() * 9,
    off: m.l,
    lane: SPREAD[cars.indexOf(m) % 7],
    next: 4 + Math.random() * 6,
    pace: m.boss ? (V.late ? BOSS_PACE : BOSS_SOLO) : (m.pace || 1 - Math.random() * 0.03) - Math.random() * 0.025,
  }); // m.pace: колко е бърз през цялата купа; на всяко трасе е малко по-добър или по-лош
  if (m.boss && (V.late || (lvl < 3 && !P.closed))) {
    // колко изостава от най-предния компютърен съперник: от 0 до 1
    m.late = 0;
    for (const r of cars) if (r !== m && !r.man && !r.done) m.late = Math.max(m.late, clamp((r.S + 12 - m.S) / 60, 0, 1));
  }
  m.skill = V.hold * (1 + 0.06 * (m.late || 0));
  m.gain = V.gain;
  m.kick = 1 + ((V.kick || 1) - 1) * clamp((6 - m.t) / 2, 0, 1); // само на старта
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

  // кой е наоколо. Хората не ги гледа: през тях се минава
  const near = [];
  for (const r of cars)
    if (r !== m && !r.out && !r.man) {
      const ds = gapS(r, m);
      if (ds > -30 && ds < 24 + m.sp * 0.4 + Math.max(0, m.sp - r.sp) * 2) near.push([r, ds]);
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
  }
  if (A.free > 0) {
    A.free -= dt;
    follow = 200;
  }
  // вихрушка наблизо
  if (!busy && m.boost < 0.75)
    for (const t of m.st.things || []) {
      if (m.t - m.had?.get(t) < 8) continue;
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
}
