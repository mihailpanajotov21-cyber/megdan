// Всяка кола трябва да минава всяко трасе по-бързо от всяка по-евтина. node test/balance.mjs [класове: 1 = всички в един клас]
import { CARS, dims, stage, STAGES, R, drive } from './lib.mjs';
import { at, kmh } from '../js/cars.js';
const flat = process.argv[2] === '1', ST = STAGES.filter(s => s.mode !== 'traffic' && s.mode !== 'drift').map(c => stage(c)), N = 5;
const run = (S, car) => {
  const P = S.P, goal = P.closed ? P.line * 4 + P.len * 2 : P.end * 4;
  let sum = 0;
  for (let k = 0; k < N; k++) {
    const m = new R.Racer(car, dims[car.id], S, 0);
    m.ai = { w: k * 1.7, off: m.l, lane: 0, pace: 1 };
    for (const q of S.things) q.got = 0;
    let t = 0, n = 0;
    while (m.S < goal && t < 300) { if (n++ % 4 === 0) drive(m, [m], 2, R.DT * 4); m.step(R.DT, { go: true }); R.things(m, S, R.DT); t += R.DT; }
    sum += t / N;
  }
  return sum;
};
const T = CARS.map(c => ST.map(S => run(S, flat ? at(c, 0) : c))), pad = x => x.toFixed(2).padStart(7);
console.log(''.padEnd(16), ST.map(S => S.cfg.id.slice(0, 6).padStart(7)).join(''));
let bad = 0;
CARS.forEach((c, i) => {
  if (flat) return console.log(c.name.padEnd(16), ST.map((_, j) => pad((T[i][j] / T[0][j] - 1) * 100)).join(''));
  const less = T.filter((_, k) => CARS[k].price < c.price), d = less.length ? ST.map((_, j) => (T[i][j] / Math.min(...less.map(q => q[j])) - 1) * 100) : null;
  if (d?.some(x => x >= 0)) bad++;
  console.log(`${c.name} ${kmh(c)}`.padEnd(16), d ? d.map(pad).join('') + '  % спрямо най-бързата по-евтина' : T[i].map(pad).join('') + '  сек');
});
if (!flat) { const g = T[0].map((t, j) => (1 - T.at(-1)[j] / t) * 100); console.log('най-скъпата е по-бърза от първата с', g.map(x => x.toFixed(1)).join(' '), '%'); console.log(bad ? 'ИМА КОЛА, КОЯТО НЕ Е ПО-БЪРЗА' : 'всяка кола е по-бърза от по-евтините на всички трасета'); }
