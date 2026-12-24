// „Рекорди“: най-бързата обиколка на всяко трасе от всички, които играят. Пази се на сървъра, а тя и записът ѝ и на телефона:
// сървърът забравя, като заспи, затова всеки телефон му припомня по-добрите карания, които знае
import { Racer, DT } from './race.js';
import { drive } from './ai.js';
import { carOf, at } from './cars.js';
import { Tape, pack64, open64 } from './spirit.js';
import { tidyName, tidyTune } from './tidy.js';
import { STAGES } from './track.js';

export const RECS = STAGES.filter(s => s.mode === 'laps' || s.mode === 'race');
const KEY = 'megdan2.top.',
  V = 1; // V се вдига, ако колите или физиката се сменят толкова, че старите времена вече не важат

// Докато никой не е карал, времето за гонене е на компютъра: [име, кола, секунди]
export const HOUSE = {
  yazovira: ['Баба Яна', 'petrohan', 34.17],
  letishte: ['Кольо Гумата', 'tenekiata', 38.63],
  karierata: ['Киро Бетона', 'sharkolia', 32.41],
  predela: ['Дядо Пенчо', 'petrohan', 54.34],
  koncheto: ['Леля Мара', 'donka', 47.37],
  kaliakra: ['Ваня Ракетата', 'petrohan', 51.77],
  defileto: ['Тошо Дупката', 'donka', 66.86],
  okolovrastno: ['Жоро Таксито', 'tenekiata', 56.97],
};

const mine = new Map();
function good(q, road) {
  if (!q || q.road !== road || q.v !== V || !(q.time > 0) || !carOf(q.car)) return null;
  const d = open64(q.d);
  return d ? { ...q, name: tidyName(q.name), tune: tidyTune(q.tune), tape: d } : null;
}
// Най-бързото каране, което този телефон знае
export function top(id, road) {
  if (!mine.has(id)) {
    let q = null;
    try {
      q = good(JSON.parse(localStorage.getItem(KEY + id) || 'null'), road);
    } catch {
      /* повреден запис */
    }
    mine.set(id, q);
  }
  return mine.get(id);
}
function keep(q, road) {
  const g = good(q, road);
  if (!g) return null;
  mine.set(q.id, g);
  try {
    localStorage.setItem(
      KEY + q.id,
      JSON.stringify({ id: q.id, road, v: V, time: q.time, name: g.name, car: q.car, tune: g.tune, d: q.d, own: !!q.own }),
    );
  } catch {
    /* няма място: важи до затварянето */
  }
  return g;
}
// Ново най-бързо каране от този телефон
export function beat(id, road, time, name, car, tune, tape) {
  const old = top(id, road);
  if (old && Math.round(time * 1000) / 1000 >= old.time) return false;
  return !!keep({ id, road, v: V, time: Math.round(time * 1000) / 1000, name: name || '', car, tune, d: pack64(tape.d), own: true }, road);
}

// Рекордът ми е направен, преди да си напиша името
export function sign(id, road, name) {
  const a = top(id, road);
  if (a?.own && !a.name && name) {
    const { tape, ...o } = a;
    keep({ ...o, id, name }, road);
  }
}

const call = async (url, o = {}) => {
  const r = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout?.(75000), ...o });
  return r.ok ? r.json() : null;
}; // заспалият сървър се буди до минута
let going = null,
  again = false;
// Сверява със сървъра в двете посоки. where: адресът му (ws…), road: точките по пътя на трасето; seen се вика при всяка новина
export function sync(where, road, seen) {
  again = true; // ако вече сверява, минава още веднъж: междувременно може да има нов рекорд
  return (going ||= (async () => {
    let ok = true;
    while (again && ok) {
      again = false;
      ok = await once(where.replace(/^ws/, 'http').replace(/\/$/, '') + '/best', road, seen).catch(() => false);
    }
    going = null;
    return ok;
  })());
}
async function once(url, road, seen) {
  const L = await call(url);
  if (!Array.isArray(L)) return false;
  for (const s of RECS) {
    const n = road(s.id),
      a = top(s.id, n),
      b = L.find(q => q.id === s.id && q.road === n && q.v === V);
    if (a && (!b || a.time < b.time || (a.time === b.time && a.name && !b.name))) {
      const { tape, ...o } = a;
      await call(url, { method: 'POST', body: JSON.stringify({ ...o, id: s.id }) });
    } else if (b && (!a || b.time < a.time || (b.time === a.time && b.name && !a.name))) {
      const q = await call(`${url}?id=${s.id}&road=${n}&v=${V}`);
      if (q && keep(q, n)) seen?.(s.id);
    }
  }
  return true;
}

// Кара трасето с компютъра без картина и връща записа. S: построеното трасе
export function house(S, dimOf) {
  const [name, id] = HOUSE[S.id] || ['Баба Яна', 'donka'],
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
    if (n++ % 4 === 0) drive(m, [m], 1, DT * 4);
    if (P.closed && t0 === null && m.S >= line + P.len) {
      t0 = m.t;
      tape = new Tape(t0, line + P.len);
    }
    tape?.add(m);
    m.step(DT, { go: true });
  }
  return { id: S.id, name, car: id, tune: {}, time: m.t - t0, tape: Float32Array.from(tape.d), house: true };
}
