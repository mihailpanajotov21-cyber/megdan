// робот кара от 1000 монети до Lightspeed: истинската физика, съперници и награди от играта
import fs from 'node:fs';
import { CARS, dims, stage, STAGES, R, drive, rubber, human, PEOPLE } from './lib.mjs';
import { rivalsFor, carOf } from '../js/cars.js';
const SHARE = eval(/const SHARE = (\[[^\]]*\])/.exec(fs.readFileSync('js/play.js', 'utf8'))[1]), PER = [30, 60, 120];
const pay = (l, n, p) => Math.round((PER[l] * (3 + n) * (SHARE[p - 1] || 0)) / 5) * 5;
const seed = +process.argv[2] || 1, mode = process.argv[3] || 'ladder', who = process.argv[4] || 'сръчен';
let r = seed * 7919; Math.random = () => (r = r * 16807 % 2147483647) / 2147483647;
const T = STAGES.filter(s => (s.mode === 'laps') && ['yazovira', 'letishte', 'karierata', 'solnitsite', 'dyunite'].includes(s.id) || s.id === 'predela');
const N = 7;
function race(own, c, lvl) {
  const S = stage(c), P = S.P, goal = P.closed ? P.line * 4 + c.laps * P.len : P.end * 4, ids = rivalsFor(own.id, N);
  const m = [...ids, own].map((car, i) => new R.Racer(car, dims[car.id], S, i)), me = m[N]; m[N - 1].boss = true; me.man = true;
  for (const q of S.things) { q.got = 0; q.lap = undefined; q.hit = 0; }
  let n = 0, t = 0, place = 0, walls = 0, gp = 0;
  while (!me.done && t < 400) {
    if (n++ % 4 === 0) for (const q of m) if (q !== me && !q.done) drive(q, m, lvl, R.DT * 4, me);
    human(me, S, PEOPLE[who], m);
    for (const q of m) {
      q.step(R.DT, { go: true, hands: q === me, rubber: q === me ? 0 : rubber(q, me, lvl) }); R.things(q, S, R.DT);
      if (q === me && q.wall) { walls++; } if (q.wall) q.wall = null;
      if (!q.done && q.S >= goal) { q.done = t; place++; if (q === m[N - 1]) gp = place; }
    }
    for (const q of S.things) if (q.got > 0) q.got = Math.max(0, q.got - R.DT);
    R.drafts(m, R.DT); t += R.DT;
  }
  return { place: me.done ? place : 8, t, walls, km: me.S / 1000, gp: gp && gp < place };
}
let coins = 1000, car = carOf('petrohan'), lvl = 0, up = 0, dn = 0, A = { races: 0, t: 0, km: 0, walls: 0, wins: 0, gp: 0, pl: Array(9).fill(0) }; const log = [];
const goal = carOf('musala').price;
while (A.races < 1500) {
  const c = T[Math.floor(Math.random() * T.length)], q = race(car, c, lvl), got = pay(lvl, N, q.place);
  coins += got; A.races++; A.t += q.t; A.km += q.km; A.walls += q.walls; A.pl[q.place]++; if (q.place === 1) A.wins++; if (q.gp) A.gp++;
  log.push([A.races, c.id, lvl, q.place, got, coins, car.id, +q.t.toFixed(1)]);
  if (q.place <= 2) { up++; dn = 0; } else if (q.place >= 6) { dn++; up = 0; } else up = dn = 0;
  if (up >= 2 && lvl < 2) { lvl++; up = 0; } if (dn >= 4 && lvl) { lvl--; dn = 0; }
  if (coins >= goal) break;
  if (mode === 'ladder') { const next = CARS.filter(x => !x.secret && x.price > car.price && x.price <= coins && x.price <= 60000).pop(); if (next) { coins -= next.price; car = next; console.log('кара', A.races, 'купува', next.name, 'остават', coins, 'ч', (A.t / 3600).toFixed(1)); } }
}
console.log(mode, who, 'карания', A.races, 'часове', (A.t / 3600).toFixed(1), 'км', Math.round(A.km), 'победи', A.wins, 'дядото пред него', A.gp, 'удари', A.walls, 'места', A.pl.slice(1).join(' '), 'монети', coins, 'по трудност', [0, 1, 2].map(l => log.filter(x => x[2] === l).length).join(' '));
fs.writeFileSync(`/home/claude/film6/career-${mode}-${seed}.json`, JSON.stringify({ A, log }));
