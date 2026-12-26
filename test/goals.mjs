// Мисии, задача за деня и купи: смятат ли се вярно и изпълними ли са. node test/goals.mjs [повторения]
globalThis.localStorage = { getItem: () => null, setItem() {} };
import { CARS, dims, stage, STAGES, R, drive, rubber, human, PEOPLE } from './lib.mjs';
import { rivalsFor } from '../js/cars.js';
import { save } from '../js/store.js';
import * as G from '../js/goals.js';
let bad = 0;
const must = (ok, x) => { if (!ok) { bad++; console.log('ГРЕШКА:', x); } };
const RealDate = Date;
const setDay = (y, m, d, h = 12) => { globalThis.Date = class extends RealDate { constructor(...a) { a.length ? super(...a) : super(y, m, d, h); } static now() { return new RealDate(y, m, d, h).getTime(); } }; };

// --- мисии: 4000 секунди каране със случайни случки
{
  const T = { score: 0, combo: 0, k: 1, dist: 0 }, play = { S: { id: 'magistralata' }, traffic: T };
  save.day = { no: G.dayNo(), n: 1 };
  const kinds = {}, start = save.coins;
  let sum = 0, done = 0, last = '';
  for (let run = 0; run < 120; run++) {
    if (run === 40) save.rec.nasreshto = { score: 5 };
    Object.assign(T, { score: 0, combo: 0, dist: 0 });
    const w = new G.Watch(play), m = { sp: 80, inp: { b: 0 } };
    let ct = 0;
    for (let t = 0; t < 70; t += 1 / 30) {
      const ev = [], dt = 1 / 30;
      T.k = run > 40 && Math.sin(t * .2 + run) > .4 ? 2 : 1; T.wrong = T.k > 1;
      if (Math.random() < .007) { T.combo = Math.min(9, T.combo + 1); ct = 4; T.score += 100; ev.push({ k: 'near', big: Math.random() < .2, anti: T.k > 1 }); }
      if (Math.random() < .004) ev.push({ k: 'gate' });
      if (Math.random() < .0015) { ev.push({ k: 'hit' }); T.combo = 0; }
      if ((ct -= dt) < 0) T.combo = 0;
      m.inp.b = Math.random() < .002 ? 1 : 0;
      m.sp = 78 + 10 * Math.sin(t * .13 + run);
      T.score += m.sp * dt * 2;
      T.dist += m.sp * dt;
      for (const a of w.road(dt, m, T, ev, { flash: Math.random() < .006, boost: Math.random() < .004 })) {
        sum += a.coins; done++; kinds[a.job.k] = (kinds[a.job.k] || 0) + 1;
        must(G.COINS.includes(a.coins), 'награда ' + a.coins);
        must(a.job.k !== save.jobs.list[0].k && !save.jobs.list.some(j => j.k === a.job.k), 'същият вид се върна веднага: ' + a.job.k);
        last = a.job.k;
      }
      must(save.jobs.list.length === 3 && new Set(save.jobs.list.map(j => j.k)).size === 3, 'не са три различни');
      must(save.jobs.list.filter(j => G.JOBS[j.k].two).length < 2, 'две мисии за насрещното');
      if (run < 40) must(!save.jobs.list.some(j => G.JOBS[j.k].two), 'насрещна мисия, преди да е карал там');
      for (const j of save.jobs.list) { const q = G.jobPart(j, w); must(q.part >= 0 && q.part <= 1 && !/NaN|undefined/.test(q.text + G.jobText(j)), JSON.stringify(j) + q.text); }
    }
  }
  must(save.coins - start === sum, 'монетите не излизат');
  console.log('мисии: изпълнени', done, 'за 120 карания, монети', sum, 'видове', Object.keys(kinds).length, 'от', Object.keys(G.JOBS).length, JSON.stringify(kinds));
  console.log('най-доброто в едно каране', JSON.stringify(save.jobs.top), 'сегашни:', save.jobs.list.map(j => G.jobText(j) + ' ' + G.jobPay(j)).join('; '));
  save.jobs = { n: 3, last: '', list: [{ k: 'няма', i: 0 }, { k: 'near', i: 7 }, null] };
  must(G.jobs().length === 3 && G.jobs().every(j => G.JOBS[j.k]), 'повредени мисии');
}
// --- задача за деня: поредица, прекъсване, седмица, полунощ
{
  const track = () => { const q = G.today(); return { S: { id: q.st }, traffic: q.st === 'magistralata' ? { score: 0, combo: 0, k: 1, dist: 0 } : null }; };
  let jobs = 0; // понякога в същото каране излиза и мисия
  const doIt = () => { jobs = 0; const p = track(), w = new G.Watch(p), q = G.today(); if (p.traffic) { p.traffic.score = 9e4; p.traffic.dist = 1e6; p.traffic.combo = 9; w.s.near = 99; return w.road(.01, { sp: 50, inp: { b: 0 } }, p.traffic, [], {}).filter(a => a.day || ((jobs += a.coins), false)); } Object.assign(w.s, { drift: 999, pick: 99, wall: 0 }); return w.finish(1, q.riv || 7); };
  save.day = { no: 0, n: 0 };
  const seen = new Set();
  let line = '';
  for (let d = 1; d <= 30; d++) {
    setDay(2026, 11, d, d % 2 ? 12 : 23);
    seen.add(G.today().say());
    must(!G.dayDone(), 'денят започва готов');
    if (d === 12) continue; // пропуснат ден
    const c = save.coins, a = doIt();
    must(a.length === 1 && save.coins - c === 500 + (a[0].extra || 0) + jobs, 'награда на ' + d);
    line += a[0].n + (a[0].extra ? '! ' : ' ');
    must(G.dayDone() && doIt().length === 0, 'задачата се плати два пъти');
  }
  console.log('дни поред през месеца (пропуснат 12-и):', line, '| различни задачи', seen.size);
  must(line.trim() === '1 2 3 4 5 6 7! 1 2 3 4 1 2 3 4 5 6 7! 1 2 3 4 5 6 7! 1 2 3 4', 'поредицата');
  setDay(2027, 0, 1);
  must(G.streak() === 0, 'поредицата е жива след пропуснат ден');
  setDay(2027, 2, 28, 1); const n0 = G.dayNo(); setDay(2027, 2, 29, 1); must(G.dayNo() === n0 + 1, 'смяна на часа');
  globalThis.Date = RealDate;
}
// --- купи
for (const c of G.CUPS) {
  const t = {};
  must(c.st.every(id => STAGES.some(s => s.id === id && s.mode !== 'traffic' && s.mode !== 'drift')) && new Set(c.st).size === 4, 'трасета на ' + c.id);
  for (let k = 0; k < 300; k++) {
    let q = G.cupRun(c.id, true), s;
    must(q.i === 0 && new Set(q.who).size === 7 && q.who.every(i => i >= 0 && i < 8) && q.who[6] === 0, 'съперници');
    for (let i = 0; i < 4; i++) {
      const order = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - .5);
      s = G.cupScore(c.id, q, order);
      must(s.end === (i === 3) && s.table.reduce((a, r) => a + r.p, 0) === 39 * (i + 1), 'точки');
      if (!s.end) { save.cup = JSON.parse(JSON.stringify(save.cup)); q = G.cupRun(c.id, true); must(q.i === i + 1, 'продължаване'); }
    }
    must(!save.cup[c.id] && s.coins > 0 && s.coins === G.cupPrize(c, s.place) && G.cupPrize(c, 1) === c.prize && G.cupPrize(c, 2) === c.prize / 2, 'награда ' + s.coins + ' за ' + s.place);
    t[s.place] = (t[s.place] || 0) + 1;
  }
  must(save.cups[c.id] === 1, 'най-добро място');
}
console.log('купи: сметките излизат', bad ? 'НЕ' : 'да');

// --- изпълними ли са задачите с безплатна кола: човекът от test/lib.mjs срещу неделни шофьори
const K = +(process.argv[2] ?? 3);
if (K) for (const [i, q] of G.DAYS.entries()) {
  if (q.st === 'magistralata') continue;
  const c = STAGES.find(s => s.id === q.st), S = stage(c), P = S.P, goal = P.closed ? P.line * 4 + c.laps * P.len : P.end * 4, N = q.riv || 5, out = [];
  for (const who of ['сръчен', 'обикновен', ...(q.k === 'drift' ? ['плъзгач'] : [])]) {
    let ok = 0; const st = { drift: 0, pick: 0, wall: 0, place: 0 };
    for (let k = 0; k < K; k++) {
      const own = CARS[k % 3], m = [...rivalsFor(own.id, N), own].map((car, j) => new R.Racer(car, dims[car.id], S, j)), me = m[N], w = { drift: 0, pick: 0, wall: 0 };
      if (N) m[N - 1].boss = true;
      for (const o of S.things) { o.got = 0; o.lap = undefined; o.hit = 0; }
      let n = 0, t = 0, place = 0;
      while (!me.done && t < 400) {
        if (n++ % 4 === 0) for (const o of m) if (o !== me && !o.done) drive(o, m, 0, R.DT * 4, me);
        human(me, S, PEOPLE[who], m);
        for (const o of m) {
          o.step(R.DT, { go: true, hands: o === me, rubber: o === me ? 0 : rubber(o, me, 0) });
          const e = R.things(o, S, R.DT);
          if (o === me) { if (e) w.pick++; if (me.wall) { if (me.wall.vn > 1.2) w.wall++; me.wall = null; } if (me.dr && me.sp > 11) w.drift += R.DT; }
          if (!o.done && o.S >= goal) { o.done = t; place++; if (o === me) st.place += place / K; }
        }
        for (const o of S.things) if (o.got > 0) o.got = Math.max(0, o.got - R.DT);
        R.drafts(m, R.DT);
        t += R.DT;
      }
      for (const x of ['drift', 'pick', 'wall']) st[x] += w[x] / K;
      if ({ top: place <= 3, win: place === 1, drift: w.drift >= q.n, pick: w.pick >= q.n, wall: !w.wall }[q.k]) ok++;
    }
    out.push(`${who} ${ok}/${K} (място ${st.place.toFixed(1)}, плъзгане ${st.drift.toFixed(0)} сек, вихрушки ${st.pick.toFixed(1)}, стени ${st.wall.toFixed(1)})`);
  }
  console.log(String(i).padStart(2), q.say(), '|', out.join('; '));
}
process.exitCode = bad ? 1 : 0;
