// Човек сам по всички трасета, две обиколки: време, удари в стена, секунди извън пътя, спасявания, завъртания
import { CARS, dims, stage, STAGES, R, human, PEOPLE } from './lib.mjs';
for (const [nm, p] of Object.entries(PEOPLE)) {
  const out = [];
  for (const c of STAGES.filter(s => s.mode !== 'traffic' && s.mode !== 'drift' && !s.jet)) {
    const S = stage(c), P = S.P, goal = P.closed ? P.line * 4 + P.len * 2 : P.end * 4, A = { t: 0, w: 0, o: 0, q: 0, z: 0, n: 0 };
    for (const car of CARS.filter((_, i) => i % 3 === 0)) {
      const m = new R.Racer(car, dims[car.id], S, 0);
      for (const q of S.things) q.got = 0;
      while (m.S < goal && m.t < 400) {
        human(m, S, p);
        m.step(R.DT, { go: true, hands: true });
        R.things(m, S, R.DT);
        if (m.wall) { A.w++; m.wall = null; }
        if (m.off) A.o += R.DT;
        if (m.saved) { A.q++; m.saved = false; }
        if (m.spun) { A.z++; m.spun = false; }
      }
      A.t += m.t;
      A.n++;
    }
    out.push(`${c.id.slice(0, 6)} ${(A.t / A.n).toFixed(0)}с у${(A.w / A.n).toFixed(1)} в${(A.o / A.n).toFixed(0)}${A.q ? ' с' + A.q : ''}${A.z ? ' з' + A.z : ''}`);
  }
  console.log(nm.padEnd(10), out.join(' | '));
}
