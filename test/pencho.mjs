// Grandpa Pencho: колко често е пръв от компютрите и с колко секунди. node test/pencho.mjs [повторения]
import { CARS, dims, stage, STAGES, R, drive, rubber } from './lib.mjs';
import { rivalsFor, carOf, bossCar } from '../js/cars.js';
import { CUPS, cupRun } from '../js/goals.js';
import { HOUSE, house } from '../js/records.js';
const K = +(process.argv[2] || 4), all = STAGES.filter(s => s.mode !== 'traffic' && s.mode !== 'drift' && !s.jet);
const race = (c, cars, lvl, pace) => {
  const S = stage(c), P = S.P, goal = P.closed ? P.line * 4 + c.laps * P.len : P.end * 4, m = cars.map((q, i) => new R.Racer(q, dims[q.id], S, i));
  m.at(-1).boss = true; if (pace) m.forEach((q, i) => { q.pace = pace[i]; });
  for (const q of S.things) { q.got = 0; q.lap = undefined; q.hit = 0; }
  let n = 0, t = 0;
  while (m.some(q => !q.done) && t < 400) {
    if (n++ % 4 === 0) for (const q of m) if (!q.done) drive(q, m, lvl, R.DT * 4, null);
    for (const q of m) { q.step(R.DT, { go: true, rubber: rubber(q, null, lvl) }); R.things(q, S, R.DT); if (!q.done && q.S >= goal) q.done = t; }
    for (const q of S.things) if (q.got > 0) q.got = Math.max(0, q.got - R.DT);
    R.drafts(m, R.DT); t += R.DT;
  }
  const b = m.pop().done; return Math.min(...m.map(q => q.done)) - b;
};
const say = (n, L) => console.log(n.padEnd(12), 'пръв', Math.round((L.filter(x => x > 0).length / L.length) * 100) + '%', 'разлика средно', (L.reduce((a, b) => a + b, 0) / L.length).toFixed(1), 'сек, най-много', Math.max(...L).toFixed(1));
for (let lvl = 0; lvl < 3; lvl++) { const L = []; for (const c of all) for (let k = 0; k < K; k++) L.push(race(c, rivalsFor(CARS[(k * 5) % 15].id, [5, 7][k % 2]), lvl)); say('ниво ' + lvl, L); }
for (const c of CUPS) { const L = []; for (const id of c.st) for (let k = 0; k < K; k++) { delete globalThis.x; const q = cupRun(c.id, true); L.push(race(all.find(s => s.id === id), c.cars.map((x, i) => (i === 6 ? bossCar(c.cars.map(carOf)) : carOf(x))), c.lvl, q.pace)); } say(c.id, L); }
for (const c of all) console.log(c.id, 'рекорд', house({ id: c.id, ...stage(c) }, id => dims[id]).time.toFixed(2), 'пише', HOUSE[c.id][2]);
