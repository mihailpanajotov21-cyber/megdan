// Книжка на колите: като сервизна книжка, всяка кола е на две страници. Лявата е снимката ѝ, дясната какво е изкарала и печатите.
// Тук е и вратата към подаръка (gifts.js), за да се закачат двата екрана в main.js само на едно място
import * as THREE from 'three';
import { CARS, carOf, rimOf, kmh, makeCar, dropGeo } from './cars.js';
import { shade } from './fx.js';
import { dayNo } from './goals.js';
import { giftScreen } from './gifts.js';
import { t, dec, lang } from './lang.js';
import { save, store, money, tuneOf, upOf } from './store.js';

// ---------------------------------------------------------------- броене
// Печатите: на толкова километра с колата и колко монети носи всеки, веднъж. Четирите са 6400 монети за 1000 км,
// тоест около 1800 на час каране: малко отгоре към наградите, а не нов начин да се печели
export const STAMPS = [
  [10, 100],
  [50, 300],
  [200, 1000],
  [1000, 5000],
];
const page = id => (save.book[id] ||= { m: 0, w: 0, t: 0, d: 0, s: [0, 0, 0, 0] });
const read = id => save.book[id] || { m: 0, w: 0, t: 0, d: 0, s: [0, 0, 0, 0] };
const mine = id => save.cars.includes(id);
export const due = id => STAMPS.map(([km], i) => i).filter(i => mine(id) && !read(id).s[i] && read(id).m >= STAMPS[i][0] * 1000); // кои печати чакат да се ударят
export const bookWaits = () => CARS.some(c => due(c.id).length);
export const stamps = () => CARS.reduce((n, c) => n + read(c.id).s.filter(Boolean).length, 0);

// Вика се на всеки кадър: метрите отиват на колата, с която караш, и се записват заедно с всичко друго
export function drove(play, dt) {
  const r = play.me?.r;
  if (!r || r.done || play.frozen || !(r.sp > 0.5) || !carOf(play.o.car)) return;
  page(play.o.car).m += r.sp * dt;
}
// Краят на едно каране: r е резултатът от play.js. Онлайн екранът се опреснява, затова се брои само веднъж
export function ran(play, r) {
  if (play.inBook || r.learn || !carOf(play.o.car)) return;
  const q = page(play.o.car);
  if (r.net && !r.time) return; // още кара
  play.inBook = true;
  if (r.traffic) q.t = Math.max(q.t, Math.round(r.score));
  else if (r.slide) q.d = Math.max(q.d, Math.round(r.score));
  else if (!r.trial && r.place === 1 && !r.cut && r.rows.length > 1 && r.time) q.w++;
}

// ---------------------------------------------------------------- снимките
const PW = 640,
  PH = 360;
class Photos {
  constructor(plaza) {
    this.plaza = plaza;
    this.got = {};
    this.cam = new THREE.PerspectiveCamera(26, PW / PH, 0.1, 9500);
    this.white = new THREE.Scene();
    this.white.background = new THREE.Color('#ffffff');
    this.black = new THREE.MeshBasicMaterial({ color: '#000000', toneMapped: false });
  }
  key(id) {
    return id + mine(id) + JSON.stringify(tuneOf(id));
  }
  ready(id) {
    return this.got[id]?.key === this.key(id);
  }
  // Снима колата в менюто: рисува я в ъгъла на картината и веднага я копира. Следващият кадър рисува отгоре, затова не се вижда
  take(id) {
    if (this.ready(id)) return this.got[id].cv;
    const P = this.plaza(),
      F = P.fleet,
      R = P.R;
    if (!F.by[id]) return null;
    const has = mine(id),
      K = makeCar(F, id, { tune: has ? tuneOf(id) : undefined, driver: false }),
      c = this.cam,
      D = K.dim,
      far = ((D.L || 4.2) * 1.62 + 1.2) * (has ? 0.94 : 0.86),
      a = has ? -0.74 : 1.5708, // чуждата е отстрани: силуетът се познава най-добре така
      cv = document.createElement('canvas'),
      ratio = R.getPixelRatio(),
      size = R.getSize(new THREE.Vector2()),
      w = Math.min(PW, size.x * ratio),
      h = (w * PH) / PW,
      exp = R.toneMappingExposure;
    cv.width = PW;
    cv.height = PH;
    K.setSteer(has ? 0.3 : 0);
    K.lamps(0.4);
    c.position.set(Math.sin(a) * far, has ? 1.35 : 0.72, Math.cos(a) * far);
    c.lookAt(0, has ? 0.52 : 0.6, (D.nose + D.tail) / 2 || 0);
    c.updateProjectionMatrix();
    const was = P.car?.root.visible,
      dark = has && shade(F, K, id, 0).children[0],
      S = has ? P.scene : this.white;
    if (has) {
      if (P.car) P.car.root.visible = false;
      R.toneMappingExposure = 0.98;
    } else S.overrideMaterial = this.black;
    S.add(K.root);
    R.setViewport(0, size.y - h / ratio, w / ratio, h / ratio); // горе вляво
    R.setScissor(0, size.y - h / ratio, w / ratio, h / ratio);
    R.setScissorTest(true);
    R.render(S, c);
    cv.getContext('2d').drawImage(R.domElement, 0, 0, w, h, 0, 0, PW, PH);
    R.setScissorTest(false);
    R.setViewport(0, 0, size.x, size.y);
    R.toneMappingExposure = exp;
    S.remove(K.root);
    if (P.car) P.car.root.visible = was;
    K.dispose();
    dark && (dark.geometry.dispose(), dark.material.dispose());
    const now = [P.id, save.car];
    dropGeo(F, now.flatMap(q => (q ? [q, tuneOf(q).rim || rimOf(q)] : [])));
    this.got[id] = { key: this.key(id), cv };
    return cv;
  }
}

// ---------------------------------------------------------------- печатът
const R0 = [-13, 9, -6, 15],
  INK = ['#1f4fb0', '#1c7a4a', '#a3262f', '#5a2a8f'];
const when = no => {
  try {
    return new Intl.DateTimeFormat({ bg: 'bg-BG', en: /^en-/.test(navigator.language) ? navigator.language : 'en-GB' }[lang()] || lang(), { day: '2-digit', month: '2-digit', year: '2-digit', timeZone: 'Europe/Sofia' }).format(new Date(no * 864e5 + 432e5)).replace(/\s?г\./, '');
  } catch {
    return '';
  }
};
// Километрите по дъгата, датата в средата. Мастилото е неравно от шум в самия SVG
const ink = (i, no) => {
  const km = t('{0} км', money(STAMPS[i][0]));
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><filter id="ink${i}"><feTurbulence type="fractalNoise" baseFrequency=".16" numOctaves="2" seed="${i + 4}"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -3 2.45"/><feComposite in="SourceGraphic" operator="in"/></filter></defs><g filter="url(#ink${i})" fill="none" stroke="${INK[i]}"><circle cx="50" cy="50" r="45" stroke-width="4.500"/><circle cx="50" cy="50" r="38.500" stroke-width="1.600"/><path d="M12 40h76M12 63h76" stroke-width="2.200"/><g fill="${INK[i]}" stroke="none" text-anchor="middle" font-family="Tektur, SofiaX, sans-serif" font-weight="800"><text x="50" y="59.500" font-size="${km.length > 7 ? 16.5 : 22}">${km}</text><text x="50" y="77" font-size="13">${when(no)}</text><path d="M50 16l3.200 6.600 7.200 1-5.200 5.100 1.200 7.200-6.400-3.400-6.400 3.400 1.200-7.200-5.200-5.100 7.200-1z"/></g></g></svg>`;
};
const BOOK =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.500C9.500 3.800 6 3.500 3 4v14.500c3-.5 6.500-.2 9 1.500 2.500-1.700 6-2 9-1.500V4c-3-.5-6.500-.2-9 1.500zM12 5.500V20"/></svg>';

// ---------------------------------------------------------------- екранът
// ctx: { $, el, btn, row, snd, go, home, garage, profile, purses, calm, map, plaza, allCars }
export function extras(ctx) {
  const { $, el, btn, row, snd, go, garage, profile, purses, calm, map, plaza, allCars } = ctx,
    gift = giftScreen(ctx),
    S = el('section', 'sheet'),
    head = el('header'),
    back = el('button', 'back'),
    name = el('h2'),
    sum = el('p'),
    B = el('div'),
    prev = el('button', 'turn'),
    next = el('button', 'turn'),
    shots = new Photos(plaza);
  S.id = 'book';
  B.id = 'bk';
  sum.id = 'bk-sum';
  next.classList.add('r');
  head.append(back, name, sum, el('div', 'purse'));
  S.append(head, prev, B, next);
  $('app').insertBefore(S, $('upd'));

  let at = 0, // коя кола е отворена
    from = 'garage',
    flap = null, // листът, който се прелиства: { e, dir, a }
    timers = [];
  const later = (f, ms) => timers.push(setTimeout(f, ms));
  const quiet = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };

  // Лявата страница: снимка, залепена с тиксо, име и какво е
  function left(i) {
    const c = CARS[i],
      has = mine(c.id),
      p = el('div', 'pg l' + (has ? '' : ' no')),
      f = el('figure'),
      cv = el('canvas');
    cv.width = PW;
    cv.height = PH;
    cv.dataset.id = c.id;
    cv.setAttribute('aria-hidden', 'true');
    f.append(cv);
    p.append(f);
    if (c.secret && !has) p.append(el('h3', '', '?'), el('p', '', t('Само за {0} души', 100)));
    else {
      p.append(el('h3', '', t(c.name)));
      if (has) p.append(el('p', '', t(c.tag)));
      else {
        const pr = el('p', 'pr');
        c.price ? pr.append(el('i', 'coin'), money(c.price)) : pr.append(t('безплатна'));
        p.append(pr);
      }
    }
    p.append(el('small', 'no', `${i + 1} / ${CARS.length}`));
    develop(cv);
    return p;
  }
  function develop(cv) {
    const g = shots.got[cv.dataset.id];
    if (!shots.ready(cv.dataset.id)) return;
    cv.getContext('2d').drawImage(g.cv, 0, 0);
    cv.classList.add('ok');
  }
  // Дясната: графите на книжката и местата за печати
  function right(i) {
    const c = CARS[i],
      has = mine(c.id),
      q = read(c.id),
      p = el('div', 'pg r' + (has ? '' : ' no'));
    if (!has) {
      const b = el('div', 'empty');
      if (!c.secret) {
        b.append(el('p', '', t('Тази страница чака колата.')));
        b.append(
          btn('go red', t('Към гаража'), () => {
            snd.tick();
            shut();
            garage('home');
          }),
        );
      }
      p.append(b);
      return p;
    }
    const pts = v => (v ? t('{0} точки', money(v)) : '–'),
      km = q.m / 1000,
      dl = el('dl');
    for (const [a, b] of [
      [t('Максимална скорост'), t('{0} км/ч', kmh(c, upOf(c.id).e))],
      [t('Изминат път'), t('{0} км', km < 100 ? dec(km.toFixed(1)) : money(Math.floor(km)))],
      [t('Победи'), money(q.w)],
      [t('Най-добро между колите'), pts(q.t)],
      [t('Най-добро плъзгане'), pts(q.d)],
    ]) {
      const r = el('div');
      r.append(el('dt', '', a), el('dd', '', b));
      dl.append(r);
    }
    const w = el('div', 'stamps');
    STAMPS.forEach(([n, coins], k) => {
      const s = el('div', 'st');
      s.dataset.k = k;
      const hole = el('span');
      hole.append(el('b', '', t('{0} км', money(n))), el('em', '', ''));
      hole.lastChild.append(el('i', 'coin'), money(coins));
      s.append(hole);
      if (q.s[k]) seal(s, k, q.s[k]);
      w.append(s);
    });
    p.append(dl, w);
    return p;
  }
  const seal = (s, k, no) => {
    const e = el('div', 'ink');
    e.style.setProperty('--r', R0[k] + 'deg');
    e.innerHTML = ink(k, no);
    s.classList.add('y');
    s.append(e);
    return e;
  };

  const face = (e, k) => {
    const d = el('div', 'face ' + k);
    d.append(e, el('i', 'sh'));
    return d;
  };
  function draw() {
    quiet();
    flap?.e.remove();
    flap = null;
    const a = el('div', 'half l'),
      b = el('div', 'half r');
    a.append(left(at));
    b.append(right(at));
    B.replaceChildren(a, b, el('i', 'spine'));
    prev.disabled = at === 0;
    next.disabled = at === CARS.length - 1;
    count();
    // снимките на тази и на съседните страници, една по една
    let n = 0;
    for (const i of [at, at + 1, at - 1]) {
      const c = CARS[i];
      if (c && !shots.ready(c.id)) later(() => shoot(c.id), 40 + n++ * 160);
    }
    later(stampNext, 480);
  }
  function shoot(id) {
    if (flap || document.body.dataset.mode !== 'book') return;
    if (shots.take(id)) for (const cv of B.querySelectorAll('canvas')) if (cv.dataset.id === id) develop(cv);
  }
  function count() {
    name.textContent = t('Книжка на колите');
    sum.replaceChildren(
      el('span', '', t('Коли: {0} от {1}', CARS.filter(c => mine(c.id)).length, CARS.length)),
      el('span', '', t('Печати: {0} от {1}', stamps(), CARS.length * STAMPS.length)),
    );
    purses();
  }

  // Удря следващия печат, който чака на тази страница: монетите се дават в мига на удара
  function stampNext() {
    const id = CARS[at].id,
      k = due(id)[0];
    if (k === undefined || flap || document.body.dataset.mode !== 'book') return;
    const s = B.querySelector(`.half.r .st[data-k="${k}"]`),
      q = page(id);
    q.s[k] = dayNo();
    save.coins += STAMPS[k][1];
    store();
    mark();
    const e = seal(s, k, q.s[k]);
    if (!calm) e.classList.add('hit');
    later(
      () => {
        snd.hit(0.85);
        snd.sweep(500, 180, 1.4, 0.12, 0.3);
        if (!calm) {
          B.classList.remove('bump');
          void B.offsetWidth;
          B.classList.add('bump');
        }
      },
      calm ? 0 : 210,
    );
    later(() => {
      snd.coins();
      const g = el('em', 'plus', '+' + money(STAMPS[k][1]));
      g.prepend(el('i', 'coin'));
      s.append(g);
      count();
    }, 420);
    later(stampNext, 1050);
  }

  // ---- прелистване. a: колко е обърнат листът, от 0 до 180 градуса; dir 1 напред, -1 назад
  function lift(dir) {
    const to = at + dir;
    if (flap || to < 0 || to >= CARS.length) return false;
    quiet();
    const e = el('div', 'flap'),
      [a, b] = B.querySelectorAll('.half');
    if (dir > 0) {
      e.append(face(b.firstChild, 'f'), face(left(to), 'b'));
      b.replaceChildren(right(to));
    } else {
      e.append(face(right(to), 'f'), face(a.firstChild, 'b'));
      a.replaceChildren(left(to));
    }
    B.append(e);
    flap = { e, dir, a: dir > 0 ? 0 : 180 };
    bend(flap.a);
    return true;
  }
  function bend(a) {
    flap.a = a;
    flap.e.style.transform = `rotateY(${-a}deg)`;
    flap.e.style.setProperty('--k', Math.sin((a * Math.PI) / 180).toFixed(3));
  }
  function settle(done) {
    // done: листът отива докрай; иначе се връща
    const f = flap,
      a0 = f.a,
      a1 = f.dir > 0 === done ? 180 : 0,
      ms = calm ? 0 : 120 + Math.abs(a1 - a0) * 1.9,
      t0 = performance.now();
    if (done) snd.sweep(2200, 5200, 0.6, 0.22, 0.11);
    const step = now => {
      if (flap !== f) return;
      const k = ms ? Math.min(1, (now - t0) / ms) : 1;
      bend(a0 + (a1 - a0) * (1 - (1 - k) ** 2.2));
      if (k < 1) return requestAnimationFrame(step);
      if (done) at += f.dir;
      draw();
    };
    requestAnimationFrame(step);
  }
  const turn = d => {
    if (lift(d)) settle(true);
  };
  prev.onclick = () => turn(-1);
  next.onclick = () => turn(1);
  addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d && document.body.dataset.mode === 'book') turn(d);
  });
  {
    // пръстът води листа
    let id = null,
      x0 = 0,
      y0 = 0,
      trail = [],
      on = false;
    B.addEventListener('pointerdown', e => {
      if (id !== null || flap || e.target.closest('button')) return;
      id = e.pointerId;
      [x0, y0] = map(e.clientX, e.clientY);
      trail = [[e.timeStamp, x0]];
      on = false;
    });
    B.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const [x, y] = map(e.clientX, e.clientY),
        d = x - x0;
      trail.push([e.timeStamp, x]);
      if (trail.length > 8) trail.shift();
      if (!on) {
        if (Math.abs(d) < 9 || Math.abs(d) < Math.abs(y - y0)) return;
        on = lift(d < 0 ? 1 : -1);
        if (!on) return;
        try {
          B.setPointerCapture(id);
        } catch {
          /* стар браузър */
        }
      }
      if (!flap) return;
      const w = B.clientWidth * 0.8,
        k = Math.max(0, Math.min(1, (d * -flap.dir) / w));
      bend(flap.dir > 0 ? k * 180 : 180 - k * 180);
    });
    const end = e => {
      if (e.pointerId !== id) return;
      id = null;
      if (!on || !flap) return;
      const a = trail[0],
        b = trail[trail.length - 1],
        v = ((b[1] - a[1]) / Math.max(1, b[0] - a[0])) * -flap.dir, // колко бързо е дръпнал
        k = flap.dir > 0 ? flap.a / 180 : 1 - flap.a / 180;
      settle(e.type !== 'pointercancel' && (v > 0.35 || (k > 0.4 && v > -0.2)));
    };
    B.addEventListener('pointerup', end);
    B.addEventListener('pointercancel', end);
  }

  function shut() {
    quiet();
    flap?.e.remove();
    flap = null;
    mark();
  }
  back.onclick = () => {
    snd.tick();
    shut();
    from === 'profile' ? profile() : garage(garage.from || 'home');
  };
  async function open(f) {
    from = f;
    const w = CARS.findIndex(c => due(c.id).length); // първо там, където чака печат
    at = w >= 0 ? w : Math.max(0, CARS.findIndex(c => c.id === (f === 'garage' ? plaza().id : save.car)));
    if (!mine(CARS[at].id) && w < 0) at = Math.max(0, CARS.findIndex(c => c.id === save.car));
    back.setAttribute('aria-label', t('Назад'));
    prev.setAttribute('aria-label', t('Предишна кола'));
    next.setAttribute('aria-label', t('Следваща кола'));
    go('book');
    draw();
    await allCars(); // скъпите коли са във втория файл
    if (document.body.dataset.mode === 'book' && !flap) for (const i of [at, at + 1, at - 1]) if (CARS[i]) shoot(CARS[i].id);
  }

  // ---- бутоните: в гаража и в „Профил“
  const inG = el('button', 'bt');
  inG.id = 'g-book';
  inG.innerHTML = BOOK + '<span></span>';
  $('garage').append(inG);
  inG.onclick = () => {
    snd.tick();
    open('garage');
  };
  function mark() {
    inG.lastChild.textContent = t('Книжка');
    inG.classList.toggle('waits', bookWaits());
  }
  setInterval(() => document.body.dataset.mode === 'garage' && mark(), 700);
  mark();

  return {
    gift,
    open,
    // main.js, draw(): брои метрите и рисува подаръка; true: картината вече е готова
    draw(mode, play, dt, W, H) {
      if (play && mode === 'race') drove(play, dt);
      return mode === 'gift' && gift.frame(dt, W, H);
    },
    ran,
    // редът в „Профил“, след баджовете
    row(first) {
      const f = document.createDocumentFragment(),
        b = btn('go red' + (bookWaits() ? ' dot' : ''), t('Отвори книжката'), () => {
          snd.tick();
          open('profile');
        });
      f.append(first, row(t('Книжка на колите'), t('Печати: {0} от {1}', stamps(), CARS.length * STAMPS.length), b));
      return f;
    },
  };
}
