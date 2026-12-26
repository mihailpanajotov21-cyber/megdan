// Ranked 1 срещу 1: опашка, двойки, кой е спечелил и колко точки носи.
// От телефона: {t:'rkin', tok, me, name, no} казва кой е (tok: пропускът от акаунта, me: рангът от телефона, ако няма акаунт);
//   {t:'rkfind', cls, eng} търси, {t:'rkstop'} спира; {t:'rkgo'} тръгнахме; {t:'rkdone', time} финиширах;
//   {t:'rkbot', on} започва срещу компютър, {t:'rkbot', win, time, stage} завърши; {t:'rktop'} класацията; {t:'rkgift', s} наградата от сезона е взета.
// Към телефона: {t:'rkme', q, pos, acc, left}; {t:'rkend', win, d, q, coins, bot, foe}; {t:'rkoff'} другият се отказа преди старта; {t:'rktop', list, pos}; {t:'rkbad'} нещо не е наред.
import * as base from './base.js';
import { apply, change, clamp, coinsFor, fresh, paceOf, RANKS, rankOf, roll, seasonEnd, seasonOf, STAGES } from './rank.js';
import { nick } from './words.js';

const now = () => Date.now();
const SAME = 5; // толкова пъти на ден двама души печелят точки един от друг: иначе двама приятели се качват взаимно
const BOTGAP = 25; // сек: по-кратко състезание срещу компютър няма
const LATE = 2500; // мс: толкова чака и другото време, преди да реши
const FAR = 420000; // мс: след толкова състезанието се разваля
const line = new Set(), // който чака
  games = new Map(), // код на стая -> двойка
  pairs = new Map(); // двама души -> { n, day }
const lates = new Map(); // кой кога е съобщил със закъснение
const FAST = !!process.env.RANK_FAST; // за проверките: без най-кратко време
const least = id => (STAGES[id] ? (FAST ? 0.1 : STAGES[id]) : Infinity);
const day = () => Math.floor(now() / 864e5);

// Колко не си пасват: рангът и колата тежат еднакво
export const apart = (a, b) => Math.abs(a.q.pts - b.q.pts) / 300 + Math.abs(a.pace - b.pace) / 2;
export const allowed = sec => (sec < 4 ? 1.2 : sec < 9 ? 2.5 : sec < 15 ? 5 : 99);

const num = (v, a, b) => (Number.isFinite(+v) ? clamp(Math.round(+v), a, b) : a);
// Рангът, който идва от телефона: без акаунт се вярва, но не влиза в класацията
const clean = (q, s) =>
  q && typeof q === 'object'
    ? { pts: num(q.pts, 0, 5000), s: num(q.s, s - 24, s), w: num(q.w, 0, 9999), l: num(q.l, 0, 9999), best: num(q.best, -1, RANKS.length - 1), gift: null }
    : fresh(s);

export function ranked({ send, seat, unseat }) {
  const tell = async ws => {
    const u = ws.u, q = u.q;
    let pos = 0;
    if (u.uid) pos = await base.place(q).catch(() => 0);
    send(ws, { t: 'rkme', q: { ...q, name: undefined }, pos, acc: u.uid ? 1 : 0, left: seasonEnd(q.s) - now(), nick: u.name });
  };
  const keep = u => {
    if (!u.uid) return;
    u.q.name = u.name;
    u.save = (u.save || Promise.resolve()).then(() => base.put(u.uid, u.q)).catch(e => console.log('Ranked: не се записа', e.message));
  };
  const turn = u => { // нов месец
    const q = roll(u.q, seasonOf(now()));
    if (q === u.q) return false;
    u.q = q;
    return true;
  };

  async function hello(ws, m) {
    if (ws.busy || ws.g) return;
    ws.busy = true;
    try {
      const s = seasonOf(now()), no = num(m.no, 0, 1e9), mine = clean(m.me, s);
      const u = { uid: '', name: nick(m.name, no), id: 'g' + no + '/' + ws.ip, q: mine };
      if (m.tok && base.base.on)
        try {
          const uid = await base.who(String(m.tok).slice(0, 4000));
          if (uid) {
            u.uid = u.id = uid;
            const q = await base.get(uid);
            // първи път с акаунт: рангът от телефона се пренася, но най-много до Gold
            u.q = q || { ...mine, pts: Math.min(mine.pts, RANKS[3].at - 1), best: Math.min(mine.best, 2) };
            if (!q || q.name !== u.name) keep(u);
          }
        } catch (e) {
          console.log('Ranked: вход', e.message);
          return send(ws, { t: 'rkbad', why: 'NET' }); // с акаунт, но записът не се чете: по-добре да пробва пак, отколкото да загуби ранга си
        }
      if (turn(u)) keep(u);
      ws.u = u;
      await tell(ws);
    } finally {
      ws.busy = false;
    }
  }

  const stop = ws => line.delete(ws);
  function pair(a, b) {
    stop(a);
    stop(b);
    const L = Object.keys(STAGES), stage = L[Math.floor(Math.random() * L.length)];
    const g = { men: [a, b], u: [a.u, b.u], stage, pace: [a.pace, b.pace], go: 0, done: [0, 0], at: now(), timer: 0, over: false };
    const card = i => ({ stage, foe: { name: g.u[1 - i].name, pts: g.u[1 - i].q.pts }, win: change(g.u[i].q.pts, true, g.pace[1 - i] - g.pace[i]), loss: change(g.u[i].q.pts, false, g.pace[1 - i] - g.pace[i]) });
    g.code = seat(a, b, card(0), card(1));
    if (!g.code) return [a, b].forEach(ws => find(ws));
    games.set(g.code, g);
    a.g = b.g = g;
  }
  function find(ws) {
    if (!ws.u || ws.g) return;
    turn(ws.u);
    ws.since = now();
    line.add(ws);
  }
  function match() {
    const L = [...line].sort((a, b) => a.since - b.since), used = new Set();
    for (const a of L) {
      if (used.has(a)) continue;
      const sec = (now() - a.since) / 1000;
      const b = L.filter(x => x !== a && !used.has(x) && x.u.id !== a.u.id && apart({ q: a.u.q, pace: a.pace }, { q: x.u.q, pace: x.pace }) <= allowed(Math.max(sec, (now() - x.since) / 1000)))
        .sort((x, y) => apart({ q: a.u.q, pace: a.pace }, { q: x.u.q, pace: x.pace }) - apart({ q: a.u.q, pace: a.pace }, { q: y.u.q, pace: y.pace }))[0];
      if (!b) continue;
      used.add(a).add(b);
      pair(a, b);
    }
  }
  const drop = g => {
    clearTimeout(g.timer);
    g.over = true;
    games.delete(g.code);
    for (const ws of g.men) if (ws.g === g) ws.g = null;
  };
  // i: кой печели
  function end(g, i, why = '') {
    if (g.over) return;
    drop(g);
    const k = [g.u[0].id, g.u[1].id].sort().join('|'), p = pairs.get(k), n = p?.day === day() ? p.n : 0;
    pairs.set(k, { day: day(), n: n + 1 });
    for (const j of [0, 1]) {
      const u = g.u[j], win = j === i, was = u.q.pts;
      const d = n >= SAME ? 0 : change(was, win, g.pace[1 - j] - g.pace[j]), coins = coinsFor(was, win);
      u.q = apply(u.q, d, win);
      keep(u);
      send(g.men[j], { t: 'rkend', win: win ? 1 : 0, d, coins, q: { ...u.q, name: undefined }, was, why, same: n >= SAME ? 1 : 0 });
    }
  }
  function judge(g) {
    const [a, b] = g.done;
    if (!a && !b) return;
    end(g, !b || (a && a <= b) ? 0 : 1);
  }
  function gone(ws) { // излезе или връзката му прекъсна
    stop(ws);
    const g = ws.g;
    if (!g) return;
    const i = g.men.indexOf(ws), other = g.men[1 - i];
    if (g.done[0] || g.done[1]) return judge(g); // вече има финиширал
    if (g.go) return end(g, 1 - i, 'left');
    drop(g); // още не са тръгнали: никой не губи, другият търси пак
    unseat(other);
    send(other, { t: 'rkoff' });
  }

  function got(ws, m) {
    if (m.t === 'rkin') return hello(ws, m);
    const u = ws.u, g = ws.g;
    if (!u) return send(ws, { t: 'rkbad', why: 'IN' });
    if (m.t === 'rkfind') {
      if (g) return;
      ws.pace = paceOf(m.cls, m.eng);
      return find(ws);
    }
    if (m.t === 'rkstop') return stop(ws);
    if (m.t === 'rkgo') { if (g) g.go ||= now(); return; }
    if (m.t === 'rkdone') {
      const time = +m.time, i = g ? g.men.indexOf(ws) : -1;
      if (!g || g.done[i]) return;
      // по-бързо от възможното или повече, отколкото е минало от старта: измислено, не се брои
      if (!(time >= least(g.stage)) || !g.go || time > (now() - g.go) / 1000 + 8) return send(ws, { t: 'rkbad', why: 'TIME' });
      g.done[i] = time;
      if (g.done[1 - i]) return judge(g);
      g.timer = setTimeout(judge, LATE, g);
      return;
    }
    if (m.t === 'rkbot') {
      if (m.on) { ws.bot = now(); return; }
      const long = (now() - ws.bot) / 1000, time = +m.time, late = !ws.bot && !!m.late && lates.get(u.id) !== day(); // late: връзката е прекъснала по средата; брои се веднъж на ден
      if (!ws.bot && !late) return;
      if (late) lates.set(u.id, day());
      const win = !!m.win && time >= least(m.stage) && (late || long >= Math.max(FAST ? 0 : BOTGAP, time - 8));
      ws.bot = 0;
      const was = u.q.pts, d = change(was, win, 0, true), coins = coinsFor(was, win, true);
      u.q = apply(u.q, d, win);
      keep(u);
      return send(ws, { t: 'rkend', bot: 1, win: win ? 1 : 0, d, coins, q: { ...u.q, name: undefined }, was });
    }
    if (m.t === 'rkgift') {
      if (u.q.gift && u.q.gift.s === +m.s) { u.q = { ...u.q, gift: null }; keep(u); }
      return;
    }
    if (m.t === 'rktop') return best(ws);
  }
  let list = { at: 0, s: 0, L: [] };
  async function best(ws) {
    const s = seasonOf(now());
    if (base.base.on && (list.s !== s || now() - list.at > 60000))
      try { list = { at: now(), s, L: (await base.top(s)).map(q => ({ id: q.uid, n: nick(q.name), p: q.pts, w: q.w })) }; } catch { /* остава старата */ }
    send(ws, { t: 'rktop', on: base.base.on ? 1 : 0, list: list.L.map(({ id, ...q }) => (id === ws.u.uid ? { ...q, me: 1 } : q)), pos: ws.u.uid ? await base.place(ws.u.q).catch(() => 0) : 0 });
  }
  setInterval(match, 1000).unref?.();
  setInterval(() => {
    for (const g of games.values()) if (now() - g.at > FAR) { const L = g.men; drop(g); for (const ws of L) send(ws, { t: 'rkend', win: 0, d: 0, coins: 0, q: { ...ws.u.q, name: undefined }, was: ws.u.q.pts, why: 'void' }); }
    for (const [k, d] of lates) if (d !== day()) lates.delete(k);
    for (const [k, p] of pairs) if (p.day !== day()) pairs.delete(k);
  }, 15000).unref?.();
  return { got, gone, games, line };
}
