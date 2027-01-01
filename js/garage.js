// Гаражът: площадката с колата и панелът за смяна на вида
import { pace, miles } from './units.js';
import * as THREE from 'three';
import { makeWorld } from './world.js';
import { msOf } from './mastery.js';
import * as M from './levels.js';
import { CARS, carOf, rimOf, kmh, makeCar, dropGeo, FINS, RKFIN, RKRIM, STFIN, STRIM, STRIPES, STICKERS, RIDESTK, drawSticker } from './cars.js';
import { shade } from './fx.js';
import { clamp, stopFrom } from './race.js';
import { unlocked, prizes } from './ranked.js';
import { RANKS } from '../server/rank.js';
import { t } from './lang.js';
import { save, store, admin, TRACKS, money, can, pay, owns, own, streak, tuneOf, upOf, gotOf, given, GIFTS } from './store.js';
import { rideGone } from './tourney.js';

const $ = i => document.getElementById(i);
const el = (t, c, x) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (x != null) e.textContent = x;
  return e;
};

// --- сцената ---
export class Plaza {
  constructor(R, fleet) {
    this.R = R;
    this.fleet = fleet;
    this.bake = () => Wd.bakeEnv();
    const Wd = makeWorld(R, {
        envSize: 256,
        sun: [-0.7, 0.3, 0.62],
        peak: [0.2, -0.97],
      }),
      s = (this.scene = Wd.scene);
    Wd.key.castShadow = false;
    Wd.bakeEnv();
    const g = new THREE.Mesh(new THREE.CircleGeometry(400, 64), new THREE.MeshStandardMaterial({ color: '#2b2a31', roughness: 0.78 }));
    g.material.onBeforeCompile = q => {
      q.uniforms.nTex = { value: Wd.nTex };
      q.vertexShader = q.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vQ;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=(modelMatrix*vec4(position,1.0)).xz;');
      q.fragmentShader = q.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vQ; uniform sampler2D nTex; float wt;')
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\nvec4 n1=texture2D(nTex,vQ*.8), n2=texture2D(nTex,vQ*.05); diffuseColor.rgb*=.62+.5*n1.a+.35*n1.g; wt=smoothstep(.48,.62,n2.r); diffuseColor.rgb*=1.0-.4*wt;',
        )
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.82,.2,wt*.85);');
    };
    g.rotation.x = -Math.PI / 2;
    s.add(g);
    this.cam = new THREE.PerspectiveCamera(34, 2, 0.1, 9500);
    this.face(-0.75);
  }

  // Въртене с пръст: goal е накъде води пръстът, колата го догонва, а vel остава, като го вдигнеш
  face(a) {
    this.ang = this.goal = a;
    this.vel = this.rest = 0;
  }
  grab() {
    this.held = true;
    this.goal = this.ang;
    this.trail = [];
  }
  turn(d, t) {
    this.goal += d;
    this.trail.push([t, this.goal]);
    if (this.trail.length > 14) this.trail.shift();
  }
  drop(t) {
    this.held = false;
    this.rest = 1.6;
    const k = this.trail.filter(q => t - q[0] < 110),
      a = k[0],
      b = k[k.length - 1]; // колко бързо е бил пръстът в последната десета
    this.vel = k.length > 1 ? clamp((b[1] - a[1]) / Math.max(0.016, (b[0] - a[0]) / 1000), -9, 9) : 0;
  }
  roll(dt, idle) {
    if (this.held) {
      this.ang += (this.goal - this.ang) * (1 - Math.exp(-dt * 24));
      return;
    }
    this.rest = Math.max(0, this.rest - dt); // постоява, както си я оставил, после пак тръгва сама
    this.vel += ((this.rest ? 0 : idle) - this.vel) * (1 - Math.exp(-dt * (this.rest ? 2.6 : idle ? 1.2 : 5)));
    this.ang += this.vel * dt;
  }

  // Слага кола на площадката; същата кола само сменя вида си
  show(id, tune) {
    if (!this.fleet.by[id]) {
      id = 'vihren';
      tune = tuneOf(id);
    } // суперколите са във втория файл и може още да не са свалени
    if (this.car && this.id === id) {
      this.car.tune(tune);
      return;
    }
    if (this.car) {
      this.scene.remove(this.car.root);
      this.car.dispose();
    }
    dropGeo(this.fleet, [id, tune?.rim || rimOf(id), save.car, tuneOf(save.car).rim || rimOf(save.car)]);
    this.id = id;
    this.car = makeCar(this.fleet, id, {
      tune,
      suit: '#c2281d',
      helmet: '#fbf5f1',
      driver: false,
    });
    this.car.setSteer(0.32);
    this.car.lamps(0.3);
    shade(this.fleet, this.car, id, 0);
    this.scene.add(this.car.root);
    this.pop = 1;
  }

  // where: колко пиксела надясно от средата да стои колата
  frame(dt, W, H, where, calm, now, mode) {
    const c = this.cam,
      as = W / H,
      d = mode === 'home' ? 8.4 : 7.6;
    this.roll(dt, calm ? 0 : mode === 'home' ? 0.3 : 0.22);
    this.pop = Math.max(0, (this.pop || 0) - dt * 2.6);
    c.fov = clamp(46 - as * 6, 30, 40);
    c.aspect = as;
    c.position.set(Math.sin(this.ang) * d, 1.55 + (this.lift || 0), Math.cos(this.ang) * d);
    c.lookAt(0, 0.56, 0);
    c.setViewOffset(W, H, -where, H * 0.03, W, H);
    c.updateProjectionMatrix();
    this.car?.live();
    if (this.car) {
      const e = 1 - this.pop * this.pop * 0.06;
      this.car.root.scale.setScalar(e);
    }
    this.R.toneMappingExposure = 0.92;
    this.R.render(this.scene, c);
  }

  // Малки снимки на джантите
  rims() {
    if (this.thumbs) return this.thumbs;
    const n = 112,
      rt = new THREE.WebGLRenderTarget(n, n, {
        samples: 4,
        colorSpace: THREE.SRGBColorSpace,
      }),
      s = new THREE.Scene(),
      c = new THREE.PerspectiveCamera(24, 1, 0.1, 20),
      px = new Uint8Array(n * n * 4),
      R = this.R,
      a0 = R.getClearAlpha();
    s.environment = this.scene.environment;
    s.add(new THREE.DirectionalLight('#fff2e2', 3.2));
    this.thumbs = {};
    const tm = R.toneMapping;
    for (const k of [...CARS, ...RKRIM]) {
      if (!this.fleet.by[k.id]) continue;
      const o = makeCar(this.fleet, k.rank === undefined ? k.id : 'vihren', { driver: false, lod: true, tune: { rim: k.id, rimF: k.id } }), // точно нейните джанти, а не фабричните на колата
        w = o.wheels.find(q => !q.f && q.g.position.x < 0),
        g = w.g;
      g.position.set(0, 0, 0);
      g.scale.multiplyScalar(0.36 / w.r);
      s.add(g);
      c.position.set(-2.05, 0.12, 0.35);
      c.lookAt(0, 0, 0);
      R.setClearAlpha(0);
      R.setRenderTarget(rt);
      R.toneMapping = THREE.NoToneMapping;
      R.clear();
      R.render(s, c);
      R.readRenderTargetPixels(rt, 0, 0, n, n, px);
      R.setRenderTarget(null);
      const v = document.createElement('canvas');
      v.width = v.height = n;
      const x = v.getContext('2d'),
        im = x.createImageData(n, n);
      for (let y = 0; y < n; y++) im.data.set(px.subarray((n - 1 - y) * n * 4, (n - y) * n * 4), y * n * 4);
      for (let i = 0; i < im.data.length; i += 4) for (let j = 0; j < 3; j++) im.data[i + j] = 255 * Math.pow(im.data[i + j] / 255, 1 / 2.2);
      x.putImageData(im, 0, 0);
      this.thumbs[k.id] = v.toDataURL();
      s.remove(g);
      o.dispose();
    }
    R.toneMapping = tm;
    R.setClearAlpha(a0);
    rt.dispose();
    return this.thumbs;
  }
}

// --- панелът ---
const TABS = [
  ['cars', 'Коли'],
  ['parts', 'Части'],
  ['paint', 'Боя'],
  ['rims', 'Джанти'],
  ['cal', 'Спирачки'],
  ['str', 'Ленти'],
  ['num', 'Номер'],
  ['stk', 'Стикери'],
  ['ms', 'Mastery'],
];
const PAINTS = [
  '#e30613',
  '#ff6a00',
  '#ffb400',
  '#f2e500',
  '#00a83c',
  '#00a096',
  '#0a5cff',
  '#0c2f9c',
  '#6a1fd6',
  '#ff2f92',
  '#fbf5f1',
  '#a9b0b8',
  '#5d636c',
  '#16181d',
  '#7a3a10',
  '#b4002c',
];
const RIMC = [
  ...['#ffffff', '#d5dae0', '#8d949c', '#4a4f57', '#16181d', '#ffd45c', '#d99a0c', '#c0703a'], // метални
  ...['#ff1f2d', '#ff6a00', '#f2e500', '#35d94a', '#00d0c0', '#2f86ff', '#8a3dff', '#ff3fa4'], // цветни
];
const CALC = ['#c2281d', '#ffb400', '#0a5cff', '#00a83c', '#ff6a00', '#fbf5f1', '#16181d', '#ff2f92', '#f2e500', '#00a096', '#6a1fd6', '#a9b0b8'];
const RIMN = {
  vihren: 'Перка',
  krivets: 'Вилица',
  petrohan: 'Тенджера',
  donka: 'Мрежа',
  trakia: 'Ветрило',
  sharkolia: 'Петлъчка',
  glarus: 'Спици',
  tenekiata: 'Каскет',
  tok: 'Шайба',
  smyana: 'Турбина',
  sokol: 'Пера',
  brasnach: 'Ножчета',
  zmey: 'Нокти',
  hala: 'Вихрушка',
  musala: 'Върхове',
  overkill: 'Ghost',
};
const PRICE = {
  paint: 100,
  rim: 500,
  rimC: 80,
  cal: 60,
  strC: 60,
  numC: 60,
  secC: 80,
  stkC: 60,
  num: 100,
  part: [1600, 3200, 5200],
};
// Частите струват повече при по-скъпите коли: безплатните плащат основната цена, най-скъпата три пъти по толкова
const partOf = (id, step) => Math.round((PRICE.part[step] * (1 + carOf(id).price / 200000)) / 50) * 50;
const PART = {
  e: ['Двигател', 'Ускорение и максимална скорост', 2],
  t: ['Гуми', 'Сцепление в завоите и при спиране', 2],
  b: ['Спирачки', 'По-късо спиране', 9],
  h: ['Управляемост', 'Завива по-бързо и по-рязко', 7],
}; // третото е колко процента дава една степен
// Админ: всички коли, бои, джанти, ленти, стикери и части стават твои наведнъж.
// save.adm помни кои коли вече са получили частите, за да остане свалената после степен
export function unlock() {
  save.cars = CARS.map(c => c.id);
  save.rk.all = 1; // и боите от Ranked
  if (Object.keys(TRACKS).length) save.tracks = Object.keys(TRACKS);
  for (const c of CARS) {
    save.own[c.id] = [
      'num',
      ...FINS.map(f => 'fin' + f.id),
      ...CARS.map(k => 'rim' + k.id),
      ...STRIPES.map(s => 'str' + s.id),
      ...STICKERS.map(s => 'stk' + s.id),
    ];
    if (!save.adm.includes(c.id)) {
      save.up[c.id] = { e: 3, t: 3, b: 3, h: 3 };
      save.adm.push(c.id);
    }
  }
  store();
}
const BARS = [
  ['a', 'Ускорение', c => (c.a - 11) / 7.6],
  ['v', 'Скорост', c => (c.v - 74) / 35],
  ['g', 'Завои', c => (c.g - 1.16) / 0.47],
  ['s', 'Спиране от 200', c => (92 - c.s) / 50],
  ['o', 'Мокро и чакъл', c => (c.o - 0.2) / 0.6],
];

export class GarageUI {
  constructor(plaza, snd, app) {
    this.P = plaza;
    this.snd = snd;
    this.app = app;
    this.tab = 'cars';
    for (const [id, n] of TABS) {
      const b = el('button', '', t(n));
      b.role = 'tab';
      b.onclick = () => {
        this.tab = id;
        this.part = null;
        this.peek();
        snd.tick();
        this.draw();
      };
      b.dataset.id = id;
      $('g-rail').append(b);
    }
    $('g-no').onclick = () => {
      this.id = save.car;
      this.part = null;
      this.reset();
      this.draw();
    };
    $('g-yes').onclick = () => this.buy();
  }

  open() {
    this.id = save.car;
    this.part = this.last = null;
    this.reset();
    this.draw();
  }
  reset() {
    this.try = null;
    this.d = { ...tuneOf(this.id) };
    this.P.show(this.id, this.d);
  }
  get mine() {
    return save.cars.includes(this.id);
  }

  // Сметката за направените промени
  bill() {
    const d = this.d,
      b = tuneOf(this.id),
      id = this.id,
      L = [],
      add = (n, p, k) => L.push({ n, p, k });
    const rk = !!msOf(d.fin) || [...RKFIN, STFIN].some(f => f.id === d.fin); // боите от Ranked и от поредицата не се плащат
    if (d.paint && d.paint !== b.paint && d.paint !== carOf(id).c && !rk) add(t('Боя'), PRICE.paint); // фабричният цвят е безплатен
    if (d.paint && d.fin && !rk && d.fin !== 'gloss' && d.fin !== b.fin && !owns(id, 'fin' + d.fin)) {
      const f = FINS.find(f => f.id === d.fin);
      add(t(f.name), f.price, 'fin' + d.fin);
    }
    if (d.secC && carOf(id).sec && d.secC !== b.secC && d.secC !== carOf(id).c2) add(t(carOf(id).sec), PRICE.secC);
    const rr = q => RKRIM.some(x => x.id === q); // и джантите от Ranked са безплатни
    if (d.rim && !rr(d.rim) && d.rim !== rimOf(id) && d.rim !== b.rim && !owns(id, 'rim' + d.rim)) add(t('Джанти {0}', t(RIMN[d.rim])), PRICE.rim, 'rim' + d.rim);
    if (d.rimC && !d.rimF && d.rimC !== b.rimC) add(t('Цвят на джантите'), PRICE.rimC);
    if (d.cal && d.cal !== b.cal) add(t('Спирачки'), PRICE.cal);
    if (d.str && d.str !== b.str && !owns(id, 'str' + d.str)) {
      const f = STRIPES.find(f => f.id === d.str);
      add(t(f.name), f.price, 'str' + d.str);
    }
    if (d.str && d.strC && d.strC !== b.strC) add(t('Цвят на лентите'), PRICE.strC);
    if ((d.num ?? -1) >= 0 && !owns(id, 'num')) add(t('Номер'), PRICE.num, 'num');
    if ((d.num ?? -1) >= 0 && d.numC && d.numC !== b.numC) add(t('Цвят на номера'), PRICE.numC);
    if (d.stk && d.stk < 11 && d.stkC && d.stkC !== b.stkC) add(t('Цвят на стикера'), PRICE.stkC);
    if (d.stk && d.stk < 11 && d.stk !== b.stk && !owns(id, 'stk' + d.stk)) {
      const f = STICKERS.find(f => f.id === d.stk);
      add(t('Стикер {0}', t(f.name)), f.price, 'stk' + d.stk);
    }
    return L;
  }
  changed() {
    const n = o =>
      JSON.stringify(
        Object.entries(o)
          .filter(
            ([k, v]) =>
              v !== undefined && v !== null && !(k === 'num' && v < 0) && !((k === 'str' || k === 'stk') && !v) && !(k === 'fin' && v === 'gloss'),
          )
          .sort(),
      );
    return n(this.d) !== n(tuneOf(this.id));
  }

  buy() {
    const car = carOf(this.id),
      fail = () => {
        this.snd.no();
        $('g-sum').replaceChildren(t('Не стигат монетите'), el('small', '', t('Печелят се от всяко състезание.')));
      };
    if (!this.mine) {
      if (!pay(car.price)) return fail();
      save.cars.push(this.id);
      save.car = this.id;
    } else if (this.part) {
      const u = upOf(this.id),
        k = this.part,
        n = gotOf(this.id, k);
      if (n > 2) return;
      if (!pay(partOf(this.id, n))) return fail();
      u[k] = u[k.toUpperCase()] = n + 1;
      save.up[this.id] = u;
      this.part = null;
    } else {
      const L = this.bill(),
        b = tuneOf(this.id),
        keep = k => (b[k] === undefined ? delete this.d[k] : (this.d[k] = b[k]));
      // цвят на нещо, което в момента го няма, не се плаща, затова и не се записва
      if (!this.d.str) keep('strC');
      if (!((this.d.num ?? -1) >= 0)) keep('numC');
      if (!this.d.stk) keep('stkC');
      if (this.d.rimF) keep('rimC');
      if (!pay(L.reduce((s, x) => s + x.p, 0))) return fail();
      for (const x of L) if (x.k) own(this.id, x.k);
      save.tune[this.id] = { ...this.d };
    }
    this.snd.coins();
    store();
    this.draw();
  }

  // заключена награда от Mastery: показва се на колата, без да се слага
  peek(k = null) {
    if (k === (this.try || null)) return;
    this.try = k;
    this.P.show(this.id, k ? { ...this.d, ...M.look(this.id, k) } : this.d);
  }
  set(k, v) {
    this.part = this.try = null;
    this.d[k] = v;
    this.P.show(this.id, this.d);
    this.snd.tick();
    this.draw();
  }

  // награда за дни поред: заключена, докато не се съберат
  gift(f, name, need, on, fn) {
    const w = el('div', 'rkpaint one'),
      b = el('button'),
      has = streak(need);
    b.style.setProperty('--g', `linear-gradient(115deg, ${f.c} 25%, ${f.e} 50%, ${f.c} 75%)`);
    b.append(el('b', '', name), el('span', '', has ? t('имаш') : t('след {0} дни поред', need)));
    b.disabled = !has;
    b.setAttribute('aria-pressed', on);
    b.onclick = fn;
    w.append(b);
    return w;
  }
  smokes() {
    const w = el('div', 'sws smk'),
      has = streak(120),
      add = (v, k, name) => {
        const b = el('button', 'sw');
        b.style.setProperty('--k', k);
        b.setAttribute('aria-label', name);
        b.setAttribute('aria-pressed', this.d.smk === v);
        b.disabled = !has && v !== undefined;
        b.onclick = () => this.set('smk', v);
        w.append(b);
      };
    add(undefined, '#b9b6b4', t('Обикновен пушек'));
    for (let i = 0; i < 8; i++) {
      const c = [0, 0.67, 0.33].map(q => Math.round(255 * (0.5 + 0.5 * Math.cos(6.2832 * (i / 8 + q)))));
      add(i, `rgb(${c})`, t('Цвят {0}', i + 1));
    }
    add(8, 'conic-gradient(#ff4040, #ffd040, #40ff60, #40d0ff, #7050ff, #ff40c0, #ff4040)', t('Дъга'));
    if (!has) w.append(el('span', 'need', t('след {0} дни поред', 120)));
    return w;
  }
  swatches(list, cur, fn, first) {
    const w = el('div', 'sws');
    if (first) {
      const b = el('button', 'sw');
      b.style.setProperty('--k', first);
      b.setAttribute('aria-label', t('Фабричен цвят'));
      b.setAttribute('aria-pressed', !cur);
      b.onclick = () => fn(undefined);
      w.append(b);
    }
    for (const c of list) {
      const b = el('button', 'sw');
      b.style.setProperty('--k', c);
      b.setAttribute('aria-label', t('Цвят {0}', c));
      b.setAttribute('aria-pressed', cur === c);
      b.onclick = () => fn(c);
      w.append(b);
    }
    return w;
  }

  // Три плъзгача за произволен цвят
  // „Или свой цвят“ за всичко, което се боядисва; k: кое от вида на колата
  mix(k, from) {
    return [
      el('p', 'lbl', t('Или свой цвят')),
      this.mixer(this.d[k] || from, v => {
        this.d[k] = v;
        this.P.show(this.id, this.d);
        this.foot();
      }),
    ];
  }
  mixer(hex, fn) {
    const c = new THREE.Color(hex),
      h = c.getHSL({}, THREE.SRGBColorSpace),
      box = el('div'),
      rows = [];
    box.style.display = 'grid';
    box.style.gap = '.3rem';
    const css = (a, s, l) => `hsl(${Math.round(a * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`;
    const paint = () =>
      rows.forEach(([e, k]) => {
        e.style.setProperty('--p', k === 'l' ? clamp((h.l - 0.04) / 0.9, 0, 1) : h[k]);
        e.style.setProperty(
          '--g',
          k === 'h'
            ? 'linear-gradient(90deg,' + [0, 60, 120, 180, 240, 300, 360].map(a => `hsl(${a} 85% 50%)`).join() + ')'
            : k === 's'
              ? `linear-gradient(90deg,${css(h.h, 0, h.l)},${css(h.h, 1, h.l)})`
              : `linear-gradient(90deg,${css(h.h, h.s, 0.04)},${css(h.h, h.s, 0.5)},${css(h.h, h.s, 0.94)})`,
        );
      });
    for (const [k, n] of [
      ['h', t('Тон')],
      ['s', t('Наситеност')],
      ['l', t('Светлина')],
    ]) {
      const e = el('div', 'sld');
      e.role = 'slider';
      e.tabIndex = 0;
      e.setAttribute('aria-label', n);
      e.append(el('i'));
      rows.push([e, k]);
      const put = v => {
        v = clamp(v, 0, 1);
        h[k] = k === 'l' ? 0.04 + v * 0.9 : v;
        if (k === 'h' && h.s < 0.05) h.s = 0.7;
        paint();
        fn('#' + c.setHSL(h.h, h.s, h.l, THREE.SRGBColorSpace).getHexString());
      };
      const move = q => {
        const r = this.app.box(e),
          [x] = this.app.map(q.clientX, q.clientY);
        put((x - r.x) / r.w);
      };
      e.onpointerdown = q => {
        try {
          e.setPointerCapture(q.pointerId);
        } catch {
          /* стар браузър */
        }
        e.on = true;
        move(q);
      };
      e.onpointermove = q => {
        if (e.on) move(q);
      };
      e.onpointerup = e.onpointercancel = () => {
        if (e.on) {
          e.on = false;
          this.draw();
        }
      };
      e.onkeydown = q => {
        const s = { ArrowRight: 0.02, ArrowLeft: -0.02 }[q.key];
        if (s) {
          put((k === 'l' ? (h.l - 0.04) / 0.9 : h[k]) + s);
          this.foot();
        }
      };
      box.append(e);
    }
    paint();
    return box;
  }

  opts(list, cur, fn, cls = '') {
    const w = el('div', 'opts ' + cls);
    for (const o of list) {
      const b = el('button', 'opt');
      if (o.pic) b.append(o.pic);
      b.append(o.name);
      if (o.sub) b.append(el('small', '', o.sub));
      b.setAttribute('aria-pressed', o.id === cur);
      b.disabled = !!o.off;
      b.onclick = () => fn(o.id);
      w.append(b);
    }
    return w;
  }

  draw() {
    const c = carOf(this.id),
      d = this.d,
      id = this.id,
      P = $('g-pane'),
      u = upOf(id),
      keep = P.scrollTop,
      same = this.last === this.tab;
    this.last = this.tab;
    if (admin.on && this.mine && this.changed()) {
      save.tune[id] = { ...d };
      store();
    } // в админ всичко е отключено и се запазва без „Купи“
    if (!this.mine && this.tab !== 'cars') this.tab = 'cars';
    $('g-name').textContent = t(c.name);
    $('g-tag').textContent = t(c.tag).replace(/\b(380|500)\b/, v => pace(v));
    // значката на колата до името: води към „Mastery“
    const msb = $('g-ms');
    msb.hidden = !this.mine || !M.mine(id);
    msb.replaceChildren(M.shield(id, M.level(id), 2.15), el('span', '', 'Mastery'));
    msb.setAttribute('aria-label', t('Mastery: ниво {0}', M.level(id)));
    msb.onclick = () => {
      if (this.tab === 'ms') return;
      $('g-rail').querySelector('[data-id=ms]').click();
    };
    TABS.forEach(([, n], i) => {
      $('g-rail').children[i].textContent = t(n);
    });
    $('g-bars').replaceChildren(
      ...BARS.map(([k, n, f]) => {
        const r = el('div', '', ''),
          i = el('i'),
          up = k === 'a' ? 1 + 0.02 * u.e : k === 'v' ? 1 + 0.01 * u.e : k === 'g' ? 1 + 0.02 * u.t : 1,
          s = stopFrom(200 / 3.6, c.g, u);
        r.append(el('span', '', miles ? t(n).replace('200', '125') : t(n)), i);
        if (k === 'v') r.append(el('b', '', t('{0} км/ч', kmh(c, u.e))));
        if (k === 's') r.append(el('b', '', miles ? Math.round(s * 3.281) + ' ft' : t('{0} м', Math.round(s))));
        i.style.setProperty('--v', clamp(f({ ...c, s, [k]: k === 's' ? s : c[k] * up }), 0.06, 1));
        return r;
      }),
    );
    for (const b of $('g-rail').children) {
      b.setAttribute('aria-selected', b.dataset.id === this.tab);
      b.disabled = !this.mine && b.dataset.id !== 'cars';
    }
    this.app.purses();
    // при дълго име остава само значката, без надписа
    const top = $('g-top');
    top.classList.remove('slim', 'tiny');
    for (const k of ['slim', 'tiny']) if (top.scrollWidth > top.clientWidth + 1) top.classList.add(k);
    const got = (k, p) => (owns(id, k) || !p ? t('имаш') : money(p)),
      L = [];
    if (this.tab === 'cars') {
      const w = el('div');
      for (const k of CARS) {
        const has = save.cars.includes(k.id),
          pick = has && save.car !== k.id && k.id === id, // гледаш своя кола, но не си я избрал за каране
          b = el('button', 'carrow', t(k.name)),
          s = el('span', has && save.car === k.id ? 'sel' : pick ? 'pick' : k.secret && !has ? 'lk' : '', has ? (save.car === k.id ? '✓ ' + t('Избрана') : pick ? t('Избери?') : t('твоя')) : k.secret ? t('заключена') : '');
        if (!has && !k.secret) k.price ? s.append(el('i', 'coin'), money(k.price)) : s.append(t('безплатна'));
        b.append(el('em', '', t('{0} км/ч', kmh(k, has ? upOf(k.id).e : 0))), s);
        b.setAttribute('aria-pressed', k.id === id);
        b.disabled = !this.P.fleet.by[k.id]; // без интернет при първото отваряне може да не е свалена
        b.onclick = () => {
          if (has && this.id === k.id && save.car !== k.id) {
            // второ докосване, върху „Избери?“: тази кола ще караш
            save.car = k.id;
            store();
            this.snd.tick();
            return this.draw();
          }
          this.id = k.id;
          this.snd.tick();
          this.snd.rev(k.id);
          this.reset();
          this.draw();
        };
        w.append(b);
      }
      L.push(w);
    } else if (this.tab === 'paint') {
      if (c.hue) {
        // цвят, който само тази кола има
        const b = el('button', 'hue');
        b.append(el('b', '', t(c.hue)), el('span', '', t('Само {0} го има', c.name)));
        b.setAttribute('aria-pressed', !d.paint);
        b.onclick = () => {
          delete d.fin;
          this.set('paint', undefined);
        };
        L.push(b);
      }
      // боите от Ranked: заключените показват от кой ранг са; докато Ranked не е пуснат, ги няма
      const w = el('div', 'rkpaint');
      for (const f of prizes() ? RKFIN : []) {
        const b = el('button'),
          has = admin.on || unlocked(f.rank),
          n = RANKS[f.rank].id;
        b.style.setProperty('--g', `linear-gradient(115deg, ${f.c} 25%, ${f.e} 50%, ${f.c} 75%)`);
        b.append(el('b', '', n), el('span', '', has ? t('имаш') : t('от {0}', n)));
        b.disabled = !has;
        b.setAttribute('aria-pressed', d.fin === f.id);
        b.onclick = () => {
          d.fin = f.id;
          this.set('paint', f.c);
        };
        w.append(b);
      }
      if (prizes()) L.push(el('p', 'lbl', t('Бои от Ranked')), w);
      L.push(
        el('p', 'lbl', t('Награди за дни поред')),
        this.gift(STFIN, t('Огън'), 7, d.fin === STFIN.id, () => {
          d.fin = STFIN.id;
          this.set('paint', STFIN.c);
        }),
        el('p', 'lbl', t('Цвят на пушека при дрифт')),
        this.smokes(),
      );
      L.push(
        this.opts(
          FINS.map(f => ({
            id: f.id,
            name: t(f.name),
            sub: got('fin' + f.id, f.price),
          })),
          d.paint ? d.fin || 'gloss' : null,
          v => {
            if (!d.paint || /^(rk|st|ms-)/.test(d.fin)) d.paint = c.c;
            this.set('fin', v);
          },
          'four',
        ),
      );
      L.push(
        this.swatches(
          PAINTS,
          d.paint,
          v => {
            if (!v || /^(rk|st|ms-)/.test(d.fin)) delete d.fin;
            this.set('paint', v);
          },
          c.hue ? undefined : c.c,
        ),
      );
      L.push(
        el('p', 'lbl', t('Или свой цвят')),
        this.mixer(d.paint || c.c, v => {
          if (/^(rk|st|ms-)/.test(d.fin)) delete d.fin;
          d.paint = v;
          this.P.show(id, d);
          this.foot();
        }),
      );
      if (c.sec)
        L.push(
          el('p', 'lbl', t('{0}: втори цвят', t(c.sec))),
          this.swatches(PAINTS, d.secC, v => this.set('secC', v), c.c2),
          ...this.mix('secC', c.c2),
        );
    } else if (this.tab === 'rims') {
      const th = this.P.rims(),
        rk = (key, pics) => {
          const w = el('div', 'rkpaint' + (pics ? ' pics' : ''));
          for (const f of RKRIM) {
            const b = el('button'),
              has = admin.on || unlocked(f.rank),
              n = RANKS[f.rank].id;
            b.style.setProperty('--g', `linear-gradient(115deg, ${f.c} 25%, ${f.e} 50%, ${f.c} 75%)`);
            if (pics) {
              const pic = el('img');
              pic.src = th[f.id];
              pic.alt = '';
              b.append(pic);
            }
            b.append(el('b', '', n), el('span', '', has ? t('имаш') : t('от {0}', n)));
            b.disabled = !has;
            b.setAttribute('aria-pressed', d[key] === f.id);
            b.onclick = () => this.set(key, d[key] === f.id ? undefined : f.id);
            w.append(b);
          }
          return w;
        };
      if (prizes()) L.push(el('p', 'lbl', t('Джанти от Ranked')), rk('rim', true), el('p', 'lbl', t('Цветове за джанти от Ranked')), rk('rimF'));
      L.push(
        el('p', 'lbl', t('Награди за дни поред')),
        this.gift(STRIM, t('Син огън'), 30, d.rimF === STRIM.id, () => this.set('rimF', d.rimF === STRIM.id ? undefined : STRIM.id)),
      );
      L.push(el('p', 'lbl', t('Всички джанти')));
      L.push(
        this.opts(
          CARS.filter(k => this.P.fleet.by[k.id] && (!k.secret || save.cars.includes(k.id))).map(k => {
            const pic = el('img');
            pic.src = th[k.id];
            pic.alt = '';
            return {
              id: k.id,
              name: t(RIMN[k.id]),
              sub: k.id === rimOf(id) ? t('нейните') : got('rim' + k.id, PRICE.rim),
              pic,
            };
          }),
          d.rim || rimOf(id),
          v => this.set('rim', v === rimOf(id) ? undefined : v),
        ),
      );
      L.push(
        el('p', 'lbl', t('Цвят')),
        this.swatches(
          RIMC,
          d.rimF ? null : d.rimC,
          v => {
            delete d.rimF;
            this.set('rimC', v);
          },
          c.rim,
        ),
        ...this.mix('rimC', c.rim),
      );
    } else if (this.tab === 'cal') {
      L.push(this.partRow('b', u));
      L.push(
        el('p', 'lbl', t('Цвят на спирачките зад джантите')),
        this.swatches(CALC, d.cal || CALC[0], v => this.set('cal', v === CALC[0] ? undefined : v)),
        ...this.mix('cal', CALC[0]),
      );
    } else if (this.tab === 'str') {
      L.push(
        this.opts(
          STRIPES.map(s => ({
            id: s.id,
            name: t(s.name),
            sub: s.id ? got('str' + s.id, s.price) : ' ',
          })),
          d.str || 0,
          v => this.set('str', v),
        ),
      );
      if (d.str)
        L.push(
          el('p', 'lbl', t('Цвят на лентите')),
          this.swatches(['#fbf5f1', ...PAINTS.filter(p => p !== '#fbf5f1')], d.strC || '#fbf5f1', v =>
            this.set('strC', v === '#fbf5f1' ? undefined : v),
          ),
          ...this.mix('strC', '#fbf5f1'),
        );
    } else if (this.tab === 'num') {
      const n = d.num ?? -1,
        w = el('div', 'num'),
        st = el('div', 'step'),
        a = el('button', '', '−'),
        b = el('b', '', n < 0 ? '–' : n),
        z = el('button', '', '+'),
        go = q => this.set('num', ((n < 0 ? (q > 0 ? 6 : 8) : n) + q + 100) % 100),
        ten = el('button', 'bt');
      a.setAttribute('aria-label', t('По-малък номер'));
      z.setAttribute('aria-label', t('По-голям номер'));
      ten.append(el('span', '', '+10'));
      a.onclick = () => go(-1);
      z.onclick = () => go(1);
      ten.onclick = () => go(10);
      st.append(a, b, z);
      w.append(st, ten);
      L.push(
        w,
        this.opts(
          [
            { id: 1, name: t('Светъл кръг') },
            { id: 2, name: t('Тъмен кръг') },
            { id: 0, name: t('Без кръг') },
            { id: -1, name: t('Без номер') },
          ],
          n < 0 ? -1 : (d.plate ?? 1),
          v => {
            if (v < 0) d.num = -1;
            else {
              d.plate = v;
              if (n < 0) d.num = 7;
            }
            this.set('plate', d.plate);
          },
        ),
      );
      if (n >= 0)
        L.push(
          el('p', 'lbl', t('Цвят на номера')),
          this.swatches(PAINTS, d.numC, v => this.set('numC', v), (d.plate ?? 1) === 1 ? '#14161c' : '#fbf5f1'),
          ...this.mix('numC', (d.plate ?? 1) === 1 ? '#14161c' : '#fbf5f1'),
        );
    } else if (this.tab === 'stk') {
      L.push(
        this.opts(
          STICKERS.map(s => {
            const pic = el('canvas');
            pic.width = pic.height = 112;
            if (s.id)
              drawSticker(pic.getContext('2d'), s.id, 112, d.stk === s.id ? '#1b2436' : '#fbf5f1', undefined, d.stk === s.id ? d.stkC : undefined);
            return {
              id: s.id,
              name: t(s.name),
              sub: s.id ? got('stk' + s.id, s.price) : ' ',
              pic: s.id ? pic : null,
            };
          }),
          d.stk || 0,
          v => this.set('stk', v),
        ),
      );
      // лепенките от возилата на Grandpa Pencho: заключени, докато не го биеш в неговата седмица
      L.push(
        el('p', 'lbl', t('От Grandpa Pencho: победи го във „Возилото на седмицата“')),
        this.opts(
          RIDESTK.filter(s => admin.on || !rideGone(s.ride) || save.rides?.includes(s.ride)).map(s => {
            const pic = el('canvas'),
              has = admin.on || save.rides?.includes(s.ride);
            pic.width = pic.height = 112;
            const f = () => drawSticker(pic.getContext('2d'), s.id, 112, undefined, undefined, undefined, f);
            f();
            return { id: s.id, name: t(s.name), sub: has ? t('имаш') : t('заключен|стикер'), pic, off: !has };
          }),
          d.stk,
          v => this.set('stk', v),
        ),
      );
      if (d.stk && d.stk < 11)
        L.push(
          el('p', 'lbl', t('Цвят на стикера')),
          this.swatches(PAINTS, d.stkC, v => this.set('stkC', v), '#fbf5f1'),
          ...this.mix('stkC', '#fbf5f1'),
        );
    } else if (this.tab === 'ms') L.push(...this.mastery());
    else for (const k in PART) L.push(this.partRow(k, u));
    if (this.tab === 'parts') L.push(el('p', 'lbl', t('Онлайн частите важат, само когато избереш „Истински“.')));
    P.replaceChildren(...L);
    if (same) P.scrollTop = keep;
    else if (this.tab === 'cars') {
      const b = P.querySelector('[aria-pressed=true]');
      if (b) P.scrollTop = b.offsetTop - P.offsetTop - (P.clientHeight - b.offsetHeight) / 2;
    } // отваря се на твоята кола
    else P.scrollTop = 0;
    this.foot();
  }

  // Mastery: нивото на тази кола и четирите ѝ награди
  mastery() {
    const id = this.id,
      d = this.d,
      p = M.ptsOf(id),
      l = M.levelOf(p),
      top = el('div', 'mstop'),
      x = el('div'),
      g = el('div', 'msgrid');
    x.append(
      el('b', '', t('Ниво {0} от {1}', l, M.TOP)),
      M.way(p),
      el('span', '', l === M.TOP ? t('Най-високото ниво') : t('Точки до ниво {0}: {1} от {2}', l + 1, p - M.sumOf(l), l + 1)),
    );
    top.append(M.shield(id, l, 4.2), x);
    for (const [n, k] of M.GIFTS) {
      const b = el('button'),
        has = M.has(id, k),
        on = k === 'tag' ? has : M.wears(id, k, d);
      b.append(M.pic(id, k, Math.max(l, n)), el('b', '', M.nameOf(id, k)), el('small', '', k === 'tag' && has ? t('имаш') : on ? t('сложено') : has ? t('имаш') : t('на ниво {0}', n)));
      b.className = has ? '' : 'lk';
      b.setAttribute('aria-pressed', on || this.try === k);
      b.onclick = () => {
        if (k === 'tag') return this.snd.tick();
        if (!has) {
          this.peek(this.try === k ? null : k);
          this.snd.tick();
          return this.draw();
        }
        // второ докосване я маха
        const q = M.look(id, k);
        if (on) for (const i in q) delete d[i];
        else Object.assign(d, q);
        this.set('acc', d.acc);
      };
      g.append(b);
    }
    return [top, g, el('p', 'lbl', t('Победа в състезание носи 1 точка, а в Ranked 2. Докосни награда, за да я видиш на колата.'))];
  }

  // Един ред с подобрение: степен, цена и какво дава
  partRow(k, u) {
    const id = this.id,
      n = gotOf(id, k), // купени степени; сваля се и се връща безплатно
      b = el('div', 'part'),
      e = el('em'),
      top = el('b', 'topv');
    if (k === 'e') {
      // колко вдига максималната скорост следващата степен
      const v = i => kmh(carOf(id), i);
      top.append(t('Максимална скорост'), ' ', el('i', '', u.e < 3 ? `${pace(v(u.e))} → ${t('{0} км/ч', v(u.e + 1))}` : t('{0} км/ч', v(u.e))));
    }
    for (let i = 0; i < 3; i++) e.append(el('i', i < u[k] ? 'y' : i < n ? 'o' : i === n && this.part === k ? 't' : ''));
    b.append(
      el('b', '', t(PART[k][0])),
      el('span', '', t(PART[k][1])),
      ...(k === 'e' ? [top] : []),
      el(
        'span',
        '',
        u[k] < n
          ? t('Караш със степен {0}, купена е {1}. Сменяш я безплатно.', u[k], n)
          : n < 3
            ? t('Степен {0} от 3. Следващата е {1} и дава до {2}%.', u[k], money(partOf(id, n)), PART[k][2])
            : t('Най-високата степен. С минус я сваляш безплатно.'),
      ),
    );
    const go = d => {
        const a = el('button', '', d < 0 ? '−' : '+');
        a.setAttribute('aria-label', t(d < 0 ? 'По-ниска степен' : 'По-висока степен'));
        a.disabled = d < 0 ? !u[k] : u[k] >= 3;
        a.onclick = () => {
          this.snd.tick();
          if (d > 0 && u[k] >= n) this.part = k; // още не е купена: долу излиза цената
          else {
            this.part = null;
            u[k.toUpperCase()] = n;
            u[k] += d;
            save.up[id] = u;
            store();
          }
          this.draw();
        };
        return a;
      },
      row = el('div', 'lvl');
    row.append(go(-1), e, go(1));
    b.append(row);
    return b;
  }

  // Долната лента: какво ще се плати
  foot() {
    const c = carOf(this.id),
      S = $('g-sum'),
      Y = $('g-yes'),
      N = $('g-no'),
      lab = x => {
        Y.firstChild.textContent = x;
      };
    const sum = (p, x) => {
      S.replaceChildren();
      if (p) S.append(el('i', 'coin'), money(p));
      if (x) S.append(el('small', '', x));
    };
    N.hidden = Y.hidden = false;
    lab(t('Купи'));
    let price = 0;
    if (admin.on && this.mine) {
      N.hidden = Y.hidden = true;
      return sum(0, t('Всичко е отключено и се запазва само.'));
    }
    if (!this.mine && c.secret) {
      // тайната кола: само се гледа; пише как се печели и колко от стоте вече са раздадени
      N.hidden = Y.hidden = true;
      sum(0, t('Печели се само с коментар под нашите клипове.'));
      const n = el('small', '', t('Раздават се {0} броя.', GIFTS));
      S.append(n);
      given(this.id)
        .then(k => {
          n.textContent = t('{0} от {1} са раздадени, остават {2}', k, GIFTS, GIFTS - k);
        })
        .catch(() => {});
      return;
    }
    if (!this.mine) {
      sum((price = c.price), price ? t('Купуваш {0}', t(c.name)) : t('Безплатна кола'));
      if (!price) lab(t('Вземи'));
    } else if (this.part) {
      const n = gotOf(this.id, this.part);
      sum((price = partOf(this.id, n)), t('{0}, степен {1}', t(PART[this.part][0]), n + 1));
    } else if (this.changed()) {
      const L = this.bill();
      price = L.reduce((s, x) => s + x.p, 0);
      sum(price, this.try ? t('Така ще изглежда. Отключва се на ниво {0}.', M.GIFTS.find(q => q[1] === this.try)[0]) : L.map(x => x.n).join(', ') || t('Без доплащане'));
      if (!price) lab(t('Запази'));
    } else {
      N.hidden = Y.hidden = true;
      sum(
        0,
        this.tab === 'cars'
          ? t('Избери кола и я виж отблизо.')
          : this.tab === 'parts'
            ? t('Избери част.')
            : this.tab === 'ms'
              ? this.try
                ? t('Така ще изглежда. Отключва се на ниво {0}.', M.GIFTS.find(q => q[1] === this.try)[0])
                : t('Наградите са само за тази кола.')
              : t('Пробвай на воля. Плащаш чак при „Купи“.'),
      );
      return;
    }
    Y.classList.toggle('red', can(price));
    if (!can(price)) S.append(el('small', '', t('Не стигат {0}', money(price - save.coins))));
  }
}
export { admin };
