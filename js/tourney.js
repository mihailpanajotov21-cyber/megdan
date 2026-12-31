// Седмичният турнир: една писта и една кола за всички, до понеделник. Най-доброто ми време със записа му стои на телефона,
// а с акаунт отива и в класацията на сървъра (times.js, под името w и номера на седмицата).
import { save, store } from './store.js';
import { acc } from './account.js';
import { open64, pack64 } from './spirit.js';
import { ask } from './times.js';
import { pass } from './account.js';
import { week, weekNo, weekEnd } from '../server/week.js';

const KEY = 'megdan2.week';
export const WEEK_PAY = p => [25000, 10000, 5000][p - 1] || (p <= 10 ? 2500 : 1000); // монети за мястото, когато седмицата свърши
export const now = () => week();
const mine = () => {
  const n = weekNo();
  if (save.wk?.n !== n) {
    // новата седмица започва чисто; миналата чака да се разбере мястото
    if (save.wk?.t && !save.wk.told) (save.wkOld = { n: save.wk.n, t: save.wk.t });
    save.wk = { n, t: 0, p: 0 };
  }
  return save.wk;
};
export const state = mine;

// „Возилото на седмицата“: с какво идва Grandpa Pencho и на коя писта. Който го бие, взима лепенката му (cars.js, STICKERS)
const RIDES = ['sofa', 'tub', 'tractor', 'cart', 'mower'],
  ON = ['letishte', 'solnitsite', 'predela', 'yazovira', 'gradat', 'kaliakra', 'dyunite', 'okolovrastno', 'kanyona', 'koncheto', 'prohoda'];
const LAST = 2973; // седмицата до 3 януари 2027: диванът е бил само тогава и не се връща, другите четири се редуват
export const rideNow = (n = weekNo()) => ({ n, ride: n > LAST ? RIDES[1 + ((n - LAST - 1) % (RIDES.length - 1))] : RIDES[(n + 2) % RIDES.length], st: ON[(n + 7) % ON.length], end: weekEnd(n) });
export const rideGone = ride => ride === 'sofa' && weekNo() > LAST; // лепенката му вече не може да се спечели
export const rideWon = () => save.rw === weekNo();
// Първата победа за седмицата: лепенката остава завинаги, за всички коли
export function rideWin(ride) {
  if (rideWon()) return false;
  save.rw = weekNo();
  save.rides = [...new Set([...(save.rides || []), ride])];
  store();
  return true;
}

// Записът на най-доброто ми каране тази седмица, за да го гоня
export function ghost(road) {
  try {
    const q = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!q || q.n !== weekNo() || q.road !== road) return null;
    const d = open64(q.d);
    return d ? { time: q.time, d } : null;
  } catch {
    return null;
  }
}
export function beat(road, time, tape) {
  const q = mine();
  if (q.t && time >= q.t) return false;
  q.t = Math.round(time * 1000) / 1000;
  q.sent = 0;
  store();
  try {
    localStorage.setItem(KEY, JSON.stringify({ n: q.n, road, time, d: pack64(tape.d) }));
  } catch {
    /* няма място: важи до затварянето */
  }
  return true;
}
// Праща времето; връща мястото ми или 0
export async function send() {
  const q = mine(),
    w = week();
  if (!acc.uid || !q.t) return 0;
  const j = await ask('', JSON.stringify({ tok: await pass(), name: save.opt.name, no: save.rk?.no || 0, runs: { [w.id]: [q.t, w.car] } })),
    p = j.places?.[w.id]?.n || 0;
  if (save.wk.n === w.n) {
    save.wk.p = p;
    save.wk.sent = 1;
    store();
  }
  return p;
}
// След понеделник: на кое място съм завършил миналата седмица. Връща { n, p, t } веднъж
export async function over() {
  mine();
  const o = save.wkOld;
  if (!o || !acc.uid) return null;
  if (weekNo() - o.n > 1) {
    delete save.wkOld; // твърде старо, сървърът вече не го показва
    return null;
  }
  const id = 'w' + o.n,
    j = await ask('', JSON.stringify({ tok: await pass(), name: save.opt.name, no: save.rk?.no || 0, runs: {}, ask: id })),
    p = j.places?.[id]?.n || 0;
  delete save.wkOld;
  if (!(p >= 1 && p <= 100)) return store(), null;
  const q = { n: o.n, p, t: j.places[id].time };
  save.won7 = [q, ...(save.won7 || []).filter(x => x.n !== o.n)].slice(0, 60);
  save.coins += WEEK_PAY(p);
  store();
  return q;
}
