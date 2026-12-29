// Топ 100 по трасета: най-добрите ми времена от „Рекорди“ отиват на сървъра (само с акаунт) и той казва кой съм поред.
// С Ghost не се брои: другите нямат как да я стигнат
import { save, store } from './store.js';
import { acc, pass } from './account.js';
import { carOf } from './cars.js';
import { placed } from './medals.js';

let url = null,
  busy = null,
  seen = 0; // кога са питани всички места
async function base() {
  if (url === null) {
    const q = new URLSearchParams(location.search).get('server') || (await (await fetch('server.json', { cache: 'no-store', signal: AbortSignal.timeout?.(8000) })).json()).url || '';
    url = q.replace(/^ws/, 'http').replace(/\/$/, '');
  }
  if (!url) throw new Error('OFF');
  return url + '/times';
}
export async function ask(q, body) {
  const r = await fetch((await base()) + q, { method: body ? 'POST' : 'GET', body, signal: AbortSignal.timeout?.(80000) }), // безплатният сървър понякога се буди до минута
    j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.why || String(r.status));
  return j;
}
// Запомня времето, ако е най-доброто ми с кола, която се купува
export function note(id, time, car) {
  if (carOf(car)?.secret || !(time > 0)) return false;
  const q = (save.tt ||= {})[id];
  if (q && q[0] <= time) return false;
  save.tt[id] = [Math.round(time * 1000) / 1000, car];
  store();
  return true;
}
// Праща времената и връща новите баджове. ids: кои трасета; без тях всички
export function sync(ids) {
  if (!acc.uid || !Object.keys(save.tt || {}).length) return Promise.resolve([]);
  if (!ids && Date.now() - seen < 600000) return Promise.resolve([]);
  return (busy = (busy || Promise.resolve()).then(async () => {
    try {
      const runs = Object.fromEntries(Object.entries(save.tt).filter(([k]) => !ids || ids.includes(k))),
        j = await ask('', JSON.stringify({ tok: await pass(), name: save.opt.name, no: save.rk?.no || 0, runs, all: ids ? 0 : 1 }));
      if (!ids) seen = Date.now();
      return Object.entries(j.places || {})
        .map(([id, q]) => placed(id, q.n, q.time))
        .filter(Boolean);
    } catch {
      return []; // без връзка: праща се следващия път
    }
  }));
}
// Списъкът на едно трасе: [{ n име, t секунди, c кола }]
export const board = id => ask('?stage=' + id).then(j => j.list || []);
