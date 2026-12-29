// Линкът „Предизвикай приятел“: колко е дълъг и колко се отклонява колата след него
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.addEventListener = () => {};
import { dims, stage, STAGES, R, drive } from './lib.mjs';
import { CARS, carOf, at } from '../js/cars.js';
import { Tape } from '../js/spirit.js';
const { pack, unpack, restore, lapOf, DARES } = await import('../js/duel.js');
let bad = 0;
for (const c of DARES) {
  const S = stage(c), P = S.P, id = CARS[Math.floor(Math.random() * 15)].id, m = new R.Racer(at(carOf(id), carOf(id).cls), dims[id] || dims.petrohan, S, 0), T = new Tape(), line = P.line * 4;
  m.ai = { w: 0, off: m.l, lane: 0, next: 1e9, pace: 1 };
  let n = 0, start = 0, end = 0;
  while (m.t < 300 && !end) {
    if (n++ % 4 === 0) drive(m, [m], 2, R.DT * 4);
    T.add(m);
    m.step(R.DT, { go: true });
    if (P.closed && !start && m.S >= line + P.len) start = m.t;
    if (m.S >= (P.closed ? line + 2 * P.len : P.end * 4)) end = m.t;
  }
  const time = end - start, d = P.closed ? lapOf(T.d, start, time, line + P.len) : T.d, g = { st: c.id, time, car: id, tune: { paint: '#e30613', fin: 'gloss', rim: 'vihren' }, up: { e: 3, t: 2, b: 3 }, name: 'Михаил' };
  const text = pack({ ...g, d }, P), q = unpack(text), back = restore(q, P);
  let worst = 0, sum = 0, k = 0, turn = 0, where = 0;
  for (let i = 0; i < Math.min(d.length, back.length) - 4; i += 4) { if (i / 40 > time) break; const e = Math.hypot(d[i] - back[i], d[i + 1] - back[i + 1]); if (e > worst) { worst = e; where = i / 40; } sum += e; k++; turn = Math.max(turn, Math.abs(R.wrapA(d[i + 2] - back[i + 2]))); }
  const ok = q.name === 'Михаил' && q.up.b === 3 && q.up.e === 3 && Math.abs(q.time - time) < .002 && worst < .8 && turn < .25;
  if (!ok) bad++;
  console.log(ok ? 'добре' : 'ГРЕШКА', c.id.padEnd(13), time.toFixed(2) + ' сек', 'линк', text.length, 'знака, отклонение средно', (sum / k).toFixed(2), 'най-много', worst.toFixed(2), 'м на', where.toFixed(1), 'сек, посока', turn.toFixed(3));
}
for (const x of ['', 'abc', 'a.b', '%%%.%%%', 'eyJzIjoibm8ifQ.AAAA']) if (unpack(x) !== null) { bad++; console.log('ГРЕШКА: приема', x); }
if (bad) process.exit(1);
