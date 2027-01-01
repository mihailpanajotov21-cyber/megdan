// Баджовете: какви са, кога се печелят, как се рисуват, екранът им в „Профил“, анимацията при нов бадж и поредицата от влизания.
// Основите са готови картинки в icons/b, а числата и имената се изписват върху тях тук
import { save, store, money } from './store.js';
import { t, lang, dec } from './lang.js';
import { STAGES } from './track.js';
import { BIG, bigDone, bigNext, short, dayNo, nextDay } from './goals.js';
import { clock } from './hud.js';
import { carOf } from './cars.js';
import { MILE, miles, pace } from './units.js';
import * as Ms from './levels.js';
import { weekNo, weekEnd } from '../server/week.js';

// Изгледите в Traffic: всеки има свой медал за изминатия път
export const LOOKS = { zalez: 'Залез', planina: 'Планина', pustinya: 'Пустиня', more: 'Море', grad: 'Нощен град', gora: 'Гора', snyag: 'Снежен път' };
const KM = [10, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000]; // медалът излиза на тези километри, а числото на него расте винаги
const FAST = [200, 250, 300, 350, 400, 450, 500]; // при тези скорости излиза медалът за скорост
const DAYS = [1, 7, 30, 120, 365]; // после на всяка година
const PAY = n => 100 * Math.min(5, n); // монети за деня: 100, 200, 300, 400 и нататък по 500
const ROADS = { magistralata: 'r1', nasreshto: 'r2', potera: 'r3' };
const RUNS = STAGES.filter(s => (s.mode === 'laps' || s.mode === 'race') && !s.jet);

export const lastDay = n => (n >= 365 ? Math.floor(n / 365) * 365 : DAYS.filter(d => d <= n).pop() || 0); // последният спечелен бадж от поредицата
export const nextBadge = n => (n >= 365 ? (Math.floor(n / 365) + 1) * 365 : DAYS.find(d => d > n));
const tierOf = place => (place <= 10 ? 1 : place <= 50 ? 2 : 3); // 1 злато, 2 сребро, 3 бронз

// ---------------------------------------------------------------- рисуване
const files = {},
  img = n =>
    (files[n] ||= new Promise((ok, no) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => {
        delete files[n];
        no(new Error(n));
      };
      i.src = `icons/b/${n}.webp`;
    }));
const METAL = {
  gold: ['#fff8dc', '#ffd968', '#b9720f', '#ffe9a6', '#e3a21d'],
  silver: ['#ffffff', '#dfe7ef', '#6f7f90', '#f4f9ff', '#a9b8c8'],
  bronze: ['#ffe6cf', '#f0a873', '#7d3c12', '#ffd3ab', '#c97a41'],
};
// Метални букви: тъмен ръб, преливане от светло към тъмно и отблясък по средата
function metal(c, x, y, s, text, kind, most = 1e9) {
  c.font = `800 ${s}px Tektur, SofiaX, sans-serif`;
  const w = c.measureText(text).width;
  if (w > most) c.font = `800 ${(s *= most / w)}px Tektur, SofiaX, sans-serif`;
  const g = c.createLinearGradient(0, y - s * 0.38, 0, y + s * 0.38);
  METAL[kind].forEach((q, i) => g.addColorStop([0, 0.32, 0.53, 0.58, 1][i], q));
  c.lineJoin = 'round';
  c.lineWidth = s * 0.17;
  c.strokeStyle = 'rgba(20,8,4,.92)';
  c.strokeText(text, x, y + s * 0.035);
  c.fillStyle = 'rgba(0,0,0,.55)';
  c.fillText(text, x, y + s * 0.07);
  c.fillStyle = g;
  c.fillText(text, x, y);
}
function plain(c, x, y, s, text, col = '#fff', font = 'SofiaX, sans-serif', most = 1e9, edge = 0) {
  c.font = `800 ${s}px ${font}`;
  const w = c.measureText(text).width;
  if (w > most) c.font = `800 ${(s *= most / w)}px ${font}`;
  if (edge) {
    c.lineJoin = 'round';
    c.lineWidth = s * edge;
    c.strokeStyle = 'rgba(20,8,4,.85)';
    c.strokeText(text, x, y);
  }
  c.fillStyle = col;
  c.fillText(text, x, y);
}
// Надпис по дъга; under: чете се отдолу, като усмивка
function arc(c, x, y, r, s, text, col, under, most = 2.4, edge) {
  c.font = `800 ${s}px SofiaX, sans-serif`;
  const gap = s * 0.09,
    W = q => c.measureText(q).width + gap;
  let all = [...text].reduce((a, q) => a + W(q), 0) / r;
  if (all > most) return arc(c, x, y, r, (s * most) / all, text, col, under, most * 1.02, edge);
  let a = -all / 2;
  c.fillStyle = col;
  for (const q of text) {
    const w = W(q) / r;
    c.save();
    c.translate(x, y);
    c.rotate((under ? -1 : 1) * (a + w / 2));
    c.translate(0, under ? r : -r);
    if (edge) {
      c.lineJoin = 'round';
      c.lineWidth = s * edge;
      c.strokeStyle = 'rgba(20,8,4,.7)';
      c.strokeText(q, 0, 0);
    }
    c.fillText(q, 0, 0);
    c.restore();
    a += w;
  }
}
const up = s => s.toLocaleUpperCase(lang());
const few = n => (n < 1000 ? String(Math.round(n)) : n < 1e6 ? Math.floor(n / 1000) + 'K' : dec((Math.floor(n / 1e4) / 100).toFixed(2).replace(/\.?0+$/, '')) + 'M');

// Какво пише на всеки вид. k: докъде е броенето, от 0 до 1
const WRITE = {
  road(c, m, k) {
    arc(c, 256, 289, 124, 30, up(m.name), '#fff', false, 2.5);
    arc(c, 256, 289, 127, 24, up(t('Рекорд')), '#fff', true, 1.2);
    plain(c, 256, 274, 78, few(m.v * k), '#241400', 'Tektur, SofiaX, sans-serif', 176);
  },
  dist(c, m, k) {
    const s = money(m.v * k * (miles ? MILE : 1)),
      u = t('км');
    c.font = '800 38px Tektur, SofiaX, sans-serif';
    const w = c.measureText(s).width;
    c.font = '800 26px SofiaX, sans-serif';
    const z = c.measureText(u).width + 12,
      x = 256 - (w + z) / 2;
    c.textAlign = 'left';
    metal(c, x, 447, 38, s, 'gold');
    plain(c, x + w + 12, 451, 26, u, '#ffe9b0');
    c.textAlign = 'center';
  },
  speed(c, m, k) {
    const v = m.v * k,
      a = ((150 + (240 * Math.min(520, v)) / 520) * Math.PI) / 180;
    metal(c, 256, 414, 78, String(pace(v)), 'gold', 200);
    plain(c, 256, 466, 27, up(t('км/ч')), '#fff');
    c.save();
    c.translate(256, 329);
    c.rotate(a);
    c.shadowColor = 'rgba(0,0,0,.6)';
    c.shadowBlur = 10;
    c.shadowOffsetY = 5;
    c.fillStyle = '#ff3b33';
    c.beginPath();
    c.moveTo(-30, -8);
    c.lineTo(126, 0);
    c.lineTo(-30, 8);
    c.fill();
    c.restore();
    const g = c.createRadialGradient(250, 322, 2, 256, 329, 20);
    g.addColorStop(0, '#fff3c4');
    g.addColorStop(0.5, '#e9b13a');
    g.addColorStop(1, '#7d4f0a');
    c.fillStyle = g;
    c.beginPath();
    c.arc(256, 329, 19, 0, 7);
    c.fill();
  },
  top(c, m, k) {
    // мястото се брои от #100 нагоре
    const n = Math.round(m.v + (100 - m.v) * (1 - k)),
      kind = ['', 'gold', 'silver', 'bronze'][tierOf(m.v)],
      y = [0, 238, 238, 228][tierOf(m.v)];
    metal(c, 256, y, tierOf(m.v) === 3 ? 96 : 84, '#' + n, kind, tierOf(m.v) === 3 ? 210 : 176);
    if (m.time) plain(c, 256, y + 66, 36, clock(m.time, 2), '#fff', 'SofiaX, sans-serif', 150, 0.16);
    // името върху лентата: тя е леко извита и наклонена
    const [mid, r, s, w] = [[], [434, 580, 30, 196], [452, 688, 33, 236], [463, 850, 36, 268]][tierOf(m.v)];
    c.save();
    c.translate(258, mid);
    c.rotate(0.036);
    arc(c, 0, -r, r, s, up(m.name), '#fff', true, w / r, 0.2);
    c.restore();
  },
  week(c, m, k) {
    WRITE.top(c, m, k);
  },
  days(c, m, k) {
    const year = m.v >= 730 && !m.card,
      full = year ? Math.floor(m.v / 365) : m.v,
      n = m.v >= 365 && m.v < 730 && !m.card ? 365 : full, // на картата за деня пише точният брой
      [x, y, r, kind] = { 1: [256, 256, 132, 'silver'], 7: [252, 246, 128, 'bronze'], 30: [252, 280, 104, 'silver'], 120: [248, 292, 100, 'gold'], 365: [250, 288, 100, 'gold'], 730: [254, 288, 90, 'gold'] }[
        m.v >= 730 ? 730 : lastDay(m.v)
      ];
    metal(c, x, y + r * 0.36, r * 0.72, String(Math.max(1, Math.round(n * k))), kind, r * 1.45);
    plain(c, x, y + r * 0.8, r * 0.26, up(year ? t('години') : n === 1 ? t('ден') : t('дни')), '#fff', 'SofiaX, sans-serif', r * 1.1, 0.2);
  },
};
// Рисува баджа върху платно; k: докъде е стигнало броенето
export async function paint(cv, m, k = 1, size = 512) {
  const i = await img(m.base);
  await Promise.all([document.fonts.load('800 60px Tektur', '0#\u042f'), document.fonts.load('800 30px SofiaX', '0\u042f')]).catch(() => {});
  const z = size / 512;
  cv.width = Math.round(i.width * z);
  cv.height = Math.round(i.height * z);
  const c = cv.getContext('2d');
  const draw = q => {
    c.setTransform(z, 0, 0, z, 0, 0);
    c.clearRect(0, 0, i.width, i.height);
    c.imageSmoothingQuality = 'high';
    c.drawImage(i, 0, 0);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    if (m.v || m.kind === 'speed') WRITE[m.kind](c, m, q);
  };
  draw(k);
  return draw;
}

// ---------------------------------------------------------------- какви баджове има и докъде е всеки
const bd = () => save.bd;
export const medals = {
  road: () => Object.entries(ROADS).filter(([id]) => save.rec[id]?.score >= 1000 || !STAGES.find(s => s.id === id).gone).map(([id, base]) => ({ kind: 'road', id, base, name: t(STAGES.find(s => s.id === id).name), v: save.rec[id]?.score || 0 })),
  dist: () =>
    Object.entries(LOOKS).map(([id, name]) => {
      const km = Math.floor((bd().km[id] || 0) / 1000);
      return { kind: 'dist', id, base: 'k_' + id, name: t(name), v: km >= KM[0] ? km : 0, now: (bd().km[id] || 0) / 1000 };
    }),
  speed: () => [{ kind: 'speed', id: 'speed', base: 'v', name: t('Най-висока скорост'), v: bd().top >= FAST[0] ? bd().top : 0, now: bd().top }],
  top: () =>
    RUNS.map(s => {
      const q = save.tops?.[s.id];
      return { kind: 'top', id: s.id, base: 't' + (q ? tierOf(q.n) : 3), name: t(s.name), v: q?.n || 0, time: q?.time };
    }),
  week: () =>
    save.won7?.length
      ? save.won7.map(q => ({ kind: 'week', id: 'w' + q.n, base: 't' + tierOf(q.p), name: weekName(q.n), v: q.p, time: q.t }))
      : [{ kind: 'week', id: 'w' + weekNo(), base: 't3', name: t('Седмичен турнир'), v: 0 }],
  days: () =>
    [...DAYS, Math.max(730, bd().day.best >= 730 ? Math.floor(bd().day.best / 365) * 365 : 0)].map(d => ({ kind: 'days', id: 'd' + d, base: 'd' + (d > 730 ? 730 : d), name: dayName(d), v: bd().day.best >= d ? d : 0, goal: d })),
};
// седмицата се казва с датата, на която свършва
export const weekName = n => t('Турнир {0}', new Date(weekEnd(n) - 864e5).toLocaleDateString(lang(), { day: 'numeric', month: 'short', timeZone: 'UTC' }));
export const weekMedal = q => ({ kind: 'week', id: 'w' + q.n, base: 't' + tierOf(q.p), name: weekName(q.n), v: q.p, time: q.t, say: t('Място {0} в турнира', q.p) });
const dayName = d => (d >= 730 ? t('{0} години подред', d / 365) : d === 1 ? t('1 ден') : t('{0} дни подред', d));
export const count = () => {
  const all = Object.values(medals).flatMap(f => f());
  return [all.filter(m => m.v).length, all.length];
};

// След каране: записва изминатото, скоростта и връща новите баджове. r: резултатът от Play, old: старият рекорд в Traffic
export function won({ id, look, dist, score, old = 0, top = 0 }) {
  const out = [],
    b = bd();
  if (score && score > old && score >= 1000 && ROADS[id])
    out.push({ kind: 'road', id, base: ROADS[id], name: t(STAGES.find(s => s.id === id).name), v: score, was: old, say: old ? t('Нов рекорд: {0} точки', money(score)) : t('Рекорд: {0} точки', money(score)) });
  if (dist > 0) {
    const k = LOOKS[look] ? look : 'zalez',
      a = (b.km[k] || 0) / 1000,
      z = a + dist / 1000,
      m = KM.filter(n => n > a && n <= z).pop();
    b.km[k] = Math.round(z * 1000);
    if (m) out.push({ kind: 'dist', id: k, base: 'k_' + k, name: t(LOOKS[k]), v: Math.floor(z), say: t('{0} км изминати', money(m)) });
  }
  if (top > b.top) {
    const m = FAST.filter(n => n > b.top && n <= top).pop();
    b.top = Math.round(top);
    if (m) out.push({ kind: 'speed', id: 'speed', base: 'v', name: t('Най-висока скорост'), v: b.top, say: t('Мина {0} км/ч', m) });
  }
  return out;
}
// Ново място в Топ 100 на трасе; връща бадж само ако е по-добро от досегашното
export function placed(id, n, time) {
  const q = save.tops?.[id];
  if (!(n >= 1 && n <= 100)) {
    if (q) {
      delete save.tops[id];
      store();
    }
    return null;
  }
  (save.tops ||= {})[id] = { n, time };
  store();
  if (q && n >= q.n) return null;
  return { kind: 'top', id, base: 't' + tierOf(n), name: t(STAGES.find(s => s.id === id).name), v: n, time, say: t('Топ 100: #{0}', n) };
}

// ---------------------------------------------------------------- поредица: влизане всеки ден
// Денят се сменя в 10:00 българско време, за всички наведнъж. Връща какво да се покаже, ако днес още не е влизал
// какво се отключва освен баджа
const GIFT = { 7: () => t('Отключи боята „Огън“'), 30: () => t('Отключи джантите „Син огън“'), 120: () => t('Отключи цветния пушек'), 365: () => t('Отключи златната табелка') };
export function visit() {
  const d = bd().day,
    no = dayNo();
  if (d.no >= no) return null;
  d.n = d.no === no - 1 ? d.n + 1 : 1;
  d.no = no;
  const first = d.n > d.best;
  d.best = Math.max(d.best, d.n);
  const coins = PAY(d.n);
  save.coins += coins;
  store();
  return { n: d.n, coins, medal: first && lastDay(d.n) === d.n ? { ...medals.days().find(m => m.v === d.n), say: GIFT[d.n]?.() || t('Влизаш всеки ден') } : null };
}
export const streakNow = () => (bd().day.no >= dayNo() - 1 ? bd().day.n : 0);

// ---------------------------------------------------------------- екрани
export function medalScreen({ $, el, btn, snd, go, calm, buzz, board, inn, login }) {
  let tab = 'road',
    raf = 0;
  const TABS = [
    ['road', 'Между колите'],
    ['dist', 'Изминат път'],
    ['top', 'Рекорди'],
    ['week', 'Турнир'],
    ['speed', 'Скорост'],
    ['days', 'Поредица'],
  ];
  const goal = m =>
    m.kind === 'road'
      ? t('{0} точки', money(m.v))
      : m.kind === 'dist'
        ? m.v
          ? t('Следва: {0} км', money(KM.find(n => n > m.v) || m.v))
          : t('{0} от {1} км', dec(m.now.toFixed(1)), KM[0])
        : m.kind === 'top'
          ? m.v
            ? t('Топ 100: #{0}', m.v)
            : t('Виж Топ 100')
          : m.kind === 'week'
            ? m.v
              ? t('Място {0} в турнира', m.v)
              : t('Влез в първите 100')
          : m.kind === 'speed'
            ? t('{0} км/ч', m.v || m.now)
            : m.v
              ? t('Твой е')
              : t('Още {0} дни', m.goal - Math.min(streakNow(), m.goal - 1));
  const tile = m => {
    const b = el('button', 'mdl' + (m.v ? '' : ' off')),
      c = el('canvas');
    b.append(c, el('b', '', m.name), el('small', '', m.v || m.kind !== 'road' ? goal(m) : t('Още няма рекорд')));
    paint(c, m, 1, 320).catch(() => {});
    b.onclick = () => {
      if (m.kind === 'top') return snd.tick(), list(m);
      if (m.kind === 'week' && !m.v) return; // класацията е вече до него
      if (!m.v) return snd.no();
      snd.tick();
      show([{ ...m, say: goal(m), again: true }]);
    };
    return b;
  };
  function open(k = tab) {
    tab = k;
    const [a, b] = count();
    $('md-n').textContent = t('{0} от {1}', a, b);
    $('md-tabs').replaceChildren(
      ...TABS.map(([id, name]) => {
        const q = btn('', t(name), () => {
          snd.tick();
          open(id);
        });
        q.setAttribute('aria-pressed', id === tab);
        return q;
      }),
    );
    const box = $('md-box'),
      L = medals[tab]();
    box.className = tab;
    box.replaceChildren(...L.map(tile));
    if (tab === 'road') {
      // наградите за точки: взима се веднъж всяка
      const p = el('div', 'once'),
        h = el('h3', '', t('Еднократни награди')),
        g = el('div', 'ten'),
        next = bigNext()?.[0];
      for (const [n, coins] of BIG) {
        const d = el('div', bigDone(n) ? 'done' : n === next ? 'next' : '');
        const s = el('span');
        bigDone(n) ? (s.textContent = '✓') : s.append(el('i', 'coin'), money(coins));
        d.append(el('b', '', short(n)), s);
        g.append(d);
      }
      p.append(h, g, el('p', '', t('Толкова точки в едно каране в Traffic. Всяка награда се взема веднъж.')));
      box.append(p);
    }
    if (tab === 'speed') {
      const p = el('div', 'once'),
        g = el('div', 'ten');
      for (const v of FAST) {
        const d = el('div', bd().top >= v ? 'done' : '');
        d.append(el('b', '', pace(v)), el('span', '', bd().top >= v ? '✓' : t('км/ч')));
        g.append(d);
      }
      p.append(el('h3', '', t('Най-висока скорост')), g, el('p', '', t('Баджът се обновява сам, щом минеш рекорда си.')));
      box.append(p);
    }
    if (tab === 'week') week7();
    if (tab === 'days') {
      const n = streakNow(),
        q = nextBadge(Math.max(n, bd().day.best));
      $('md-foot').textContent = n ? t('Поредицата ти: {0}. До следващия бадж: още {1} дни.', n === 1 ? t('1 ден') : t('{0} дни', n), q - n) : t('Влизай всеки ден. Нов ден след {0}.', nextDay());
      $('md-foot').append(' ', t('Награди: боя на 7 дни, джанти на 30, цветен пушек на 120, златна табелка на 365.'));
    } else
      $('md-foot').textContent =
        tab === 'top'
          ? t('Злато: 1. до 10. място. Сребро: 11. до 50. Бронз: 51. до 100. Времената се карат в „Рекорди“, с Ghost не се броят.')
          : tab === 'week'
            ? t('Всяка седмица една писта и една кола за всички. Първите 100 взимат бадж и монети. Влиза се от „Трофеи“.')
          : tab === 'dist'
            ? t('По един бадж за всеки изглед в Traffic. Километрите се събират от всички карания.')
            : '';
    box.scrollLeft = 0;
    if (document.body.dataset.mode !== 'badges') go('badges');
  }

  // „Турнир“: класацията на тази седмица винаги стои до баджовете
  const week7 = () => list({ kind: 'week', id: 'w' + weekNo(), base: 't3', name: t('Седмичен турнир'), v: save.wk?.n === weekNo() ? save.wk.p || 0 : 0 });
  // последната видяна класация стои на телефона: показва се веднага, докато дойде новата
  const KEEP = 'megdan2.top',
    kept = () => {
      try {
        return JSON.parse(localStorage.getItem(KEEP) || '{}') || {};
      } catch {
        return {};
      }
    },
    fetchTop = async id => {
      for (let k = 0; ; k++)
        try {
          const L = await board(id);
          try {
            const q = kept();
            for (const o of Object.keys(q)) if (/^w/.test(o) && o !== 'w' + weekNo()) delete q[o];
            q[id] = L;
            localStorage.setItem(KEEP, JSON.stringify(q));
          } catch {
            /* няма място: важи до затварянето */
          }
          return L;
        } catch (e) {
          if (k > 2) throw e;
          await new Promise(f => setTimeout(f, 2500));
        }
    };
  // Топ 100 на едно трасе: вляво баджът ми, вдясно списъкът
  async function list(m) {
    const box = $('md-box'),
      p = el('div', 'once list'),
      ol = el('ol'),
      wait = el('p', '', t('Зареждам класацията…'));
    const h = el('h3', '', t('Топ 100: {0}', m.name));
    p.append(h, wait, ol);
    if (m.kind === 'week') box.append(p);
    else {
      const b = tile(m);
      b.onclick = () => {
        snd.tick();
        open('top');
      };
      box.replaceChildren(b, p);
      box.scrollLeft = 0;
      $('md-foot').textContent = '';
    }
    if (!inn()) {
      const q = btn('bt', t('Направи акаунт, за да влезеш в Топ 100'), () => {
        snd.tick();
        login();
      });
      p.insertBefore(q, ol);
    }
    const fill = L => {
      wait.textContent = L.length ? '' : m.kind === 'week' ? t('Още няма времена. Бъди първи.') : t('Още няма времена. Карай го в „Рекорди“ и си първи.');
      wait.hidden = !!L.length;
      ol.replaceChildren(
        ...L.map((q, i) => {
          const li = el('li', 't' + tierOf(i + 1) + (m.v === i + 1 ? ' me' : ''));
          li.append(el('b', '', '#' + (i + 1)), el('span', '', q.n), el('small', '', t(carOf(q.c)?.name || '')), el('em', '', clock(q.t, 2)));
          return li;
        }),
      );
      const me = ol.querySelector('.me');
      if (me) ol.scrollTop = me.offsetTop - ol.offsetTop - ol.clientHeight / 2;
    };
    const old = kept()[m.id];
    if (old?.length) fill(old);
    try {
      const L = await fetchTop(m.id);
      if (p.isConnected) fill(L);
    } catch {
      if (p.isConnected && !old?.length) wait.textContent = t('Няма връзка. Пробвай пак.');
    }
  }

  // --- анимацията при нов бадж: медалът пада на лентата си, залюлява се, числото се изброява, блясък и конфети
  const box = $('medal'),
    fx = $('md-fx');
  let Q = [],
    after = null,
    step = null; // какво прави докосването
  function show(list, done) {
    if (!list.length && box.hidden) return done?.();
    if (done) after = done;
    if (!box.hidden) return void Q.push(...list); // вече се показва нещо: чакат реда си
    Q = [...list];
    box.hidden = false;
    next();
  }
  function end() {
    cancelAnimationFrame(raf);
    box.hidden = true;
    step = null;
    const f = after;
    after = null;
    f?.();
  }
  function next() {
    const m = Q.shift();
    if (!m) return end();
    if (m.day) return card(m);
    if (m.ms) return prize(m);
    const c = el('canvas'),
      wrap = el('div', 'fall' + (/^(road|dist|speed)$/.test(m.kind) ? ' hang' : '')),
      tx = el('div', 'say'),
      tap = el('p', 'tap', t('Докосни, за да продължиш'));
    wrap.append(c);
    tx.append(el('h2', '', m.again ? m.name : m.was ? t('Баджът ти е обновен') : t('Нов бадж!')), el('p', '', m.again ? m.say : `${m.name}. ${m.say}`));
    box.className = m.again ? 'look' : '';
    $('md-in').replaceChildren(wrap, tx, tap);
    let draw = null,
      fin = false;
    const t0 = performance.now(),
      hit = calm || m.again ? 0 : 430, // тогава медалът каца
      long = calm || m.again ? 1 : 1150,
      paper = calm || m.again ? null : confetti();
    paint(c, m, m.again ? 1 : m.was ? m.was / m.v : 0).then(d => (draw = d), () => {});
    let boom = !!m.again;
    const loop = now => {
      const s = now - t0;
      if (s > hit && !boom) {
        boom = true;
        snd.medal();
        buzz(60);
        paper?.go();
        box.classList.add('hit');
      }
      if (draw && !fin) {
        const k = Math.min(1, Math.max(0, (s - hit - 120) / long)),
          e = 1 - (1 - k) ** 3,
          a = m.was ? m.was / m.v : 0;
        draw(/^(top|week)$/.test(m.kind) ? e : a + (1 - a) * e);
        if (k === 1) fin = true;
      }
      const busy = paper?.step(now);
      if (!fin || busy || !boom) raf = requestAnimationFrame(loop);
    };
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
    step = () => {
      if (!fin && !m.again && performance.now() - t0 < 900) return; // случайно докосване веднага след финала не го прескача
      if (!fin && draw) {
        fin = true;
        draw(1);
        return;
      }
      snd.tick();
      next();
    };
  }
  // Картата за деня: поредицата, монетите и колко остава до следващия бадж
  function card({ n, coins }) {
    const q = nextBadge(n),
      a = lastDay(n),
      c = el('canvas'),
      d = el('canvas'),
      L = el('div', 'fall soft'),
      R = el('div', 'say info'),
      pay = el('div', 'pay'),
      bar = el('div', 'way'),
      part = (n - a) / (q - a);
    paint(c, { kind: 'days', base: 'd' + (a > 730 ? 730 : a), v: n, card: true }, 1, 420).catch(() => {});
    paint(d, { kind: 'days', base: 'd' + (q > 730 ? 730 : q), v: q }, 1, 200).catch(() => {});
    L.append(c);
    pay.append(el('i', 'coin'), '+' + money(coins));
    bar.style.setProperty('--v', Math.max(0.04, part));
    bar.append(el('i'), d);
    R.append(
      el('h2', '', n === 1 ? t('Първи ден') : t('{0} дни подред', n)),
      pay,
      el('p', '', t('До бадж „{0}“: {1}', dayName(q), q - n === 1 ? t('още 1 ден') : t('още {0} дни', q - n))),
      bar,
      el('small', '', coins < 500 ? t('Утре: {0} монети. Нов ден след {1}.', money(PAY(n + 1)), nextDay()) : t('Всеки ден по {0} монети. Нов ден след {1}.', money(coins), nextDay())),
      btn('go white', t('Напред'), () => {
        snd.tick();
        next();
      }),
    );
    box.className = 'day';
    $('md-in').replaceChildren(L, R);
    snd.coins();
    step = null;
  }
  // Награда от Mastery: голямата ѝ картинка, как се казва и от коя кола е
  function prize(m) {
    const wrap = el('div', 'fall msbig ' + m.ms),
      tx = el('div', 'say'),
      paper = calm ? null : confetti(),
      t0 = performance.now();
    wrap.append(Ms.pic(m.id, m.ms, m.l));
    tx.append(el('h2', '', Ms.nameOf(m.id, m.ms)), el('p', '', t('{0}, ниво {1} в Mastery.', t(carOf(m.id).name), m.l) + ' ' + (m.ms === 'tag' ? t('Онлайн стои до името ти.') : t('Слага се от гаража, в „Mastery“.'))));
    box.className = '';
    $('md-in').replaceChildren(wrap, tx, el('p', 'tap', t('Докосни, за да продължиш')));
    let boom = false;
    const loop = now => {
      if (now - t0 > (calm ? 0 : 430) && !boom) {
        boom = true;
        snd.medal();
        buzz(60);
        paper?.go();
        box.classList.add('hit');
      }
      if (paper?.step(now) || !boom) raf = requestAnimationFrame(loop);
    };
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
    step = () => {
      if (performance.now() - t0 < 900) return;
      snd.tick();
      next();
    };
  }
  // Конфети: правоъгълничета, които изригват от медала и падат
  function confetti() {
    const W = (fx.width = Math.round(box.clientWidth || 800)),
      H = (fx.height = Math.round(box.clientHeight || 380)),
      c = fx.getContext('2d'),
      col = ['#ffb21e', '#ffe08a', '#ff5a4f', '#3ddc84', '#4aa3ff', '#fff'];
    let L = null,
      last = 0;
    return {
      go() {
        L = Array.from({ length: 90 }, (_, i) => {
          const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6,
            v = (0.35 + Math.random() * 0.75) * H * 1.7;
          return { x: W / 2, y: H * 0.42, vx: Math.cos(a) * v * 1.25, vy: Math.sin(a) * v, r: Math.random() * 6, w: (Math.random() - 0.5) * 14, s: H * (0.012 + Math.random() * 0.016), c: col[i % 6] };
        });
        last = performance.now();
      },
      step(now) {
        if (!L) return false;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        c.clearRect(0, 0, W, H);
        let on = false;
        for (const p of L) {
          p.vy += H * 2.1 * dt;
          p.vx *= 1 - 1.1 * dt;
          p.vy *= 1 - 0.9 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.r += p.w * dt;
          if (p.y > H + 20) continue;
          on = true;
          c.save();
          c.translate(p.x, p.y);
          c.rotate(p.r);
          c.scale(1, Math.cos(p.r * 1.7));
          c.fillStyle = p.c;
          c.fillRect(-p.s, -p.s * 0.5, p.s * 2, p.s);
          c.restore();
        }
        if (!on) c.clearRect(0, 0, W, H);
        return on;
      },
    };
  }
  box.addEventListener('click', e => {
    if (!e.target.closest('button')) step?.();
  });
  // тръгва състезание (домакинът е натиснал „Още веднъж“): баджът се маха веднага, спечелен е и без да го докоснат
  function close() {
    Q = [];
    after = null;
    if (!box.hidden) end();
  }
  // класацията на турнира, направо от „Трофеи“
  const race7 = () => {
    open('week');
  };
  return { open, show, close, race7, get on() {
    return !box.hidden;
  }, skip: () => (step ? step() : next()) };
}
