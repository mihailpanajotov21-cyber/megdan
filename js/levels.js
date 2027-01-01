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
export const mine = id => !!MS[id] && save.cars.includes(id);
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
// Лентата до следващото ниво
export function way(p) {
  const l = levelOf(p),
    w = el('i', 'msway');
  w.append(el('i'));
  w.style.setProperty('--v', l === TOP ? 1 : (p - sumOf(l)) / (l + 1));
  return w;
}
// Анимацията след всяко каране: значката пада, точките влизат в лентата, а при ново ниво се сменя пред теб.
// q: какво е спечелено (mastered) или null; стои вляво, върху сцената, и не пречи на бутоните
let runs = 0;
export function stage(box, id, q, { snd, calm }) {
  const p = ptsOf(id),
    { was, now, add } = q || { was: p, now: p, add: 0 },
    a = levelOf(was),
    l = levelOf(now),
    up = l > a,
    w = el('div'),
    face = el('div', 'face'),
    x = el('div', 'tx'),
    h = el('b'),
    bar = el('i', 'msway'),
    got = el('span', 'got'), // колко донесе победата
    need = el('strong'), // колко остава до следващото ниво
    n = ++runs,
    part = (p, l) => (l === TOP ? 1 : (p - sumOf(l)) / (l + 1)),
    at = v => bar.style.setProperty('--v', v),
    say = (l, p) => {
      const k = sumOf(l + 1) - p;
      need.textContent = l === TOP ? t('Най-високото ниво') : k === 1 ? t('До ниво {0}: още 1 точка', l + 1) : t('До ниво {0}: още {1} точки', l + 1, k);
      h.textContent = l > a ? t('Mastery: ниво {0}!', l) : t('Mastery: ниво {0}', l);
    },
    later = (ms, f) => setTimeout(() => n === runs && w.isConnected && document.body.dataset.mode === 'result' && f(), ms);
  w.id = 'msup';
  bar.append(el('i'));
  got.textContent = !add ? t('Точки носят победите в състезание и в Ranked') : add === 1 ? t('Получи 1 точка за победата') : t('Получи {0} точки за победата', add);
  x.append(h, bar, need, got);
  face.append(shield(id, calm ? l : a, 6.2));
  w.append(face, x);
  box.querySelector('#msup')?.remove();
  box.prepend(w);
  say(calm ? l : a, calm ? now : was);
  if (calm) return at(part(now, l));
  at(0);
  later(450, () => at(part(was, a)));
  if (!add) return;
  later(1150, () => {
    w.classList.add('in');
    if (!up) say(l, now);
    at(up ? 1 : part(now, l));
    snd.tick();
  });
  if (!up) return;
  later(2050, () => {
    face.replaceChildren(shield(id, l, 6.2));
    w.classList.add('up');
    say(l, now);
    snd.medal();
    bar.classList.add('cut');
    at(0);
  });
  later(2250, () => {
    bar.classList.remove('cut');
    at(part(now, l));
  });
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
