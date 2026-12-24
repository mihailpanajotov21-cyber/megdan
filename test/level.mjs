// Човек срещу съперници: средно място и колко пъти печели. node test/level.mjs [съперници] [повторения] [кола]
import { CARS, dims, stage, STAGES, R, drive, rubber, human, PEOPLE } from './lib.mjs';
import { rivalsFor, carOf } from '../js/cars.js';
const N = +(process.argv[2] || 5), K = +(process.argv[3] || 4), MY = process.argv[4], LV = ['неделен', 'таксиджия', 'рали'];
for (const [nm, p] of Object.entries(PEOPLE)) for (let lvl = 0; lvl < 3; lvl++) {
  const row = []; let win = 0, all = 0, sum = 0;
  for (const c of STAGES.filter(s => s.mode !== 'traffic' && s.mode !== 'drift')) {
    let pl = 0; const S = stage(c), P = S.P, goal = P.closed ? P.line * 4 + c.laps * P.len : P.end * 4;
    for (let k = 0; k < K; k++) {
      const own = MY ? carOf(MY) : CARS[[0, 1, 2][k % 3]], ids = rivalsFor(own.id, N);
      const m = [...ids, own].map((car, i) => new R.Racer(car, dims[car.id], S, i)), me = m[N];
      for (const q of S.things) { q.got = 0; q.lap = undefined; q.hit = 0; }
      let n = 0, t = 0, place = 0;
      while (!me.done && t < 400) {
        if (n++ % 4 === 0) for (const q of m) if (q !== me && !q.done) drive(q, m, lvl, R.DT * 4, me);
        human(me, S, p, m);
        for (const q of m) {
          q.step(R.DT, { go: true, hands: q === me, rubber: q === me ? 0 : rubber(q, me, lvl) });
          R.things(q, S, R.DT);
          if (!q.done && q.S >= goal) { q.done = t; q.ghost = 1e9; place++; if (q === me) pl += place; }
        }
        for (const q of S.things) if (q.got > 0) q.got = Math.max(0, q.got - R.DT);
        R.drafts(m, R.DT);
        for (let i = 0; i <= N; i++) for (let j = i + 1; j <= N; j++) R.collide(m[i], m[j]);
        t += R.DT;
      }
      if (place === 1) win++;
      all++;
      sum += place;
    }
    row.push(`${c.id.slice(0, 6)} ${(pl / K).toFixed(1)}`);
  }
  console.log(nm.padEnd(10), LV[lvl].padEnd(10), 'средно', (sum / all).toFixed(2), 'победи', Math.round((win / all) * 100) + '%', '|', row.join(' '));
}
