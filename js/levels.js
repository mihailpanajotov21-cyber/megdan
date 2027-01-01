// Mastery: нивата на всяка кола. Точки носят само победите в състезание (1) и в Ranked (2). Наградите са в mastery.js, тук е броенето и как се показва
import { save, store, admin } from './store.js';
import { carOf } from './cars.js';
import { MS, EMB, plate, stkOf } from './mastery.js';
import { t } from './lang.js';

export const TOP = 10;
export const sumOf = l => (l * (l + 1)) / 2; // ниво 1 иска 1 точка, ниво 2 още 2 и така до 10: общо 55
export const levelOf = p => {
  let l = 0;
  while (l < TOP && p >= sumOf(l + 1)) l++;
  return l;
};
// кое ниво какво дава
export const GIFTS = [
  [3, 'stk'],
  [5, 'tag'],
  [7, 'acc'],
  [10, 'fin'],
];
export const ptsOf = id => save.ms?.[id] || 0;
export const level = id => levelOf(ptsOf(id));
const at = k => GIFTS.find(g => g[1] === k)[0];
export const has = (id, k) => admin.on || level(id) >= at(k);
// значката на колата, с която си: нивото, или 0, ако още не е спечелена
export const tagOf = id => (save.cars.includes(id) && level(id) >= at('tag') ? level(id) : 0);
export const nameOf = (id, k) => (k === 'stk' ? t('Стикер') : k === 'tag' ? t('Значка до името') : k === 'acc' ? t(MS[id].add) : t('Боя „{0}“', t(MS[id].paint)));
// какво слага наградата върху колата
export const look = (id, k) => (k === 'stk' ? { stk: stkOf(id) } : k === 'acc' ? { acc: 1 } : k === 'fin' ? { paint: MS[id].c, fin: MS[id].id } : {});
export const wears = (id, k, d) => (k === 'stk' ? d.stk === stkOf(id) : k === 'acc' ? !!d.acc : k === 'fin' && d.fin === MS[id].id);

// Краят на едно състезание: победа ли е и колко носи. v: присъдата в Ranked. Брои се само веднъж за каране
export function mastered(play, r, v) {
  const o = play.o,
    id = o.car,
    rk = o.rank || o.duel;
  if (play.ms || !MS[id] || !save.cars.includes(id) || r.learn || r.traffic || r.slide || r.trial || o.wk) return play.ms || null;
  const win = o.rank ? !!v?.win && v.why !== 'void' : r.place === 1 && !r.cut && !!r.time && r.rows?.length > 1;
  if (!win) return null;
  const was = ptsOf(id),
    add = rk ? 2 : 1;
  (save.ms ||= {})[id] = Math.min(sumOf(TOP), was + add);
  store();
  return (play.ms = { id, was, now: save.ms[id], add: save.ms[id] - was });
}
// Наградите, които току-що се отключиха: за екрана след състезанието, веднъж
export function fresh(q) {
  if (!q || q.told) return [];
  q.told = 1;
  const a = levelOf(q.was),
    b = levelOf(q.now);
  return GIFTS.filter(([l]) => l > a && l <= b).map(([l, k]) => ({ ms: k, id: q.id, l }));
}

const el = (tag, cls, x) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (x !== undefined) e.append(x);
  return e;
};
let no = 0;
// Значката като елемент; em: височина спрямо буквите до нея
export function shield(id, l, em = 1.5) {
  const s = el('span', 'msb');
  s.style.cssText = `width:${em * 0.91}em;height:${em}em`;
  s.innerHTML = plate(id, l || '').replaceAll('ms' + id, 'ms' + id + no++);
  s.setAttribute('role', 'img');
  s.setAttribute('aria-label', `Mastery ${l}, ${t(carOf(id).name)}`);
  return s;
}
// Лентата до следващото ниво; from: откъде тръгва, когато е спечелено сега
export function way(p, from = p) {
  const l = levelOf(p),
    w = el('i', 'msway'),
    f = q => (l === TOP ? 1 : Math.max(0, (q - sumOf(l)) / (l + 1)));
  w.append(el('i'));
  w.style.setProperty('--v', f(from));
  if (from !== p) setTimeout(() => w.style.setProperty('--v', f(p)), 700);
  return w;
}
// Редът в резултата
export function row(q) {
  const l = levelOf(q.now),
    up = l > levelOf(q.was),
    w = el('div', 'rkend msrow' + (up ? ' up' : '')),
    x = el('div'),
    next = GIFTS.find(([n]) => n > l);
  x.append(
    el('b', '', up ? t('Mastery: ниво {0}!', l) : t('Mastery: ниво {0}', l)),
    way(q.now, q.seen ? q.now : q.was),
    el('span', '', l === TOP ? t('Най-високото ниво') : t('+{0}. На ниво {1}: {2}', q.add, next[0], nameOf(q.id, next[1]))),
  );
  w.append(shield(q.id, l, 3.1), x);
  setTimeout(() => (q.seen = 1), 1800);
  return w;
}
const PIC = (id, k) => {
  const i = el('img');
  i.src = `icons/ms/${id}-${k}.webp`;
  i.alt = '';
  return i;
};
// Картинка на една награда
export function pic(id, k, l = TOP) {
  if (k === 'tag') return shield(id, l, 3.6);
  if (k !== 'stk') return PIC(id, k);
  const s = el('span', 'msem');
  s.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${EMB[id]('#fff')}</svg>`;
  return s;
}
