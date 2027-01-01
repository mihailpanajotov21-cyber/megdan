// Sixth Gear: екрани, меню, цикъл на играта
import { back as drawn } from './canvas.js';
import * as THREE from 'three';
import { CLOCK as PAINTCLOCK, loadFleet, CARS, carOf, rimOf, kmh, dropGeo, RIDESTK, drawSticker } from './cars.js';
import { STAGES, makePath } from './track.js';
import { buildStage } from './stage.js';
import { viewOf } from './views.js';
import { spots } from './spot.js';
import { lite } from './lite.js';
import { Play, VIEWS, PER_RIVAL, soloPay, jetPay, PRIZE } from './play.js';
import { readGhost, keepGhost } from './spirit.js';
import { state as wkState, beat as wkBeat, ghost as wkGhost, send as wkSend, over as wkOver, WEEK_PAY, now as wkNow, rideNow, rideWon, rideWin } from './tourney.js';
import { rideOf } from './rides.js';
import { pack, link, asked, fetchDuel, restore, lapOf, DARES, today as dayOf } from './duel.js';
import { RECS, HOUSE, top as fastest, beat, house } from './records.js';
import { Hud, clock, mmss, outline } from './hud.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { online } from './online.js';
import { TIMES, SLIDE_CAP, PER } from './slide.js';
import { LEARN_COINS } from './lesson.js';
import { Plaza, GarageUI, unlock } from './garage.js';
import { t, dec, lang, LANGS, auto, bind, setLang } from './lang.js';
import {
  jobs,
  jobText,
  jobPay,
  jobPart,
  today,
  dayDone,
  opened,
  streak,
  WEEK,
  DAY_COINS,
  CUPS,
  cupPrize,
  cupOf,
  cupRun,
  cupScore,
  slideDay,
  slidePay,
  topPay,
  dayNo,
  nextDay,
  BIG,
  bigDone,
  bigNext,
  short,
} from './goals.js';
import { shown, trial, ranks, prizes } from './ranked.js';
import { badge } from './badge.js';
import { rankScreen } from './rise.js';
import { keyTip, keyTable, legend } from './keys.js';
import { rulesScreen } from './rules.js';
import { extras } from './book.js';
import * as Ms from './levels.js';
import { medalScreen, won, visit, count, weekMedal } from './medals.js';
import { note, sync, board } from './times.js';
import { RANKS } from '../server/rank.js';
import { tidy, tidyMail } from './tidy.js';
import { profile } from './profile.js';
import { wake, acc, begin as syncOn } from './account.js';
import { landed, leave } from './move.js';
import { save, store, load, cloudSave, admin, money, can, TRACKS, buyTrack, hasTrack, hasPlace, tuneOf, upOf, gift, adminKey, adminMake, adminTry, adopt } from './store.js';

const $ = i => document.getElementById(i);
const CLOCK = '\u0001'; // в текста: тук тиктака колко остава до новия ден
const el = (t, c, x) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (typeof x === 'string' && x.includes(CLOCK)) {
    const [a, b] = x.split(CLOCK);
    e.append(a, el('time', 'left', nextDay()), b);
  } else if (x != null) e.textContent = x;
  return e;
};
const btn = (c, t, fn) => {
  const b = el('button', c);
  b.append(el('span', '', t));
  b.onclick = fn;
  return b;
};
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
  coarse = matchMedia('(pointer:coarse)').matches,
  mouse = matchMedia('(pointer:fine) and (hover:hover)').matches; // компютър или лаптоп
const app = $('app'),
  stageOf = id => STAGES.find(s => s.id === id);
const MODES = [
    ['laps', 'Обиколки'],
    ['race', 'От точка до точка'],
    ['top', 'Рекорди'],
    ['traffic', 'Преследване'],
    ['drift', 'Плъзгане'],
    ['cup', 'Трофеи'],
  ],
  LEVELS = ['Лесно', 'Средно', 'Трудно'],
  PLACES = ['Първо', 'Второ', 'Трето', 'Четвърто', 'Пето', 'Шесто', 'Седмо', 'Осмо'].map(x => x + ' място');

if (landed) await landed;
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
const QUAL = { auto: [1.6, 0.8, 2.25], low: [1.4, 0.45, 1.6], high: [2.2, 1, 2.5] },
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
snd.loud = save.opt.eng ?? 1;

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
  input.q = {
    W,
    H,
    u: Math.max(0.78, Math.min(1.5, H / 400, W / 740)),
    sl: px('--sl'),
    sr: px('--sr'),
    st: px('--st'),
    sb: Math.max(px('--sb'), rot ? 12 : 0),
  }; // при завъртяна картина долният ръб е страната на телефона, там Android лови жеста за назад
  if (play) hud.layout();
}
addEventListener('resize', () => {
  size();
  if (mode === 'pads') hud.layout();
  if (calmModes.includes(mode) && play) draw(0, performance.now());
});

const calmModes = ['pause', 'settings', 'pads', 'rules']; // състезанието стои зад тях
function go(m) {
  mode = m;
  go.n = (go.n || 0) + 1; // който чака нещо от мрежата, вижда дали екранът междувременно е сменен
  document.body.dataset.mode = m;
  const still = !!play && !play.net && calmModes.includes(m); // в пауза двигателят мълчи
  if (still !== !!snd.hushed) snd.hush(still);
  play?.police?.rest(still);
  hold();
  document.body.classList.toggle('keys', !touched);
}
function purses() {
  prizes();
  for (const p of document.querySelectorAll('.purse')) p.replaceChildren(el('i'), el('b', '', admin.on ? '∞' : money(save.coins)));
}
// Цял екран и хоризонтално. Инсталираното приложение само се отваря на цял екран и тогава Chrome не показва надписа си.
// Посоката не е в манифеста, защото Xiaomi не пуска от иконата приложение, което иска да се завърти още при отваряне.
const turn = () => screen.orientation?.lock?.('landscape')?.catch?.(() => {}),
  // отворена от иконата, в какъвто и да е вид: тогава цял екран не се иска изобщо
  wide = ['fullscreen', 'standalone', 'minimal-ui'].some(m => matchMedia(`(display-mode:${m})`).matches) || !!navigator.standalone;
if (wide && coarse) turn();
// В инсталираното приложение цял екран не се иска: то вече е такова, а при искане Chrome слага надпис върху играта и го държи дълго.
// Понякога след дърпане на известията остава празна черна ивица на мястото на лентата с часовника (страницата е по-ниска от екрана):
// Android вече я е скрил, но Chrome още пази мястото ѝ.
const strip = () => {
  if (!coarse || innerWidth <= innerHeight) return false;
  // най-високата картина, която този екран е давал легнал: така ивицата се усеща и ако телефонът брои екрана без нея
  const k = `${Math.max(screen.width, screen.height)}`;
  let was = 0,
    wide = 0;
  try {
    const m = JSON.parse(localStorage.sgTall || '{}');
    was = m[k] || 0;
    wide = m.w === +k || m.w < +k ? m.w || 0 : 0; // и най-широката: ивицата може да е и отстрани, до камерата
    if (innerHeight > was || innerWidth > wide) localStorage.sgTall = JSON.stringify({ [k]: Math.max(was, innerHeight), w: Math.max(wide, innerWidth) });
  } catch {}
  return innerHeight < Math.max(was, Math.min(screen.width, screen.height)) - 12 || innerWidth < wide - 12;
};
strip();
const pause4 = ms => new Promise(r => setTimeout(r, ms)),
  port = document.querySelector('meta[name=viewport]'),
  // всяко кара Android да премери прозореца наново; от най-незабележимото нататък
  CURE = {
    wake: async () => (await navigator.wakeLock.request('screen')).release(),
    fit: async () => {
      const c = port.content;
      port.content = c.replace('cover', 'contain');
      await pause4(260);
      port.content = c;
    },
    turn: async () => {
      screen.orientation.unlock();
      await pause4(120);
      await screen.orientation.lock('landscape');
    },
    flip: async () => {
      // обръща картината за миг наопаки и обратно, затова само в менютата
      await screen.orientation.lock(screen.orientation.type === 'landscape-primary' ? 'landscape-secondary' : 'landscape-primary');
      await pause4(420);
      await screen.orientation.lock('landscape');
    },
  };
// кое е помогнало на този телефон: пише се най-долу в настройките, за да се вижда от снимка
const cures = () => {
  try {
    return JSON.parse(localStorage.sgCure || '{}');
  } catch {
    return {};
  }
};
const cured = (n, ok) => {
  const L = cures();
  (L[n] ||= [0, 0])[ok ? 0 : 1]++;
  try {
    localStorage.sgCure = JSON.stringify(L);
  } catch {}
};
let curing = false;
const heal = async () => {
  if (curing || !wide || document.hidden || document.fullscreenElement || !strip()) return;
  curing = true;
  const L = cures(),
    good = n => ((L[n]?.[0] || 0) + 1) / ((L[n]?.[0] || 0) + (L[n]?.[1] || 0) + 2);
  for (const n of Object.keys(CURE).sort((a, b) => good(b) - good(a))) {
    // първо това, което на този телефон е помагало най-често
    if (n === 'flip' && (mode === 'race' || mode === 'load')) continue;
    try {
      await CURE[n]();
    } catch {
      continue; // този телефон не го може
    }
    await pause4(600);
    cured(n, !strip());
    if (!strip() || document.hidden) break;
  }
  curing = false;
};
// Chrome сам скрива лентата чак 3 секунди след известията, затова по-рано не се пипа нищо
let soon = 0;
const again = () => {
  clearTimeout(soon);
  soon = setTimeout(heal, 3900);
};
addEventListener('resize', again);
addEventListener('focus', again);
document.addEventListener('visibilitychange', () => {
  // връщане от друго приложение: проверява веднага, а не чак след 4 секунди
  if (!document.hidden) setTimeout(heal, 700);
  again();
});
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
let late = null; // по-нов запис от акаунта, който чака да свърши карането
const meName = () => {
  const me = $('h-me').firstChild,
    rk = shown();
  me.textContent = save.opt.name || t('Профил');
  if (rk >= 0) me.prepend(badge(rk, 1.7, RANKS[rk].id));
};
function home() {
  end();
  friends.hangUp();
  if (late) {
    const f = late;
    late = null;
    return f();
  }
  if (newer) return reload();
  look();
  purses();
  dayCard();
  meName();
  $('h-first').hidden = !!save.learn; // показва се само докато някой не го мине или пропусне
  $('h-soon').hidden = true;
  knob(REST);
  // първото влизане за деня: поредицата, монетите и баджът, ако е спечелен
  const v = save.races > 0 && visit();
  if (v) medalUi.show([...(v.medal ? [v.medal] : []), { day: 1, ...v }]);
  fresh100();
  if (!home.asked && acc.uid) {
    // веднъж на отваряне: местата в Топ 100 и времената от преди да има акаунт
    home.asked = 1;
    for (const s of RECS) {
      const q = fastest(s.id, roadOf(s.id));
      if (q) note(s.id, q.time, q.car);
    }
    sync().then(fresh100);
    weekOver();
  }
  plaza.show(save.car, tuneOf(save.car));
  plaza.face(-0.75);
  go('home');
}
// Задачата за днес: докосването отваря каквото трябва да се кара
function dayCard() {
  dayCard.no = dayNo();
  const b = $('h-day'),
    q = today(),
    done = dayDone(),
    n = !done && streak() % WEEK === 0 ? 0 : streak(), // след седмия ден броенето почва отначало
    m = el('i', 'week'),
    s = stageOf(q.st);
  for (let i = 0; i < WEEK; i++) m.append(el('i', i < n ? 'y' : ''));
  const r = el('b', '', done ? t('Задачата за днес е готова') : t('Задача за днес'));
  if (!done) r.append(el('i', 'coin'), money(DAY_COINS));
  b.replaceChildren(r, el('span', '', done ? t('Нова след {0}. Седем дни поред носят още {1}.', CLOCK, money(3000)) : q.say()), m);
  m.title = t('{0} от {1} дни поред', n, WEEK);
  dayCard.go = () => {
    if (!done) {
      save.opt.mode = s.mode;
      if (s.mode !== 'traffic') save.opt.stage[s.mode] = s.id;
      if (q.riv) save.opt.riv = Math.max(save.opt.riv, q.riv);
      store();
    }
    solo();
  };
}
setInterval(() => {
  // отброяването тиктака, а новият ден започва и на отворен екран
  for (const e of document.getElementsByClassName('left')) e.textContent = nextDay();
  if (dayCard.no === dayNo()) return;
  if (mode === 'home' || mode === 'solo') dayCard();
  if (mode === 'solo') solo(true);
}, 1000);
// Менюто е скоростен лост: топката минава по релсите до избраната предавка и екранът се отваря
const GEARS = { 1: [17, 22], 2: [17, 78], 3: [49.5, 22], 4: [49.5, 78], 5: [82, 22], 6: [82, 78] };
const REST = 1; // тук стои топката: „Главно меню“
function knob(n) {
  const k = $('knob'),
    [x, y] = GEARS[n];
  k.getAnimations().forEach(a => a.cancel());
  k.textContent = n;
  k.style.left = x + '%';
  k.style.top = y + '%';
}
function shift(n, then) {
  const v = go.n;
  full();
  snd.tick();
  if (shift.on) return;
  if (n === REST) return;
  roll(REST, n, () => go.n === v && then());
}
// Топката минава от предавка a до предавка n
function roll(a0, n, then = () => {}) {
  const k = $('knob'),
    [x, y] = GEARS[n],
    [x0, y0] = GEARS[a0];
  knob(a0);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    knob(n);
    return then();
  }
  const slow = n === REST; // връщането към „Главно меню“ е по-бавно, за да се види; натиснеш ли друго през това време, не чака
  shift.on = !slow;
  shift.back?.cancel();
  shift.back = null;
  const P = [
      [x0, y0],
      [x0, 50],
      [x, 50],
      [x, y],
    ].map(([a, b]) => ({ left: a + '%', top: b + '%' })),
    L = [28, Math.abs(x - x0) * 1.6, 28],
    S = L[0] + L[1] + L[2]; // колко е дълга всяка част от пътя
  P[1].offset = L[0] / S;
  P[2].offset = (L[0] + L[1]) / S;
  const T = slow ? 480 + S * 2.4 : 200 + S,
    a = k.animate(P, { duration: T, delay: slow ? 90 : 0, easing: slow ? 'cubic-bezier(.45, .05, .25, 1)' : 'cubic-bezier(.5, .1, .3, 1)', fill: 'both' }),
    end = () => {
      if (slow ? shift.back !== a : !shift.on) return;
      shift.on = false;
      shift.back = null;
      if (slow) knob(n);
      then();
    };
  if (slow) shift.back = a;
  setTimeout(
    () => {
      if (shift.on || shift.back === a) k.textContent = n;
    },
    slow ? T * 0.6 : 150 + S * 0.6,
  );
  a.onfinish = end;
  clearTimeout(shift.late);
  shift.late = setTimeout(end, T + 400); // ако браузърът е спрял движението
}
$('h-solo').onclick = () =>
  shift(5, () => {
    solo();
  });
$('h-garage').onclick = () => shift(3, () => garage('home'));
$('h-settings').onclick = () => shift(2, () => settings());
// Ranked още не е пуснат: натиснеш ли го, пише кога идва и топката се връща
const later = () => {
  const b = $('h-soon');
  b.replaceChildren(el('b', '', t('Очаквай скоро')), el('span', '', t('Ranked идва в следваща версия.')));
  b.hidden = false;
  clearTimeout(later.t);
  later.t = setTimeout(() => {
    b.hidden = true;
    if (mode === 'home') roll(4, REST);
  }, 2200);
};
$('h-rank').onclick = () => shift(4, () => (ranks() ? friends.rank() : later()));
$('h-main').onclick = () => shift(REST);
$('h-skip').onclick = () => {
  snd.tick();
  save.learn = 1;
  store();
  $('h-first').hidden = true;
};
$('h-duo').onclick = () => shift(6, () => friends.pals());
$('h-day').onclick = () => shift(5, () => dayCard.go());
for (const b of document.querySelectorAll('.back'))
  b.onclick = () => {
    snd.tick();
    if (mode === 'garage' && garage.from !== 'home') garage.from === 'duo' ? friends.back() : solo();
    else if (mode === 'duo' && friends.up()) return;
    else if (mode === 'admin') settings();
    else if (mode === 'badges') openProfile();
    else if (mode === 'where') solo(true);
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
  langUi();
}
// Копчето на началото показва сегашния език и отваря списък с всички
const langs = $('h-langs');
function langUi() {
  $('h-lang').lastElementChild.textContent = LANGS.find(q => q[0] === lang())[1];
  $('h-lang').setAttribute('aria-expanded', !langs.hidden);
  langs.replaceChildren(
    ...LANGS.map(([v, n]) => {
      const b = btn('bt', n, () => {
        snd.tick();
        langs.hidden = true;
        speak(v);
        purses();
        dayCard();
        meName();
      });
      b.lang = v;
      b.setAttribute('aria-pressed', v === lang());
      return b;
    }),
  );
}
$('h-lang').onclick = () => {
  full();
  snd.tick();
  langs.hidden = !langs.hidden;
  langUi();
};
addEventListener('pointerdown', e => {
  if (langs.hidden || e.target.closest?.('#h-lang, #h-langs')) return;
  langs.hidden = true;
  langUi();
});
langUi();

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
function lanes(two, cop) {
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
    if (cop && i !== 1) {
      // две полицейски зад теб
      if (i === 3) return;
      const q = i ? 58 : 38;
      p(`M${q} ${y}h34m-10 -7l10 7l-10 7`, 5);
      ['#ff4b4b', '#4f86ff'].forEach((c, j) => {
        const e = document.createElementNS(N, 'circle');
        e.setAttribute('cx', q - 24 + j * 13);
        e.setAttribute('cy', y);
        e.setAttribute('r', 6);
        e.style.cssText = `fill:${c};stroke:none`;
        g.append(e);
      });
      return;
    }
    p(back ? `M${x + 34} ${y}H${x}m10 -7l-10 7l10 7` : `M${x + (cop ? 60 : 0)} ${y}h34m-10 -7l10 7l-10 7`, 5);
  });
  return g;
}
function card(s, free, best) {
  // free: само се гледа, без цена; best: в „Рекорди“ пише кой е най-бърз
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
    el('span', '', t(s.sub).replace(/(\d) (\p{L}+)\/(\p{L}+)/gu, '$1\u00a0$2\u2060/\u2060$3')), // „200 км/ч“ не се къса
    el(
      'em',
      '',
      best
        ? best
        : s.mode === 'traffic' || s.mode === 'drift'
          ? (q => (q ? t('Рекорд {0} точки', money(q)) : t('Още няма рекорд')))(r?.[s.mode === 'drift' ? 'pts' + save.opt.time : 'score'])
          : (q => (r?.time ? t('{0}, рекорд {1}', q, clock(r.time, 1)) : q))(
              s.mode === 'laps' ? t('{0} обиколки', s.laps) : t('{0} км', dec((((P.end - P.line) * 4) / 1000).toFixed(1))),
            ),
    ),
  );
  if (s.jet) {
    // самолетът отгоре, като на пистата
    const j = document.createElementNS(N, 'path');
    j.setAttribute('d', 'M168 60l-20 -4l-12 -3l-22 -30h-10l9 30h-24l-9 -13h-7l4 20l-4 20h7l9 -13h24l-9 30h10l22 -30l12 -3z');
    j.classList.add('jet');
    g.replaceChildren(j);
  }
  b.append(s.mode === 'traffic' ? lanes(s.two, s.cop) : g, tx);
  if (!free && !hasTrack(s.id)) {
    // още не е купено
    const em = tx.querySelector('em');
    if (opened(s.id)) em.textContent = t('Днес е отворено за задачата');
    else {
      b.classList.add('lock');
      em.replaceChildren(el('i', 'coin'), money(TRACKS[s.id]));
    }
  }
  const m = best ? 'top' : s.mode;
  b.setAttribute('aria-pressed', save.opt.stage[m] === s.id);
  b.onclick = () => {
    save.opt.stage[m] = s.id;
    store();
    snd.tick();
    solo(true);
  };
  return b;
}
// Как се печели в „Плъзгане“ и колко монети остават за днес
function slideInfo() {
  const box = el('div', 'jobs'),
    had = slideDay(),
    row = (x, v) => {
      const d = el('div', 'job wide');
      d.append(el('span', '', x));
      if (v !== undefined) d.style.setProperty('--v', v);
      box.append(d);
    };
  box.append(el('b', '', t('Как се печели')));
  const pay = (x, v) => {
    const d = el('div', 'job'),
      c = el('em');
    c.append(el('i', 'coin'), v);
    d.append(el('span', '', x), c);
    box.append(d);
  };
  pay(t('На всеки {0} точки', PER[0]), '+1');
  pay(t('На всеки {0} точки от най-добрата серия', PER[1]), '+1');
  row(t('Дълга серия: на всеки 4 секунди множителят расте, до ×5.'));
  row(t('По ръба: 50% повече. Стена: серията свършва, точките ти остават.'));
  row(
    had < SLIDE_CAP
      ? t('Днес: {0} от {1} монети, нови след {2}', money(had), money(SLIDE_CAP), CLOCK)
      : t('Взе всичките {0} монети за днес. Нови след {1}.', money(SLIDE_CAP), CLOCK),
    had / SLIDE_CAP,
  );
  return box;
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
  // големите награди: от 100 000 до 1 000 000 точки в едно каране, всяка веднъж; следващата се пълни
  const w = el('div', 'bigs'),
    sc = live?.play.traffic.score || 0,
    next = bigNext(),
    h = el('b', 'day', t('Точки в едно каране'));
  for (const [n] of BIG) {
    const d = el('div', 'big'),
      ok = bigDone(n);
    d.classList.toggle('done', ok);
    d.classList.toggle('next', next?.[0] === n);
    if (sc && !ok) d.style.setProperty('--v', Math.max(0, Math.min(1, (sc - n + 1e5) / 1e5)));
    d.append(el('b', '', short(n)));
    d.setAttribute('aria-label', ok ? t('{0} точки, взета', money(n)) : t('{0} точки', money(n)));
    w.append(d);
  }
  const q = el('span');
  q.append(el('i', 'coin'), t('по {0}', money(BIG[0][1])));
  h.append(q);
  box.append(h, w);
  return box;
}
// Дългите мисии (на немски и руски) стават с по-дребни букви, за да остане всяка на един ред
function squeeze(box) {
  for (const q of box.querySelectorAll('.jobs:has(.bigs) .job > span')) {
    const n = q.parentElement.querySelector('em small');
    const fit = to => {
      q.style.fontSize = '';
      for (let f = 1; q.scrollWidth > q.clientWidth && f > to; ) q.style.fontSize = (f -= 0.04).toFixed(2) + 'rem';
    };
    if (n) n.textContent = n.dataset.all ||= n.textContent;
    fit(0.82);
    // „5 от 9“ става „5/9“, преди буквите да станат твърде дребни
    if (n && q.scrollWidth > q.clientWidth) n.textContent = n.dataset.all.replace(/^([\d.,\s]*\d)\D+?(\d[\d.,\s]*).*$/, (_, x, y) => x + '/' + y.trim());
    fit(0.68);
  }
}
// Купа: четирите трасета, наградата и докъде си стигнал
// Най-много, което още може да донесе избраният трофей: наградата и по 500 за всяко оставащо състезание
// Картата на седмичния турнир: пистата, колата, моето време и колко остава
// „1“ в медал, сумата и монета след нея
const payFor = (n, sum) => {
  const s = el('span', 'pay' + n);
  s.append(el('i', 'plc', n), money(sum), el('i', 'coin'));
  s.setAttribute('aria-label', t('Място {0}: {1} монети', n, money(sum)));
  return s;
};
function weekCard() {
  const w = wkNow(),
    q = wkState(),
    s = stageOf(w.st),
    b = el('button', 'trk week'),
    m = el('div', 'wk-m'),
    tx = el('div'),
    left = Math.max(0, w.end - Date.now()),
    d = Math.floor(left / 864e5),
    im = el('img'),
    win = el('em', 'pays');
  im.src = `icons/c/${w.car}.webp`;
  im.alt = t(carOf(w.car).name);
  m.append(im, trackLine((paths[s.id] ||= makePath(s)), 150, 100));
  for (const n of [1, 2, 3]) win.append(payFor(n, WEEK_PAY(n)));
  tx.append(
    el('b', '', t('Седмичен турнир')),
    el('span', '', t('{0}. Една кола за всички.', t(s.name))),
    el('em', 'st', q.t ? (q.p ? t('Твоето: {0}, място {1}', clock(q.t, 2), q.p) : t('Твоето: {0}', clock(q.t, 2))) : t('Още не си карал')),
    el('em', 'st', d > 0 ? t('Остават {0} дни', d + 1) : t('Свършва след {0} ч', Math.max(1, Math.ceil(left / 36e5)))),
  );
  b.append(m, tx, win);
  b.setAttribute('aria-pressed', save.opt.wk === 1);
  b.onclick = () => {
    save.opt.wk = 1;
    store();
    snd.tick();
    solo(true);
  };
  return b;
}
// Картата на „Возилото на седмицата“: с какво идва Grandpa Pencho, къде и какво се печели
function rideCard() {
  const w = rideNow(),
    b = el('button', 'trk week ride'),
    m = el('div', 'wk-m'),
    im = el('img'),
    tx = el('div'),
    left = Math.max(0, w.end - Date.now()),
    d = Math.floor(left / 864e5);
  const prize = el('em', 'st stk'),
    sk = el('img');
  sk.src = `icons/ride/${w.ride}-s.webp`;
  sk.alt = '';
  prize.append(sk, rideWon() ? t('Победи го: стикерът е твой') : t('Победи го и взимаш стикера'));
  im.src = `icons/ride/${w.ride}.webp`;
  im.alt = t(rideOf(w.ride).name);
  m.append(im);
  tx.append(
    el('b', '', t('Возилото на седмицата')),
    el('span', '', t('Grandpa Pencho те чака на {0}.', t(stageOf(w.st).name))),
    prize,
    el('em', 'st', d > 0 ? t('Остават {0} дни', d + 1) : t('Свършва след {0} ч', Math.max(1, Math.ceil(left / 36e5)))),
  );
  b.append(m, tx);
  b.setAttribute('aria-pressed', save.opt.wk === 2);
  b.onclick = () => {
    save.opt.wk = 2;
    store();
    snd.tick();
    solo(true);
  };
  return b;
}
async function riding() {
  const w = rideNow(),
    st = stageOf(w.st);
  cup = null;
  if (
    !(await prepare(
      st,
      S =>
        new Play(ctx(), S, {
          car: save.car,
          tune: tuneOf(save.car),
          up: upOf(save.car),
          rivals: 1,
          who: [0],
          cars: [save.car],
          ride: w.ride,
          lvl: 1, // за всички еднакво: наградата е само стикерът
          view: save.opt.view,
          line: save.opt.line,
        }),
      t('Срещу Grandpa Pencho: {0}', t(rideOf(w.ride).name)),
    ))
  )
    return;
  input.clear();
  hud.open(play, (touched ? TIPS : KEYTIPS())[save.races - 1] || '');
  $('r-keys').replaceChildren(...(!touched && save.races <= 10 ? [legend(save.opt, el, false)] : []));
  go('race');
  last = performance.now();
}
async function weekly() {
  const w = wkNow(),
    st = stageOf(w.st),
    tune = save.cars.includes(w.car) ? tuneOf(w.car) : {};
  cup = null;
  if (
    !(await prepare(
      st,
      S => {
        const g = wkGhost(S.P.n);
        return new Play(ctx(), S, {
          car: w.car,
          tune,
          up: w.up,
          rivals: 0,
          lvl: save.opt.lvl,
          view: save.opt.view,
          line: save.opt.line,
          still: save.opt.ghost === false,
          wk: w,
          trial: g ? { ...g, car: w.car, tune } : house(S, id => fleet.by[id].dim),
          best: (time, tape) => (wkBeat(S.P.n, time, tape), 0),
        });
      },
      t('Седмичен турнир: {0}', t(carOf(w.car).name)),
      [w.car, tune.rim],
    ))
  )
    return;
  input.clear();
  hud.open(play, wkState().t ? '' : t(LINETIP));
  $('r-keys').replaceChildren(...(!touched && save.races <= 10 ? [legend(save.opt, el, false)] : []));
  go('race');
  last = performance.now();
}
const weekBoard = () => {
  const w = wkNow();
  medalUi.race7({ kind: 'week', id: w.id, base: 't3', name: t('Седмичен турнир'), v: wkState().p || 0, time: wkState().t });
};
// Мястото от миналата седмица: бадж и монети, веднъж
async function weekOver() {
  try {
    const q = await wkOver();
    if (!q) return;
    purses();
    if (mode === 'home') medalUi.show([{ ...weekMedal(q), say: t('Място {0} в турнира: {1} монети', q.p, money(WEEK_PAY(q.p))) }]);
  } catch {
    /* без връзка: следващия път */
  }
}
const cupMost = () => {
  const c = cupOf(save.opt.stage.cup);
  return cupPrize(c, 1) + PRIZE[0] * (c.st.length - (cupRun(c.id)?.i || 0));
};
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
  // колко носи всяко място
  const win = el('em', 'pays');
  for (let k = 1; k < 4; k++) win.append(payFor(k, cupPrize(c, k)));
  tx.append(
    el('b', '', t(c.name)),
    el(
      'span',
      '',
      t('Съперниците карат коли до {0} км/ч.', Math.max(...c.cars.map(id => kmh(carOf(id))))).replace(/ (..)\/(.)\.$/, '\u00a0$1/\u2060$2.'),
    ),
    win,
    el('em', 'st', t('От 4. до 8. място: от {0} до {1}', money(cupPrize(c, 4)), money(cupPrize(c, 8)))),
    el(
      'em',
      'st',
      q
        ? t('Започнат: {0} от {1} трасета', q.i, c.st.length)
        : best
          ? t('Най-добре: {0}', t(PLACES[best - 1]).toLowerCase())
          : t('Още не е започнат'),
    ),
  );
  b.append(m, tx);
  b.setAttribute('aria-pressed', !save.opt.wk && save.opt.stage.cup === c.id);
  b.onclick = () => {
    save.opt.stage.cup = c.id;
    save.opt.wk = 0;
    store();
    snd.tick();
    solo(true);
  };
  return b;
}
// „Рекорди“: кого гоня на трасето: моето най-бързо каране, а докато го няма, компютъра
const roadOf = id => (paths[id] ||= makePath(stageOf(id))).n;
function champ(id) {
  const q = fastest(id, roadOf(id));
  return q ? t('Твоят рекорд {0}', clock(q.time, 2)) : clock(HOUSE[id][2], 2) + ' ' + HOUSE[id][0];
}
const spot = spots({ el, btn, snd, purses });
// Екранът с местата в Traffic
function where() {
  const st = stageOf(save.opt.stage.traffic);
  purses();
  go('where');
  spot.draw($('w-spots'), lookOf(st), (id, stay) => {
    save.opt[st?.cop ? 'lookC' : 'look'] = id;
    store();
    if (stay) return where();
    snd.tick();
    solo(true);
  });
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
  // под „Между колите“ пише, че оттам се печели най-бързо
  const both = el('div', 'earn'),
    tip = el('em'),
    a = $('s-mode').children[MODES.findIndex(([k]) => k === 'traffic')];
  a.before(both);
  tip.append(el('i', 'coin'), t('Препоръчано за монети'));
  both.append(a, tip);
  box.replaceChildren(
    ...(o.mode === 'cup'
      ? [rideCard(), weekCard(), ...CUPS.map(cupCard)]
      : o.mode === 'top'
        ? RECS.map(s => card(s, false, champ(s.id)))
        : STAGES.filter(s => s.mode === o.mode && !s.gone).map(s => card(s))),
  );
  box.classList.toggle('road', o.mode === 'traffic' || o.mode === 'drift');
  if (o.mode === 'traffic') box.append(jobList());
  if (o.mode === 'drift') box.append(slideInfo());
  const race = o.mode === 'laps' || o.mode === 'race',
    going = o.mode === 'cup' && !o.wk && !!cupRun(o.stage.cup);
  $('s-new').hidden = !going;
  const buy = o.mode !== 'cup' && !opened(o.stage[o.mode]) && TRACKS[o.stage[o.mode]];
  $('s-go').firstChild.textContent = buy
    ? can(buy)
      ? t('Отключи за {0}', money(buy))
      : buy - save.coins === 1
        ? t('Още 1 монета')
        : t('Още {0} монети', money(buy - save.coins))
    : going
      ? t('Продължи|трофей')
      : t('Карай');
  $('s-go').disabled = !!buy && !can(buy);
  solo.buy = !!buy;
  const jet = race && !!stageOf(o.stage[o.mode])?.jet, // срещу изтребителя съперникът е един
    riv = jet || (o.mode === 'cup' && o.wk === 2) ? 1 : o.riv;
  $('s-riv').hidden = !race || !!buy;
  $('s-lvl').hidden = !race || !!buy; // заключено трасе: на реда остава място за цената
  $('s-time').hidden = o.mode !== 'drift';
  $('s-riv').hidden ||= jet;
  $('s-rules').hidden = o.mode !== 'traffic';
  $('s-car').hidden = o.mode === 'cup' && o.wk === 1; // в турнира колата е една за всички
  $('s-time')
    .querySelector('.seg')
    .replaceChildren(
      ...TIMES.map(n => {
        const b = btn('', n ? t('1 минута') : t('Безкрайно'), () => {
          o.time = n;
          store();
          snd.tick();
          solo(true);
        });
        b.setAttribute('aria-pressed', o.time === n);
        return b;
      }),
    );
  $('s-riv').querySelector('b').textContent = o.riv;
  // Какво се печели: на бутона за тръгване, под всяка трудност и за всеки съперник
  $('s-riv').querySelector('em').replaceChildren(el('i', 'coin'), t('+{0} за всеки', PER_RIVAL[o.lvl]));
  const most = buy ? 0 : jet ? jetPay(o.lvl) : race ? soloPay(o.lvl, riv) : o.mode === 'drift' ? SLIDE_CAP - slideDay() : o.mode === 'cup' && !o.wk ? cupMost() : 0;
  $('s-go').lastChild.replaceChildren(...(most > 0 ? [el('i', 'coin'), race && !riv ? money(most) : t('до {0}', money(most))] : []));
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
        const c = el('small');
        c.append(el('i', 'coin'), money(jet ? jetPay(i) : soloPay(i, riv)));
        b.append(c);
        b.setAttribute('aria-pressed', o.lvl === i);
        return b;
      }),
    );
  $('s-car').querySelector('.bt span').textContent = t(carOf(save.car).name);
  // „Между колите“: изгледът на магистралата, на свободното място до колата
  $('s-look')?.remove();
  if (o.mode === 'traffic' && !buy)
    $('s-car').after(
      spot.field(lookOf(stageOf(o.stage.traffic)), () => {
        snd.tick();
        where();
      }),
    );
  go('solo');
  if (keep) box.scrollLeft = at;
  squeeze(box);
  const on = box.querySelector('.trk[aria-pressed=true]'),
    L = on && on.offsetLeft - box.offsetLeft - 12; // избраното трасе да се вижда
  if (on && (L < box.scrollLeft || L + on.offsetWidth > box.scrollLeft + box.clientWidth)) box.scrollLeft = L;
}
{
  const [a, b] = $('s-riv').querySelectorAll('button'),
    step = d => {
      save.opt.riv = Math.max(0, Math.min(7, save.opt.riv + d));
      snd.tick();
      store();
      solo(true);
    };
  a.onclick = () => step(-1);
  b.onclick = () => step(1);
}
$('s-car').querySelector('button').onclick = () => {
  snd.tick();
  garage('solo');
};
$('s-go').onclick = () => {
  const o = save.opt,
    id = o.stage[o.mode];
  full();
  const free = o.mode === 'cup' || opened(id);
  if (free === solo.buy) return solo(true); // денят се е сменил, докато гледам: бутонът прави само това, което пише на него
  if (free) {
    const cop = !!stageOf(id)?.cop;
    if (cop) return save.demoC ? start() : chaseDemo(start); // първия път играта сама показва как се кара
    if (o.mode !== 'traffic' || save.rul) return start();
    // първото каране в Traffic: първо правилата
    return rulesUi.open(t('Карай'), () => {
      save.rul = 1;
      store();
      start();
    }, () => solo(true));
  }
  if (buyTrack(id)) {
    snd.coins();
    solo(true);
  }
};
$('s-rules').onclick = () => {
  snd.tick();
  rulesUi.demo = () => chaseDemo(() => solo(true));
  rulesUi.open(t('Разбрах'), () => solo(true), null, !!stageOf(save.opt.stage.traffic)?.cop);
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
  return (rest.p ||= (async () => {
    if (!fleet.by.musala) await loadFleet('data/cars2.txt', x => rest.f?.(x * 0.82), fleet, parked);
    await loadFleet('data/cars3.txt', x => rest.f?.(0.82 + x * 0.18), fleet, parked);
  })().catch(e => {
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
    away = from === 'duo' ? () => friends.back() : from === 'solo' ? solo : home;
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
  for (const g of [$('garage'), $('rank'), $('home')]) {
    g.addEventListener('pointerdown', e => {
      if (id !== null || e.target.closest('button') || (e.target !== g && !e.target.closest('header, #g-bars'))) return;
      if (g.id === 'rank' && rankUi.skip()) return;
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
// Без увеличаване с два пръста: в браузър с „Настолен сайт“ или уголемен текст забраната в <meta> не важи
document.addEventListener('touchmove', e => e.touches.length > 1 && e.cancelable && e.preventDefault(), { passive: false });
for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
addEventListener('wheel', e => e.ctrlKey && e.preventDefault(), { passive: false });
addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  putInstall(e);
});
addEventListener('appinstalled', () => putInstall(null));
$('h-learn').onclick = () => {
  snd.tick();
  lesson();
};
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
  // изгледът се помни отделно за Traffic, където се вижда най-много от небето
  for (const [k, name, sub] of [
    ['view', t('Изглед'), t('По време на каране се сменя и с бутона до паузата.')],
    ['viewT', t('Изглед в „Полицейско преследване“'), ''],
  ])
    rows.push(
      row(
        name,
        sub,
        seg(
          [
            [0, t('Близо')],
            [1, t('Далече')],
            [2, t('От капака')],
            [3, t('От мястото')],
            [4, t('От небето')],
          ],
          o[k],
          v => {
            o[k] = v;
            if (live && k === seen()) {
              play.setView(v);
              draw(0, performance.now());
            }
            put(k, v);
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
  if (mouse)
    rows.push(row(t('Клавиши'), t('Натисни място и после клавиша, който искаш. Esc отказва, Backspace маха клавиша.'), keyTable({ opt: o, el, btn, snd, save: store })));
  rows.push(
    row(
      t('Призрак'),
      t('Прозрачна кола повтаря най-доброто ти каране на трасето.'),
      seg(
        [
          [true, t('Пуснат')],
          [false, t('Спрян')],
        ],
        o.ghost !== false,
        v => {
          if (play?.spirit) play.spirit.off = !v;
          put('ghost', v);
        },
      ),
    ),
  );
  rows.push(
    row(
      t('Най-бърза линия'),
      t('На пътя: зелено за газ, червено за спирачка. В „Рекорди“ е винаги.'),
      seg(
        [
          [true, t('Пусната')],
          [false, t('Спряна')],
        ],
        !!o.line,
        v => {
          play?.lineOn(v);
          put('line', v);
        },
      ),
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
  const vol = el('input');
  vol.type = 'range';
  vol.min = 0;
  vol.max = 100;
  vol.step = 5;
  vol.value = Math.round((o.eng ?? 1) * 100);
  vol.setAttribute('aria-label', t('Двигател'));
  const pc = el('b', 'pc', vol.value + '%');
  vol.oninput = () => {
    pc.textContent = vol.value + '%';
    snd.setPower(vol.value / 100);
  };
  vol.onchange = () => {
    put('eng', vol.value / 100);
    if (!play) snd.rev(save.car);
  };
  const vb = el('div', 'vol');
  vb.append(vol, pc);
  rows.push(row(t('Двигател'), t('Колко силно реват колите.'), vb));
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
        t('Обучение'),
        t('Газ, завиване, спиране, плъзгане и турбо, за около минута.'),
        btn('bt', t('Пусни'), () => {
          snd.tick();
          lesson();
        }),
      ),
    );
  if (!live) {
    const who = el('input'),
      say = el('p', 'dim'),
      ask = btn('bt', t('Вземи'), async () => {
        snd.tick();
        if (!who.value.trim()) return who.focus();
        ask.disabled = true;
        try {
          const got = (await gift(who.value)).filter(carOf),
            now = got.filter(id => !save.cars.includes(id));
          if (now.length) {
            save.cars.push(...now);
            store();
            snd.coins();
          }
          say.textContent = now.length
            ? t('{0} е в гаража ти!', now.map(id => carOf(id).name).join(', '))
            : got.length
              ? t('Вече е в гаража ти.')
              : t('Това име не е сред победителите. Напиши го точно както в коментара.');
        } catch {
          say.textContent = t('Няма връзка. Пробвай пак.');
        }
        ask.disabled = false;
      });
    Object.assign(who, { type: 'text', maxLength: 40, placeholder: t('Твоето име'), autocomplete: 'off', spellcheck: false });
    who.setAttribute('aria-label', t('Името от коментара ти'));
    who.onkeydown = e => {
      e.stopPropagation();
      if (e.key === 'Enter') ask.click();
    };
    const w = el('div', 'inline');
    w.append(who, ask);
    rows.push(row(t('Спечели кола?'), t('Напиши името, с което коментира.'), w), say);
  }
  if (!live)
    rows.push(
      row(
        t('Език'),
        '',
        seg(
          LANGS,
          lang(),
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
  const at = document.querySelector('meta[name=version]')?.dataset.at,
    d = at && new Date(at),
    z = n => String(n).padStart(2, '0'),
    ver = d && `${z(d.getDate())}.${z(d.getMonth() + 1)}.${d.getFullYear()}, ${z(d.getHours())}:${z(d.getMinutes())}`; // по часовника на телефона
  const C = Object.entries(cures()); // само на телефон, на който е имало черна ивица: кое колко пъти я е махнало и колко не
  if (ver && !live) rows.push(el('p', 'dim', [t('Версия {0}', ver), ...(C.length ? [`${innerWidth}×${innerHeight}`, ...C.map(([n, [y, x]]) => `${n} ${y}/${x}`)] : [])].join(', ')));
  $('set-rows').replaceChildren(...rows);
  go('settings');
}

// --- профил ---
const refit = () => {
  // записът е сменен с този от акаунта
  tidy();
  snd.setMute(save.opt.mute);
  setLang(save.opt.lang || auto());
  purses();
};
const openProfile = profile({
  $,
  el,
  btn,
  row,
  snd,
  go,
  money,
  fresh: refit,
  badges: () => {
    const [a, b] = count(),
      q = btn('go red', t('Виж баджовете'), () => {
        snd.tick();
        medalUi.open();
      });
    return more.row(row(t('Баджове'), t('{0} от {1}', a, b), q));
  },
  cups: () => {
    // спечелените трофеи: колко пъти на първо място във всеки
    const w = el('div', 'won');
    for (const c of CUPS) {
      const n = save.won[c.id] || 0,
        q = el('span', c.id + (n ? '' : ' none'));
      q.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10 9H4.5v4.5c0 4.6 2.9 7.6 7 8M30 9h5.5v4.5c0 4.6-2.9 7.6-7 8" fill="none" stroke="currentColor" stroke-width="3.2"/><path d="M9.5 5h21v11.5c0 6.2-4.4 10.6-10.5 10.6S9.5 22.7 9.5 16.500zM17.700 26h4.600v5.500h-4.600zM11.500 31h17v4.500h-17z" fill="currentColor"/></svg>';
      q.append(el('b', '', n));
      q.setAttribute('role', 'img');
      q.setAttribute('aria-label', t(c.name) + ': ' + n);
      w.append(q);
    }
    return row(t('Спечелени трофеи'), t('На първо място: бронзов, сребърен и златен.'), w);
  },
});
$('h-me').onclick = () => {
  full();
  snd.tick();
  openProfile();
};

const more = extras({ $, el, btn, row, snd, go: m => go(m), home, garage, profile: () => openProfile(), purses, calm, map, plaza: () => plaza, allCars });

// --- админ ---
async function adminUi(msg = '') {
  go('admin');
  const n = go.n,
    w = $('adm'),
    k = admin.on ? null : await adminKey().catch(() => undefined),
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
      admin.rk = null;
      hud.fps = null;
      purses();
      settings();
    });
    const list = [
      el('p', '', t('Всичко е отключено: колите, трасетата, боите (и от Ranked), джантите, лентите, стикерите и частите. Остава твое и след изхода.')),
      row(t('Монети'), '', coins),
      row(t('Посещения'), t('Колко пъти е отворена играта, откъде идват хората и кога.'), btn('bt', t('Покажи ги'), () => (location.href = 'stats.html'))),
      row(t('Скорост|кадри'), t('Кадри в секунда и колко тежи картината, по време на каране.'), fps),
    ];
    // Ranked отвътре: избраният ранг важи навсякъде до изхода от админ, без да пипа истинския
    const now = admin.rk,
      pick = (i, how) => {
        snd.tick();
        trial(i, how);
        adminUi();
      };
    list.push(
      row(
        t('Ранг за проба'),
        t('Виждаш и караш, все едно си стигнал дотам. Не влиза в топ 100.'),
        seg([[-1, t('Истинският')], ...RANKS.map((r, i) => [i, r.id])], now ? now.try : -1, i => pick(i < 0 ? null : i)),
      ),
    );
    if (now)
      list.push(
        row(
          t('Какво да видиш'),
          '',
          seg(
            [
              ['', t('Самия ранг')],
              ...(now.try < RANKS.length - 1 ? [['near', t('Качване в {0}', RANKS[now.try + 1].id)]] : []),
              ['end', t('Награда за сезона')],
            ],
            now.how,
            h => pick(now.try, h),
          ),
        ),
      );
    list.push(row('', '', out));
    if (msg) list.unshift(note);
    w.replaceChildren(...list);
    return;
  }
  if (k === undefined) return w.replaceChildren(el('p', '', t('Няма връзка. Пробвай пак.')));
  const f = el('form', 'inline'),
    m = el('input'),
    a = el('input'),
    b = el('input'),
    ok = btn('go red', k ? t('Влез') : t('Направи код'), () => {});
  m.type = 'email';
  m.autocomplete = 'username';
  m.autocapitalize = 'none';
  a.type = b.type = 'password';
  a.autocomplete = k ? 'current-password' : 'new-password';
  b.autocomplete = 'new-password';
  for (const [i, n] of [
    [m, t('Имейл')],
    [a, t('Парола')],
    [b, t('Още веднъж|парола')],
  ]) {
    i.placeholder = n;
    i.setAttribute('aria-label', n);
    i.onkeydown = e => e.stopPropagation();
  }
  f.append(m, a, ...(k ? [] : [b]), ok);
  f.onsubmit = async e => {
    e.preventDefault();
    if (!tidyMail(m.value)) return void (note.textContent = t('Този имейл не е изписан вярно.'));
    if (!k) {
      if (a.value.length < 12) return void (note.textContent = t('Паролата трябва да е поне 12 знака.'));
      if (a.value !== b.value) return void (note.textContent = t('Двете пароли са различни.'));
      note.textContent = t('Момент…');
      const j = JSON.stringify(await adminMake(m.value, a.value));
      if (n !== go.n) return;
      const ta = el('textarea'),
        cp = btn('go red', t('Копирай'), async () => {
          try {
            await navigator.clipboard.writeText(j);
          } catch {
            ta.select();
            document.execCommand('copy');
          }
          cp.firstChild.textContent = t('Копирано');
        });
      ta.readOnly = true;
      ta.value = j;
      ta.setAttribute('aria-label', t('Код за admin.json'));
      return w.replaceChildren(
        el('p', '', t('Сложи този код в admin.json в GitHub. След това влизаш с този имейл и тази парола. В кода не се виждат нито паролата, нито имейлът.')),
        row(t('Код за admin.json'), '', ta, cp),
      );
    }
    note.textContent = t('Проверявам…');
    ok.disabled = true;
    const good = await adminTry(k, m.value, a.value);
    if (good) unlock();
    if (n !== go.n) return purses(); // излязъл е, докато паролата се е проверявала
    if (good) {
      snd.coins();
      purses();
      adminUi();
    } else {
      snd.no();
      ok.disabled = false;
      a.value = '';
      note.textContent = t('Грешен имейл или парола.');
    }
  };
  w.replaceChildren(
    el('p', '', k ? t('Въведи имейла и паролата си.') : t('Админът още е заключен за всички. Измисли парола от поне 12 знака и ще получиш код, с който само ти ще влизаш.')),
    f,
    note,
  );
}
const info = () => `${Math.round(R.info.render.triangles / 1000)}к, ${R.info.render.calls} р, x${dpr.toFixed(2)}`;

// --- с приятели ---
let dueling = false; // Ranked срещу компютър
const friends = online({
  $,
  el,
  btn,
  seg,
  row,
  snd,
  hud,
  card,
  stageOf,
  full,
  end,
  garage,
  solo,
  home,
  ctx: () => ctx(),
  result: () => result(),
  prepare: (...a) => prepare(...a),
  get rank() {
    return rankUi;
  },
  go: m => go(m),
  has: c => !!fleet.by[c.id],
  duel: o => duel(o),
  profile: () => openProfile(),
  begin() {
    // „Давай!“ е насрочено, излиза се от екрана за изчакване
    hud.open(play, save.races > 3 ? '' : t((touched ? TIPS : KEYTIPS())[0]));
    input.clear();
    go('race');
    last = performance.now();
  },
  get mode() {
    return mode;
  },
  get play() {
    return play;
  },
  get plaza() {
    return plaza;
  },
});

const rulesUi = rulesScreen({ $, el, snd, go: m => go(m) });
const medalUi = medalScreen({ $, el, btn, snd, calm, go: m => go(m), buzz: ms => ctx().buzz(ms), board, inn: () => !!acc.uid, login: () => openProfile() });
const rankUi = rankScreen({ $, el, btn, snd, calm, go: m => go(m), buzz: ms => ctx().buzz(ms), plaza: () => plaza });

// --- състезание ---
const TIPS = [
  'Дръж „Плъзгане“ и завий навътре: колата минава завоя, без да пускаш газта.',
  'Вихрушките по пътя пълнят турбото. Плъзгането също.',
  'Натисни газта точно на „Давай!“ и тръгваш първи.',
  'Залепи се зад друга кола: въздушната струя те дърпа и пълни турбото.',
];
const KEYTIPS = () => [keyTip(save.opt), ...TIPS.slice(1)];
const TWOTIP = 'Твоите ленти са двете вдясно. Отвъд двойната линия колите идват срещу теб и не се дръпват, но там точките за пътя са двойни.';

const LINETIP = 'По линията се минава най-бързо: зелено е за газ, червено за спирачка. Прозрачната кола е времето, което гониш.';
const SLIDETIP =
  'Дръж газта и завий: колата тръгва настрани. Пуснеш ли стрелката, се изправя плавно. Задържиш ли другата, се прехвърля. Близо до ръба точките са повече.';

const ctx = () => ({
  fleet,
  snd,
  input,
  hud,
  calm,
  low: save.opt.q === 'low',
  buzz: ms => {
    if (touched && save.opt.buzz !== false)
      try {
        navigator.vibrate?.(ms);
      } catch {
        /* забранено */
      }
  },
});

const lookOf = st => {
  const id = viewOf(st?.cop ? save.opt.lookC || 'grad' : save.opt.look);
  return hasPlace(id) ? id : st?.cop ? 'grad' : 'zalez';
}; // преследването е нощем в града, докато не избереш друго
// Строи трасето и колите зад екрана за изчакване; make(S) връща състезанието
// need: колите и джантите на другите, за да се чака вторият файл само когато трябва
async function prepare(st, make, sub, need = []) {
  medalUi.close();
  const o = save.opt;
  if (o.steer === 'tilt' && !input.tiltOn) input.askTilt();
  end();
  $('w-t').textContent = t(st.name);
  $('w-s').textContent = sub || t(st.sub);
  const bar = f => {
    $('w-b').style.transform = `scaleX(${f})`;
  };
  bar(0);
  away = friends.room || dueling ? () => friends.open() : solo;
  go('wait');
  const n = go.n,
    stale = () => n !== go.n;
  await new Promise(r => setTimeout(r, 60));
  if ([save.car, tuneOf(save.car).rim, ...need].some(id => carOf(id)?.two))
    await allCars(f => {
      if (!stale()) bar(f * 0.5);
    });
  if (stale()) return false;
  const S = await buildStage(R, st.id, QUAL[o.q][1], f => {
    if (!stale()) bar(f * 0.9);
  }, lookOf(st));
  if (stale()) {
    S.dispose();
    return false;
  }
  R.toneMappingExposure = S.L.exp;
  play = make(S);
  if (o.q === 'low' && !document.documentElement.dataset.speed) lite(R, S, play.cars); // speed.html го пуска сам, за да сравнява
  play.chase(0, 0);
  busy = R.compileAsync(S.scene, play.camera).catch(() => {}); // при грешка ще се компилират при първия кадър
  await busy;
  if (!stale()) busy = null;
  if (stale() || !play) return false;
  save.races++;
  slow = 0;
  return true;
}

// Нов рекорд в „Рекорди“: записва се още докато карам. Връща колко монети носи
function topped(id, road, time, tape) {
  if (!beat(id, road, time, save.car, tuneOf(save.car), tape)) return 0;
  const pay = topPay(id);
  if (pay) snd.coins();
  store();
  return pay;
}
// Призракът се вижда, когато караш сам за време, не в купите
const ghost = (st, c) =>
  c || save.opt.ghost === false || (st.mode !== 'laps' && st.mode !== 'race') ? null : readGhost(st.id, (paths[st.id] ||= makePath(st)).n);
const redo = () => (play?.o.vs ? takeDare(play.o.vs) : play?.o.wk ? weekly() : play?.o.ride ? riding() : start());
async function start() {
  if (save.opt.mode === 'cup' && save.opt.wk) return save.opt.wk === 2 ? riding() : weekly();
  const o = save.opt,
    c = o.mode === 'cup' ? cupOf(o.stage.cup) : null,
    q = c && cupRun(c.id, true),
    st = stageOf(c ? c.st[q.i] : o.stage[o.mode]) || STAGES.find(s => s.mode === o.mode && !s.gone) || STAGES[0];
  if (!c && !opened(st.id)) return solo(); // трасето на задачата вече е затворено
  cup = c && { id: c.id, q };
  const chase = o.mode === 'top',
    lead = chase && fastest(st.id, roadOf(st.id)); // „Рекорди“: сам срещу най-доброто си време
  if (
    !(await prepare(
      st,
      S =>
        new Play(ctx(), S, {
          car: save.car,
          tune: tuneOf(save.car),
          up: upOf(save.car),
          rivals: c ? 7 : chase ? 0 : o.riv,
          lvl: c ? c.lvl : o.lvl,
          view: o.mode === 'traffic' ? o.viewT : o.view,
          who: q?.who,
          pace: q?.pace,
          cars: c?.cars,
          time: o.time,
          line: o.line,
          still: o.ghost === false,
          trial: chase && (lead || house(S, id => fleet.by[id].dim)),
          best: (time, tape) => topped(st.id, S.P.n, time, tape),
          ghost: ghost(st, c),
        }),
      c && t('{0}, трасе {1} от {2}', t(c.name), q.i + 1, c.st.length),
      c?.cars || (lead ? [lead.car, lead.tune?.rim] : []),
    ))
  )
    return;
  play.cap = SLIDE_CAP - slideDay(); // толкова още може да донесе днес нивото за плъзгане
  play.best = save.rec[st.id]?.[play.slide ? 'pts' + o.time : 'score'] || 0;
  input.clear();
  if (st.mode === 'traffic' && save.rec[st.id]?.score) {
    hud.open(play);
    hud.drawer(true, play.t + 3.4);
  } // мисиите се показват за 5 секунди
  else
    hud.open(
      play,
      t(
        play.slide
          ? SLIDETIP
          : chase
            ? LINETIP
            : st.mode === 'traffic' // правилата вече ги е видял на отделен екран, а съветът закрива колите отпред
              ? (st.two && save.rul < 2 && ((save.rul = 2), store(), TWOTIP)) || ''
              : (touched ? TIPS : KEYTIPS())[save.races - 1] || '',
      ),
    );
  // от клавиатура: първите карания клавишите стоят малко долу вляво
  $('r-keys').replaceChildren(...(!touched && save.races <= 10 ? [legend(save.opt, el, !!play.traffic)] : []));
  go('race');
  last = performance.now();
}
// --- „Предизвикай приятел“ ---
const DARE_COINS = 300; // за първата победа за деня
const trackLine = (P, w, h) => {
  const N = 'http://www.w3.org/2000/svg',
    g = document.createElementNS(N, 'svg'),
    p = document.createElementNS(N, 'path'),
    o = outline(P, w, h, 8);
  g.setAttribute('viewBox', `0 0 ${w} ${h}`);
  p.setAttribute('d', 'M' + o.pts.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L'));
  g.append(p);
  return g;
};
// Прати моето време: g { st, time, car, tune, up, name, d }
async function sendDare(g, b) {
  snd.tick();
  const s = stageOf(g.st),
    lb = b.querySelector('span'),
    was = lb.textContent;
  b.disabled = true;
  lb.textContent = t('Правя линка');
  try {
    const url = await link(pack(g, (paths[s.id] ||= makePath(s)))),
      text = t('Карах {0} за {1} в Sixth Gear. Можеш ли по-бързо?', t(s.name), clock(g.time, 2));
    if (navigator.share && touched) await navigator.share({ text, url });
    else {
      await navigator.clipboard.writeText(`${text} ${url}`);
      lb.textContent = t('Копирано');
      await new Promise(r => setTimeout(r, 1600));
    }
  } catch {
    /* отказано */
  }
  b.disabled = false;
  lb.textContent = was;
}
// Най-бързото от това каране, готово за линк; null, ако няма какво да се прати
function dareOf(r) {
  const id = play.S.id;
  if (cup || play.o.wk || play.o.duel || play.o.rank || r.net || !r.time && !r.runs?.length || !DARES.some(s => s.id === id)) return null;
  const me = play.o.vs ? { car: play.o.car, tune: play.o.tune, up: play.o.up } : { car: save.car, tune: tuneOf(save.car), up: upOf(save.car) },
    g = { st: id, ...me, name: save.opt.name || '' };
  if (r.runs?.length) return { ...g, time: r.best.time, d: r.best.tape.d };
  if (!play.tape) return null;
  if (!play.laps) return { ...g, time: r.time, d: play.tape.d };
  const i = play.lapT.indexOf(Math.min(...play.lapT)),
    t0 = play.lapS[i];
  return i < 0 || t0 === undefined ? null : { ...g, time: play.lapT[i], d: lapOf(play.tape.d, t0, play.lapT[i], play.line + i * play.P.len) };
}
async function takeDare(g) {
  cup = null;
  dueling = false;
  const st = stageOf(g.st),
    o = save.opt;
  if (
    !(await prepare(
      st,
      S =>
        new Play(ctx(), S, {
          car: g.car,
          tune: g.tune,
          up: g.up,
          rivals: 0,
          lvl: o.lvl,
          view: o.view,
          line: o.line,
          vs: g,
          trial: { name: g.name || t('Приятел'), time: g.time, car: g.car, tune: g.tune, d: restore(g, S.P) },
          best: () => 0,
        }),
      t('Срещу {0}', g.name || t('Приятел')),
      [g.car, g.tune?.rim],
    ))
  )
    return;
  input.clear();
  hud.open(play, touched && save.races < 3 ? t('Газта е вдясно, стрелките са вляво. Бъди по-бърз от прозрачната кола.') : '');
  $('r-keys').replaceChildren(...(!touched && save.races <= 10 ? [legend(save.opt, el, false)] : []));
  go('race');
  last = performance.now();
}
// Екранът, който вижда приятелят, като отвори линка
async function dared(q) {
  const box = $('vs-in'),
    no = () => home();
  box.replaceChildren(el('p', 'vs-k', t('Зареждам предизвикателството')));
  go('vs');
  const n = go.n;
  let g = null,
    off = false;
  try {
    g = await fetchDuel(q);
  } catch {
    off = true;
  }
  if (n !== go.n) return;
  if (!g) {
    box.replaceChildren(
      el('h2', '', t(off ? 'Няма връзка' : 'Този линк не е цял')),
      el('p', 'sub', t(off ? 'Провери интернета и отвори линка пак.' : 'Помоли приятеля си да го прати отново.')),
      Object.assign(el('div', 'trio'), {}),
    );
    box.lastChild.append(btn('go white', t('Към играта'), no));
    return;
  }
  const s = stageOf(g.st);
  if (carOf(g.car).two) await allCars();
  if (n !== go.n) return;
  plaza.show(g.car, g.tune);
  plaza.face(0.75);
  const a = el('div', 'trio'),
    m = el('div', 'vs-m'),
    f = el('div');
  a.append(btn('go white', t('Приемам'), () => takeDare(g)), btn('bt', t('Не сега'), no));
  f.append(el('b', '', clock(g.time, 2)), el('span', '', s.mode === 'laps' ? t('{0}, една обиколка', t(s.name)) : t(s.name)));
  m.append(trackLine((paths[s.id] ||= makePath(s)), 150, 100), f);
  box.replaceChildren(
    el('h2', '', g.name ? t('{0} те предизвиква', g.name) : t('Приятел те предизвиква')),
    m,
    el('p', 'sub', t('Карате с една и съща кола: {0}. Гониш прозрачната кола на приятеля си.', t(carOf(g.car).name))),
    a,
  );
}
// Ranked срещу компютър: един съперник с моята скорост; pay: монетите за победа и загуба
async function duel(o) {
  cup = null;
  dueling = true;
  const ok = await prepare(
    stageOf(o.stage),
    S =>
      new Play(ctx(), S, { car: save.car, tune: tuneOf(save.car), up: upOf(save.car), rivals: 1, lvl: o.lvl, pay: o.pay, duel: true, view: save.opt.view, line: save.opt.line }),
    t('Ranked срещу Grandpa Pencho'),
  );
  dueling = false;
  if (!ok) return;
  input.clear();
  hud.open(play);
  friends.rk.started();
  go('race');
  last = performance.now();
}
// Краткото обучение
async function lesson() {
  cup = null;
  full();
  if (
    !(await prepare(
      stageOf('letishte'),
      S =>
        new Play(ctx(), S, {
          car: save.car,
          tune: tuneOf(save.car),
          up: upOf(save.car),
          rivals: 0,
          lvl: 0,
          view: save.opt.view,
          learn: touched ? 'touch' : 'keys',
        }),
      t('Как се играе'),
    ))
  )
    return;
  input.clear();
  hud.open(play);
  go('race');
  last = performance.now();
}
// Урокът за преследването: истинско каране, в което играта натиска бутоните. then: какво става след него
let demoThen = null;
async function chaseDemo(then) {
  demoThen = then;
  cup = null;
  full();
  const st = STAGES.find(s => s.cop);
  if (!(await prepare(st, S => new Play(ctx(), S, { car: save.car, tune: tuneOf(save.car), rivals: 0, lvl: 0, view: 0, demo: true }), t('Как се играе')))) return;
  input.clear();
  hud.open(play);
  $('r-skip').firstChild.textContent = t('Пропусни');
  go('race');
  last = performance.now();
}
function demoEnd() {
  if (!play?.demo) return;
  save.demoC = save.rulC = 1;
  store();
  const f = demoThen || start;
  demoThen = null;
  end();
  f();
}
$('r-skip').onclick = () => {
  snd.tick();
  demoEnd();
};
let away = home; // накъде води „Откажи“ от екрана за изчакване
let busy = null; // докато материалите се компилират, трасето не бива да се изхвърля
function end() {
  if (!play) return;
  if (play.o.duel) friends.rk.botDone(false, 0); // излязъл е по средата: загуба (след края вече е отчетено)
  const p = play,
    b = busy;
  play = busy = null;
  if (b) {
    p.quiet();
    b.then(() => p.dispose());
    return;
  }
  p.dispose();
  dropGeo(fleet, [save.car, tuneOf(save.car).rim || rimOf(save.car)]);
}

const ends = () => play?.traffic || (play?.slide && play.t > 0) || play?.runs?.length; // има резултат и по средата
function pause() {
  if (play?.demo && mode === 'race') return; // урокът просто продължава, като се върнеш
  if (mode !== 'race') return;
  go('pause');
  $('pause').classList.remove('asking');
  input.clear();
  const rk = play?.o.rank || play?.o.duel; // в Ranked се кара докрай
  $('p-again').hidden = !!play?.net || !!rk;
  $('p-n').textContent = [play?.net ? t('Другите карат, играта не спира.') : '', rk ? t('Излезеш ли, губиш.') : ''].filter(Boolean).join(' ');
  $('p-jobs').replaceChildren(...(play?.traffic ? [jobList(play.watch)] : touched ? [] : [legend(save.opt, el)]));
  $('p-home').hidden = !play?.net && !ends();
  $('p-home').firstChild.textContent = play?.net ? t('Излез') : play?.slide && !play.slide.of ? t('Край|бутон') : t('Приключи');
  $('p-rules').hidden = !play?.traffic;
  $('p-back').hidden = !!(play?.net || play?.o.duel || play?.o.vs || play?.learn); // там „Излез“ или менюто е една стъпка назад
  $('p-menu').classList.toggle('wide', [$('p-rules'), $('p-again'), $('p-home'), $('p-back')].filter(b => !b.hidden).length % 2 === 1); // сам на реда е широк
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
const seen = () => (play?.traffic ? 'viewT' : 'view'); // кой от двата изгледа важи за това каране
function nextView() {
  if (mode !== 'race' || !play) return;
  const k = seen();
  play.setView((save.opt[k] = (save.opt[k] + 1) % VIEWS.length));
  hud.say(t(VIEWS[save.opt[k]]), 1.3);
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
$('p-set').onclick = () => {
  if (mode !== 'pause') return;
  snd.tick();
  settings();
};
// „Отначало“ не записва монетите от карането, затова първо пита
const ask = on => {
  $('pause').classList.toggle('asking', on);
  $(on ? 'p-no' : 'p-on').focus({ preventScroll: true });
};
$('p-again').onclick = () => {
  if (mode !== 'pause') return;
  snd.tick();
  if (play?.learn) return lesson();
  const n = play?.slide ? Math.min(play.earned(), SLIDE_CAP - slideDay()) : play?.earned() || 0;
  if (n < 1) return redo();
  $('p-ask').firstChild.textContent = t('Ако направиш това, ще загубиш спечелените монети: {0}. Искаш ли да продължиш?', money(n));
  ask(true);
};
$('p-no').onclick = () => {
  snd.tick();
  ask(false);
};
$('p-yes').onclick = () => {
  if (mode !== 'pause') return;
  snd.tick();
  redo();
};
const cut = () => {
  play.frozen = true;
  result();
};
$('p-home').onclick = () => {
  if (mode !== 'pause') return;
  snd.tick();
  if (play?.net) friends.open();
  else cut();
};
$('p-rules').onclick = () => {
  snd.tick();
  rulesUi.demo = null;
  rulesUi.open(t('Разбрах'), () => go('pause'), null, !!play?.police);
};
$('p-menu').onclick = () => {
  if (mode !== 'pause') return;
  snd.tick();
  if (!play?.net && ends()) cut();
  home();
}; // спечеленото дотук се записва
// една стъпка назад: екранът, от който тръгна карането
$('p-back').onclick = () => {
  if (mode !== 'pause') return;
  snd.tick();
  if (ends()) cut();
  solo();
};
for (const id of ['p-on', 'p-set', 'p-rules', 'p-again', 'p-home', 'p-back', 'p-menu', 'p-no', 'p-yes'])
  $(id).addEventListener('pointerup', () => {
    if (input.ptr.size) $(id).onclick();
  }); // с палец върху газта няма click
document.addEventListener('visibilitychange', () => {
  snd.sleep(document.hidden);
  if (!document.hidden) look();
  else if (!play?.net) pause();
});
$('c').addEventListener('webglcontextlost', e => {
  e.preventDefault();
  pause();
});
$('c').addEventListener('webglcontextrestored', async () => {
  // телефонът е взел паметта на картината и я е върнал: първо се връщат рисунките, после отраженията се правят наново
  const show = R.render;
  R.render = () => {};
  await drawn();
  R.render = show;
  plaza?.bake();
  play?.S.bake();
  if (play && calmModes.includes(mode)) draw(0, performance.now());
});

// --- резултат ---
const svgDare = () => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.innerHTML = '<path d="M12 15V3.500M7.500 8L12 3.500 16.500 8M5 13v7.500h14V13"/>';
  return s;
};
const paid = c => {
  const s = el('span', '', '+' + money(c));
  s.append(el('i', 'coin'));
  return s;
};
const row2 = (a, b) => {
  const d = el('div');
  d.append(el('span', '', a), b instanceof Node ? b : el('span', '', b));
  return d;
};
const payRow = (a, b, c) => {
  const d = row2(a, b);
  d.append(c === undefined ? el('span') : paid(c));
  return d;
};
// Нови места в Топ 100: отговорът идва по-късно, затова баджът излиза на първия спокоен екран
let wins = [];
function fresh100(L = []) {
  wins.push(...L);
  if (wins.length && ['result', 'home', 'solo', 'badges', 'profile'].includes(mode)) medalUi.show(wins.splice(0));
}
function result() {
  const r = play.result(),
    id = play.S.id,
    old = save.rec[id] || {},
    box = $('res'),
    done = play.watch?.done || [],
    C = cup,
    had = play.paid; // had: онлайн резултатът вече е на екрана и само се допълва
  let from = 0; // колко от монетите са от купата
  if (!r.traffic && !r.net && !r.slide && !r.learn && r.time) play.watch.finish(r.place, r.rows.length - 1);
  if (r.net && !r.time) play.halt();
  play.quiet();
  more.ran(play, r);
  input.clear();
  box.replaceChildren();
  box.className = '';
  let rec = '';
  if (r.learn) {
    r.coins = save.learn ? 0 : LEARN_COINS;
    save.learn = 1;
    box.append(el('h2', '', t('Вече можеш')));
    const f = el('div', 'facts tips');
    for (const [a, b] of [
      [t('Всички режими'), t('Всяко каране носи монети, купите най-много.')],
      [t('Гараж'), t('С монетите купуваш коли, трасета, боя и части.')],
      [t('С приятели'), t('До петима в стая с код или линк.')],
      [t('Всеки ден'), t('Има задача за 500 монети.')],
    ]) {
      const d = el('div');
      d.append(el('b', '', a), el('span', '', b));
      f.append(d);
    }
    box.append(f);
  } else if (r.trial && play.o.vs) {
    // предизвикателство: чуждата кола не влиза в моите рекорди
    const q = r.best,
      g = play.o.vs,
      win = q.time < g.time,
      him = g.name || t('Приятел'),
      f = el('div', 'facts');
    r.dare = win ? 2 : 1;
    if (win && had === undefined && save.vsDay !== dayOf()) {
      save.vsDay = dayOf();
      r.won = 0;
      r.bonus = DARE_COINS;
    }
    box.append(el('h2', '', win ? t('По-бърз си!') : t('{0} остава пръв', him)));
    box.classList.toggle('win', win);
    box.append(el('p', 'sub', t(win ? 'С {0} сек по-бързо от {1}' : '{0} сек след {1}', dec(Math.abs(q.time - g.time).toFixed(2)), him)));
    for (const [a, b] of [
      [t('Твоето време'), clock(q.time, 2)],
      [him, clock(g.time, 2)],
    ])
      f.append(row2(a, b));
    box.append(f);
    r.coins = 60 + (r.bonus || 0);
    rec = r.bonus ? t('Първа победа за деня') : t('Най-много {0} км/ч', r.top);
  } else if (r.trial && play.o.wk) {
    const q = r.best,
      s = wkState(),
      first = Math.abs(s.t - q.time) < 0.002, // това е най-доброто ми за седмицата
      f = el('div', 'facts'),
      place = el('span', '', acc.uid ? '…' : t('само с акаунт'));
    box.append(el('h2', '', first ? t('Най-доброто ти') : clock(q.time, 2)));
    box.classList.toggle('win', first);
    box.append(el('p', 'sub', t('Седмичен турнир: {0}', t(stageOf(id).name))));
    f.append(row2(t('Това каране'), clock(q.time, 2)), row2(t('Най-добро за седмицата'), clock(s.t, 2)), row2(t('Място'), place));
    box.append(f);
    if (acc.uid)
      (s.sent && s.p && !first ? Promise.resolve(s.p) : wkSend()).then(
        p => (place.textContent = p ? String(p) : t('още не се вижда')),
        () => (place.textContent = t('Няма връзка')),
      );
    r.coins = 60;
    rec = t('Най-много {0} км/ч', r.top);
  } else if (r.trial) {
    const q = r.best,
      g = play.o.trial,
      first = q.time < g.time,
      dif = dec(Math.abs(q.time - g.time).toFixed(2)); // g: кого гонех в началото
    if (play.laps) {
      if (!old.lap || q.time < old.lap) save.rec[id] = { ...old, lap: q.time };
    } else if (!old.time || q.time < old.time) {
      save.rec[id] = { ...old, time: q.time };
      keepGhost(id, play.P.n, q.time, save.car, tuneOf(save.car), q.tape);
    }
    if (!stageOf(id)?.jet && note(id, q.time, save.car)) sync([id]).then(fresh100); // място в Топ 100 на трасето
    box.append(el('h2', '', first ? t('Нов рекорд') : clock(q.time, 2)));
    box.classList.toggle('win', first);
    box.append(
      el(
        'p',
        'sub',
        first
          ? g.name
            ? t('{0}, с {1} сек по-бързо от {2}', clock(q.time, 2), dif, g.name)
            : t('{0}, с {1} сек по-бързо от преди', clock(q.time, 2), dif)
          : g.name
            ? t('{0} сек след рекорда на {1}', dif, g.name)
            : t('{0} сек след рекорда ти', dif),
      ),
    );
    if (play.laps) {
      const l = el('ol');
      r.runs.forEach((x, i) => {
        const n = el('li', x === q ? 'me' : '');
        n.append(el('span', '', i + 1), el('span', '', t('Обиколка {0}', i + 1)), el('span', '', clock(x.time, 2)));
        l.append(n);
      });
      box.append(l);
    } else {
      const f = el('div', 'facts');
      for (const [a, b] of [
        [t('Твоето време'), clock(q.time, 2)],
        [first ? t('Рекордът беше') : t('Рекорд'), clock(g.time, 2)],
      ]) {
        const d = el('div');
        d.append(el('span', '', a), el('span', '', b));
        f.append(d);
      }
      box.append(f);
    }
    r.coins = 60 + r.won; // наградата за рекорда вече е платена, тук само се показва
    rec = t('Най-много {0} км/ч', r.top);
  } else if (r.traffic) {
    const best = r.score > (old.score || 0),
      km = m => dec((m / 1000).toFixed(1));
    if (best) save.rec[id] = { ...old, score: r.score };
    box.append(el('h2', '', best ? t('Нов рекорд') : r.cop?.busted ? t('Арестуваха те!') : r.crash ? t('Удар!') : t('Край')));
    const f = el('div', 'facts pay'),
      q = r.pay; // последната колона: колко монети носи всяко нещо
    for (const [a, b, c] of [
      [t('Точки'), best ? money(r.score) : t('{0}, рекорд {1}', money(r.score), money(old.score || 0))],
      ...(r.cop
        ? [
            [t('Издържа'), mmss(r.cop.time)],
            [t('Блъснати полицаи'), money(r.cop.smashed), q.cops],
            [t('Минати блокади'), money(r.cop.passed)],
          ]
        : []),
      [t('Изминато'), r.two ? t('{0} км, насрещно {1}', km(r.dist), t('{0} км', km(r.anti))) : t('{0} км', km(r.dist)), q.run],
      [t('Подминати коли'), money(r.past), q.past],
      [t('На косъм|ред'), r.best > 1 ? t('{0}, до {1} поред', r.near, r.best) : r.near, q.close],
      [t('Над 200 км/ч'), t('{0} сек', Math.floor(r.fast)), q.fast],
    ])
      f.append(payRow(a, b, c));
    box.append(f);
    box.classList.toggle('win', best);
  } else if (r.slide) {
    const key = 'pts' + r.of,
      best = r.score > (old[key] || 0);
    if (best) save.rec[id] = { ...old, [key]: r.score };
    box.append(el('h2', '', best ? t('Нов рекорд') : t('Край')));
    const f = el('div', 'facts pay');
    for (const [a, b, c] of [
      [t('Точки'), money(r.score), r.pay[0]],
      [t('Най-добра серия'), money(r.top), r.pay[1]],
      [t('Рекорд'), money(Math.max(r.score, old[key] || 0))],
      [t('Най-дълга серия'), t('{0} сек', dec(r.long.toFixed(1)))],
      [t('Общо плъзгане'), t('{0} сек', Math.round(r.total))],
    ]) {
      f.append(payRow(a, b, c));
    }
    box.append(f);
    box.classList.toggle('win', best);
    r.coins = slidePay(r.coins);
    rec =
      slideDay() < SLIDE_CAP
        ? t('Днес: {0} от {1} монети', money(slideDay()), money(SLIDE_CAP))
        : t('Взе всичките {0} монети за днес. Нови след {1}.', money(SLIDE_CAP), CLOCK);
  } else if (r.net) {
    const won = r.place === 1 && !r.cut,
      first = r.rows[0];
    friends.finished();
    const rk = play.o.rank,
      v = rk && friends.rk.last;
    box.append(
      el(
        'h2',
        '',
        rk
          ? t(v ? (v.why === 'void' ? 'Няма победител' : v.win ? 'Победа' : 'Загуба') : r.cut ? 'Връзката прекъсна: загуба' : 'Чакам резултата…')
          : won
            ? t('Победа')
            : r.cut
              ? t('Няма победител')
              : t(PLACES[r.place - 1]),
      ),
    );
    box.classList.toggle('win', rk ? !!v?.win : won);
    if (v) r.coins = v.coins;
    const l = el('ol');
    r.rows.forEach((q, i) => {
      const n = el('li', q.me ? 'me' : ''),
        m = el('span', '', q.name + ' ');
      if (q.ms && !q.me) m.prepend(Ms.shield(q.id, q.ms, 1.25));
      else if (q.me && Ms.tagOf(play.o.car)) m.prepend(Ms.shield(play.o.car, Ms.tagOf(play.o.car), 1.25));
      if (q.rk >= 0) m.prepend(badge(q.rk, 1.35, RANKS[q.rk].id));
      m.append(el('small', '', t(q.car)));
      n.append(
        el('span', '', r.cut || (q.out && !q.done) ? '' : i + 1),
        m,
        el(
          'span',
          '',
          q.done ? (i && first.done ? '+' + dec((q.t - first.t).toFixed(2)) : clock(q.t, 2)) : q.me ? '' : q.out ? t('излезе') : t('още кара'),
        ),
      );
      l.append(n);
    });
    box.append(l);
    rec = r.gone || (r.lap ? t('Най-бърза обиколка {0}', clock(r.lap, 2)) : t('Най-много {0} км/ч', r.top));
  } else {
    const alone = r.rows.length === 1,
      who = x => (x.me ? 0 : play.cars.indexOf(x.k) + 1);
    if (!old.time || r.time < old.time) {
      rec = t('Нов рекорд');
      save.rec[id] = { ...old, time: r.time };
    }
    const g = play.spirit || readGhost(id, play.P.n);
    if (r.time && (!g || r.time < g.time)) keepGhost(id, play.P.n, r.time, save.car, tuneOf(save.car), play.tape);
    if (play.spirit) {
      const d = r.time - g.time;
      rec = [rec, d < 0 ? t('{0} сек пред призрака', dec((-d).toFixed(2))) : t('{0} сек след призрака', dec(d.toFixed(2)))]
        .filter(Boolean)
        .join('. ');
    }
    if (r.lap && (!old.lap || r.lap < old.lap)) save.rec[id] = { ...(save.rec[id] || old), lap: r.lap };
    const l = el('ol');
    if (C) {
      // купа: общото класиране след това трасе
      const s = cupScore(C.id, C.q, r.rows.map(who)),
        nm = k => r.rows.find(x => who(x) === k).name;
      from = s.coins;
      box.append(el('h2', '', !s.end ? t(PLACES[r.place - 1]) : s.place === 1 ? t('Трофеят е твой!') : t(PLACES[s.place - 1])));
      box.append(
        el('p', 'sub', s.end ? t('{0}, крайно класиране', t(s.c.name)) : t('{0} след {1} от {2} трасета', t(s.c.name), C.q.i, s.c.st.length)),
      );
      box.classList.toggle('win', s.end && s.place === 1);
      s.table.forEach((x, i) => {
        const n = el('li', 'pts' + (x.k ? '' : ' me'));
        const gain = el('small', '', s.end ? money(cupPrize(s.c, i + 1)) : '+' + x.won); // накрая: колко носи мястото
        if (s.end) gain.prepend(el('i', 'coin'));
        n.append(el('span', '', i + 1), el('span', '', nm(x.k)), gain, el('span', '', x.p));
        l.append(n);
      });
      C.end = s.end;
    } else {
      box.append(el('h2', '', alone ? t('Готово') : t(PLACES[r.place - 1])));
      box.classList.toggle('win', r.place === 1 && !alone);
    }
    if (play.o.ride && r.place === 1 && r.time && had === undefined) r.prize = rideWin(play.o.ride);
    if (!C)
      r.rows.forEach((q, i) => {
        const n = el('li', q.me ? 'me' : ''),
          m = el('span', '', q.name + ' ');
        if (q.me && Ms.tagOf(play.o.car)) m.prepend(Ms.shield(play.o.car, Ms.tagOf(play.o.car), 1.25));
        m.append(el('small', '', t(q.car)));
        n.append(el('span', '', i + 1), m, el('span', '', i && q.t > r.rows[0].t ? '+' + dec((q.t - r.rows[0].t).toFixed(1)) : clock(q.t, 1)));
        l.append(n);
      });
    box.append(l);
    if (r.prize) {
      // новият стикер, голям, както ще стои на вратата
      const w = el('div', 'newstk'),
        c = el('canvas'),
        s = RIDESTK.find(q => q.ride === play.o.ride);
      c.width = c.height = 220;
      const f = () => drawSticker(c.getContext('2d'), s.id, 220, undefined, undefined, undefined, f);
      f();
      w.append(c, el('p', '', t('Нов стикер: {0}. Сложи го на колата от „Стикери“ в гаража.', t(s.name))));
      box.append(w);
    }
    rec = [rec, r.lap ? t('Най-бърза обиколка {0}', clock(r.lap, 2)) : t('Най-много {0} км/ч', r.top)].filter(Boolean).join('. ');
  }
  const duo = play.o.rank || play.o.duel;
  if (play.o.duel && had === undefined) {
    const win = r.place === 1 && !!play.me.r.done;
    friends.rk.botDone(win, r.time);
    box.querySelector('h2').textContent = t(win ? 'Победа' : 'Загуба');
  }
  if (duo) box.append(...[friends.rk.verdict()].filter(Boolean));
  const ms = Ms.mastered(play, r, play.o.rank && friends.rk.last), // победата вдига нивото на колата
    gifts = Ms.fresh(ms);
  const msGo = () => {
    // след всяко каране със своя кола; в Ranked чак когато дойде присъдата
    if (play.msSeen || r.learn || play.o.wk || !Ms.mine(play.o.car) || (play.o.rank && !friends.rk.last)) return;
    play.msSeen = 1;
    Ms.stage($('result'), play.o.car, ms, { snd, calm });
  };
  const alone = !r.traffic && !r.net && !r.slide && !r.learn && !r.trial && r.rows.length === 1,
    coins = r.coins + from;
  save.coins += coins - (had || 0) - (r.won || 0);
  play.paid = coins;
  store();
  // мисиите и задачата за деня вече са платени, тук само се изброяват
  const J = done.filter(a => a.job),
    D = done.find(a => a.day),
    plus = done.reduce((s, a) => s + a.coins + (a.extra || 0), 0);
  if (plus) {
    const f = box.querySelector('.facts') || box.appendChild(el('div', 'facts more')),
      add = (a, b) => f.appendChild(r.traffic ? payRow(a, '', b) : row2(a, paid(b)));
    for (const a of done) if (a.big) add(t('{0} точки', money(a.big)), a.coins).className = 'did';
    if (J.length)
      add(
        J.length === 1 ? J[0].text : t('Изпълнени мисии: {0}', J.length),
        J.reduce((s, a) => s + a.coins, 0),
      ).className = 'did';
    if (D) add(D.extra ? t('Задача за деня, 7 дни поред') : t('Задача за деня'), D.coins + D.extra).className = 'did';
  }
  const w = el('p', 'won');
  w.append(el('i', 'coin'), '+' + money(coins + plus), el('small', '', from ? t('{0} от трофея', money(from)) : r.traffic ? t('Общо') : rec));
  if (play.o.ride && !(coins + plus)) w.hidden = true; // тук се печели стикер, а не монети
  const p = el('div', 'trio');
  if (r.learn) {
    if (!r.coins) w.hidden = true;
    p.append(
      btn('go white', t('Карай'), () => solo()),
      btn('bt', t('Гараж'), () => garage('home')),
      btn('bt', t('Начало'), () => home()),
    );
  } else if (r.net || play.o.duel) {
    p.append(...friends.buttons());
  } else if (play.o.wk) {
    p.append(
      btn('go white', t('Още веднъж'), () => weekly()),
      btn('bt', t('Класация'), () => (solo(), weekBoard())),
      btn('bt', t('Трофеи'), () => solo()),
    );
  } else if (play.o.ride) {
    p.append(
      btn('go white', t('Още веднъж'), () => riding()),
      btn('bt', t('Гараж'), () => garage('solo')),
      btn('bt', t('Трофеи'), () => solo()),
    );
  } else if (play.o.vs) {
    const g = play.o.vs;
    p.append(
      btn('go white', t('Още веднъж'), () => takeDare(g)),
      btn('bt', t('Гараж'), () => garage('home')),
      btn('bt', t('Начало'), () => home()),
    );
  } else
    p.append(
      btn('go white', C && !C.end ? t('Напред') : t('Още веднъж'), () => start()),
      btn('bt', t('Гараж'), () => garage(C ? 'solo' : 'home')),
      btn('bt', C ? t('Трофеи') : t('Трасета'), () => solo()),
    );
  // моето време като линк до приятел
  const D2 = !r.learn && !r.traffic && !r.slide && dareOf(r);
  if (D2) {
    const b = btn('bt dare', r.dare === 2 ? t('Прати му твоето време') : t('Предизвикай приятел'), () => sendDare(D2, b));
    b.prepend(svgDare());
    box.append(b);
  }
  box.append(w, p);
  purses();
  const up = duo && friends.rk.rose(); // нов ранг: първо анимацията, после резултатът
  // нови баджове: излизат един след друг върху резултата
  const M =
    had === undefined && !r.learn
      ? won({ id, look: play.S.look, dist: r.traffic ? r.dist : 0, score: r.traffic ? r.score : 0, old: old.score, top: Math.round(play.me.r.maxV * 3.6) })
      : [];
  if (M.length) store();
  M.push(...gifts);
  if (had === undefined) {
    if (!up) snd.coins();
    go('result');
    $('msup')?.remove();
    if (!up) {
      msGo();
      // наградата от Mastery излиза, след като нивото се е вдигнало
      if (M.length) setTimeout(() => document.body.dataset.mode !== 'race' && medalUi.show(M), gifts.length ? 3300 : 450);
    }
  } else if (!up) {
    msGo();
    if (gifts.length) setTimeout(() => document.body.dataset.mode !== 'race' && medalUi.show(gifts), 3300);
  } // присъдата в Ranked идва след резултата
  if (up)
    rankUi.up(...up, () => {
      R.toneMappingExposure = play.S.L.exp;
      go('result');
      if (play.o.rank) result(); // междувременно другият може да е финиширал
      if (!play.o.rank) msGo();
      if (M.length) setTimeout(() => document.body.dataset.mode !== 'race' && medalUi.show(M), gifts.length ? 3300 : 0);
    });
  box.querySelector('li.me')?.scrollIntoView({ block: 'nearest' }); // при осем коли мястото ми да се вижда
}

// --- назад ---
// Копчето на телефона (и Escape): в състезанието е пауза, в менютата предишният екран, а от началото излиза от играта
function back() {
  if (medalUi.on) return medalUi.skip();
  if (mode === 'race') pause();
  else if (mode === 'pause') $('pause').classList.contains('asking') ? ask(false) : resume();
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
    const act = input.onKey(e, true);
    if (act) {
      e.preventDefault();
      if (touched) {
        touched = false;
        document.body.classList.add('keys');
      }
    }
    if ((e.code === 'Escape' || act === 'p') && !e.repeat) pause();
    if (act === 'v' && !e.repeat) nextView();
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
  // дръпната лента с известия: играта спира и чака, както при друго приложение
  setTimeout(() => {
    if (touched && !document.hasFocus() && !play?.net) pause();
  }, 250);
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
  if (more.draw(mode, play, dt, W, H)) return;
  if (play && mode !== 'rank') {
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
      where = mode === 'garage' ? -12.5 * rem : mode === 'home' ? W * 0.265 : mode === 'rank' ? W * 0.21 : mode === 'vs' ? W * -0.2 : 0;
    plaza.frame(dt, W, H, where, calm || (mode === 'garage' && gui.tab !== 'cars'), now, mode === 'garage' ? 'garage' : 'home'); // докато я нагласяш, колата стои на място
    if (mode === 'rank') rankUi.frame(dt, W, H, dpr);
  }
}
function loop(now) {
  requestAnimationFrame(loop);
  const ms = now - last,
    dt = Math.min(0.05, ms / 1000 || 0.016);
  last = now;
  PAINTCLOCK.value = calm ? 3 : (now / 1000) % 3600; // боите от Ranked се движат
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
    if (play.ended) play.demo ? demoEnd() : result();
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
      ...['800 40px Tektur', '800 40px SofiaX', '700 40px SofiaX', '500 16px SofiaC', 'italic 900 40px SofiaX'].map(f =>
        Promise.race([document.fonts.load(f, 'Пети Sixth Gear 29'), new Promise(r => setTimeout(r, 6000))]).catch(() => {}),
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
  leave(() => mode === 'home' && !play);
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
    dareQ = asked(),
    inv = q.get('s');
  if (dareQ) {
    q.delete('vs');
    try {
      history.replaceState(history.state, '', location.pathname + (String(q) && '?' + q));
    } catch {
      /* вградена страница */
    }
  }
  if (inv) {
    q.delete('s');
    try {
      history.replaceState(history.state, '', location.pathname + (String(q) && '?' + q));
    } catch {
      /* вградена страница */
    }
  } // при презареждане да не търси старата стая
  if (inv) friends.invited(inv);
  else if (dareQ) dared(dareQ);
  if (await cloudSave()) {
    tidy();
    snd.setMute(save.opt.mute);
    setLang(save.opt.lang || auto());
    if (mode === 'home') home();
  }
  const had = save.coins,
    got = await wake();
  if (got) {
    const take = () => {
      if (got.clash) return openProfile.choose(got);
      const more = Math.max(0, save.coins - had); // спечеленото, докато записът е пътувал
      adopt(got.save);
      save.coins += more;
      syncOn(got.t);
      if (more) store();
      refit();
      home();
    };
    if (play || mode === 'load') late = take;
    else if (mode === 'home') take();
    else late = take; // в гаража или в настройките: щом се върне в началото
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
  get rankUi() {
    return rankUi;
  },
  get gui() {
    return gui;
  },
  friends,
  medals: medalUi,
  more,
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
