// Топ 100 за всяко трасе: най-доброто време на всеки играч с акаунт. Стои до ранга му, в полетата t_трасе (хилядни) и c_трасе (кола),
// затова изтрие ли акаунта си, изчезват и времената.
// POST /times { tok, name, no, runs: { трасе: [секунди, кола] } } -> { places: { трасе: { n, time } } }
// GET /times?stage=трасе -> { list: [{ n име, t секунди, c кола }] }
import * as base from './base.js';
import { clamp } from './rank.js';
import { nick } from './words.js';
import { week, weekNo, isWeek } from './week.js';

// Под това време минаването е измислено: 80% от това на идеален компютър с най-бързата кола, която се купува. Обиколка или цялото трасе
export const LEAST = { yazovira: 22.5, letishte: 25.6, karierata: 21.7, solnitsite: 24, dyunite: 25.1, gradat: 22.3, kanyona: 27, predela: 36.3, prohoda: 42, koncheto: 32.1, kaliakra: 29.5, defileto: 46.8, okolovrastno: 33.3 };
const CARS = new Set(['petrohan', 'tenekiata', 'sharkolia', 'brasnach', 'donka', 'vihren', 'krivets', 'tok', 'smyana', 'glarus', 'trakia', 'sokol', 'zmey', 'hala', 'musala']); // Ghost не се приема: с нея никой друг не би могъл да се състезава
const N = 100,
  FRESH = 60000, // мс: толкова важи прочетеният списък
  now = () => Date.now();
const lists = new Map(), // трасе -> { at, L }
  hits = new Map(); // адрес -> колко заявки в тази минута
setInterval(() => hits.clear(), 60000).unref?.();

async function list(st) {
  const q = lists.get(st);
  if (q && now() - q.at < FRESH) return q.L;
  const L = await base.fastest(st, N);
  lists.set(st, { at: now(), L });
  return L;
}
const body = q =>
  new Promise((ok, no) => {
    let s = '';
    q.on('data', d => {
      s += d;
      if (s.length > 8000) {
        no(new Error('много'));
        q.destroy();
      }
    });
    q.on('end', () => {
      try {
        ok(JSON.parse(s || '{}'));
      } catch (e) {
        no(e);
      }
    });
    q.on('error', no);
  });

async function save(m) {
  const uid = typeof m.tok === 'string' && m.tok.length < 5000 ? await base.who(m.tok).catch(() => null) : null;
  if (!uid) return { why: 'IN' };
  const old = await base.times(uid),
    set = {},
    places = {};
  for (const st in LEAST) {
    const r = m.runs?.[st],
      time = Math.round(+r?.[0] * 1000),
      car = String(r?.[1] || '');
    if (r && CARS.has(car) && time >= LEAST[st] * 1000 && time < 6e5 && !(old?.[st]?.[0] <= time)) set[st] = [time, car];
  }
  // седмичният турнир: само тази седмица и само с нейната кола
  const w = week(),
    k = m.runs?.[w.id],
    ms = Math.round(+k?.[0] * 1000);
  if (k && k[1] === w.car && ms >= LEAST[w.st] * 1000 && ms < 6e5 && !(old?.[w.id]?.[0] <= ms)) set[w.id] = [ms, w.car];
  const all = { ...old, ...set };
  if (Object.keys(set).length) {
    await base.putTimes(uid, nick(m.name, clamp(+m.no || 0, 0, 1e9)), set);
    for (const st in set) lists.delete(st);
  }
  for (const st in all) if (m.runs?.[st] || m.ask === st || (m.all && !isWeek(st))) places[st] = { n: await base.faster(st, all[st][0]).then(n => n + 1), time: all[st][0] / 1000 };
  return { places };
}

// Връща true, ако заявката е за тук
export function times(q, r, ip) {
  let u;
  try {
    u = new URL(q.url, 'http://x');
  } catch {
    return false; // ботовете пращат и адреси като „//“
  }
  if (u.pathname !== '/times') return false;
  const out = (o, c = 200) => {
    r.writeHead(c, { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', 'cache-control': 'no-store' });
    r.end(JSON.stringify(o));
  };
  const n = (hits.get(ip) || 0) + 1;
  hits.set(ip, n);
  if (n > 40) return out({ why: 'SLOW' }, 429), true;
  if (!base.base.on) return out({ why: 'OFF' }, 503), true;
  (async () => {
    if (q.method === 'POST') return save(await body(q));
    const st = u.searchParams.get('stage');
    if (!Object.hasOwn(LEAST, st) && !(isWeek(st) && [0, 1].includes(weekNo() - +st.slice(1)))) return { why: 'STAGE' };
    return { list: (await list(st)).map(({ name, time, car }) => ({ n: nick(name), t: time / 1000, c: car })) };
  })().then(
    o => out(o, o.why ? 400 : 200),
    e => {
      console.log('Времена:', e.message);
      out({ why: 'NET' }, 502);
    },
  );
  return true;
}
