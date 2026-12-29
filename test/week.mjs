// Седмичният турнир на сървъра: приема само тази седмица и нейната кола, подрежда и казва мястото
import { mock } from './firemock.mjs';
import { spawn } from 'node:child_process';
import { week } from '../server/week.js';
let bad = 0;
const must = (ok, x) => { if (!ok) { bad++; console.log('ГРЕШКА:', x); } };
const M = mock(8141), w = week(), S = spawn(process.execPath, ['server/index.js'], { env: { ...process.env, PORT: '8142', FIRE_BASE: 'http://localhost:8141', RANK_MAIL: 'a@b.c', RANK_PASS: 'x' }, stdio: 'ignore' });
const post = b => fetch('http://localhost:8142/times', { method: 'POST', body: JSON.stringify(b) }).then(r => r.json());
const get = q => fetch('http://localhost:8142/times?stage=' + q).then(r => r.json());
try {
  for (let i = 0; i < 50; i++) { await new Promise(r => setTimeout(r, 200)); if (await get('yazovira').then(j => j.list, () => null)) break; }
  must((await post({ tok: 'Tp1', name: 'Ана', runs: { [w.id]: [60.5, w.car] } })).places?.[w.id]?.n === 1, 'първи');
  must((await post({ tok: 'Tp2', name: 'Боби', runs: { [w.id]: [58.25, w.car] } })).places?.[w.id]?.n === 1, 'по-бърз втори играч');
  must((await post({ tok: 'Tp1', name: 'Ана', runs: { [w.id]: [61, w.car] } })).places?.[w.id]?.n === 2, 'по-бавното не сменя времето');
  must(!(await post({ tok: 'Tp3', name: 'Чужда', runs: { [w.id]: [50, 'petrohan'] } })).places?.[w.id], 'друга кола');
  must(!(await post({ tok: 'Tp3', name: 'Лъжа', runs: { [w.id]: [9, w.car] } })).places?.[w.id], 'невъзможно време');
  must(!(await post({ tok: 'Tp3', name: 'Стара', runs: { ['w' + (w.n - 1)]: [60, w.car] } })).places?.['w' + (w.n - 1)], 'минала седмица');
  must((await post({ tok: 'Tp1', name: 'Ана', runs: {}, ask: w.id })).places?.[w.id]?.time === 60.5, 'питане за място');
  const L = (await get(w.id)).list;
  must(L?.length === 2 && L[0].t === 58.25 && L[1].c === w.car, 'списък ' + JSON.stringify(L));
  must((await get('w1234')).why === 'STAGE', 'стара седмица в списъка');
  must((await post({ tok: 'Tp1', runs: { yazovira: [40, 'sokol'] }, all: 1 })).places?.yazovira?.n === 1, 'обикновените трасета още работят');
  console.log(bad ? 'турнир: ГРЕШКИ ' + bad : 'турнир: сървърът е наред, писта ' + w.st + ', кола ' + w.car);
} finally {
  S.kill();
  M.srv.close();
}
process.exit(bad ? 1 : 0);
