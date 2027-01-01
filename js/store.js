// Запазване: монети, коли, вид, подобрения, рекорди, настройки
import { lang } from './lang.js';
const KEY = 'megdan2';
const fresh = () => ({
  v: 2,
  t: 0,
  coins: 1000, // с толкова започва всеки
  cars: ['petrohan'], // с тази кола започва всеки
  car: 'petrohan',
  tune: {},
  own: {},
  up: {},
  rec: {},
  roads: 0, // до коя смяна на пистите са изчистени старите рекорди (tidy.js)
  races: 0,
  jobs: { n: 0, last: '', list: [], top: {} },
  day: { no: 0, n: 0 },
  slip: { no: 0, n: 0 },
  topDay: {},
  big: [], // взетите големи награди в Traffic: точките им
  cup: {},
  cups: {},
  won: {}, // колко пъти съм бил първи във всеки трофей
  adm: [],
  learn: 0,
  rul: 0, // видял е правилата на Traffic
  demoC: 0, // гледал ли е урока за полицията
  rulC: 0, // и на полицейското преследване
  bd: { km: {}, top: 0, day: { no: 0, n: 0, best: 0 } }, // баджове: метри по изгледи в Traffic, най-високата скорост, поредицата от влизания
  gift: { no: 0 }, // в кой ден е взет последният подарък (gifts.js)
  book: {}, // книжката: { кола: { m метри, w победи, t най-добро в Traffic, d най-добро в Drift, s кога е ударен всеки печат } } (book.js)
  tt: {}, // най-добрите ми времена в „Рекорди“ с кола, която се купува: [секунди, кола]
  ms: {}, // mastery: точките на всяка кола (levels.js)
  tops: {}, // място в Топ 100 по трасета: { n, time }
  rk: null, // Ranked: { pts, s, w, l, best } и дребните неща от tidyRank
  tracks: null, // мисии, задача за деня, започнати купи и най-добро място в тях
  places: null, // отключените места в Traffic
  opt: {
    steer: 'arrows',
    mute: false,
    eng: 1,
    q: 'auto',
    mode: 'laps',
    stage: { laps: 'yazovira', race: 'predela', traffic: 'potera', drift: 'lunapark', cup: 'bronze', top: 'yazovira' },
    riv: 5,
    lvl: 0,
    view: 1, // изгледи: отзад отдалече, а в Traffic от небето
    viewT: 4,
    cam: 0, // 1: старият избор на изглед вече е минал на новите (tidy.js)
    rule: 'eq',
    time: 60,
    bots: 0,
    name: '',
    mail: '', // само на телефона
    lang: '',
    pad: 1,
    keys: null, // клавишите на компютър, ако са сменени (keys.js)
  },
});

export const save = fresh(); // всичко, което се пази
export const first = { t: 0 }; // часът на записа, с който е отворена играта
export const admin = { on: false, rk: null }; // само до затваряне на играта

// Книжката не се губи, като дойде запис от акаунта: за всяка кола остава по-голямото от двете, а удареният печат си остава ударен
export function joinBook(a, b) {
  const o = {},
    num = (p, k) => Math.max(0, +p?.[k] || 0);
  for (const id of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
    const p = a?.[id],
      q = b?.[id];
    o[id] = { s: [0, 1, 2, 3].map(i => Math.max(+p?.s?.[i] || 0, +q?.s?.[i] || 0)) };
    for (const k of ['m', 'w', 't', 'd']) o[id][k] = Math.max(num(p, k), num(q, k));
  }
  return o;
}
// Нивата също не се губят: за всяка кола остава по-голямото
export const joinMs = (a, b) => {
  const o = {};
  for (const q of [a, b]) for (const k in q || {}) o[k] = Math.max(o[k] || 0, +q[k] || 0);
  return o;
};
function take(d) {
  // save.opt остава същият обект, защото управлението го чете направо
  const f = fresh(),
    { book, gift, ms } = save;
  for (const k in f) if (k !== 'opt') save[k] = d?.[k] ?? f[k];
  save.book = joinBook(book, d?.book);
  save.ms = joinMs(ms, d?.ms);
  save.gift = { no: Math.max(+gift?.no || 0, +d?.gift?.no || 0) }; // взетият подарък на телефона не се взема пак след вход в акаунта
  if (d?.bigDay && !d.big) save.big = Object.keys(d.bigDay).map(Number); // наградите за точки в Traffic бяха веднъж на ден, сега са веднъж завинаги: взетите си остават взети
  Object.assign(save.opt, f.opt, d?.opt, { stage: { ...f.opt.stage, ...d?.opt?.stage } });
}

export function load() {
  try {
    take(JSON.parse(localStorage.getItem(KEY) || 'null'));
  } catch {
    take(null);
  }
  first.t = save.t || 0;
}

let cloud = null,
  timer = 0;
export const sync = { fn: null }; // account.js: има промяна за качване
// Записът от акаунта заменя този на телефона
export function adopt(d) {
  const mail = save.opt.mail;
  take(d);
  save.opt.mail = mail;
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* няма място */
  }
}
export function store() {
  save.t = Date.now();
  sync.fn?.();
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* браузърът не дава място */
  }
  if (cloud && !timer)
    timer = setTimeout(() => {
      timer = 0;
      cloud(JSON.parse(JSON.stringify(save)));
    }, 1200);
}

// В Claude браузърната памет понякога се чисти, затова пазим и лично копие при страницата.
// Връща true, ако копието там е по-ново и е взето.
export async function cloudSave() {
  if (!window.claude?.use) return false;
  const lim = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('време')), 10000))]);
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!db || !user) return false;
    const id = await lim(user.id());
    if (!id) return false;
    const doc = db.doc(`data/users/${id}/save`),
      snap = await lim(doc.get()),
      old = snap.exists ? snap.data() : null;
    const set = async d => {
      try {
        await doc.set({ save: JSON.stringify(d), t: d.t });
      } catch {
        /* ще опита при следващата промяна */
      }
    };
    let newer = false;
    if (old?.save && !(snap.metadata?.fromCache && !save.t) && old.t > save.t) {
      take(JSON.parse(old.save));
      try {
        localStorage.setItem(KEY, old.save);
      } catch {
        /* няма място */
      }
      newer = true;
    } else if (save.t && !snap.metadata?.fromCache && (!old || old.t < save.t)) set(JSON.parse(JSON.stringify(save)));
    if (!snap.metadata?.fromCache) cloud = set;
    return newer;
  } catch {
    return false;
  }
}

export const money = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, { en: ',', de: '.', tr: '.' }[lang()] || '\u202f');
export const can = price => admin.on || save.coins >= price;
export function pay(price) {
  if (!can(price)) return false;
  if (!admin.on) save.coins -= price;
  return true;
}
// Трасета, които се отключват с монети: { трасе: цена }. Празно: всичко е отворено
export const TRACKS = { lunapark: 1500, defileto: 1500, koncheto: 2000, prohoda: 2500, okolovrastno: 3000, kaliakra: 4000 };
export const hasTrack = id => !TRACKS[id] || admin.on || !!save.tracks?.includes(id);
// Местата в Traffic: две са за всички, другите се купуват веднъж завинаги
export const PLACE = 5000;
const OPEN = ['zalez', 'grad'];
export const hasPlace = id => OPEN.includes(id) || admin.on || !!save.places?.includes(id);
export function buyPlace(id) {
  if (hasPlace(id)) return true;
  if (!pay(PLACE)) return false;
  (save.places ||= []).push(id);
  store();
  return true;
}
export function buyTrack(id) {
  if (hasTrack(id)) return true;
  if (!pay(TRACKS[id])) return false;
  (save.tracks ||= []).push(id);
  store();
  return true;
}
export const tuneOf = id => save.tune[id] || {};
export const streak = n => admin.on || (save.bd?.day?.best || 0) >= n; // награда за толкова дни поред
export const owns = (id, what) => (save.own[id] || []).includes(what);
export function own(id, what) {
  if (!owns(id, what)) (save.own[id] ||= []).push(what);
}
// Подаръци: winners.json пази за всяка кола отпечатъците на имената на победителите, не самите имена
export const plain = v => String(v).toLowerCase().replace(/[\s@]+/g, '');
export async function gift(name) {
  if (navigator.onLine === false) throw new Error('NET'); // иначе идва старото копие и победител може да чуе, че го няма
  const r = await fetch('winners.json', { cache: 'no-store' });
  if (!r.ok) throw new Error(r.status);
  const L = await r.json(),
    h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(plain(name))))].map(x => x.toString(16).padStart(2, '0')).join('');
  return Object.keys(L).filter(id => L[id].includes(h));
}
// Колко броя от тайната кола има общо и колко вече са спечелени
export const GIFTS = 100;
export async function given(id) {
  const r = await fetch('winners.json', { cache: 'no-store' });
  if (!r.ok) throw new Error(r.status);
  return Math.min(GIFTS, (await r.json())[id]?.length || 0);
}
// e, t, b, h: степента, с която кара сега; същите букви, но главни: до коя е купена
export const upOf = id => ({ e: 0, t: 0, b: 0, h: 0, ...(save.up[id] || {}) });
export const gotOf = (id, k) => (admin.on ? 3 : Math.max(upOf(id)[k], save.up[id]?.[k.toUpperCase()] || 0));

// --- админ: имейл и парола. В admin.json стои само отпечатък от двете заедно (PBKDF2). Няма ли го там, никой не може да влезе
const enc = new TextEncoder(),
  b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))),
  un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function print(mail, pass, salt) {
  const k = await crypto.subtle.importKey('raw', enc.encode(mail.trim().toLowerCase() + '\n' + pass), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 310000 }, k, 256));
}
// Отпечатъкът от admin.json; null: още не е сложен; грешка: няма връзка
export async function adminKey() {
  const r = await fetch('admin.json', { cache: 'no-store' });
  if (!r.ok) throw new Error(r.status);
  const j = await r.json();
  return j.v === 2 && j.salt && j.hash ? j : null;
}
export async function adminMake(mail, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { v: 2, salt: b64(salt), hash: await print(mail, pass, salt) };
}
export async function adminTry(k, mail, pass) {
  return (admin.on = (await print(mail, pass, un(k.salt))) === k.hash);
}
