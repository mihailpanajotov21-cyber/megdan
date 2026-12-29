// „Рекорди“: личната ми най-бърза обиколка на всяко трасе, със записа ѝ. Пази се само на телефона
import { Racer, DT } from './race.js';
import { drive, TAPE } from './ai.js';
import { carOf, at } from './cars.js';
import { Tape, pack64, open64 } from './spirit.js';
import { tidyTune } from './tidy.js';
import { STAGES } from './track.js';
import { save } from './store.js';

export const RECS = STAGES.filter(s => (s.mode === 'laps' || s.mode === 'race') && !s.jet);
const KEY = 'megdan2.top.',
  V = 1; // V се вдига, ако колите или физиката се сменят толкова, че старите времена вече не важат

// Докато нямам свое, времето за гонене е на компютъра: [име, кола, секунди]
export const HOUSE = {
  yazovira: ['Grandpa Pencho', 'tenekiata', 33.88],
  letishte: ['Grandpa Pencho', 'tenekiata', 38.63],
  karierata: ['Grandpa Pencho', 'tenekiata', 32.51],
  solnitsite: ['Grandpa Pencho', 'tenekiata', 36.78],
  dyunite: ['Grandpa Pencho', 'tenekiata', 38.03],
  gradat: ['Grandpa Pencho', 'tenekiata', 34.31],
  kanyona: ['Grandpa Pencho', 'tenekiata', 40.55],
  predela: ['Grandpa Pencho', 'tenekiata', 53.87],
  prohoda: ['Grandpa Pencho', 'tenekiata', 65.74],
  koncheto: ['Grandpa Pencho', 'tenekiata', 48.43],
  kaliakra: ['Grandpa Pencho', 'tenekiata', 51.49],
  defileto: ['Grandpa Pencho', 'tenekiata', 67.86],
  okolovrastno: ['Grandpa Pencho', 'tenekiata', 56.97],
};

const mine = new Map();
// Записите от времето на световните рекорди (24.12.2026) може да са чужди: own го казва, а в най-първите личи само по името
const alien = q => q.own === false || (q.own === undefined && q.name !== undefined && q.name !== (save.opt.name || ''));
function good(q, road) {
  if (!q || alien(q) || q.road !== road || q.v !== V || !(q.time > 0) || !carOf(q.car)) return null;
  const d = open64(q.d);
  return d ? { time: q.time, car: q.car, tune: tidyTune(q.tune), d } : null;
}
// Най-бързото ми каране на трасето; road: колко точки има пътят, ако се смени, старото не важи
export function top(id, road) {
  if (!mine.has(id)) {
    let q = null;
    try {
      const o = JSON.parse(localStorage.getItem(KEY + id) || 'null');
      q = good(o, road);
      if (q && o.name !== undefined) {
        delete o.name;
        localStorage.setItem(KEY + id, JSON.stringify({ ...o, own: true }));
      }
    } catch {
      /* повреден запис */
    }
    mine.set(id, q);
  }
  return mine.get(id);
}
// Ново каране: връща го, ако е по-бързо от досегашното
export function beat(id, road, time, car, tune, tape) {
  const old = top(id, road),
    q = { road, v: V, time, car, tune, d: pack64(tape.d) },
    g = good(q, road);
  if (!g || (old && g.time >= old.time)) return null;
  mine.set(id, g);
  try {
    localStorage.setItem(KEY + id, JSON.stringify(q));
  } catch {
    /* няма място: важи до затварянето */
  }
  return g;
}

// Кара трасето с компютъра без картина и връща записа. S: построеното трасе
export function house(S, dimOf) {
  const [name, id] = HOUSE[S.id] || ['Grandpa Pencho', 'tenekiata'],
    P = S.P,
    T = { ...S, things: [] },
    m = new Racer(at(carOf(id), carOf(id).cls), dimOf(id), T, 0),
    line = P.line * 4;
  m.ai = { w: 0, off: m.l, lane: 0, next: 1e9, pace: 1 };
  let t0 = P.closed ? null : 0,
    tape = P.closed ? null : new Tape(),
    n = 0;
  const goal = P.closed ? line + 2 * P.len : P.end * 4;
  while (m.t < 400 && m.S < goal) {
    if (n++ % 4 === 0) drive(m, [m], TAPE, DT * 4);
    if (P.closed && t0 === null && m.S >= line + P.len) {
      t0 = m.t;
      tape = new Tape(t0, line + P.len);
    }
    tape?.add(m);
    m.step(DT, { go: true });
  }
  return { name, car: id, tune: {}, time: m.t - t0, d: Float32Array.from(tape.d) };
}
