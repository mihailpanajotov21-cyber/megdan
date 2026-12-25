// Запазване: монети, коли, вид, подобрения, рекорди, настройки
import { isEn } from './lang.js';
const KEY = 'megdan2';
const fresh = () => ({
  v: 2,
  t: 0,
  coins: 0,
  cars: ['petrohan', 'tenekiata', 'sharkolia'],
  car: 'petrohan',
  tune: {},
  own: {},
  up: {},
  rec: {},
  races: 0,
  jobs: { n: 0, last: '', list: [], top: {} },
  day: { no: 0, n: 0 },
  slip: { no: 0, n: 0 },
  topDay: {},
  bigDay: {},
  cup: {},
  cups: {},
  adm: [],
  learn: 0,
  tracks: null, // мисии, задача за деня, започнати купи и най-добро място в тях
  opt: {
    steer: 'arrows',
    mute: false,
    q: 'auto',
    mode: 'laps',
    stage: { laps: 'yazovira', race: 'predela', traffic: 'magistralata', drift: 'lunapark', cup: 'bronze', top: 'yazovira' },
    riv: 5,
    lvl: 1,
    view: 0,
    rule: 'eq',
    time: 60,
    bots: 0,
    name: '',
    lang: '',
    pad: 1,
  },
});

export const save = fresh(); // всичко, което се пази
export const admin = { on: false, fixed: false }; // само до затваряне на играта

function take(d) {
  // save.opt остава същият обект, защото управлението го чете направо
  const f = fresh();
  for (const k in f) if (k !== 'opt') save[k] = d?.[k] ?? f[k];
  Object.assign(save.opt, f.opt, d?.opt, { stage: { ...f.opt.stage, ...d?.opt?.stage } });
}

export function load() {
  try {
    take(JSON.parse(localStorage.getItem(KEY) || 'null'));
  } catch {
    take(null);
  }
}

let cloud = null,
  timer = 0;
export function store() {
  save.t = Date.now();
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

export const money = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, isEn() ? ',' : '\u202f');
export const can = price => admin.on || save.coins >= price;
export function pay(price) {
  if (!can(price)) return false;
  if (!admin.on) save.coins -= price;
  return true;
}
// Трасета, които се отключват с монети: { трасе: цена }. Празно: всичко е отворено
export const TRACKS = { defileto: 1500, koncheto: 2000, okolovrastno: 3000, kaliakra: 4000, nasreshto: 5000 };
export const hasTrack = id => !TRACKS[id] || admin.on || !!save.tracks?.includes(id);
export function buyTrack(id) {
  if (hasTrack(id)) return true;
  if (!pay(TRACKS[id])) return false;
  (save.tracks ||= []).push(id);
  store();
  return true;
}
export const tuneOf = id => save.tune[id] || {};
export const owns = (id, what) => (save.own[id] || []).includes(what);
export function own(id, what) {
  if (!owns(id, what)) (save.own[id] ||= []).push(what);
}
// Подаръци: winners.json пази за всяка кола отпечатъците на имената на победителите, не самите имена
export const plain = v => String(v).toLowerCase().replace(/[\s@]+/g, '');
export async function gift(name) {
  const r = await fetch('winners.json', { cache: 'no-store' });
  if (!r.ok) throw new Error(r.status);
  const L = await r.json(),
    h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(plain(name))))].map(x => x.toString(16).padStart(2, '0')).join('');
  return Object.keys(L).filter(id => L[id].includes(h));
}
export const upOf = id => ({ e: 0, t: 0, b: 0, ...(save.up[id] || {}) });

// --- админ парола: пази се само отпечатък (PBKDF2), не самата парола
const AK = 'megdan2.admin',
  enc = new TextEncoder(),
  b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))),
  un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function print(pass, salt) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 310000 }, k, 256));
}
// Ако до страницата има admin.json, важи само паролата от него
export async function adminKey() {
  if (adminKey.file === undefined) {
    adminKey.file = null;
    try {
      const r = await fetch('admin.json', { cache: 'no-store' });
      if (r.ok) {
        const j = await r.json();
        if (j.salt && j.hash) adminKey.file = j;
      }
    } catch {
      /* няма файл */
    }
  }
  if (adminKey.file) return { ...adminKey.file, fixed: true };
  try {
    return JSON.parse(localStorage.getItem(AK) || 'null');
  } catch {
    return null;
  }
}
export async function adminMake(pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    k = { salt: b64(salt), hash: await print(pass, salt) };
  try {
    localStorage.setItem(AK, JSON.stringify(k));
  } catch {
    /* няма място */
  }
  return k;
}
export async function adminTry(pass) {
  const k = await adminKey();
  if (!k) return false;
  admin.on = (await print(pass, un(k.salt))) === k.hash;
  admin.fixed = admin.on && !!k.fixed; // паролата е от admin.json, не измислена на този телефон
  return admin.on;
}
