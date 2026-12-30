// Цели извън самото състезание: мисии между колите, задача за деня и трофеи
import { save, store, money, hasTrack } from './store.js';
import { STAGES } from './track.js';
import { t, dec } from './lang.js';
import { SLIDE_CAP } from './slide.js';

const rnd = Math.random,
  pick = l => l[Math.floor(rnd() * l.length)];
const mix = l => {
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
};
const nameOf = id => t(STAGES.find(s => s.id === id).name);

// ---------------------------------------------------------------- мисии
// Три наведнъж. n: колко трябва за всяка от четирите трудности; run: да стане в едно каране, иначе се събира с дните;
// km: брои се в метри, показва се в километри; two: има я само на пътя с насрещни коли
export const COINS = [150, 300, 450, 600];
export const JOBS = {
  combo: { n: [3, 5, 7, 9], run: 1, say: n => t('Размини се на косъм {0} пъти подред', n) },
  near: { n: [15, 30, 50, 80], say: n => t('Размини се на косъм общо {0} пъти', n) },
  free: { n: [2, 3, 5, 8], run: 1, km: 1, say: n => t('Измини {0} км без спирачка', n) },
  dist: { n: [3, 5, 8, 12], run: 1, km: 1, say: n => t('Измини {0} км в едно каране', n) },
  drive: { n: [10, 20, 35, 50], km: 1, say: n => t('Измини общо {0} км', n) },
  score: { n: [4000, 8000, 14000, 22000], run: 1, say: n => t('Събери {0} точки в едно каране', money(n)) },
  fast: { n: [15, 30, 45, 60], run: 1, say: n => t('Карай {0} секунди поред над 250 км/ч', n) },
  clean: { n: [2, 4, 7, 10], run: 1, km: 1, say: n => t('Измини {0} км, без да закачиш кола', n) },
  flash: { n: [5, 10, 15, 25], say: n => t('Накарай {0} коли да се дръпнат с фаровете', n) },
  big: { n: [2, 4, 6, 9], say: n => t('Размини се на косъм с {0} камиона или автобуса', n) },
  gate: { n: [2, 4, 7, 10], say: n => t('Мини {0} пъти между две коли', n) },
  anti: { n: [1, 2, 4, 6], run: 1, km: 1, two: 1, say: n => t('Карай {0} км в насрещното в едно каране', n) },
  face: { n: [5, 10, 18, 30], two: 1, say: n => t('Размини се на косъм с {0} насрещни коли', n) },
};
const FAST = 250 / 3.6;
const okJob = j => Object.hasOwn(JOBS, j?.k) && [0, 1, 2, 3].includes(j.i);

export const short = n => (n < 1e6 ? n / 1000 + 'K' : n / 1e6 + 'M'); // 100K, 1M
// Коя мисия е най-близо до края: нея показва дръжката горе. При 60% от следващата голяма награда показва нея
export function nearJob(W, score, was) {
  const L = jobs().map(j => ({ j, id: j.k + j.i, ...jobPart(j, W), say: jobText(j), pay: jobPay(j) })),
    b = bigNext();
  if (b && score >= b[0] - 40000) L.push({ id: 'big' + b[0], part: (score - b[0] + 100000) / 100000 - 0.1, text: t('{0} от {1}', short(Math.floor(score / 1000) * 1000), short(b[0])), say: t('{0} точки', money(b[0])), pay: b[1] });
  const top = L.reduce((a, c) => (c.part > a.part ? c : a)),
    old = L.find(q => q.id === was);
  return old && top.part < old.part + 0.12 ? old : top; // не сменя заради дреболия
}

// Нова мисия на място s (0 лека, 1 средна, 2 трудна): друг вид от сегашните и от току-що изпълнената.
// Щом трябва да стане в едно каране, иска най-много с 20% повече от най-доброто ти досега, за да е винаги по силите ти.
function newJob(J, s, done = []) {
  const cur = J.list.map(j => j.k),
    two = !!save.rec.nasreshto,
    from = J.n < 4 ? [0, 0, 1][s] : s;
  const k = pick(Object.keys(JOBS).filter(k => !cur.includes(k) && !done.includes(k) && k !== J.last && (!JOBS[k].two || (two && !cur.some(c => JOBS[c].two))))),
    d = JOBS[k];
  let i = from + (rnd() < 0.5 ? 1 : 0);
  if (d.run) while (i > 0 && d.n[i] * (d.km ? 1000 : 1) > (J.top?.[k] || 0) * 1.2) i--;
  return { k, i, p: 0 };
}
export function jobs() {
  // текущите три
  const J = save.jobs;
  J.list = (Array.isArray(J.list) ? J.list : []).filter(okJob).slice(0, 3);
  if (!J.top) J.top = {};
  while (J.list.length < 3) J.list.push(newJob(J, J.list.length));
  return J.list;
}
export const jobNeed = j => JOBS[j.k].n[j.i] * (JOBS[j.k].km ? 1000 : 1);
export const jobText = j => JOBS[j.k].say(JOBS[j.k].n[j.i]);
export const jobPay = j => COINS[j.i];
// Докъде е стигнала: дял и надпис. live: броячите от сегашното каране
export function jobPart(j, live) {
  const d = JOBS[j.k],
    v = Math.min(jobNeed(j), (d.run ? live?.get(j) : j.p) || 0),
    f = d.km ? n => dec((Math.floor(n / 100) / 10).toFixed(1)) : n => money(Math.floor(n));
  return { part: v / jobNeed(j), text: d.km ? t('{0} от {1} км', f(v), d.n[j.i]) : t('{0} от {1}', f(v), f(jobNeed(j))) };
}

// ---------------------------------------------------------------- задача за деня
// Една на ден, еднаква за всички. mode и st: къде се кара; riv: най-малко съперници
export const DAY_COINS = 500,
  WEEK_COINS = 3000,
  WEEK = 7;
const TOP3 = st => ({ st, k: 'top', riv: 7, say: () => t('Завърши в първите трима на „{0}“ срещу 7 съперници', nameOf(st)) });
const WIN = st => ({ st, k: 'win', riv: 5, say: () => t('Спечели на „{0}“ срещу поне 5 съперници', nameOf(st)) });
const DRIFT = (st, n) => ({ st, k: 'drift', n, say: () => t('Плъзгай се общо {0} секунди в едно състезание на „{1}“', n, nameOf(st)) });
const SPIN = (st, n) => ({ st, k: 'pick', n, say: () => t('Вземи {0} вихрушки в едно състезание на „{1}“', n, nameOf(st)) });
const WALL = st => ({ st, k: 'wall', say: () => t('Завърши „{0}“, без да удариш стена', nameOf(st)) });
const ROAD = (k, n, say) => ({ st: 'magistralata', k, n, say: () => say(n) });
export const DAYS = [
  TOP3('predela'),
  ROAD('near', 10, n => t('Размини се на косъм {0} пъти в едно каране между колите', n)),
  WIN('yazovira'),
  SPIN('okolovrastno', 4),
  ROAD('dist', 4, n => t('Измини {0} км в едно каране между колите', n)),
  TOP3('kaliakra'),
  DRIFT('letishte', 15),
  ROAD('combo', 4, n => t('Размини се на косъм {0} пъти подред между колите', n)),
  WIN('koncheto'),
  WALL('kaliakra'),
  ROAD('score', 6000, n => t('Събери {0} точки в едно каране между колите', money(n))),
  TOP3('karierata'),
  SPIN('yazovira', 5),
  WIN('predela'),
  ROAD('near', 14, n => t('Размини се на косъм {0} пъти в едно каране между колите', n)),
  TOP3('defileto'),
  DRIFT('predela', 12),
  WIN('letishte'),
  ROAD('dist', 5, n => t('Измини {0} км в едно каране между колите', n)),
  WALL('okolovrastno'),
  WIN('okolovrastno'),
];
// Поредният номер на деня по часовника на телефона
// Дневните неща (задачата, лимитът от „Плъзгане“, наградата за рекорд) се обновяват в 10:00 българско време, за всички по света в един и същи миг
const HOUR = 36e5,
  RESET = 10;
function sofia(ms) {
  // с колко часа е напред България: 3 през лятното време (от последната неделя на март до последната на октомври, в 01:00 по Гринуич), иначе 2
  const y = new Date(ms).getUTCFullYear(),
    last = m => {
      const d = new Date(Date.UTC(y, m + 1, 0, 1));
      return d.getTime() - d.getUTCDay() * 24 * HOUR;
    };
  return ms >= last(2) && ms < last(9) ? 3 : 2;
}
export const dayNo = (d = new Date()) => {
  const ms = +d;
  return Math.floor((ms + (sofia(ms) - RESET) * HOUR) / (24 * HOUR));
};
// Колко остава до следващото обновяване: „13:05:09“
export function nextDay(d = new Date()) {
  const noon = (dayNo(d) + 1) * 24 * HOUR + RESET * HOUR,
    s = Math.max(0, Math.ceil((noon - sofia(noon - 2 * HOUR) * HOUR - d) / 1000)),
    z = v => String(v).padStart(2, '0');
  return z(Math.floor(s / 3600)) + ':' + z(Math.floor(s / 60) % 60) + ':' + z(s % 60);
}
export const today = () => DAYS[dayNo() % DAYS.length];
export const opened = id => hasTrack(id) || (!dayDone() && today().st === id); // трасето на задачата за деня днес е отворено за всички
// До 24.12.2026 денят започваше в полунощ по телефона: направеното сутринта тогава е с един ден напред и се брои
const sameDay = no => no === dayNo() || no === dayNo() + 1;
export const dayDone = () => sameDay(save.day.no);
export const streak = () => (save.day.no >= dayNo() - 1 ? save.day.n : 0); // колко дни поред, докато не се прекъсне
function dayAward(no) {
  // no: денят, в който е започнато карането, за да не се брои за утрешната задача, ако междувременно мине 10:00
  const n = ((save.day.no >= no - 1 ? save.day.n : 0) % WEEK) + 1;
  save.day = { no, n };
  return { day: true, n, coins: DAY_COINS, extra: n === WEEK ? WEEK_COINS : 0 };
}

// ---------------------------------------------------------------- броене по време на каране
export class Watch {
  constructor(play) {
    this.play = play;
    this.r = new Map(); // мисия от едно каране -> докъде е
    this.day = dayNo();
    this.task = dayDone() ? null : today();
    if (this.task && this.task.st !== play.S.id && !(play.traffic && this.task.st === 'magistralata')) this.task = null;
    this.s = { near: 0, run: 0, combo: 0, drift: 0, pick: 0, wall: 0 };
    this.done = []; // изпълненото в това каране
    this.c = { combo: 0, free: 0, dist: 0, score: 0, fast: 0, clean: 0, anti: 0 }; // същите броячи от началото на карането, за най-доброто досега
    jobs();
  }
  pay(l) {
    for (const a of l) save.coins += a.coins + (a.extra || 0);
    if (l.length) {
      this.done.push(...l);
      store();
    }
    return l;
  }
  get(j) {
    return this.r.get(j) || 0;
  }
  add(j, v) {
    JOBS[j.k].run ? this.r.set(j, this.get(j) + v) : (j.p = (j.p || 0) + v);
  }

  // Една стъпка между колите. ev: случките от Traffic.step; f: { flash } какво е пуснал сега
  road(dt, m, T, ev, f) {
    const S = this.s,
      d = Math.max(0, m.sp) * dt,
      near = ev.filter(e => e.k === 'near'),
      hit = ev.some(e => e.k === 'hit' || e.k === 'crash' || e.k === 'slam'),
      got = T.score - (this.last || 0),
      out = [];
    this.last = T.score;
    const c = this.c,
      best = save.jobs.top;
    c.combo = T.combo;
    c.free = m.inp.b > 0.1 ? 0 : c.free + d;
    c.dist += d;
    c.score = T.score;
    c.fast = m.sp < FAST ? 0 : c.fast + dt;
    c.clean = hit ? 0 : c.clean + d;
    c.anti += T.wrong ? d : 0;
    for (const k in c) if (c[k] > (best[k] || 0)) best[k] = Math.round(c[k] * 10) / 10;
    S.near += near.length;
    S.run = Math.max(S.run, T.combo);
    for (const j of save.jobs.list) {
      const zero = () => this.r.set(j, 0);
      if (j.k === 'combo') {
        if (near.length) this.add(j, near.length);
        else if (!T.combo) zero();
      } else if (j.k === 'near') this.add(j, near.length);
      else if (j.k === 'free') m.inp.b > 0.1 ? zero() : this.add(j, d);
      else if (j.k === 'dist' || j.k === 'drive') this.add(j, d);
      else if (j.k === 'score') this.add(j, got);
      else if (j.k === 'fast') m.sp < FAST ? zero() : this.add(j, dt);
      else if (j.k === 'clean') hit ? zero() : this.add(j, d);
      else if (j.k === 'flash') this.add(j, f.flash ? 1 : 0);
      else if (j.k === 'big') this.add(j, near.filter(e => e.big).length);
      else if (j.k === 'gate') this.add(j, ev.filter(e => e.k === 'gate').length);
      else if (j.k === 'anti') this.add(j, T.wrong ? d : 0);
      else if (j.k === 'face') this.add(j, near.filter(e => e.anti).length);
      if ((JOBS[j.k].run ? this.get(j) : j.p) >= jobNeed(j)) out.push(j);
    }
    const res = out.map(j => {
      const J = save.jobs,
        i = J.list.indexOf(j);
      J.n++;
      J.last = j.k;
      J.list.splice(i, 1);
      const next = newJob(J, i, out.map(q => q.k)); // две, изпълнени в един и същи миг, не си разменят местата
      J.list.splice(i, 0, next);
      return { job: j, text: jobText(j), coins: jobPay(j), next: jobText(next) };
    });
    const q = this.task;
    if (q && { near: S.near >= q.n, dist: T.dist >= q.n * 1000, combo: S.run >= q.n, score: T.score >= q.n }[q.k]) {
      this.task = null;
      res.push({ ...dayAward(this.day), text: q.say() });
    }
    for (const [n, coins] of BIG)
      if (T.score >= n && !bigDone(n)) {
        save.big.push(n);
        res.push({ big: n, coins, next: bigNext() });
      }
    return this.pay(res);
  }

  // На финала на състезание. place: място, riv: колко съперници е имало
  finish(place, riv) {
    const q = this.task,
      S = this.s;
    if (!q || this.play.traffic || riv < (q.riv || 0)) return [];
    if (!{ top: place <= 3, win: place === 1, drift: S.drift >= q.n, pick: S.pick >= q.n, wall: !S.wall }[q.k]) return [];
    this.task = null;
    return this.pay([{ ...dayAward(this.day), text: q.say() }]);
  }
}

// ---------------------------------------------------------------- плъзгане
// Колко монети са взети днес от нивото за плъзгане и колко от нови n се плащат: има дневен лимит
export const slideDay = () => (sameDay(save.slip.no) ? save.slip.n : 0);
export function slidePay(n) {
  const had = slideDay(),
    pay = Math.max(0, Math.min(n, SLIDE_CAP - had));
  save.slip = { no: sameDay(save.slip.no) ? save.slip.no : dayNo(), n: had + pay };
  return pay;
}

// Нов личен рекорд в „Рекорди“ носи монети веднъж на ден за трасе
export const TOP_COINS = 300;
export function topPay(id) {
  if (save.topDay[id] === dayNo()) return 0;
  save.topDay[id] = dayNo();
  save.coins += TOP_COINS;
  return TOP_COINS;
}

// Големите награди в Traffic
export const BIG = [
  ...Array.from({ length: 10 }, (_, i) => [(i + 1) * 100000, 5000]),
]; // от 100 000 до 1 000 000 точки в едно каране между колите; всяка награда се взема веднъж
export const bigDone = n => save.big.includes(n);
export const bigNext = () => BIG.find(([n]) => !bigDone(n));

// ---------------------------------------------------------------- трофеи (в кода cup)
export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1];
// Съперниците карат винаги едни и същи коли, каквато и да е твоята: със суперкола златната е битка, с безплатна е почти невъзможна.
// lvl: нивото им от LEVELS в ai.js; cars: колите им, по една на съперник за цялата купа; последният е Grandpa Pencho
export const CUPS = [
  {
    id: 'bronze',
    name: 'Бронзов трофей',
    lvl: 3,
    prize: 1500,
    st: ['yazovira', 'kaliakra', 'letishte', 'predela'],
    cars: ['tok', 'krivets', 'vihren', 'donka', 'brasnach', 'sharkolia', 'tenekiata'],
  },
  {
    id: 'silver',
    name: 'Сребърен трофей',
    lvl: 4,
    prize: 3000,
    st: ['okolovrastno', 'karierata', 'predela', 'yazovira'],
    cars: ['zmey', 'sokol', 'trakia', 'glarus', 'smyana', 'tok', 'tenekiata'],
  },
  {
    id: 'gold',
    name: 'Златен трофей',
    lvl: 5,
    prize: 6000,
    st: ['defileto', 'letishte', 'koncheto', 'karierata'],
    cars: ['musala', 'hala', 'zmey', 'sokol', 'trakia', 'glarus', 'tenekiata'],
  },
];
const RIV = 7,
  PACE = [1, 0.985, 0.97, 0.92, 0.86, 0.8, 0.74]; // трима силни, които се гонят трудно, и четирима, които всеки може да мине
export const cupOf = id => CUPS.find(c => c.id === id) || CUPS[0];
// Всяко място в крайното класиране носи монети
const CUPSHARE = [1, 0.5, 0.25, 0.15, 0.1, 0.07, 0.05, 0.03];
export const cupPrize = (c, place) => Math.round((c.prize * (CUPSHARE[place - 1] || 0)) / 5) * 5;
// Започнатата купа: i кое трасе е наред, pts точки (0 си ти, после съперниците), who кои са, pace колко е бърз всеки
export function cupRun(id, fresh) {
  let q = save.cup[id];
  if (q && !(q.i > 0 && q.i < 4 && q.pts?.length === RIV + 1 && q.who?.length === RIV && q.pace?.length === RIV)) q = null;
  const men = () => [...mix([1, 2, 3, 4, 5, 6, 7]).slice(0, RIV - 1), 0]; // номерата от NAMES, накрая Grandpa Pencho
  if (!q && fresh) q = { i: 0, pts: Array(RIV + 1).fill(0), who: men(), pace: [...mix(PACE.slice(1)), PACE[0]] };
  else if (q && (q.who[RIV - 1] !== 0 || q.who.some(i => i > 7))) {
    // започнат преди новите имена: точките остават, а най-бързият вече е последният
    q.who = men();
    const k = q.pace.indexOf(Math.max(...q.pace));
    [q.pace[k], q.pace[RIV - 1]] = [q.pace[RIV - 1], q.pace[k]];
  }
  return q;
}
// order: подреждането на финала, 0 си ти, 1 до 7 са съперниците. Връща класирането и мястото в него.
export function cupScore(id, q, order) {
  const c = cupOf(id),
    won = [];
  order.forEach((k, i) => {
    won[k] = POINTS[i];
    q.pts[k] += POINTS[i];
  });
  q.i++;
  const last = order.indexOf(0),
    table = q.pts.map((p, k) => ({ k, p, won: won[k] })).sort((a, b) => b.p - a.p || order.indexOf(a.k) - order.indexOf(b.k)),
    place = table.findIndex(r => r.k === 0) + 1,
    end = q.i >= c.st.length;
  if (end) {
    delete save.cup[id];
    save.cups[id] = Math.min(save.cups[id] || 9, place);
    if (place === 1) save.won[id] = (save.won[id] || 0) + 1;
  } else save.cup[id] = q;
  return { c, table, place, end, now: last + 1, coins: end ? cupPrize(c, place) : 0 };
}
