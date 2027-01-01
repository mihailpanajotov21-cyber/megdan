// Mastery: колко точки носи всяка победа, кога се вдига нивото и стоят ли наградите само на своята кола. node test/mastery.mjs
globalThis.localStorage = { getItem: () => null, setItem() {} };
import { CARS } from '../js/cars.js';
import { save, joinMs } from '../js/store.js';
import { tidy, tidyTune } from '../js/tidy.js';
import { MS, stkOf } from '../js/mastery.js';
import * as M from '../js/levels.js';
let bad = 0;
const must = (ok, x) => { if (!ok) { bad++; console.log('ГРЕШКА:', x); } };
tidy();
save.cars = CARS.map(c => c.id);
must(CARS.every(c => MS[c.id]?.paint && MS[c.id].add), 'кола без награди');
must(new Set(CARS.map(c => stkOf(c.id))).size === CARS.length, 'два еднакви номера на стикер');
must(M.levelOf(0) === 0 && M.levelOf(1) === 1 && M.levelOf(2) === 1 && M.levelOf(3) === 2 && M.levelOf(54) === 9 && M.levelOf(55) === 10 && M.levelOf(999) === 10, 'нивата');
const run = (o, r, v) => M.mastered({ o: { car: 'zmey', ...o } }, { place: 1, time: 60, rows: [1, 2], ...r }, v);
const n = (o, r, v) => { const a = M.ptsOf('zmey'); run(o, r, v); return M.ptsOf('zmey') - a; };
must(n({}, {}) === 1, 'победа');
must(n({}, { place: 2 }) === 0, 'второ място');
must(n({}, { rows: [1] }) === 0, 'каране сам');
must(n({}, { time: 0 }) === 0, 'не е финиширал');
must(n({}, { net: 1 }) === 1 && n({}, { net: 1, cut: 1 }) === 0, 'онлайн');
must(n({ rank: 1 }, { net: 1 }) === 0, 'Ranked без присъда');
must(n({ rank: 1 }, { net: 1, place: 2 }, { win: 1 }) === 2, 'Ranked победа');
must(n({ rank: 1 }, { net: 1 }, { win: 0 }) === 0, 'Ranked загуба');
must(n({ rank: 1 }, { net: 1 }, { win: 1, why: 'void' }) === 0, 'Ranked без победител');
must(n({ duel: 1 }, {}) === 2 && n({ duel: 1 }, { place: 2 }) === 0, 'Ranked срещу компютър');
for (const k of ['traffic', 'slide', 'trial', 'learn']) must(n({}, { [k]: 1 }) === 0, k);
must(n({ wk: 1 }, {}) === 0, 'турнирът е с обща кола');
{ const p = { o: { car: 'hala' } }, r = { place: 1, time: 60, rows: [1, 2] }; for (let i = 0; i < 5; i++) M.mastered(p, r); must(M.ptsOf('hala') === 1, 'едно каране се брои повече от веднъж'); }
{ const got = []; let k = 0; save.ms.tok = 0; while (M.level('tok') < 10 && k++ < 99) { const q = M.mastered({ o: { car: 'tok' } }, { place: 1, time: 1, rows: [1, 2] }); got.push(...M.fresh(q).map(g => g.ms + g.l)); must(!M.fresh(q).length, 'наградата излиза два пъти'); } must(k === 55 && got.join() === 'stk3,tag5,acc7,fin10', 'наградите: ' + k + ' ' + got); run({ car: 'tok' }, {}); must(M.ptsOf('tok') === 55, 'над последното ниво'); }
const t = { paint: '#ffffff', fin: 'ms-zmey', stk: stkOf('zmey'), acc: 1 };
must(JSON.stringify(tidyTune(t, 'zmey')) === JSON.stringify({ paint: MS.zmey.c, fin: 'ms-zmey', stk: stkOf('zmey'), acc: 1 }), 'своята кола');
must(!('stk' in tidyTune(t, 'tok')) && !tidyTune(t, 'tok').fin && !('stk' in tidyTune(t)), 'наградите минаха на чужда кола');
must(JSON.stringify(joinMs({ a: 3, b: 1 }, { b: 4 })) === '{"a":3,"b":4}', 'сливането на два записа');
save.ms = { zmey: 900, няма: 4, tok: 'x' }; tidy(); must(save.ms.zmey === 55 && !('няма' in save.ms) && save.ms.tok === 0, 'повреден запис');
console.log('mastery:', CARS.length, 'коли,', bad ? bad + ' грешки' : 'всичко е вярно');
process.exitCode = bad ? 1 : 0;
