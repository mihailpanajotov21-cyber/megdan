// Мегдан: екрани, меню, цикъл на играта
import * as THREE from 'three';
import { loadFleet, CARS, carOf, dropGeo } from './cars.js';
import { STAGES, makePath } from './track.js';
import { buildStage } from './stage.js';
import { Play, VIEWS } from './play.js';
import { Hud, clock, outline } from './hud.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { Net } from './net.js';
import { Plaza, GarageUI } from './garage.js';
import { t, dec, isEn, auto, bind, setLang, latin, cyrillic } from './lang.js';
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
  ],
  LEVELS = ['Неделен шофьор', 'Таксиджия', 'Рали пилот'];

load();
bind(app);
setLang(save.opt.lang || auto());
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
  document.documentElement.style.fontSize = 16 * Math.max(0.78, Math.min(1.75, H / 400, W / 750)) + 'px';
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
  if ((mode === 'pause' || mode === 'settings') && play) draw(0, performance.now());
});

function go(m) {
  mode = m;
  document.body.dataset.mode = m;
  document.body.classList.toggle('keys', !touched);
}
function purses() {
  for (const p of document.querySelectorAll('.purse')) p.replaceChildren(el('i'), el('b', '', admin.on ? '∞' : money(save.coins)));
}
// Цял екран и хоризонтално. Искат се при докосване, а не в манифеста: Xiaomi не пуска от иконата
// приложение, което ги иска още при отваряне.
const full = () => {
  snd.start();
  if (!coarse || full.busy) return;
  const turn = () => screen.orientation?.lock?.('landscape').catch(() => {});
  if (document.fullscreenElement || matchMedia('(display-mode:fullscreen)').matches) return void (rot && turn());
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
  plaza.show(save.car, tuneOf(save.car));
  plaza.face(-0.75);
  go('home');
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
  b.append(g, tx);
  b.setAttribute('aria-pressed', s.mode === 'traffic' || save.opt.stage[s.mode] === s.id);
  b.onclick = () => {
    if (s.mode !== 'traffic') {
      save.opt.stage[s.mode] = s.id;
      store();
    }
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
  box.replaceChildren(...STAGES.filter(s => s.mode === o.mode).map(card));
  const race = o.mode !== 'traffic';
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

// --- гараж ---
// Суперколите са във втори файл, който се тегли, след като началото вече се вижда
const rest = f => {
  if (f) rest.f = f;
  return (rest.p ||= loadFleet('data/cars2.txt', x => rest.f?.(x), fleet).catch(e => {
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
    go('wait');
    await allCars(f => {
      $('w-b').style.transform = `scaleX(${f})`;
    });
    if (mode !== 'wait') return;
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
          if (v === 'tilt') {
            const ok = await input.askTilt();
            tiltNote = ok ? '' : t('Тук телефонът не дава наклона. Работи в приложението, дотогава остават стрелките.');
          }
          put('steer', v);
        },
      ),
    ),
  ];
  if (o.steer !== 'arrows')
    rows.push(
      row(
        t('Чувствителност'),
        '',
        seg(
          [
            [0, t('Мека')],
            [1, t('Средна')],
            [2, t('Остра')],
          ],
          o.sens,
          v => put('sens', v),
        ),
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
  const w = $('adm'),
    k = await adminKey(),
    note = el('p', '', msg);
  if (admin.on) {
    const cars = btn('bt', t('Отключи всички коли'), () => {
      save.cars = CARS.map(c => c.id);
      store();
      snd.coins();
      adminUi(t('Всички коли са твои.'));
    });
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
      el('p', '', t('Монетите са безкрайни, докато си в админ: купуваш, без да се вадят.')),
      row(t('Монети и коли'), '', coins, cars),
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
    if (await adminTry(a.value)) {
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
    el('p', '', k ? t('Въведи паролата си.') : t('Още няма парола. Измисли я сега: поне 8 знака. Който я знае, има безкрайни монети.')),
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
  if (serverInfo.v === undefined) {
    try {
      const r = await fetch('server.json', { cache: 'no-store' });
      serverInfo.v = r.ok ? await r.json() : {};
    } catch {
      serverInfo.v = {};
    }
  }
  return serverInfo.v;
}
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
  const info = await serverInfo(),
    note = msg ? [el('p', '', msg)] : [];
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
  const info = await serverInfo(),
    tx = el('p', '', t('Свързвам се…'));
  duoView(
    tx,
    btn('bt', t('Откажи'), () => duo()),
  );
  const n = (net = new Net(info.url, (e, d) => {
    if (net === n || !net) signal(e, d, tx);
  }));
  if (!(await n.connect())) {
    if (net === n) duo(t('Няма връзка със сървъра. Провери интернета и пробвай пак.'));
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
    const why = e === 'bye' ? t('Другият излезе.') : t('Връзката прекъсна.');
    if (play?.net && !play.ended && mode !== 'result') {
      play.left();
      if (mode === 'pause' || mode === 'settings') go('race');
      if (mode === 'wait') duo(why);
    } else if (mode === 'result') {
      for (const b of $('res').querySelectorAll('[data-net]')) b.disabled = true;
      $('res').querySelector('.won small').textContent = why;
    } else duo(why);
    return;
  }
  if (e !== 'msg' || !duel) return;
  const [k, v] = d;
  if (k === 'car') {
    duel.foe = v;
    if (old() && carOf(save.car).two) net.send('car', myCar());
    if (mode === 'duo') lobby();
  } else if (k === 'pick') {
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
    if (play) play.zero = net.toMine(v);
  } else if (k === 'again') {
    duel.foeAgain = true;
    rematch();
  } else if (k === 'lobby') lobby();
  else play?.hear(k, v);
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
const ROADTIP = 'Свирни с клаксона и колите пред теб се дръпват. Минеш ли на косъм, точките растат и вихърът се пълни. Тежък удар е край.';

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
async function prepare(st, make) {
  const o = save.opt;
  if (o.steer === 'tilt' && !input.tiltOn) input.askTilt();
  end();
  $('w-t').textContent = t(st.name);
  $('w-s').textContent = t(st.sub);
  $('w-b').style.transform = 'scaleX(0)';
  go('wait');
  const turn = (prepare.n = (prepare.n || 0) + 1),
    stale = () => mode !== 'wait' || turn !== prepare.n;
  await new Promise(r => setTimeout(r, 60));
  await allCars();
  if (stale()) return false;
  const S = await buildStage(R, st.id, QUAL[o.q][1], f => {
    $('w-b').style.transform = `scaleX(${f * 0.9})`;
  });
  if (stale()) {
    S.dispose();
    return false;
  }
  R.toneMappingExposure = S.L.exp;
  play = make(S);
  play.chase(0, 0);
  try {
    await R.compileAsync(S.scene, play.camera);
  } catch {
    /* ще се компилират при първия кадър */
  }
  if (stale() || !play) return false;
  save.races++;
  slow = 0;
  return true;
}

async function start() {
  const o = save.opt,
    st = o.mode === 'traffic' ? stageOf('magistralata') : stageOf(o.stage[o.mode]);
  if (
    !(await prepare(
      st,
      S => new Play(ctx(), S, { car: save.car, tune: tuneOf(save.car), up: upOf(save.car), rivals: o.riv, lvl: o.lvl, view: o.view }),
    ))
  )
    return;
  play.best = save.rec[st.id]?.score || 0;
  input.clear();
  hud.open(play, t(o.mode === 'traffic' ? (save.rec[st.id]?.score ? '' : ROADTIP) : (touched ? TIPS : KEYTIPS)[save.races - 1] || ''));
  go('race');
  last = performance.now();
}
function end() {
  if (play) {
    play.dispose();
    play = null;
    dropGeo(fleet, [save.car, tuneOf(save.car).rim]);
  }
}

function pause() {
  if (mode !== 'race') return;
  go('pause');
  input.clear();
  snd.honk(false);
  $('p-again').hidden = !!play?.net;
  $('p-n').textContent = play?.net ? t('Другият кара, играта не спира.') : '';
  if (!play?.net) snd.ctx?.suspend?.();
  $('p-on').focus({ preventScroll: true });
}
function resume() {
  if (mode !== 'pause') return;
  hud.layout();
  go('race');
  snd.ctx?.resume?.();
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
$('p-set').onclick = () => {
  snd.ctx?.resume?.();
  snd.tick();
  settings();
};
$('p-again').onclick = () => {
  snd.ctx?.resume?.();
  start();
};
$('p-home').onclick = () => {
  snd.ctx?.resume?.();
  if (play?.net) duo();
  else home();
};
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) look();
  else if (!play?.net) pause();
});
$('c').addEventListener('webglcontextlost', e => {
  e.preventDefault();
  pause();
});

// --- резултат ---
function result() {
  const r = play.result(),
    id = play.S.id,
    old = save.rec[id] || {},
    box = $('res'),
    ord = ['Първо', 'Второ', 'Трето', 'Четвърто', 'Пето', 'Шесто', 'Седмо', 'Осмо'].map(x => x + ' място');
  play.quiet();
  box.replaceChildren();
  box.className = '';
  let rec = '';
  if (r.traffic) {
    const best = r.score > (old.score || 0);
    if (best) save.rec[id] = { ...old, score: r.score };
    box.append(el('h2', '', best ? t('Нов рекорд') : t('Удар!')));
    const f = el('div', 'facts');
    for (const [a, b] of [
      [t('Точки'), money(r.score)],
      [t('Рекорд'), money(Math.max(r.score, old.score || 0))],
      [t('Изминато'), t('{0} км', dec((r.dist / 1000).toFixed(1)))],
      [t('Разминавания на косъм'), r.near],
      [t('Най-дълга поредица'), r.best],
    ]) {
      const d = el('div');
      d.append(el('span', '', a), el('span', '', b));
      f.append(d);
    }
    box.append(f);
    box.classList.toggle('win', best);
  } else if (r.net) {
    const won = r.place === 1,
      [x, y] = r.rows;
    box.append(el('h2', '', won ? t('Победа') : t('Загуба')));
    box.classList.toggle('win', won);
    const l = el('ol');
    r.rows.forEach((q, i) => {
      const n = el('li', q.me ? 'me' : ''),
        m = el('span', '', q.name + ' ');
      m.append(el('small', '', t(q.car)));
      n.append(el('span', '', i + 1), m, el('span', '', q.done ? clock(q.t, 2) : q.me ? '' : r.gone ? t('излезе') : t('още кара')));
      l.append(n);
    });
    box.append(l);
    rec = x.done && y.done ? t('Разлика {0} сек', dec((y.t - x.t).toFixed(2))) : r.gone ? t('Другият излезе.') : '';
  } else {
    const alone = r.rows.length === 1;
    if (!old.time || r.time < old.time) {
      rec = t('Нов рекорд');
      save.rec[id] = { ...old, time: r.time };
    }
    if (r.lap && (!old.lap || r.lap < old.lap)) save.rec[id] = { ...(save.rec[id] || old), lap: r.lap };
    box.append(el('h2', '', alone ? t('Готово') : t(ord[r.place - 1])));
    box.classList.toggle('win', r.place === 1 && !alone);
    const l = el('ol');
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
    coins = alone ? 60 : r.coins; // сам на пистата не печели от място
  save.coins += coins;
  store();
  const w = el('p', 'won');
  w.append(el('i', 'coin'), '+' + money(coins), el('small', '', rec));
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
    for (const b of [again, other]) {
      b.dataset.net = 1;
      b.disabled = !!r.gone;
    }
    p.append(
      again,
      other,
      btn('bt', t('Излез'), () => home()),
    );
  } else
    p.append(
      btn('go white', t('Още веднъж'), () => start()),
      btn('bt', t('Гараж'), () => garage('home')),
      btn('bt', t('Трасета'), () => solo()),
    );
  box.append(w, p);
  purses();
  snd.coins();
  go('result');
}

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
  else if (e.code === 'Escape') {
    if (mode === 'pause') resume();
    else if (['solo', 'garage', 'settings', 'admin', 'duo'].includes(mode)) document.querySelector(`#${mode} .back`).click();
  } else if (e.code === 'Enter' && document.activeElement === document.body) {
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
  input.clear();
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
  const still = mode === 'pause' || (mode === 'settings' && play);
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
    snd.honk(mode === 'race' && input.out.h && !play.me.r.done, play.me.r.c);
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
      ...['italic 900 40px SofiaX', '700 40px SofiaX', '500 16px SofiaC'].map(f => document.fonts.load(f, 'Мегдан Megdan 29')),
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
  const inv = new URLSearchParams(location.search).get('s');
  if (inv && (await serverInfo()).url) dial(() => net.raw({ t: 'join', code: cyrillic(inv.slice(0, 4)) }));
  if (await cloudSave()) {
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
