// Ranked: правила, намиране на съперник, точки, излизане, компютър, сезон, класация. node test/ranked.mjs
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import * as K from '../server/rank.js';
import { dirty, nick } from '../server/words.js';
import { mock } from './firemock.mjs';
const { WebSocket } = createRequire(new URL('../server/index.js', import.meta.url))('ws');
let bad = 0;
const ok = (n, c, x = '') => { if (!c) { bad++; console.log('НЕ!', n, x); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
// правилата
ok('рангове', [0, 99, 100, 250, 449, 450, 5000].map(K.rankOf).join() === '0,0,1,2,2,3,4');
ok('равни коли', K.change(500, true) === 30 && K.change(500, false) === -20);
ok('срещу по-бърза', K.change(500, true, 5) === 40 && K.change(500, false, 5) === -13 && K.change(500, true, -20) === 15 && K.change(500, false, -20) === -30);
ok('под нулата не се пада', K.change(7, false) === -7);
ok('компютър до Gold', K.change(440, true, 0, true) === 9 && K.change(449, true, 0, true) === 0 && K.change(500, false, 0, true) === 0 && K.change(100, true, 0, true) === 15);
ok('Ghost се брои като най-бързата', K.paceOf(34, 0) === K.LAST);
{ const q = { ...K.fresh(100), pts: 500, w: 3, l: 1, best: 3 }, r = K.roll(q, 101); ok('нов сезон', r.pts === 250 && r.gift.coins === 10000 && r.gift.s === 100 && r.w === 0 && r.best === 3, JSON.stringify(r)); ok('три месеца без игра', K.roll(q, 103).pts === 0); ok('без игра няма награда', K.roll({ ...q, w: 0, l: 0 }, 101).gift === null); }
ok('филтър', ['fuck', 'курва', 'p0rn', 'F.u.c.k', 'KKK'].every(dirty) && !['Mihail', 'Михаил', 'Dickson', 'Китара', 'Peacock', 'Габи'].some(dirty) && nick('fuck', 7) === 'Racer 1007');
// сървърът
const fire = mock(8130), env = { ...process.env, PORT: 8131, FIRE_BASE: 'http://localhost:8130', RANK_MAIL: 's@s.bg', RANK_PASS: 'x', RANK_FAST: '1', ORIGINS: '' };
const srv = spawn('node', ['server/index.js'], { env, stdio: ['ignore', 'pipe', 'inherit'] });
let log = '';
srv.stdout.on('data', d => { log += d; });
await wait(900);
ok('сървърът пази ранговете', /се пазят/.test(log), log);
class P {
  constructor(no) { this.no = no; this.got = []; this.ws = new WebSocket('ws://localhost:8131'); this.ws.on('message', d => { const s = d.toString(); if (s[0] !== '#') this.got.push(JSON.parse(s)); }); this.up = new Promise(r => this.ws.on('open', r)); }
  send(o) { this.ws.send(JSON.stringify(o)); }
  async next(t, ms = 3000) { const till = Date.now() + ms; while (Date.now() < till) { const i = this.got.findIndex(m => m.t === t); if (i >= 0) return this.got.splice(i, 1)[0]; await wait(20); } return null; }
  async in(o = {}) { await this.up; this.send({ t: 'rkin', no: this.no, name: 'P' + this.no, ...o }); return this.next('rkme'); }
}
const S = K.seasonOf(Date.now());
const a = new P(1), b = new P(2);
let r = await a.in({ tok: 'Tkid', me: { pts: 2500, s: S, w: 9, l: 0, best: 4 } });
ok('първи вход с акаунт: пренася до Gold', r?.acc === 1 && r.q.pts === 449 && r.q.best === 2, JSON.stringify(r));
r = await b.in({ me: { pts: 420, s: S, w: 1, l: 1, best: 2 } });
ok('без акаунт', r?.acc === 0 && r.q.pts === 420 && r.pos === 0, JSON.stringify(r));
a.send({ t: 'rkfind', cls: 5, eng: 0 }); b.send({ t: 'rkfind', cls: 6, eng: 0 });
let x = await a.next('room'), y = await b.next('room');
ok('двойка', x && y && x.code === y.code && x.rank.stage === y.rank.stage && x.rank.foe.name === 'P2' && y.rank.foe.pts === 449, JSON.stringify([x, y]));
const c = new P(3); await c.in(); c.send({ t: 'join', code: x.code }); ok('трети не влиза с код', !!(await c.next('none')));
a.send({ t: 'rkgo' }); b.send({ t: 'rkgo' }); await wait(50);
b.send({ t: 'rkdone', time: 500 }); ok('измислено време', (await b.next('rkbad'))?.why === 'TIME');
a.send({ t: 'rkdone', time: 5.2 }); b.send({ t: 'rkdone', time: 5.1 });
x = await a.next('rkend'); y = await b.next('rkend');
ok('по-малкото време печели', x?.win === 0 && y?.win === 1 && x.d === -19 && y.d === 28 && y.coins === 800 && x.coins === 100, JSON.stringify([x, y]));
await wait(80); ok('записан', +fire.docs.get('kid').pts.integerValue === 449 + x.d, JSON.stringify(fire.docs.get('kid')));
// излизане по средата
a.send({ t: 'rkfind', cls: 5 }); b.send({ t: 'rkfind', cls: 5 }); await a.next('room'); await b.next('room'); a.send({ t: 'rkgo' }); await wait(50); b.ws.terminate();
r = await a.next('rkend'); ok('който излезе, губи', r?.win === 1 && r.why === 'left' && r.d === 30, JSON.stringify(r));
// отказ преди старта
const d = new P(4); await d.in({ me: { pts: 450, s: S, w: 1, l: 0, best: 3 } });
a.send({ t: 'rkfind', cls: 5 }); d.send({ t: 'rkfind', cls: 5 }); await a.next('room'); await d.next('room'); d.send({ t: 'leave' });
ok('отказ преди старта', !!(await a.next('rkoff')) && !(await a.next('rkend', 300)));
// само един финишира: решава след кратко чакане
a.send({ t: 'rkfind', cls: 5 }); d.send({ t: 'rkfind', cls: 5 }); await a.next('room'); await d.next('room'); a.send({ t: 'rkgo' }); await wait(30); a.send({ t: 'rkdone', time: 3 });
x = await a.next('rkend', 4000); y = await d.next('rkend', 1000); ok('другият не е финиширал', x?.win === 1 && y?.win === 0 && y.d === -20, JSON.stringify([x, y]));
// далечни се чакат
const e = new P(5), f = new P(6); await e.in(); await f.in({ me: { pts: 360, s: S, w: 1, l: 0, best: 2 } });
e.send({ t: 'rkfind', cls: 0 }); f.send({ t: 'rkfind', cls: 0 }); ok('много различни рангове не веднага', !(await e.next('room', 2500))); ok('но след малко да', !!(await e.next('room', 9000))); await f.next('room'); f.send({ t: 'leave' }); await e.next('rkoff');
// компютър
e.send({ t: 'rkbot', on: 1 }); await wait(30); e.send({ t: 'rkbot', win: 1, time: 3, stage: 'predela' }); r = await e.next('rkend'); ok('победа срещу компютър', r?.bot && r.d === 15 && r.coins === 200, JSON.stringify(r));
e.send({ t: 'rkbot', win: 1, time: 3, stage: 'predela' }); ok('без начало не се брои', !(await e.next('rkend', 300)));
e.send({ t: 'rkbot', win: 1, late: 1, time: 3, stage: 'predela' }); ok('закъсняло веднъж', (await e.next('rkend'))?.d === 15); e.send({ t: 'rkbot', win: 1, late: 1, time: 3, stage: 'predela' }); ok('втори път не', !(await e.next('rkend', 300)));
// двама се помпат взаимно
let last; const g = new P(7), h = new P(8); await g.in(); await h.in();
for (let i = 0; i < 6; i++) { g.send({ t: 'rkfind', cls: 1 }); h.send({ t: 'rkfind', cls: 1 }); await g.next('room'); await h.next('room'); g.send({ t: 'rkgo' }); await wait(20); g.send({ t: 'rkdone', time: 1 }); h.send({ t: 'rkdone', time: 2 }); last = await g.next('rkend'); await h.next('rkend'); }
ok('след 5 пъти на ден точките спират', last?.d === 0 && last.same === 1 && last.q.pts === 150, JSON.stringify(last));
// нов сезон и награда, класация
fire.docs.set('old', { name: { stringValue: 'Стар' }, pts: { integerValue: '750' }, s: { integerValue: String(S - 1) }, w: { integerValue: '4' }, l: { integerValue: '2' }, best: { integerValue: '4' }, gift: { stringValue: '' }, r: { integerValue: String((S - 1) * 1e6 + 750) } });
const o = new P(9); r = await o.in({ tok: 'Told' }); ok('награда за стария сезон', r?.q.pts === 450 && r.q.gift?.coins === 20000 && r.pos === 2, JSON.stringify(r));
o.send({ t: 'rkgift', s: S - 1 }); await wait(100); ok('наградата е взета', fire.docs.get('old').gift.stringValue === '');
o.send({ t: 'rktop' }); r = await o.next('rktop'); ok('класация', r?.on && r.list.length === 2 && r.list[1].me === 1 && r.list[1].n === 'P9' && !JSON.stringify(r).includes('kid'), JSON.stringify(r));
// Топ 100 по трасета
const T = async (o, q = '') => { const r = await fetch('http://localhost:8131/times' + q, o && { method: 'POST', body: JSON.stringify(o) }); return { s: r.status, ...(await r.json()) }; };
r = await T({ tok: 'Tkid', name: 'Kid', runs: { predela: [50.5, 'zmey'], yazovira: [30, 'overkill'], koncheto: [5, 'zmey'] } }); ok('време: приема истинското, не и Ghost или измисленото', r.places?.predela?.n === 1 && r.places.predela.time === 50.5 && Object.keys(r.places).length === 1, JSON.stringify(r));
ok('рангът му си остава', fire.docs.get('kid').pts && fire.docs.get('kid').t_predela.integerValue === '50500');
r = await T({ tok: 'Tfast', name: 'fuck', runs: { predela: [44.123, 'musala'] } }); ok('първи', r.places?.predela?.n === 1, JSON.stringify(r));
r = await T({ tok: 'Tkid', name: 'Kid', runs: { predela: [52, 'zmey'] } }); ok('по-бавно не заменя', r.places?.predela?.n === 2 && r.places.predela.time === 50.5, JSON.stringify(r));
r = await T({ tok: 'Tkid', name: 'Kid', all: 1 }); ok('всички мои места', r.places?.predela?.n === 2, JSON.stringify(r));
r = await T(null, '?stage=predela'); ok('списък', r.list?.length === 2 && r.list[0].t === 44.123 && /^Racer/.test(r.list[0].n) && r.list[1].n === 'Kid' && r.list[1].c === 'zmey', JSON.stringify(r));
ok('без акаунт', (await T({ tok: 'x', runs: {} })).why === 'IN'); ok('няма такова трасе', (await T(null, '?stage=луна')).why === 'STAGE');
o.send({ t: 'rkfind', cls: 1 }); o.send({ t: 'rkstop' }); { const q = new P(11); r = await q.in({ tok: 'Tfast', me: { pts: 50, s: S, w: 1, l: 0, best: 0 } }); ok('има само време: в Ranked е нов', r?.acc === 1 && r.q.pts === 50, JSON.stringify(r)); await wait(80); ok('времето му остава след Ranked', fire.docs.get('fast').t_predela?.integerValue === '44123'); }
fire.deny(true); const z = new P(10); await z.up; z.send({ t: 'rkin', no: 10, name: 'z', tok: 'Tkid' }); ok('записът не се чете: не го губи', (await z.next('rkbad'))?.why === 'NET');
console.log(bad ? `Ranked: ${bad} грешки` : 'Ranked: всичко излиза');
srv.kill(); fire.srv.close(); process.exit(bad ? 1 : 0);
