// Мегдан: екрани, меню, цикъл на играта
import * as THREE from 'three';
import { loadFleet, CARS, carOf, kmh, dropGeo } from './cars.js';
import { STAGES, makePath } from './track.js';
import { buildStage } from './stage.js';
import { Play, VIEWS, NAMES } from './play.js';
import { Hud, clock, outline } from './hud.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { Net } from './net.js';
import { Plaza, GarageUI, unlock } from './garage.js';
import { t, dec, isEn, auto, bind, setLang, latin, cyrillic } from './lang.js';
import { jobs, jobText, jobPay, jobPart, today, dayDone, streak, WEEK, DAY_COINS, CUPS, cupOf, cupRun, cupScore } from './goals.js';
import { tidy, tidyTune } from './tidy.js';
import { save, store, load, cloudSave, admin, money, tuneOf, upOf, adminKey, adminMake, adminTry } from './store.js';

const $ = i => document.getElementById(i);
const el = (t, c, x) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (x != null) e.textContent = x;
  return e;
};
const btn = (c, t, fn) => {
  const b = el('button', c);
  b.append(el('span', '', t));
  b.onclick = fn;
  return b;
};
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
  coarse = matchMedia('(pointer:coarse)').matches;
const app = $('app'),
  stageOf = id => STAGES.find(s => s.id === id);
const MODES = [
    ['laps', 'Обиколки'],
    ['race', 'От точка до точка'],
    ['traffic', 'Между колите'],
    ['cup', 'Купи|купи'],
  ],
  LEVELS = ['Неделен шофьор', 'Таксиджия', 'Рали пилот'],
  PLACES = ['Първо', 'Второ', 'Трето', 'Четвърто', 'Пето', 'Шесто', 'Седмо', 'Осмо'].map(x => x + ' място');

load();
tidy();
bind(app);
setLang(save.opt.lang || auto());
let cup = null; // купата, която се кара в момента: { id, q }
let mode = 'load',
  W = 1,
  H = 1,
  rot = false,
  oy = 0,
  fleet,
  plaza,
  gui,
  play = null,
  last = 0,
  touched = coarse;
const fail = x => {
  $('ld-t').textContent = x;
  $('ld').parentNode.hidden = true;
};

// --- екран: винаги хоризонтален. Ако телефонът е изправен, картината се завърта сама.
let R;
try {
  R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  fail(t('Този браузър не пуска 3D графика. Отвори играта в Chrome или Safari.'));
  throw e;
}
R.toneMapping = THREE.ACESFilmicToneMapping;
// [разделителна способност в състезание, гъстота на дърветата, разделителна способност в менютата]
const QUAL = { auto: [1.6, 0.8, 2.25], low: [1, 0.45, 1.25], high: [2.2, 1, 2.5] },
  REAL = devicePixelRatio || 1;
let dpr = 1,
  top = 2.2; // top: докъде може да се вдига сама, ако телефонът има запас
const setQuality = () => {
  dpr = Math.min(REAL, QUAL[save.opt.q][0]);
  top = Math.min(REAL, 2.2);
};
let menu = 1; // ако телефонът се мъчи в гаража, картината там става малко по-мека, но се върти гладко
const ratio = () => (play ? dpr : Math.max(1, Math.min(REAL, QUAL[save.opt.q][2]) * menu));
setQuality();

const map = (x, y) => (rot ? [y, innerWidth - x] : [x, y - oy]);
const box = e => {
  // място на елемент в координатите на играта
  const r = e.getBoundingClientRect(),
    [a, b] = map(r.left, r.top),
    [c, d] = map(r.right, r.bottom);
  return { x: Math.min(a, c), y: Math.min(b, d), w: Math.abs(c - a), h: Math.abs(d - b) };
};
const input = new Input($('r-pads'), map, save.opt),
  snd = new Sound(),
  hud = new Hud(input);
snd.mute = save.opt.mute;

function size() {
  const iw = innerWidth,
    ih = innerHeight;
  rot = coarse && ih > iw;
  W = rot ? ih : iw;
  H = rot ? iw : Math.min(ih, Math.round(iw / 1.45));
  oy = rot ? 0 : Math.round((ih - H) / 2);
  app.style.width = W + 'px';
  app.style.height = H + 'px';
  app.style.transform = rot ? `translate(${iw}px,0) rotate(90deg)` : oy ? `translate(0,${oy}px)` : '';
  document.body.classList.toggle('rot', rot);
  const rem = 16 * Math.max(0.78, Math.min(1.75, H / 400, W / 750));
  document.documentElement.style.fontSize = rem + 'px';
  document.body.classList.toggle('tight', W / rem < 50); // екран 16 на 9: долният ред в „Сам“ е по-сбит
  R.setPixelRatio((ratio.now = ratio()));
  R.setSize(W, H, false);
  const px = v => {
    const t = el('i');
    t.style.cssText = `position:absolute;width:var(${v})`;
    app.append(t);
    const w = t.offsetWidth;
    t.remove();
    return w;
  };
  input.q = { W, H, u: Math.max(0.78, Math.min(1.5, H / 400)), sl: px('--sl'), sr: px('--sr'), sb: Math.max(px('--sb'), rot ? 12 : 0) }; // при завъртяна картина долният ръб е страната на телефона, там Android лови жеста за назад
  if (play) hud.layout();
}
addEventListener('resize', () => {
  size();
  if (mode === 'pads') hud.layout();
  if (calmModes.includes(mode) && play) draw(0, performance.now());
});

const calmModes = ['pause', 'settings', 'pads']; // състезанието стои зад тях
function go(m) {
  mode = m;
  go.n = (go.n || 0) + 1; // който чака нещо от мрежата, вижда дали екранът междувременно е сменен
  document.body.dataset.mode = m;
  const still = !!play && !play.net && calmModes.includes(m); // в пауза двигателят мълчи
  if (still !== !!snd.hushed) snd.hush(still);
  hold();
  document.body.classList.toggle('keys', !touched);
}
function purses() {
  for (const p of document.querySelectorAll('.purse')) p.replaceChildren(el('i'), el('b', '', admin.on ? '∞' : money(save.coins)));
}
// Цял екран и хоризонтално. Инсталираното приложение само се отваря на цял екран и тогава Chrome не показва надписа си.
// Посоката не е в манифеста, защото Xiaomi не пуска от иконата приложение, което иска да се завърти още при отваряне.
const turn = () => screen.orientation?.lock?.('landscape')?.catch?.(() => {}),
  wide = matchMedia('(display-mode:fullscreen)').matches;
if (wide && coarse) turn();
const full = () => {
  snd.start();
  if (!coarse || full.busy) return;
  if (document.fullscreenElement || wide) return void ((rot || !full.turned) && ((full.turned = true), turn()));
  full.busy = true;
  document.documentElement
    .requestFullscreen?.({ navigationUI: 'hide' })
    ?.then?.(turn)
    .catch(() => {})
    .finally(() => {
      full.busy = false;
    });
};
addEventListener(
  'pointerup',
  () => {
    if (mode !== 'race' && mode !== 'load') full();
  },
  true,
); // и след като някой излезе от цял екран

// --- начало ---
function home() {
  end();
  hangUp();
  if (newer) return reload();
  look();
  purses();
  dayCard();
  plaza.show(save.car, tuneOf(save.car));
  plaza.face(-0.75);
  go('home');
}
// Задачата за днес: докосването отваря каквото трябва да се кара
function dayCard() {
  const b = $('h-day'),
    q = today(),
    done = dayDone(),
    n = streak(),
    m = el('i', 'week'),
    s = stageOf(q.st);
  for (let i = 0; i < WEEK; i++) m.append(el('i', i < n ? 'y' : ''));
  const r = el('b', '', done ? t('Задачата за днес е готова') : t('Задача за днес'));
  if (!done) r.append(el('i', 'coin'), money(DAY_COINS));
  b.replaceChildren(r, el('span', '', done ? t('Утре има нова. Седем дни поред носят още 3000.') : q.say()), m);
  m.title = t('{0} от {1} дни поред', n, WEEK);
  b.onclick = () => {
    full();
    snd.tick();
    if (!done) {
      save.opt.mode = s.mode;
      if (s.mode !== 'traffic') save.opt.stage[s.mode] = s.id;
      if (q.riv) save.opt.riv = Math.max(save.opt.riv, q.riv);
      store();
    }
    solo();
  };
}
$('h-solo').onclick = () => {
  full();
  snd.tick();
  solo();
};
$('h-garage').onclick = () => {
  full();
  snd.tick();
  garage('home');
};
$('h-settings').onclick = () => {
  full();
  snd.tick();
  settings();
};
$('h-duo').onclick = () => {
  full();
  snd.tick();
  duo();
};
for (const b of document.querySelectorAll('.back'))
  b.onclick = () => {
    snd.tick();
    if (mode === 'garage' && garage.from !== 'home') (garage.from === 'duo' ? duo : solo)();
    else if (mode === 'admin') settings();
    else if (mode === 'settings' && play) go('pause');
    else home();
  };
$('b-ok').onclick = () => {
  snd.tick();
  settings();
};
for (const [id, d] of [
  ['b-less', -1],
  ['b-more', 1],
])
  $(id).onclick = () => {
    save.opt.pad = Math.max(0.6, Math.min(1.2, Math.round((save.opt.pad || 1) * 10 + d) / 10));
    store();
    snd.tick();
    padsUi();
  };
// Размер на бутоните: виждат се такива, каквито ще са при каране, и се менят на място
function padsUi() {
  input.road = true; // и фаровете да се виждат
  hud.layout();
  $('b-val').textContent = Math.round((save.opt.pad || 1) * 100) + '%';
  if (mode !== 'pads') go('pads');
}

// Език: по този на телефона, докато човек не избере друг
function speak(v) {
  save.opt.lang = v;
  store();
  setLang(v);
  $('h-lang').firstChild.textContent = isEn() ? 'Български' : 'English';
}
$('h-lang').onclick = () => {
  full();
  snd.tick();
  speak(isEn() ? 'bg' : 'en');
  purses();
  dayCard();
};
$('h-lang').firstChild.textContent = isEn() ? 'Български' : 'English';

// Нова версия: началото се презарежда само, на другите екрани излиза бутон
let newer = false;
function look() {
  // пита за нова версия при всяко връщане в играта, най-много веднъж на 2 минути
  if (!look.reg || Date.now() - look.at < 12e4) return;
  look.at = Date.now();
  look.reg.update().catch(() => {});
}
const reload = () => {
  try {
    sessionStorage.setItem('up', '1');
  } catch {
    /* няма памет */
  }
  location.reload();
};
$('upd').onclick = reload;

// --- сам ---
const paths = {};
// Рисунка на лентите: накъде върви всяка
function lanes(two) {
  const N = 'http://www.w3.org/2000/svg',
    g = document.createElementNS(N, 'svg'),
    p = (d, w, o) => {
      const e = document.createElementNS(N, 'path');
      e.setAttribute('d', d);
      e.style.strokeWidth = w;
      if (o) e.style.opacity = o;
      g.append(e);
    };
  g.setAttribute('viewBox', '0 0 240 120');
  p('M8 12H232M8 108H232', 5);
  p('M16 36h16m18 0h16m18 0h16m18 0h16m18 0h16m18 0h16m18 0h16M16 84h16m18 0h16m18 0h16m18 0h16m18 0h16m18 0h16m18 0h16', 2.5, 0.55);
  p(two ? 'M8 57.500H232M8 62.500H232' : 'M16 60h16m18 0h16m18 0h16m18 0h16m18 0h16m18 0h16m18 0h16', 2.5, two ? 1 : 0.55);
  [24, 48, 72, 96].forEach((y, i) => {
    const back = two && i < 2,
      x = [150, 92, 118, 60][i];
    p(back ? `M${x + 34} ${y}H${x}m10 -7l-10 7l10 7` : `M${x} ${y}h34m-10 -7l10 7l-10 7`, 5);
  });
  return g;
}
function card(s) {
  const P = (paths[s.id] ||= makePath(s)),
    o = outline(P, 240, 120, 10),
    b = el('button', 'trk'),
    N = 'http://www.w3.org/2000/svg',
    g = document.createElementNS(N, 'svg'),
    p = document.createElementNS(N, 'path'),
    c = document.createElementNS(N, 'circle'),
    tx = el('div'),
    r = save.rec[s.id];
  g.setAttribute('viewBox', '0 0 240 120');
  p.setAttribute('d', 'M' + o.pts.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L'));
  const [cx, cy] = o.at(P.x[P.line], P.z[P.line]);
  c.setAttribute('cx', cx);
  c.setAttribute('cy', cy);
  c.setAttribute('r', 6.5);
  g.append(p, c);
  tx.append(
    el('b', '', t(s.name)),
    el('span', '', t(s.sub)),
    el(
      'em',
      '',
      s.mode === 'traffic'
        ? r?.score
          ? t('Рекорд {0} точки', money(r.score))
          : t('Още няма рекорд')
        : (q => (r?.time ? t('{0}, рекорд {1}', q, clock(r.time, 1)) : q))(
            s.mode === 'laps' ? t('{0} обиколки', s.laps) : t('{0} км', dec((((P.end - P.line) * 4) / 1000).toFixed(1))),
          ),
    ),
  );
  b.append(s.mode === 'traffic' ? lanes(s.two) : g, tx);
  b.setAttribute('aria-pressed', save.opt.stage[s.mode] === s.id);
  b.onclick = () => {
    save.opt.stage[s.mode] = s.id;
    store();
    snd.tick();
    solo(true);
  };
  return b;
}
// Трите мисии; live: броячите от сегашното каране
function jobList(live) {
  const box = el('div', 'jobs');
  box.append(el('b', '', t('Мисии')));
  for (const j of jobs()) {
    const d = el('div', 'job'),
      c = el('em'),
      q = jobPart(j, live),
      run = q.part > 0;
    c.append(el('i', 'coin'), money(jobPay(j)));
    if (run) {
      c.append(el('small', '', q.text));
      d.style.setProperty('--v', q.part);
    }
    d.append(el('span', '', jobText(j)), c);
    box.append(d);
  }
  return box;
}
// Купа: четирите трасета, наградата и докъде си стигнал
function cupCard(c) {
  const b = el('button', 'trk cup ' + c.id),
    m = el('div', 'four'),
    tx = el('div'),
    q = cupRun(c.id),
    best = save.cups[c.id];
  for (const id of c.st) {
    const s = stageOf(id),
      P = (paths[id] ||= makePath(s)),
      o = outline(P, 120, 70, 8),
      N = 'http://www.w3.org/2000/svg',
      g = document.createElementNS(N, 'svg'),
      p = document.createElementNS(N, 'path');
    g.setAttribute('viewBox', '0 0 120 70');
    p.setAttribute('d', 'M' + o.pts.map(k => k.map(v => v.toFixed(1)).join(' ')).join('L'));
    if (q && c.st.indexOf(id) < q.i) p.style.opacity = 0.3;
    g.append(p);
    m.append(g);
  }
  const win = el('em');
  win.append(el('i', 'coin'), t('{0} за първо място', money(c.prize)));
  tx.append(
    el('b', '', t(c.name)),
    el('span', '', t('Съперниците карат коли до {0} км/ч.', Math.max(...c.cars.map(id => kmh(carOf(id)))))),
    win,
    el(
      'em',
      'st',
      q ? t('Започната: {0} от {1} трасета', q.i, c.st.length) : best ? t('Най-добре: {0}', t(PLACES[best - 1]).toLowerCase()) : t('Още не е карана'),
    ),
  );
  b.append(m, tx);
  b.setAttribute('aria-pressed', save.opt.stage.cup === c.id);
  b.onclick = () => {
    save.opt.stage.cup = c.id;
    store();
    snd.tick();
    solo(true);
  };
  return b;
}
function solo(keep) {
  const o = save.opt,
    box = $('s-tracks'),
    at = box.scrollLeft;
  end();
  purses();
  plaza.show(save.car, tuneOf(save.car));
  $('s-mode').replaceChildren(
    ...MODES.map(([k, n]) => {
      const b = btn('', t(n), () => {
        o.mode = k;
        store();
        snd.tick();
        solo();
      });
      b.setAttribute('aria-pressed', o.mode === k);
      return b;
    }),
  );
  box.replaceChildren(...(o.mode === 'cup' ? CUPS.map(cupCard) : STAGES.filter(s => s.mode === o.mode).map(card)));
  box.classList.toggle('road', o.mode === 'traffic');
  if (o.mode === 'traffic') box.append(jobList());
  const race = o.mode === 'laps' || o.mode === 'race',
    going = o.mode === 'cup' && !!cupRun(o.stage.cup);
  $('s-new').hidden = !going;
  $('s-go').firstChild.textContent = going ? t('Продължи|купа') : t('Карай');
  $('s-riv').hidden = $('s-lvl').hidden = !race;
  $('s-riv').querySelector('b').textContent = o.riv;
  $('s-lvl')
    .querySelector('.seg')
    .replaceChildren(
      ...LEVELS.map((n, i) => {
        const b = btn('', t(n), () => {
          o.lvl = i;
          store();
          snd.tick();
          solo(true);
        });
        b.setAttribute('aria-pressed', o.lvl === i);
        return b;
      }),
    );
  $('s-car').querySelector('.bt span').textContent = t(carOf(save.car).name);
  go('solo');
  if (keep) box.scrollLeft = at;
}
{
  const [a, b] = $('s-riv').querySelectorAll('button'),
    step = d => {
      save.opt.riv = Math.max(0, Math.min(7, save.opt.riv + d));
      $('s-riv').querySelector('b').textContent = save.opt.riv;
      snd.tick();
      store();
    };
  a.onclick = () => step(-1);
  b.onclick = () => step(1);
}
$('s-car').querySelector('button').onclick = () => {
  snd.tick();
  garage('solo');
};
$('s-go').onclick = () => {
  full();
  start();
};
$('w-no').onclick = () => {
  snd.tick();
  back();
};
$('s-new').onclick = () => {
  snd.tick();
  delete save.cup[save.opt.stage.cup];
  store();
  solo(true);
};

// --- гараж ---
// Суперколите са във втори файл, който се тегли, след като началото вече се вижда
const parked = async () => {
  while (mode === 'race') await new Promise(r => setTimeout(r, 400));
}; // разопаковането накъсва картината, затова изчаква края на състезанието
const rest = f => {
  if (f) rest.f = f;
  return (rest.p ||= loadFleet('data/cars2.txt', x => rest.f?.(x), fleet, parked).catch(e => {
    rest.p = null;
    throw e;
  }));
};
async function allCars(f) {
  if (CARS.some(c => !fleet.by[c.id])) await rest(f).catch(() => {});
} // без връзка се кара с останалите
async function garage(from) {
  end();
  garage.from = from;
  purses();
  if (CARS.some(c => !fleet.by[c.id])) {
    $('w-t').textContent = t('Гараж');
    $('w-s').textContent = t('Зареждам колите');
    $('w-b').style.transform = 'scaleX(0)';
    away = from === 'duo' ? duo : from === 'solo' ? solo : home;
    go('wait');
    const n = go.n;
    await allCars(f => {
      if (n === go.n) $('w-b').style.transform = `scaleX(${f})`;
    });
    if (n !== go.n) return;
  }
  go('garage');
  plaza.face(-0.85);
  gui.open();
}
{
  // пръстът води колата, тя го следва плавно и се довърта, като го вдигнеш
  let id = null,
    x0 = 0;
  const g = $('garage');
  g.addEventListener('pointerdown', e => {
    if (id !== null || e.target.closest('button') || (e.target !== g && !e.target.closest('header, #g-bars'))) return;
    id = e.pointerId;
    x0 = map(e.clientX, e.clientY)[0];
    try {
      g.setPointerCapture(id);
    } catch {
      /* стар браузър */
    }
    plaza.grab();
  });
  g.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    const x = map(e.clientX, e.clientY)[0];
    plaza.turn((x0 - x) * 0.011, e.timeStamp);
    x0 = x;
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
    g.addEventListener(n, e => {
      if (e.pointerId !== id) return;
      id = null;
      plaza.drop(e.timeStamp);
    });
}

// --- настройки ---
function row(name, sub, ...c) {
  const r = el('div', 'row'),
    l = el('span', '', name);
  if (sub) l.append(el('small', '', sub));
  const w = el('div', 'inline');
  w.append(...c);
  r.append(l, w);
  return r;
}
// Число в проценти с минус и плюс
function steps(v, a, b, fn) {
  const s = el('div', 'step'),
    n = el('b', '', Math.round(v * 100) + '%'),
    go = d => {
      const x = Math.max(a, Math.min(b, Math.round(v * 10 + d) / 10));
      snd.tick();
      if (x !== v) fn(x);
    },
    l = el('button', '', '−'),
    r = el('button', '', '+');
  l.setAttribute('aria-label', t('По-малко'));
  r.setAttribute('aria-label', t('Повече'));
  l.onclick = () => go(-1);
  r.onclick = () => go(1);
  s.append(l, n, r);
  return s;
}
function seg(list, cur, fn) {
  const s = el('div', 'seg');
  for (const [v, n] of list) {
    const b = btn('', n, () => {
      snd.tick();
      fn(v);
    });
    b.setAttribute('aria-pressed', v === cur);
    s.append(b);
  }
  return s;
}
let tiltNote = '',
  install = null; // install: Chrome предлага да сложи играта на екрана
const putInstall = e => {
  install = e;
  $('h-install').hidden = !e;
  if (mode === 'settings' && !play) settings();
};
const doInstall = async () => {
  const p = install;
  putInstall(null);
  await p?.prompt();
};
addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  putInstall(e);
});
addEventListener('appinstalled', () => putInstall(null));
$('h-install').onclick = () => {
  snd.tick();
  doInstall();
};
function settings() {
  const o = save.opt,
    live = !!play,
    put = (k, v) => {
      o[k] = v;
      store();
      settings();
    }; // live: отворени са от паузата
  const rows = [
    row(
      t('Завиване'),
      tiltNote,
      seg(
        [
          ['arrows', t('Две стрелки')],
          ['wheel', t('Волан')],
          ['tilt', t('Накланяне')],
        ],
        o.steer,
        async v => {
          tiltNote = '';
          o.steer = v;
          store();
          if (v === 'tilt') {
            settings();
            const n = go.n,
              ok = await input.askTilt();
            tiltNote = ok ? '' : t('Тук телефонът не дава наклона. Работи в приложението, дотогава остават стрелките.');
            if (n !== go.n) return; // вече е на друг екран
          }
          settings();
        },
      ),
    ),
  ];
  rows.push(
    row(
      t('Чувствителност'),
      t('Колко рязко завива наляво и надясно.'),
      steps(o.turn, 0.5, 1.5, v => put('turn', v)),
    ),
  );
  rows.push(
    row(
      t('Изглед'),
      t('По време на каране се сменя и с бутона до паузата.'),
      seg(
        [
          [0, t('Близо')],
          [1, t('Далече')],
          [2, t('От капака')],
          [3, t('От мястото')],
          [4, t('От небето')],
        ],
        o.view || 0,
        v => {
          o.view = v;
          if (live) {
            play.setView(v);
            draw(0, performance.now());
          }
          put('view', v);
        },
      ),
    ),
  );
  if (coarse || touched)
    rows.push(
      row(
        t('Бутони'),
        t('Колко големи са, докато караш.'),
        btn('bt', t('Размер {0}', Math.round((o.pad || 1) * 100) + '%'), () => {
          snd.tick();
          padsUi();
        }),
      ),
    );
  rows.push(
    row(
      t('Звук'),
      '',
      seg(
        [
          [false, t('Пуснат')],
          [true, t('Спрян')],
        ],
        o.mute,
        v => {
          snd.setMute(v);
          put('mute', v);
        },
      ),
    ),
  );
  if (navigator.vibrate && coarse)
    rows.push(
      row(
        t('Вибрация'),
        '',
        seg(
          [
            [true, t('При удар')],
            [false, t('Без|вибрация')],
          ],
          o.buzz !== false,
          v => {
            if (v) navigator.vibrate(30);
            put('buzz', v);
          },
        ),
      ),
    );
  rows.push(
    row(
      t('Картина'),
      t('Автоматичната сама намалява, ако телефонът се мъчи.'),
      seg(
        [
          ['auto', t('Автоматична')],
          ['low', t('Лека')],
          ['high', t('Пълна')],
        ],
        o.q,
        v => {
          o.q = v;
          setQuality();
          size();
          if (live) draw(0, performance.now());
          put('q', v);
        },
      ),
    ),
  );
  if (!live)
    rows.push(
      row(
        t('Език'),
        '',
        seg(
          [
            ['bg', 'Български'],
            ['en', 'English'],
          ],
          isEn() ? 'en' : 'bg',
          v => {
            speak(v);
            settings();
          },
        ),
      ),
    );
  if (install && !live)
    rows.push(row(t('Приложение'), t('Икона на екрана, цял екран и каране без интернет.'), btn('bt', t('Инсталирай'), doInstall)));
  if (!live)
    rows.push(
      row(
        t('Админ'),
        t('Само за собственика на играта.'),
        btn('bt', admin.on ? t('Влязъл си') : t('Влез'), () => {
          snd.tick();
          adminUi();
        }),
      ),
    );
  const ver = document.querySelector('meta[name=version]')?.content;
  if (ver && !live) rows.push(el('p', 'dim', t('Версия {0}', ver)));
  $('set-rows').replaceChildren(...rows);
  go('settings');
}

// --- админ ---
async function adminUi(msg = '') {
  go('admin');
  const n = go.n,
    w = $('adm'),
    k = await adminKey(),
    note = el('p', '', msg);
  if (n !== go.n) return;
  if (admin.on) {
    const coins = btn('bt', t('Добави 10 000'), () => {
      save.coins += 10000;
      store();
      snd.coins();
      adminUi(t('Сега имаш {0} монети и след изхода.', money(save.coins)));
    });
    const fps = btn('bt', hud.fps ? t('Скрий кадрите') : t('Покажи кадрите'), () => {
      hud.fps = hud.fps ? null : info;
      adminUi();
    });
    const out = btn('bt', t('Излез от админ'), () => {
      admin.on = false;
      hud.fps = null;
      purses();
      settings();
    });
    const list = [
      el('p', '', t('Всичко е отключено: колите, боята, джантите, лентите, стикерите и частите. Остава твое и след изхода.')),
      row(t('Монети'), '', coins),
      row(t('Скорост|кадри'), t('Кадри в секунда и колко тежи картината, по време на каране.'), fps),
    ];
    if (k && !k.fixed) {
      const ta = el('textarea');
      ta.readOnly = true;
      ta.value = JSON.stringify({ salt: k.salt, hash: k.hash });
      ta.setAttribute('aria-label', t('Отпечатък на паролата'));
      const cp = btn('bt', t('Копирай'), async () => {
          try {
            await navigator.clipboard.writeText(ta.value);
          } catch {
            ta.select();
            document.execCommand('copy');
          }
          cp.firstChild.textContent = t('Копирано');
        }),
        op = el('a', 'bt link'),
        rw = row(
          t('Само твоята парола'),
          t('Сложи този код в admin.json в GitHub и в приложението никой друг няма да може да влезе. Това е отпечатък, не паролата.'),
          ta,
          cp,
          op,
        );
      op.href = 'https://github.com/mihailpanajotov21-cyber/megdan/edit/main/admin.json';
      op.target = '_blank';
      op.rel = 'noopener';
      op.append(el('span', '', t('Отвори файла')));
      list.push(rw);
    }
    list.push(row('', '', out));
    if (msg) list.unshift(note);
    w.replaceChildren(...list);
    return;
  }
  const f = el('form', 'inline'),
    a = el('input'),
    b = el('input'),
    ok = btn('go red', k ? t('Влез') : t('Запази'), () => {});
  a.type = b.type = 'password';
  a.autocomplete = k ? 'current-password' : 'new-password';
  b.autocomplete = 'new-password';
  a.setAttribute('aria-label', t('Парола'));
  a.placeholder = t('Парола');
  b.placeholder = t('Още веднъж|парола');
  b.setAttribute('aria-label', t('Паролата още веднъж'));
  f.append(a, ...(k ? [] : [b]), ok);
  f.onsubmit = async e => {
    e.preventDefault();
    if (!k) {
      if (a.value.length < 8) return void (note.textContent = t('Паролата трябва да е поне 8 знака.'));
      if (a.value !== b.value) return void (note.textContent = t('Двете пароли са различни.'));
      note.textContent = t('Момент…');
      await adminMake(a.value);
    }
    note.textContent = t('Проверявам…');
    ok.disabled = true;
    const good = await adminTry(a.value);
    if (good) unlock();
    if (n !== go.n) return purses(); // излязъл е, докато паролата се е проверявала
    if (good) {
      snd.coins();
      purses();
      adminUi(k ? '' : t('Паролата е запазена. Не я забравяй, няма как да се види отново.'));
    } else {
      snd.no();
      ok.disabled = false;
      a.value = '';
      note.textContent = t('Грешна парола.');
    }
  };
  w.replaceChildren(
    el('p', '', k ? t('Въведи паролата си.') : t('Още няма парола. Измисли я сега: поне 8 знака. Който я знае, отключва всичко.')),
    f,
    note,
  );
}
const info = () => `${Math.round(R.info.render.triangles / 1000)}к, ${R.info.render.calls} р, x${dpr.toFixed(2)}`;

// --- двама онлайн ---
let net = null,
  duel = null; // duel: { host, foe: { car, tune }, stage, foeReady, meAgain, foeAgain }
const DUO = STAGES.filter(s => s.mode !== 'traffic');
async function serverInfo() {
  const q = new URLSearchParams(location.search).get('server');
  if (q) return { url: q };
  if (!serverInfo.v)
    try {
      const r = await fetch('server.json', { cache: 'no-store', signal: AbortSignal.timeout?.(8000) });
      serverInfo.v = r.ok ? await r.json() : {};
    } catch {
      return { off: true };
    } // без мрежа: следващия път пита пак
  return serverInfo.v;
}
const NONET = 'Няма връзка със сървъра. Провери интернета и пробвай пак.';
const duoView = (...n) => {
  $('duo-rows').replaceChildren(...n);
  if (mode !== 'duo') go('duo');
};
const hangUp = () => {
  const n = net;
  net = duel = null;
  if (n) {
    n.raw({ t: 'leave' });
    n.close();
  }
};
const VER = 4,
  old = () => (duel?.foe?.v || 0) < VER; // версия, за да се разбере, ако другият е със стара: тя не познава суперколите
const myCar = () => ({ car: duel?.foe && old() && carOf(save.car).two ? 'smyana' : save.car, tune: tuneOf(save.car), v: VER });
const RULES = { eq: 'Равни', real: 'Истински' }; // равни: двете коли са с класа на по-бързата, частите не важат

async function duo(msg = '') {
  end();
  hangUp();
  plaza.show(save.car, tuneOf(save.car));
  const note = msg ? [el('p', '', msg)] : [],
    my = (duo.n = (duo.n || 0) + 1);
  duoView(...note, el('p', '', t('Момент…')));
  const info = await serverInfo();
  if (my !== duo.n || mode !== 'duo') return; // междувременно е отишъл другаде
  if (info.off)
    return duoView(
      el('p', '', t(NONET)),
      btn('go white', t('Пробвай пак'), () => {
        snd.tick();
        duo();
      }),
    );
  if (!info.url) {
    const tx = el(
        'p',
        '',
        info.app
          ? t('Двама се карат в приложението: оттук страницата не може да се свърже с другия телефон.')
          : t('Единият прави стая, другият въвежда код от четири букви и карате един срещу друг. Още го правя, ще работи в приложението.'),
      ),
      l = el('a', 'go blue link');
    if (info.app) {
      l.href = info.app;
      l.target = '_blank';
      l.rel = 'noopener';
      l.append(el('span', '', t('Отвори приложението')));
    }
    return duoView(...note, tx, info.app ? l : btn('go red', t('Сам'), () => solo()));
  }
  const w = el('div', 'inline');
  w.append(
    btn('go blue', t('Направи стая'), () => {
      full();
      snd.tick();
      room();
    }),
    btn('go white', t('Влез с код'), () => {
      full();
      snd.tick();
      keypad();
    }),
  );
  duoView(
    ...note,
    el('p', '', t('Единият прави стая и казва кода на другия. На пистата сте само двамата. Който прави стаята, избира дали колите да са равни.')),
    w,
    row(
      t('Твоята кола'),
      '',
      btn('bt', t(carOf(save.car).name), () => {
        snd.tick();
        garage('duo');
      }),
    ),
  );
}

async function dial(then) {
  // свързване със сървъра, после then()
  const tx = el('p', '', t('Свързвам се…')),
    my = (duo.n = (duo.n || 0) + 1);
  duoView(
    tx,
    btn('bt', t('Откажи'), () => duo()),
  );
  const info = await serverInfo();
  if (my !== duo.n || mode !== 'duo') return;
  if (!info.url || navigator.onLine === false) return duo(t(NONET));
  const n = (net = new Net(info.url, (e, d) => {
    if (net === n) signal(e, d, tx);
  }));
  if (!(await n.connect())) {
    if (net === n) duo(t(NONET));
    return;
  }
  if (net === n) then();
}
const room = () => dial(() => net.raw({ t: 'make' }));
function keypad(code = '') {
  const C = 'БВГДЖЗКЛМНПРСТФХЦЧШ',
    V = 'АЕИОУ',
    show = isEn() ? latin : x => x,
    slots = el('div', 'code'),
    keys = el('div', 'abc'),
    put = c => {
      code = c;
      snd.tick();
      if (code.length === 4) dial(() => net.raw({ t: 'join', code }));
      else keypad(code);
    };
  for (let i = 0; i < 4; i++) slots.append(el('b', i === code.length ? 'cur' : '', show(code[i] || '')));
  for (const c of code.length % 2 ? V : C) {
    const b = el('button', '', show(c));
    b.onclick = () => put(code + c);
    keys.append(b);
  }
  const del = el('button', 'del', t('Изтрий'));
  del.onclick = () => {
    snd.tick();
    code ? keypad(code.slice(0, -1)) : duo();
  };
  keys.append(del);
  duoView(slots, keys);
}

function signal(e, d, tx) {
  if (e === 'state') {
    tx.textContent = t('Сървърът се буди. След почивка първото свързване чака около минута. Минаха {0} сек.', d);
    return;
  }
  if (e === 'room') {
    const c = el('div', 'code big'),
      code = isEn() ? latin(d.code) : d.code; // другият може да е на другия език
    for (const x of code) c.append(el('b', '', x));
    const link = `${location.origin}${location.pathname}?s=${encodeURIComponent(d.code)}`,
      sh = btn('go blue', t('Прати кода'), async () => {
        const text = t('Ела да се караме в Мегдан. Код: {0}', code);
        try {
          if (navigator.share) await navigator.share({ text, url: link });
          else {
            await navigator.clipboard.writeText(`${text} ${link}`);
            sh.firstChild.textContent = t('Копирано');
          }
        } catch {
          /* отказано */
        }
      });
    return duoView(
      el('p', '', t('Кажи този код на другия:')),
      c,
      el('p', 'dim', isEn() ? t('На телефон с български кодът е {0}', d.code) : t('На телефон с английски кодът е {0}', latin(d.code))),
      el('p', '', t('Чакам го да влезе…')),
      sh,
    );
  }
  if (e === 'none') return duo(t('Няма стая с такъв код. Провери буквите.'));
  if (e === 'busy') return duo(t('В тази стая вече сте двама.'));
  if (e === 'full') return duo(t('Сървърът е пълен. Пробвай след малко.'));
  if (e === 'pair') {
    duel = { host: d.you === 0, foe: null, stage: save.opt.duo || 'yazovira', rule: (d.you === 0 && save.opt.rule) || 'eq' };
    net.send('car', myCar());
    net.sync();
    if (duel.host) {
      net.send('pick', duel.stage);
      net.send('rule', duel.rule);
    }
    snd.coins();
    return lobby();
  }
  if (e === 'bye' || e === 'lost') {
    const cut = e === 'lost' || !!d.lost,
      why = e === 'lost' ? t('Връзката прекъсна.') : cut ? t('Другият изгуби връзка.') : t('Другият излезе.');
    if (!play?.net || mode === 'wait') return duo(why);
    play.left(why, cut);
    if (mode === 'result') result();
    else if (mode !== 'race') {
      hud.layout();
      go('race');
    }
    return;
  }
  if (e !== 'msg' || !duel) return;
  const [k, v] = d;
  if (k === 'car') {
    duel.foe = { ...v, tune: tidyTune(v?.tune) };
    if (old() && carOf(save.car).two) net.send('car', myCar());
    if (mode === 'duo') lobby();
  } else if ((k === 'pick' || k === 'race') && !DUO.some(s => s.id === v))
    return; // трасе, което тази версия не познава
  else if (k === 'pick') {
    duel.stage = v;
    if (mode === 'duo') lobby();
  } else if (k === 'rule') {
    duel.rule = v === 'real' ? 'real' : 'eq';
    if (mode === 'duo') lobby();
  } else if (k === 'race') {
    duel.stage = v;
    startDuel();
  } else if (k === 'ready') {
    duel.foeReady = true;
    fire();
  } else if (k === 'go') {
    // докато тече броенето, часовниците се сверяват още веднъж
    const p = play,
      set = () => {
        if (p && play === p && net) p.zero = net.toMine(v);
      };
    set();
    net.sync(8).then(set);
  } else if (k === 'again') {
    duel.foeAgain = true;
    rematch();
  } else if (k === 'lobby') lobby();
  else {
    play?.hear(k, v);
    if (k === 'f' && mode === 'result' && play?.net) result();
  } // финишира, докато гледам резултата
}

function lobby() {
  if (!duel) return duo();
  end();
  Object.assign(duel, { foeReady: false, meReady: false, meAgain: false, foeAgain: false });
  const h = duel.host,
    foe = duel.foe ? t(carOf(duel.foe.car)?.name || '…') : '…',
    box = el('div', 'strip');
  for (const s of DUO) {
    const b = card(s);
    b.setAttribute('aria-pressed', s.id === duel.stage);
    b.disabled = !h && s.id !== duel.stage;
    b.onclick = () => {
      if (!h) return;
      duel.stage = s.id;
      save.opt.duo = s.id;
      store();
      snd.tick();
      net.send('pick', s.id);
      lobby();
    };
    box.append(b);
  }
  const f = el('div', 'inline');
  f.append(el('p', 'vs', t('Ти: {0}. Другият: {1}.', t(carOf(save.car).name), foe)));
  if (duel.foe && old()) f.append(el('p', '', t('Другият е със стара версия. Нека затвори играта и пак да я отвори.')));
  if (h) {
    const b = btn('go red', t('Карай'), () => {
        full();
        net.send('rule', duel.rule);
        net.send('race', duel.stage);
        startDuel();
      }),
      w = el('div', 'fld rule');
    w.append(
      el('span', '', duel.rule === 'eq' ? t('Коли: никой няма предимство') : t('Коли: по-скъпата е по-бърза')),
      seg(
        Object.entries(RULES).map(([k, n]) => [k, t(n)]),
        duel.rule,
        v => {
          duel.rule = save.opt.rule = v;
          store();
          net.send('rule', v);
          lobby();
        },
      ),
    );
    b.disabled = !duel.foe || old();
    f.append(w, b);
  } else
    f.append(
      el(
        'p',
        '',
        duel.rule === 'eq' ? t('Другият избира трасето и пуска. Колите са равни.') : t('Другият избира трасето и пуска. По-скъпата кола е по-бърза.'),
      ),
    );
  const at = $('duo-rows').querySelector('.strip')?.scrollLeft;
  duoView(box, f);
  const on = box.querySelector('[aria-pressed=true]');
  box.scrollLeft = at ?? 0;
  if (!h || at === undefined) box.scrollLeft = on.offsetLeft - box.offsetLeft - 12; // избраното трасе да се вижда
}

async function startDuel() {
  Object.assign(duel, { foeReady: false, meReady: false, meAgain: false, foeAgain: false });
  const D = duel,
    st = stageOf(D.stage);
  cup = null;
  if (
    !(await prepare(
      st,
      S => new Play(ctx(), S, { net, slot: D.host ? 0 : 1, rival: D.foe, rule: D.rule, up: upOf(save.car), view: save.opt.view, ...myCar() }),
    ))
  )
    return;
  $('w-t').textContent = t(st.name);
  $('w-s').textContent = t('Чакам другия да зареди.');
  $('w-b').style.transform = 'scaleX(1)';
  await net?.sync(6);
  if (duel !== D || !play) return;
  D.meReady = true;
  net.send('ready');
  fire();
}
function fire() {
  // и двамата са заредили: хостът казва кога е „Давай!“
  if (!duel?.meReady || !duel.foeReady || !play || mode !== 'wait') return;
  if (duel.host) {
    play.zero = performance.now() + 4400;
    net.send('go', play.zero);
  }
  hud.open(play, save.races > 3 ? '' : t((touched ? TIPS : KEYTIPS)[0]));
  input.clear();
  go('race');
  last = performance.now();
}
function rematch() {
  if (!duel?.meAgain || !duel.foeAgain) return;
  if (duel.host) net.send('race', duel.stage);
  if (duel.host) startDuel();
}

// --- състезание ---
const TIPS = [
  'Вляво завиваш, вдясно даваш газ. Раираната ивица натиска и двата педала: така се плъзгаш в завой.',
  'Вихрушките по пътя пълнят вихъра. Плъзгането също.',
  'Натисни газта точно на „Давай!“ и тръгваш първи.',
  'Залепи се зад друга кола: въздушната струя те дърпа и пълни вихъра.',
];
const KEYTIPS = ['Стрелките завиват, нагоре е газ, надолу е спирачка. Shift пуска вихъра, V сменя изгледа.', ...TIPS.slice(1)];
const ROADTIP =
    'Триъгълникът е над колата, която е на пътя ти: заобиколи я или ѝ присветни, за да се дръпне. Колкото по-близо минеш, толкова повече точки. Тежък удар е край.',
  TWOTIP = 'Твоите ленти са двете вдясно. Отвъд двойната линия колите идват срещу теб и не се дръпват, но там точките са двойни.';

const ctx = () => ({
  fleet,
  snd,
  input,
  hud,
  calm,
  buzz: ms => {
    if (touched && save.opt.buzz !== false)
      try {
        navigator.vibrate?.(ms);
      } catch {
        /* забранено */
      }
  },
});

// Строи трасето и колите зад екрана за изчакване; make(S) връща състезанието
async function prepare(st, make, sub) {
  const o = save.opt;
  if (o.steer === 'tilt' && !input.tiltOn) input.askTilt();
  end();
  $('w-t').textContent = t(st.name);
  $('w-s').textContent = sub || t(st.sub);
  const bar = f => {
    $('w-b').style.transform = `scaleX(${f})`;
  };
  bar(0);
  away = duel ? duo : solo;
  go('wait');
  const n = go.n,
    stale = () => n !== go.n;
  await new Promise(r => setTimeout(r, 60));
  // вторият файл се чака само ако в него е моята кола, джантите ѝ, колата на другия или на съперник за купата
  if (
    [save.car, tuneOf(save.car).rim, duel?.foe?.car, duel?.foe?.tune.rim, ...(o.mode === 'cup' && !duel ? cupOf(o.stage.cup).cars : [])].some(
      id => carOf(id)?.two,
    )
  )
    await allCars(f => {
      if (!stale()) bar(f * 0.5);
    });
  if (stale()) return false;
  const S = await buildStage(R, st.id, QUAL[o.q][1], f => {
    if (!stale()) bar(f * 0.9);
  });
  if (stale()) {
    S.dispose();
    return false;
  }
  R.toneMappingExposure = S.L.exp;
  play = make(S);
  play.chase(0, 0);
  busy = R.compileAsync(S.scene, play.camera).catch(() => {}); // при грешка ще се компилират при първия кадър
  await busy;
  if (!stale()) busy = null;
  if (stale() || !play) return false;
  save.races++;
  slow = 0;
  return true;
}

async function start() {
  const o = save.opt,
    c = o.mode === 'cup' ? cupOf(o.stage.cup) : null,
    q = c && cupRun(c.id, NAMES, true),
    st = stageOf(c ? c.st[q.i] : o.stage[o.mode]) || STAGES.find(s => s.mode === o.mode) || STAGES[0];
  cup = c && { id: c.id, q };
  if (
    !(await prepare(
      st,
      S =>
        new Play(ctx(), S, {
          car: save.car,
          tune: tuneOf(save.car),
          up: upOf(save.car),
          rivals: c ? 7 : o.riv,
          lvl: c ? c.lvl : o.lvl,
          view: o.view,
          who: q?.who,
          pace: q?.pace,
          cars: c?.cars,
        }),
      c && t('{0}, трасе {1} от {2}', t(c.name), q.i + 1, c.st.length),
    ))
  )
    return;
  play.best = save.rec[st.id]?.score || 0;
  input.clear();
  if (st.mode === 'traffic' && save.rec[st.id]?.score) {
    hud.open(play);
    hud.drawer(true, play.t + 5);
  } // мисиите се показват за 5 секунди
  else hud.open(play, t(st.two ? TWOTIP : st.mode === 'traffic' ? ROADTIP : (touched ? TIPS : KEYTIPS)[save.races - 1] || ''));
  go('race');
  last = performance.now();
}
let away = home; // накъде води „Откажи“ от екрана за изчакване
let busy = null; // докато материалите се компилират, трасето не бива да се изхвърля
function end() {
  if (!play) return;
  const p = play,
    b = busy;
  play = busy = null;
  if (b) {
    p.quiet();
    b.then(() => p.dispose());
    return;
  }
  p.dispose();
  dropGeo(fleet, [save.car, tuneOf(save.car).rim]);
}

function pause() {
  if (mode !== 'race') return;
  go('pause');
  input.clear();
  $('p-again').hidden = !!play?.net;
  $('p-n').textContent = play?.net ? t('Другият кара, играта не спира.') : '';
  $('p-jobs').replaceChildren(...(play?.traffic ? [jobList(play.watch)] : []));
  $('p-home').firstChild.textContent = play?.traffic ? t('Приключи') : t('Излез');
  store();
  $('p-on').focus({ preventScroll: true });
}
function resume() {
  if (mode !== 'pause') return;
  input.road = !!play.traffic;
  hud.layout();
  go('race');
  last = performance.now();
}
function nextView() {
  if (mode !== 'race' || !play) return;
  play.setView((save.opt.view = ((save.opt.view || 0) + 1) % VIEWS.length));
  hud.say(t(VIEWS[save.opt.view]), 1.3);
  snd.tick();
  store();
}
// С палец върху газта браузърът не праща click за втория пръст, затова бутоните на пистата хващат самото докосване
for (const [id, fn] of [
  ['r-pause', pause],
  ['r-view', nextView],
]) {
  $(id).addEventListener('pointerdown', e => {
    e.preventDefault();
    fn();
  });
  $(id).onclick = e => {
    if (!e.detail) fn();
  }; // само от клавиатура
}
$('p-on').onclick = resume;
$('p-on').addEventListener('pointerup', () => {
  if (input.ptr.size) resume();
}); // с палец върху газта няма click
$('p-set').onclick = () => {
  snd.tick();
  settings();
};
$('p-again').onclick = () => {
  snd.tick();
  start();
};
$('p-home').onclick = () => {
  snd.tick();
  if (play?.net) duo();
  else if (play?.traffic) {
    play.frozen = true;
    result();
  } else home();
};
document.addEventListener('visibilitychange', () => {
  snd.sleep(document.hidden);
  if (!document.hidden) look();
  else if (!play?.net) pause();
});
$('c').addEventListener('webglcontextlost', e => {
  e.preventDefault();
  pause();
});
$('c').addEventListener('webglcontextrestored', () => {
  // телефонът е взел паметта на картината и я е върнал: отраженията се правят наново
  plaza?.bake();
  play?.S.bake();
  if (play && calmModes.includes(mode)) draw(0, performance.now());
});

// --- резултат ---
function result() {
  const r = play.result(),
    id = play.S.id,
    old = save.rec[id] || {},
    box = $('res'),
    done = play.watch?.done || [],
    C = cup,
    had = play.paid; // had: онлайн резултатът вече е на екрана и само се допълва
  let from = 0; // колко от монетите са от купата
  if (!r.traffic && !r.net) play.watch.finish(r.place, r.rows.length - 1);
  if (r.net && !r.time) play.halt();
  play.quiet();
  input.clear();
  box.replaceChildren();
  box.className = '';
  let rec = '';
  if (r.traffic) {
    const best = r.score > (old.score || 0),
      km = m => dec((m / 1000).toFixed(1));
    if (best) save.rec[id] = { ...old, score: r.score };
    box.append(el('h2', '', best ? t('Нов рекорд') : r.crash ? t('Удар!') : t('Край')));
    const f = el('div', 'facts');
    for (const [a, b] of [
      [t('Точки'), money(r.score)],
      [t('Рекорд'), money(Math.max(r.score, old.score || 0))],
      [t('Изминато'), r.two ? t('{0} км, насрещно {1}', km(r.dist), km(r.anti)) : t('{0} км', km(r.dist))],
      [t('Разминавания на косъм'), r.best > 1 ? t('{0}, до {1} поред', r.near, r.best) : r.near],
    ]) {
      const d = el('div');
      d.append(el('span', '', a), el('span', '', b));
      f.append(d);
    }
    box.append(f);
    box.classList.toggle('win', best);
  } else if (r.net) {
    const won = r.place === 1 && !r.cut,
      [x, y] = r.rows;
    box.append(el('h2', '', won ? t('Победа') : r.cut ? t('Няма победител') : t('Загуба')));
    box.classList.toggle('win', won);
    const l = el('ol');
    r.rows.forEach((q, i) => {
      const n = el('li', q.me ? 'me' : ''),
        m = el('span', '', q.name + ' ');
      m.append(el('small', '', t(q.car)));
      n.append(
        el('span', '', r.cut ? '' : i + 1),
        m,
        el('span', '', q.done ? clock(q.t, 2) : q.me ? '' : r.gone ? (play.cut ? '' : t('излезе')) : t('още кара')),
      );
      l.append(n);
    });
    box.append(l);
    rec = r.gone || (x.done && y.done ? t('Разлика {0} сек', dec((y.t - x.t).toFixed(2))) : '');
  } else {
    const alone = r.rows.length === 1,
      who = x => (x.me ? 0 : play.cars.indexOf(x.k) + 1);
    if (!old.time || r.time < old.time) {
      rec = t('Нов рекорд');
      save.rec[id] = { ...old, time: r.time };
    }
    if (r.lap && (!old.lap || r.lap < old.lap)) save.rec[id] = { ...(save.rec[id] || old), lap: r.lap };
    const l = el('ol');
    if (C) {
      // купа: общото класиране след това трасе
      const s = cupScore(C.id, C.q, r.rows.map(who)),
        nm = k => r.rows.find(x => who(x) === k).name;
      from = s.coins;
      box.append(el('h2', '', !s.end ? t(PLACES[r.place - 1]) : s.place === 1 ? t('Купата е твоя!') : t(PLACES[s.place - 1])));
      box.append(
        el('p', 'sub', s.end ? t('{0}, крайно класиране', t(s.c.name)) : t('{0} след {1} от {2} трасета', t(s.c.name), C.q.i, s.c.st.length)),
      );
      box.classList.toggle('win', s.end && s.place === 1);
      s.table.forEach((x, i) => {
        const n = el('li', 'pts' + (x.k ? '' : ' me'));
        n.append(el('span', '', i + 1), el('span', '', nm(x.k)), el('small', '', '+' + x.won), el('span', '', x.p));
        l.append(n);
      });
      C.end = s.end;
    } else {
      box.append(el('h2', '', alone ? t('Готово') : t(PLACES[r.place - 1])));
      box.classList.toggle('win', r.place === 1 && !alone);
    }
    if (!C)
      r.rows.forEach((q, i) => {
        const n = el('li', q.me ? 'me' : ''),
          m = el('span', '', q.name + ' ');
        m.append(el('small', '', t(q.car)));
        n.append(el('span', '', i + 1), m, el('span', '', i && q.t > r.rows[0].t ? '+' + dec((q.t - r.rows[0].t).toFixed(1)) : clock(q.t, 1)));
        l.append(n);
      });
    box.append(l);
    rec = [rec, r.lap ? t('Най-бърза обиколка {0}', clock(r.lap, 2)) : t('Най-много {0} км/ч', r.top)].filter(Boolean).join('. ');
  }
  const alone = !r.traffic && !r.net && r.rows.length === 1,
    coins = (alone ? 60 : r.coins) + from; // сам на пистата не печели от място
  save.coins += coins - (had || 0);
  play.paid = coins;
  store();
  // мисиите и задачата за деня вече са платени, тук само се изброяват
  const J = done.filter(a => a.job),
    D = done.find(a => a.day),
    plus = done.reduce((s, a) => s + a.coins + (a.extra || 0), 0);
  if (plus) {
    const f = box.querySelector('.facts') || box.appendChild(el('div', 'facts more')),
      add = (a, b) => {
        const d = el('div');
        d.append(el('span', '', a), el('span', '', '+' + money(b)));
        f.append(d);
      };
    if (J.length)
      add(
        t('Изпълнени мисии: {0}', J.length),
        J.reduce((s, a) => s + a.coins, 0),
      );
    if (D) add(D.extra ? t('Задача за деня, 7 дни поред') : t('Задача за деня'), D.coins + D.extra);
  }
  const w = el('p', 'won');
  w.append(el('i', 'coin'), '+' + money(coins + plus), el('small', '', from ? t('{0} от купата', money(from)) : rec));
  const p = el('div', 'trio');
  if (r.net) {
    const again = btn('go white', t('Реванш'), () => {
        duel.meAgain = true;
        again.disabled = true;
        again.firstChild.textContent = t('Чакам го');
        net.send('again');
        rematch();
      }),
      other = btn('bt', t('Трасета'), () => {
        net.send('lobby');
        lobby();
      });
    if (duel?.meAgain) again.firstChild.textContent = t('Чакам го');
    again.disabled = !!r.gone || !!duel?.meAgain;
    other.disabled = !!r.gone || !r.rows.every(q => q.done); // докато другият кара, трасето не се сменя
    p.append(
      again,
      other,
      btn('bt', t('Излез'), () => home()),
    );
  } else
    p.append(
      btn('go white', C && !C.end ? t('Напред') : t('Още веднъж'), () => start()),
      btn('bt', t('Гараж'), () => garage(C ? 'solo' : 'home')),
      btn('bt', C ? t('Купи|купи') : t('Трасета'), () => solo()),
    );
  box.append(w, p);
  purses();
  if (had === undefined) {
    snd.coins();
    go('result');
  }
}

// --- назад ---
// Копчето на телефона (и Escape): в състезанието е пауза, в менютата предишният екран, а от началото излиза от играта
function back() {
  if (mode === 'race') pause();
  else if (mode === 'pause') resume();
  else if (mode === 'result') play?.net ? home() : solo();
  else if (mode === 'wait') away();
  else if (mode === 'pads') settings();
  else if (mode !== 'home') document.querySelector(`#${mode} .back`)?.click();
}
const phone = !!document.querySelector('link[rel=manifest]'),
  hold = () => {
    if (phone && mode !== 'home' && mode !== 'load' && !history.state?.in) history.pushState({ in: 1 }, '');
  };
if (phone)
  addEventListener('popstate', () => {
    if (!history.state?.in) back();
  });

// --- клавиатура ---
addEventListener('keydown', e => {
  if (mode === 'race') {
    if (input.onKey(e, true)) {
      e.preventDefault();
      if (touched) {
        touched = false;
        document.body.classList.add('keys');
      }
    }
    if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) pause();
    if ((e.code === 'KeyV' || e.code === 'KeyC') && !e.repeat) nextView();
  } else if (e.repeat) return;
  else if (e.code === 'Escape') back();
  else if (e.code === 'Enter' && document.activeElement === document.body) {
    if (mode === 'home') $('h-solo').click();
    else if (mode === 'solo') $('s-go').click();
    else if (mode === 'result') $('res').querySelector('.white')?.click();
  }
});
addEventListener('keyup', e => input.onKey(e, false));
addEventListener(
  'pointerdown',
  e => {
    if (e.pointerType === 'touch' && !touched) {
      touched = true;
      document.body.classList.remove('keys');
    }
  },
  true,
);
addEventListener('blur', () => {
  input.clear(true);
});

// --- цикъл ---
let slow = 0,
  sum = 0,
  cnt = 0;
function adapt(ms) {
  // ако кадрите са бавни, сваля разделителната способност
  sum += ms;
  if (++cnt < 45) return;
  const a = sum / cnt;
  sum = cnt = 0;
  if (save.opt.q !== 'auto') return;
  slow = a > 19.5 ? Math.max(1, slow + 1) : a < 10.5 ? Math.min(-1, slow - 1) : 0; // бързите екрани показват дали има запас
  if (slow >= 2 && dpr > 0.75) {
    dpr = Math.max(0.75, dpr * 0.84);
    top = dpr;
    slow = 0;
    size();
  } else if (slow <= -3 && dpr < top) {
    dpr = Math.min(top, dpr * 1.12);
    slow = 0;
    size();
  }
}
function adaptMenu(ms) {
  if (ms > 90 || save.opt.q !== 'auto') return;
  adaptMenu.s = (adaptMenu.s || 0) + ms;
  if ((adaptMenu.n = (adaptMenu.n || 0) + 1) < 50) return;
  const a = adaptMenu.s / adaptMenu.n;
  adaptMenu.s = adaptMenu.n = 0;
  if (a > 21 && menu > 0.45) {
    menu *= 0.85;
    size();
  }
}
function draw(dt, now) {
  if (ratio.now !== ratio()) size();
  if (play) {
    play.frame(dt, now);
    const c = play.camera;
    c.aspect = W / H;
    if (mode === 'result') c.setViewOffset(W, H, 12 * parseFloat(document.documentElement.style.fontSize), 0, W, H);
    else c.clearViewOffset();
    c.updateProjectionMatrix();
    play.dust.m.material.uniforms.ph.value = (H * dpr) / (2 * Math.tan((c.fov * Math.PI) / 360));
    R.render(play.S.scene, c);
  } else {
    const rem = parseFloat(document.documentElement.style.fontSize),
      where = mode === 'garage' ? -12.5 * rem : mode === 'home' ? W * 0.2 : 0;
    plaza.frame(dt, W, H, where, calm, now, mode === 'garage' ? 'garage' : 'home');
  }
}
function loop(now) {
  requestAnimationFrame(loop);
  const ms = now - last,
    dt = Math.min(0.05, ms / 1000 || 0.016);
  last = now;
  const still = play && calmModes.includes(mode);
  if (mode === 'load' || mode === 'wait' || (still && !play?.net)) return;
  if (mode === 'race' || still) {
    if (mode === 'race') {
      input.read(now);
      if (input.pad.start) {
        pause();
        return;
      }
      if (input.pad.view && !loop.pv) nextView();
      loop.pv = input.pad.view;
    }
    adapt(ms);
    draw(dt, now);
    hud.update(now, dt);
    if (play.ended) result();
  } else {
    adaptMenu(ms);
    draw(dt, now);
  }
}

(async () => {
  size();
  purses();
  try {
    const two = carOf(save.car)?.two,
      bar = f => {
        $('ld').style.transform = `scaleX(${f})`;
      };
    [fleet] = await Promise.all([
      loadFleet('data/cars.txt', f => bar(two ? f * 0.64 : f)),
      ...['italic 900 40px SofiaX', '700 40px SofiaX', '500 16px SofiaC'].map(f =>
        Promise.race([document.fonts.load(f, 'Мегдан Megdan 29'), new Promise(r => setTimeout(r, 6000))]).catch(() => {}),
      ), // и без шрифтове се играе
    ]);
    if (two) await allCars(f => bar(0.64 + f * 0.36));
  } catch (e) {
    fail(t('Колите не се заредиха. Провери връзката и презареди страницата.'));
    throw e;
  }
  plaza = new Plaza(R, fleet);
  gui = new GarageUI(plaza, snd, { map, box, purses });
  home();
  last = performance.now();
  requestAnimationFrame(loop);
  document.body.classList.add('rdy');
  try {
    sessionStorage.removeItem('up');
  } catch {
    /* няма памет */
  }
  window.ready = 1;
  setTimeout(async () => {
    await allCars();
    if (mode === 'home' && plaza.id !== save.car) plaza.show(save.car, tuneOf(save.car));
  }, 500);
  if (document.querySelector('link[rel=manifest]') && navigator.serviceWorker) {
    const had = !!navigator.serviceWorker.controller; // при първо отваряне няма какво да се обновява
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!had) return;
      if (mode === 'home') return reload();
      newer = true;
      $('upd').hidden = false;
    });
    navigator.serviceWorker
      .register('sw.js', { updateViaCache: 'none' })
      .then(r => {
        look.at = Date.now();
        look.reg = r;
      })
      .catch(() => {});
  }
  const q = new URLSearchParams(location.search),
    inv = q.get('s');
  if (inv) {
    q.delete('s');
    try {
      history.replaceState(history.state, '', location.pathname + (String(q) && '?' + q));
    } catch {
      /* вградена страница */
    }
  } // при презареждане да не търси старата стая
  if (inv && (await serverInfo()).url) dial(() => net.raw({ t: 'join', code: cyrillic(inv.slice(0, 4)) }));
  if (await cloudSave()) {
    tidy();
    snd.setMute(save.opt.mute);
    setLang(save.opt.lang || auto());
    if (mode === 'home') home();
  }
})();

// за проверките
window.app = {
  save,
  store,
  admin,
  input,
  snd,
  R,
  home,
  solo,
  garage,
  settings,
  start,
  pause,
  resume,
  get play() {
    return play;
  },
  get mode() {
    return mode;
  },
  get plaza() {
    return plaza;
  },
  get gui() {
    return gui;
  },
  get net() {
    return net;
  },
  get duel() {
    return duel;
  },
  duo,
  room,
  dial,
  lobby,
  result,
  get dpr() {
    return dpr;
  },
  get size() {
    return { W, H, rot };
  },
  map,
  draw,
  hud,
};
