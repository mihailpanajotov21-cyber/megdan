// Преглежда запазеното и това, което праща другият телефон: повредено или непознато (от по-нова версия) става нормално, вместо да спре играта
import { CARS, carOf, FINS, RKFIN, RKRIM, STFIN, STRIM, STRIPES, STICKERS, RIDESTK } from './cars.js';
import { MS, msOf, stkOf } from './mastery.js';
import { STAGES } from './track.js';
import { VIEWS } from './views.js';
import { CUPS, BIG, dayNo } from './goals.js';
import { tidyKeys } from './keys.js';
import { save, TRACKS } from './store.js';
import { LANGS } from './lang.js';
import { TIMES, SLIDE_CAP } from './slide.js';
import { RANKS, seasonOf } from '../server/rank.js';

const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v, a, b, d) => (v === null || v === '' || !Number.isFinite(+v) ? d : Math.max(a, Math.min(b, Math.round(+v))));
const hex = v => (/^#[0-9a-f]{6}$/i.test(v) ? v : undefined);
const one = (v, list, d) => (list.includes(v) ? v : d);

// Име на играч: до 10 знака, без нови редове и управляващи знаци
export const tidyName = v => (typeof v === 'string' ? [...v.replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, 10).join('').trim() : '');
// имейл или нищо
export const tidyMail = v => (typeof v === 'string' && v.length <= 80 && /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(v.trim()) ? v.trim() : '');

// Най-честите сгрешени пощи: gmial.com, gmail.con, hotmial.com. Връща вероятния верен имейл или празно
const POSTS = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'icloud.com', 'live.com', 'proton.me', 'abv.bg', 'mail.bg', 'gmx.de', 'gmx.net', 'web.de', 'mail.ru', 'yandex.ru'];
const REAL = [...POSTS, 'ymail.com', 'mail.com', 'email.com', 'gmx.com', 'gmx.at', 'gmx.ch', 'me.com', 'mac.com', 'aol.com', 'msn.com', 'live.de', 'yahoo.de', 'hotmail.de', 'yandex.com', 'bk.ru', 'inbox.ru', 'list.ru'];
const far = (a, b) => {
  // колко букви се различават; две разменени съседни са една грешка
  const D = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) D[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) D[i][j] = Math.min(D[i][j], D[i - 2][j - 2] + 1);
    }
  return D[a.length][b.length];
};
export const likelyMail = v => {
  const [who, at] = v.toLowerCase().split('@');
  if (!at || REAL.includes(at)) return '';
  const best = POSTS.map(p => [far(at, p), p]).sort((a, b) => a[0] - b[0])[0];
  return best[0] <= (best[1].length > 8 ? 2 : 1) ? who + '@' + best[1] : '';
};

// Боите от преди 24.12.2026 и по-ярките, които ги смениха
const VIVID = {
  '#d3261c': '#e30613',
  '#e4702a': '#ff6a00',
  '#e9b13a': '#ffb400',
  '#d8d24a': '#f2e500',
  '#3f8f57': '#00a83c',
  '#1f6f6b': '#00a096',
  '#2467d6': '#0a5cff',
  '#1b2f63': '#0c2f9c',
  '#5b3a8c': '#6a1fd6',
  '#c2578f': '#ff2f92',
  '#5a3a26': '#7a3a10',
  '#9c1230': '#b4002c',
};
// Видът на една кола; id: коя е тя, защото наградите от Mastery стоят само на нейната
export function tidyTune(t, id) {
  if (!obj(t)) return {};
  const o = {};
  if (hex(t.paint)) {
    o.paint = VIVID[t.paint] || t.paint;
    const rk = [...RKFIN, STFIN].find(f => f.id === t.fin);
    if (rk) Object.assign(o, { paint: rk.c, fin: rk.id });
    else if (id && msOf(t.fin)?.car === id) Object.assign(o, { paint: MS[id].c, fin: t.fin });
    else if (FINS.some(f => f.id === t.fin)) o.fin = t.fin;
  }
  if (carOf(t.rim) || RKRIM.some(q => q.id === t.rim)) o.rim = t.rim;
  if ([...RKRIM, STRIM].some(q => q.id === t.rimF)) o.rimF = t.rimF;
  for (const k of ['rimC', 'cal', 'strC', 'numC', 'stkC', 'secC']) if (hex(t[k])) o[k] = (k === 'strC' && VIVID[t[k]]) || t[k];
  if (STRIPES.some(s => s.id === t.str)) o.str = t.str;
  if ([...STICKERS, ...RIDESTK].some(s => s.id === t.stk)) o.stk = t.stk;
  if (MS[id] && t.stk === stkOf(id)) o.stk = t.stk;
  if (MS[id] && t.acc) o.acc = 1;
  if (t.smk !== undefined) o.smk = int(t.smk, 0, 8, undefined); // цвят на пушека: осем цвята и дъга
  if (o.smk === undefined) delete o.smk;
  if (t.num !== undefined) o.num = int(t.num, -1, 99, -1);
  if (t.plate !== undefined) o.plate = one(t.plate, [0, 1, 2], 1);
  return o;
}

// Рангът: повреденото става начало. no: случаен номер на телефона; live: колко губя, ако двубоят прекъсне; got: последният сезон с взета награда;
// all: боите са от админ; pend: резултат срещу компютър, който чака връзка; warn: предупреден е, че е без акаунт
export function tidyRank(q) {
  const n = seasonOf(Date.now());
  q = obj(q) ? q : {};
  return {
    pts: int(q.pts, 0, 99999, 0),
    s: int(q.s, 0, n + 1, n),
    w: int(q.w, 0, 1e6, 0),
    l: int(q.l, 0, 1e6, 0),
    best: int(q.best, -1, RANKS.length - 1, -1),
    no: int(q.no, 1, 1e9, 0) || 1 + Math.floor(Math.random() * 1e9),
    live: int(q.live, 0, 45, 0),
    got: int(q.got, 0, n + 1, 0),
    warn: q.warn ? 1 : 0,
    all: q.all ? 1 : 0, // админът е отключил всички бои
    pend: obj(q.pend) ? { win: q.pend.win ? 1 : 0, time: +q.pend.time || 0, stage: String(q.pend.stage) } : null,
  };
}

export function tidy() {
  const o = save.opt,
    free = ['petrohan']; // колата, с която се започва: никога не липсва
  save.coins = int(save.coins, 0, 1e9, 0);
  save.races = int(save.races, 0, 1e9, 0);
  for (const k of ['tune', 'own', 'up', 'rec', 'cup', 'cups']) if (!obj(save[k])) save[k] = {};
  if (!obj(save.jobs)) save.jobs = { n: 0, last: '', list: [], top: {} };
  if (!obj(save.jobs.top)) save.jobs.top = {};
  const had = obj(save.won) ? save.won : {},
    won = (save.won = {});
  for (const c of CUPS) {
    // най-доброто място и започнатата купа
    const p = save.cups[c.id],
      q = save.cup[c.id],
      all = (v, f) => Array.isArray(v) && v.every(f);
    if (!(Number.isInteger(p) && p >= 1 && p <= 8)) delete save.cups[c.id];
    won[c.id] = int(had[c.id], 0, 1e6, save.cups[c.id] === 1 ? 1 : 0); // спечелените преди да се броят: поне един
    if (
      q &&
      !(
        all(q.who, i => Number.isInteger(i) && i >= 0 && i < 99) &&
        new Set(q.who).size === q.who.length &&
        all(q.pts, Number.isFinite) &&
        all(q.pace, Number.isFinite)
      )
    )
      delete save.cup[c.id];
  }
  if (!Array.isArray(save.adm)) save.adm = [];
  save.learn = save.learn ? 1 : 0;
  const b = obj(save.bd) ? save.bd : {},
    d = obj(b.day) ? b.day : {};
  save.bd = {
    km: Object.fromEntries(Object.entries(obj(b.km) ? b.km : {}).filter(([k, v]) => /^[a-z]{3,12}$/.test(k) && v > 0 && v < 1e12)),
    top: int(b.top, 0, 520, 0),
    day: { no: int(d.no, 0, 1e9, 0), n: int(d.n, 0, 1e5, 0), best: int(d.best, 0, 1e5, 0) },
  };
  // подаръкът и книжката: метри, победи, най-добро каране и денят на всеки печат
  save.gift = { no: int(save.gift?.no, 0, dayNo() + 1, 0) };
  const bk = obj(save.book) ? save.book : {};
  save.book = {};
  for (const c of CARS) {
    const q = bk[c.id];
    if (obj(q)) save.book[c.id] = { m: int(q.m, 0, 1e11, 0), w: int(q.w, 0, 1e6, 0), t: int(q.t, 0, 1e9, 0), d: int(q.d, 0, 1e9, 0), s: [0, 1, 2, 3].map(i => int(q.s?.[i], 0, dayNo() + 1, 0)) };
  }
  save.ms = Object.fromEntries(Object.entries(obj(save.ms) ? save.ms : {}).filter(([k]) => MS[k]).map(([k, v]) => [k, int(v, 0, 55, 0)]));
  save.tt = Object.fromEntries(Object.entries(obj(save.tt) ? save.tt : {}).filter(([k, q]) => STAGES.some(s => s.id === k) && Array.isArray(q) && q[0] > 0 && q[0] < 600 && carOf(q[1]) && !carOf(q[1]).secret));
  save.tops = Object.fromEntries(Object.entries(obj(save.tops) ? save.tops : {}).filter(([k, q]) => STAGES.some(s => s.id === k) && Number.isInteger(q?.n) && q.n >= 1 && q.n <= 100 && q.time > 0));
  // седмичните неща: турнирът, местата в него и возилата на Grandpa Pencho
  const wk = save.wk;
  if (!(obj(wk) && Number.isInteger(wk.n) && wk.t >= 0 && wk.t < 600)) delete save.wk;
  if (!(obj(save.wkOld) && Number.isInteger(save.wkOld.n) && save.wkOld.t > 0)) delete save.wkOld;
  if (save.won7) save.won7 = (Array.isArray(save.won7) ? save.won7 : []).filter(q => obj(q) && Number.isInteger(q.n) && q.p >= 1 && q.p <= 100 && q.t > 0).slice(0, 60);
  if (save.rides) save.rides = RIDESTK.map(q => q.ride).filter(k => Array.isArray(save.rides) && save.rides.includes(k));
  if (save.rw !== undefined && !Number.isInteger(save.rw)) delete save.rw;
  o.wk = one(o.wk, [0, 1, 2], 0);
  save.rk = tidyRank(save.rk);
  // купените трасета; където вече има рекорд, остава отворено
  if (Array.isArray(save.tracks)) save.tracks = [...new Set(save.tracks)].filter(id => STAGES.some(s => s.id === id));
  else save.tracks = Object.keys(TRACKS).length ? STAGES.map(s => s.id).filter(id => save.rec[id] || save.adm.length) : null; // а който е влизал в админ, има всичко
  // местата в Traffic: където вече е карал, остава отключено
  save.places = [...new Set(Array.isArray(save.places) ? save.places : Object.keys(save.bd.km))].filter(id => VIEWS.some(v => v.id === id));
  if (!obj(save.day)) save.day = { no: 0, n: 0 };
  save.topDay = Object.fromEntries(
    Object.entries(obj(save.topDay) ? save.topDay : {}).filter(([k, v]) => STAGES.some(s => s.id === k) && Number.isInteger(v)),
  );
  save.big = BIG.map(([n]) => n).filter(n => Array.isArray(save.big) && save.big.includes(n));
  save.slip = { no: int(save.slip?.no, 0, 1e9, 0), n: int(save.slip?.n, 0, SLIDE_CAP, 0) };
  save.cars = [...new Set([...free, ...(Array.isArray(save.cars) ? save.cars : obj(save.cars) ? Object.values(save.cars) : [])])].filter(carOf);
  if (!save.cars.includes(save.car)) save.car = free[0];
  for (const c of CARS) {
    if (save.tune[c.id]) save.tune[c.id] = tidyTune(save.tune[c.id], c.id);
    if (save.own[c.id] && !Array.isArray(save.own[c.id])) save.own[c.id] = [];
    const u = save.up[c.id];
    if (u) {
      const n = (save.up[c.id] = {}),
        adm = save.adm.includes(c.id) ? 3 : 0;
      for (const k of ['e', 't', 'b', 'h']) {
        n[k] = int(u[k], 0, 3, k === 'b' || k === 'h' ? adm : 0);
        n[k.toUpperCase()] = Math.max(n[k], int(u[k.toUpperCase()], 0, 3, 0)); // купената степен остава, и да караш с по-ниска
      }
    } // спирачките дойдоха по-късно: отключеното от админ ги получава
  }
  // пистите, които са сменили формата си: времената по старата вече не важат; roads: до коя смяна е стигнал записът
  if (!(save.roads >= 1)) for (const id of ['dyunite', 'gradat']) delete save.rec[id];
  // Между колите и Плъзгане вече се отключват с монети; който е играл преди това, си ги запазва
  if (!(save.roads >= 2) && save.t && Array.isArray(save.tracks)) save.tracks = [...new Set([...save.tracks, 'lunapark'])];
  // „Магистралата“ и „Насрещно“ вече ги няма: който ги е отключил, си получава монетите обратно
  if (save.roads === 2 && Array.isArray(save.tracks)) save.coins = (save.coins || 0) + (save.tracks.includes('magistralata') ? 1500 : 0) + (save.tracks.includes('nasreshto') ? 5000 : 0);
  save.roads = 3;
  for (const k in save.rec)
    for (const n of ['time', 'lap', 'score', 'pts120', ...TIMES.map(q => 'pts' + q)])
      if (save.rec[k]?.[n] !== undefined && !(save.rec[k][n] > 0 && Number.isFinite(save.rec[k][n]))) delete save.rec[k][n];
  for (const k in save.rec) {
    const r = save.rec[k];
    if (r?.pts120) {
      r.pts0 = Math.max(r.pts0 || 0, r.pts120);
      delete r.pts120;
    }
  } // рекордът от 2 минути важи и без край
  o.keys = tidyKeys(o.keys);
  o.steer = one(o.steer, ['arrows', 'wheel', 'tilt'], 'arrows');
  delete o.sens; // чувствителността на завиването вече я няма
  delete o.turn;
  o.q = one(o.q, ['auto', 'low', 'high'], 'auto');
  o.mode = one(o.mode, ['laps', 'race', 'top', 'traffic', 'drift', 'cup'], 'laps');
  o.time = o.time === 120 ? 0 : one(o.time, TIMES, TIMES[0]); // двете минути станаха безкрайно
  o.lvl = one(o.lvl, [0, 1, 2], 0);
  if (!o.cam) {
    // от 29 декември камерата по подразбиране е по-далече, а в Traffic от небето; друг избран изглед си остава
    if (!o.view) o.view = 1;
    o.viewT = 4;
    o.cam = 1;
  }
  o.view = one(o.view, [0, 1, 2, 3, 4], 1);
  o.viewT = one(o.viewT, [0, 1, 2, 3, 4], 4);
  o.rule = one(o.rule, ['eq', 'real'], 'eq');
  o.bots = one(o.bots, [0, 1, 2, 3], 0);
  o.name = tidyName(o.name);
  o.mail = tidyMail(o.mail);
  o.lang = one(o.lang, ['', ...LANGS.map(q => q[0])], '');
  o.riv = int(o.riv, 0, 7, 5);
  o.mute = !!o.mute;
  o.ghost = o.ghost !== false; // призракът
  o.line = o.line === true; // начертаната линия и извън „Рекорди“
  o.pad = int(o.pad * 10, 6, 12, 10) / 10; // размер на бутоните
  if (!obj(o.stage)) o.stage = {};
  for (const m of ['laps', 'race', 'traffic', 'drift']) {
    const L = STAGES.filter(s => s.mode === m && !s.gone).map(s => s.id);
    o.stage[m] = one(o.stage[m], L, L[0]);
  }
  o.stage.top = one(
    o.stage.top,
    STAGES.filter(s => s.mode === 'laps' || s.mode === 'race').map(s => s.id),
    'yazovira',
  );
  o.stage.cup = one(
    o.stage.cup,
    CUPS.map(c => c.id),
    CUPS[0].id,
  );
  if (o.duo && !STAGES.some(s => s.id === o.duo && (s.mode === 'laps' || s.mode === 'race'))) delete o.duo;
}
