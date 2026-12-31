// Колите: данни, разопаковане на мрежите, боя, джанти, ленти, номер и стикери
import * as THREE from 'three';
import { makeCabin, cutOf } from './cabin.js';
import { driver } from './pencho.js';

// c боя, e отблясък, m метал, r грапавост, c2 втора боя, rim джанти, price цена в монети
// cls клас по цена, от него идва скоростта: 0 е 299 км/ч, 7 е 340, 13.83 е 380
// a ускорение и g сцепление са за клас 0 (там всички са равни), o извън пътя и на мокро, w маса (т), aero: вятърът я притиска, hook: колко повече хваща при газ
// two: мрежата ѝ е във втория файл
export const CARS = [
  {
    id: 'petrohan',
    rims: 'sharkolia',
    name: 'Grizzly',
    tag: 'Не усеща чакъл, дъжд и бабуни',
    price: 0,
    cls: 0,
    c: '#ecebe4',
    e: '#ffffff',
    m: 0,
    r: 0.36,
    sec: 'Страни', // голяма част във втория цвят c2: боядисва се отделно
    c2: '#e4531b',
    rim: '#efeee8',
    a: 13.3,
    g: 1.298,
    o: 0.7,
    w: 1.19,
  },
  {
    id: 'tenekiata',
    rims: 'smyana',
    name: 'Tin Can',
    tag: 'Сгъната ламарина и нищо излишно',
    price: 0,
    cls: 0.68,
    c: '#f0b41c',
    e: '#ffd86a',
    m: 0.1,
    r: 0.4,
    c2: '#c9ccd1',
    rim: '#f0b41c',
    a: 12.4,
    g: 1.333,
    o: 0.59,
    w: 0.54,
  },
  {
    id: 'sharkolia',
    name: 'Outlaw',
    tag: 'Много сила, малко търпение, дълги плъзгания',
    price: 5000,
    cls: 1.37,
    c: '#5d636c',
    e: '#aeb8c6',
    m: 0.5,
    r: 0.36,
    c2: '#1b1d21',
    rim: '#2b2d31',
    a: 13.4,
    g: 1.3,
    o: 0.58,
    w: 1.74,
    dapple: 1,
  },
  {
    id: 'brasnach',
    name: 'Razor',
    tag: 'Реже правите, но на мокро е нервен',
    price: 10000,
    cls: 2.05,
    two: 1,
    c: '#aeb6bd',
    e: '#eef4ff',
    m: 0.92,
    r: 0.3,
    c2: '#101113',
    rim: '#d5d9de',
    a: 12.95,
    g: 1.317,
    o: 0.51,
    w: 1.28,
  },
  {
    id: 'donka',
    name: 'Bubblegum',
    tag: 'Стара състезателка, лека и плъзгава',
    price: 16000,
    cls: 2.9,
    c: '#d4566b',
    e: '#ff9aa2',
    m: 0.12,
    r: 0.26,
    sec: 'Нос', // голяма част във втория цвят c2: боядисва се отделно
    c2: '#f4eee2',
    rim: '#d9c48a',
    a: 13.2,
    g: 1.307,
    o: 0.6,
    w: 0.86,
  },
  {
    id: 'vihren',
    name: 'Rookie',
    tag: 'Прощава грешки и държи навсякъде',
    price: 25000,
    cls: 3.76,
    c: '#d9cdc9',
    e: '#f08a7a',
    m: 0.28,
    r: 0.34,
    c2: '#17181b',
    rim: '#8d8a88',
    a: 12.8,
    g: 1.317,
    o: 0.62,
    w: 1.28,
  },
  {
    id: 'krivets',
    name: 'Frostbite',
    tag: 'Най-остър в завоите, нервен на мокро',
    price: 38000,
    cls: 4.61,
    c: '#8fbdd3',
    e: '#e8f7ff',
    m: 0.5,
    r: 0.3,
    c2: '#101318',
    rim: '#3a3d44',
    a: 12.3,
    g: 1.339,
    o: 0.49,
    w: 1.36,
  },
  {
    id: 'tok',
    name: 'Voltage',
    tag: 'Тръгва, преди да мигнеш, тежи два тона',
    price: 55000,
    cls: 5.46,
    c: '#b0552c',
    e: '#ffb58a',
    m: 0.88,
    r: 0.27,
    c2: '#121214',
    rim: '#b4bac2',
    a: 13.7,
    g: 1.297,
    o: 0.6,
    w: 1.98,
  },
  {
    id: 'smyana',
    name: 'Night Shift',
    tag: 'Лепне за асфалта, щом се засили',
    price: 78000,
    cls: 6.49,
    c: '#ff5412',
    e: '#ffa26a',
    m: 0,
    r: 0.42,
    c2: '#d7dbe0',
    rim: '#17181b',
    a: 12.7,
    g: 1.317,
    o: 0.6,
    w: 0.98,
    aero: 1,
  },
  {
    id: 'glarus',
    name: 'Sunburn',
    tag: 'Без покрив, обича открит път край морето',
    price: 105000,
    cls: 7.51,
    c: '#f2f2ef',
    e: '#dfe9f2',
    m: 0.04,
    r: 0.28,
    sec: 'Задна част', // голяма част във втория цвят c2: боядисва се отделно
    c2: '#7f8a96',
    rim: '#c6cad0',
    a: 12.9,
    g: 1.325,
    o: 0.56,
    w: 1.24,
  },
  {
    id: 'trakia',
    name: 'Highway King',
    tag: 'Царят на магистралата, там е у дома',
    price: 140000,
    cls: 8.71,
    c: '#4a0b20',
    e: '#c0375a',
    m: 0.5,
    r: 0.28,
    c2: '#1a0a10',
    rim: '#a37a4c',
    a: 12.6,
    g: 1.33,
    o: 0.52,
    w: 1.62,
  },
  {
    id: 'sokol',
    name: 'Yellowjacket',
    tag: 'Стрелва се в завоя и не изпуска линията',
    price: 185000,
    cls: 9.9,
    two: 1,
    c: '#f0b400',
    e: '#fff0a0',
    m: 0.12,
    r: 0.25,
    c2: '#111214',
    rim: '#1d1e21',
    a: 12.35,
    g: 1.336,
    o: 0.5,
    w: 1.32,
  },
  {
    id: 'zmey',
    name: 'Dragon',
    tag: 'Тежък и силен, стъпва здраво и на мокро',
    price: 240000,
    cls: 11.1,
    two: 1,
    c: '#0b5a35',
    e: '#6cf0a4',
    m: 0.62,
    r: 0.26,
    c2: '#0e100f',
    rim: '#b98a45',
    a: 13.5,
    g: 1.299,
    o: 0.66,
    w: 1.58,
  },
  {
    id: 'hala',
    name: 'Twister',
    tag: 'Засили ли се, вятърът я притиска',
    price: 310000,
    cls: 12.46,
    two: 1,
    c: '#4a2a8c',
    e: '#c79bff',
    m: 0.66,
    r: 0.26,
    c2: '#0f0e14',
    rim: '#c4c8d0',
    a: 12.7,
    g: 1.309,
    o: 0.54,
    w: 1.36,
    aero: 1,
  },
  {
    id: 'musala',
    name: 'Lightspeed',
    tag: 'По-бърза няма: 380 на права',
    price: 400000,
    cls: 13.83,
    two: 1,
    c: '#e6edf2',
    e: '#a9d8ff',
    m: 0.18,
    r: 0.25,
    c2: '#14181d',
    rim: '#5f7890',
    a: 13.15,
    g: 1.318,
    o: 0.53,
    w: 1.44,
  },
  {
    // тайната кола: не се купува, дава се от админ или на победител по име (winners.json)
    id: 'overkill',
    name: 'Ghost',
    tag: 'Не се продава. 500 на права',
    price: 1e6,
    secret: 1,
    hue: 'Хамелеон', // името на фабричния ѝ цвят: показва се като голям бутон в „Боя“
    cls: 34.317,
    two: 1,
    c: '#2a0a6e', // прелива от лилаво през синьо до тюркоаз; само тази кола го има
    e: '#19ffd0',
    m: 0.75,
    r: 0.16,
    c2: '#0d0d10',
    rim: '#1c1d21',
    a: 33.2, // сама си е: 300 за 3 секунди, 490 за 8
    hook: 1.3, // гумите ѝ хващат по-добре на права, затова тръгва по-рязко; в завоите е същата
    g: 1.33,
    o: 0.6,
    w: 1.3,
    aero: 1,
  },
];

// Колата такава, каквато е в даден клас: всяко стъпало вдига максималната скорост, ускорението и сцеплението
const TOP = 7,
  KMH = [299, 340],
  LAST = 13.83; // най-бързата, която се купува; над нея расте само скоростта, иначе колата е неуправляема
export const at = (c, k) => ({
  ...c,
  cls: k,
  v: (KMH[0] + ((KMH[1] - KMH[0]) * k) / TOP) / 3.6,
  a: c.a0 * (1 + (0.18 * Math.min(k, 18)) / TOP),
  g: c.g0 * (1 + (0.095 * Math.min(k, 18)) / TOP),
});
for (const c of CARS) {
  c.a0 = c.a;
  c.g0 = c.g;
  Object.assign(c, at(c, c.cls));
}
// Тайната кола с ограничена скорост (в стая с равни коли и в Ranked) не тръгва по-рязко от най-бързата, която се купува
const BEST = CARS.filter(c => !c.secret).sort((a, b) => b.cls - a.cls)[0];
export const tame = (c, k) => (c.secret && k <= LAST ? { ...at(c, k), a: at(BEST, k).a, g: at(BEST, k).g, hook: 1 } : at(c, k));
export const fair = cls => Math.min(cls, LAST); // класът, с който се мерят съперниците: срещу тайната кола карат най-много с 380
export const carOf = id => CARS.find(c => c.id === id);
export const rimOf = id => carOf(id)?.rims || id; // от коя кола са фабричните джанти: през плътните на първите две спирачките не се виждат
export const kmh = (c, e = 0) => Math.round(c.v * (1 + 0.01 * e) * 3.6); // e: степен на двигателя

// Grandpa Pencho: винаги е в състезанието, винаги с тази кола, а тя е колкото най-бързата от другите съперници
export const BOSS = 'tenekiata';
export const bossCar = cars => at(carOf(BOSS), Math.max(...cars.map(c => c.cls)));

// n съперника с коли, близки до твоята, последният е Grandpa Pencho. Когато няма толкова близки, по-далечните карат с твоята скорост.
export function rivalsFor(id, n, ready = () => true) {
  // ready: свалена ли е мрежата ѝ
  const me = carOf(id),
    top = fair(me.cls),
    far = c => Math.abs(c.cls - top),
    mix = L => {
      for (let i = L.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [L[i], L[j]] = [L[j], L[i]];
      }
      return L;
    };
  const near = mix(CARS.filter(c => c !== me && c.id !== BOSS && !c.secret && ready(c)))
    .sort((a, b) => far(a) - far(b))
    .slice(0, Math.max(n, 4));
  if (n < 1) return [];
  const L = mix(near)
    .slice(0, n - 1)
    .map(c => (far(c) > 1 ? at(c, top) : c));
  return [...L, bossCar(L.length ? L : [{ cls: top }])];
}

// Къде застават номерът и стикерът: врата [z, y, половин ширина], покрив или капак [z, половин ширина], калник [z, y, половин ширина]
// (най-големите чисти места с боя, смята ги test/place.py)
const PLACE = {
  vihren: {
    door: [0.13, 0.5, 0.27],
    top: [0.98, 0.33],
    fen: [-0.43, 0.44, 0.24],
  },
  krivets: {
    door: [0.0, 0.51, 0.27],
    top: [-0.09, 0.32],
    fen: [-0.73, 0.59, 0.24],
  },
  petrohan: {
    door: [0.01, 0.65, 0.27],
    top: [-0.65, 0.33],
    fen: [-0.73, 0.68, 0.24],
  },
  donka: {
    door: [0.0, 0.45, 0.24],
    top: [-1.55, 0.33],
    fen: [0.53, 0.42, 0.24],
  },
  trakia: {
    door: [0.01, 0.49, 0.27],
    top: [-0.45, 0.3],
    fen: [-0.83, 0.6, 0.24],
  },
  sharkolia: {
    door: [0.0, 0.63, 0.27],
    top: [-0.54, 0.29],
    fen: [-0.62, 0.45, 0.24],
  },
  glarus: {
    door: [0.0, 0.5, 0.27],
    top: [-0.93, 0.33],
    fen: [0.56, 0.42, 0.24],
  },
  tenekiata: {
    door: [0.0, 0.41, 0.27],
    top: [-0.21, 0.33],
    fen: [-0.81, 0.38, 0.24],
  },
  tok: {
    door: [0.0, 0.57, 0.27],
    top: [-1.87, 0.33],
    fen: [-0.86, 0.57, 0.24],
  },
  smyana: {
    door: [0.1, 0.5, 0.22],
    top: [-1.44, 0.33],
    fen: [-0.4, 0.5, 0.21],
  },
  sokol: {
    door: [0.05, 0.53, 0.27],
    top: [-0.21, 0.33],
    fen: [0.61, 0.53, 0.24],
  },
  brasnach: {
    door: [0.02, 0.53, 0.21],
    top: [-0.26, 0.33],
    fen: [-1.87, 0.72, 0.24],
  },
  zmey: {
    door: [0.0, 0.55, 0.26],
    top: [-0.65, 0.33],
    fen: [-1.91, 0.69, 0.24],
  },
  hala: {
    door: [0.35, 0.48, 0.23],
    top: [-0.17, 0.33],
    fen: [-1.9, 0.66, 0.23],
  },
  musala: {
    door: [0.11, 0.52, 0.27],
    top: [-0.18, 0.33],
    fen: [-2.01, 0.68, 0.24],
  },
  overkill: {
    door: [0.2, 0.47, 0.17],
    top: [-0.2, 0.33],
    fen: [-1.95, 0.67, 0.23],
  },
};

// Материали от модела: цвят, метал, грапавост, лак, вид (1 боя, 2 втора боя, 3 джанта, 4 костюм, 5 каска, 6 спирачка, 7 гола ламарина, 8 отразителни ленти, 9 подложка под боята, 10 седалки и табло, които се крият, когато се гледа отвътре)
const T = {
  paint: ['#ffffff', 0, 0, 1, 1],
  paint2: ['#ffffff', 0.15, 0.34, 1, 2],
  rim: ['#ffffff', 0.85, 0.32, 0.5, 3],
  suit: ['#ffffff', 0, 0.85, 0, 4],
  helmet: ['#ffffff', 0, 0.22, 1, 5],
  caliper: ['#ffffff', 0, 0.38, 1, 6],
  carbon: ['#1a1b1e', 0.1, 0.42, 0.9, 0],
  dashtrim: ['#101113', 0, 0.92, 0, 0],
  black: ['#070708', 0, 0.92, 0, 9],
  satin: ['#121315', 0.15, 0.52, 0, 0],
  frit: ['#050506', 0, 0.22, 1, 0],
  rubber: ['#131315', 0, 0.88, 0, 0],
  groove: ['#030303', 0, 1, 0, 0],
  alu: ['#c9cace', 1, 0.28, 0, 0],
  alucast: ['#83858a', 0.85, 0.55, 0, 0],
  titan: ['#a98f86', 1, 0.26, 0, 0],
  disc: ['#5d5b5a', 0.85, 0.42, 0, 0],
  darkchrome: ['#3b3d42', 0.95, 0.24, 0, 0],
  mirror: ['#dfe4e8', 1, 0.06, 0, 0],
  rad: ['#26272a', 0.7, 0.5, 0, 0],
  strap: ['#c2281d', 0, 0.8, 0, 0],
  belt: ['#b8332a', 0, 0.85, 0, 0],
  alcantara: ['#17171a', 0, 0.97, 0, 0],
  fabric: ['#1d1e22', 0, 0.97, 0, 0],
  cage: ['#d8d4cf', 0, 0.42, 0, 0],
  bare: ['#c4c7cc', 0.92, 0.34, 0.15, 7],
  reflex: ['#dfe3e8', 0.55, 0.3, 0, 8],
  beak: ['#f2b01a', 0, 0.35, 1, 0],
  redlens: ['#3a0508', 0, 0.18, 1, 0],
  ledR2: ['#a01418', 0, 0.4, 0, 0],
  beam: ['#dfe8f2', 0.3, 0.08, 1, 0],
  beamY: ['#f3c62a', 0.1, 0.1, 1, 0],
  cabseat: ['#17171a', 0, 0.97, 0, 10],
  cabdash: ['#121315', 0.15, 0.52, 0, 10],
  cabtrim: ['#c2281d', 0, 0.8, 0, 10],
  cabtub: ['#0f1013', 0, 0.96, 0, 10],
};

// Сваля и разопакова файл с мрежи. into: добавя колите към вече заредените
// into: към кои коли да се добавят; ready: изчаква се, преди да се разопакова
export async function loadFleet(url, onProgress, into, ready) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(r.status);
  const total = +r.headers.get('content-length') || 0,
    rd = r.body.getReader(),
    parts = [];
  let got = 0;
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    parts.push(value);
    got += value.length;
    onProgress?.(total && total >= got ? got / total : Math.min(0.96, got / (into ? 2e6 : 3.6e6)));
  }
  await ready?.();
  const t = await new Blob(parts).text(),
    bin = Uint8Array.from(atob(t.slice(t.indexOf('\n') + 1).trim()), c => c.charCodeAt(0));
  const b = new Uint8Array(await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const L = b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24),
    H = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + L)));
  let o = 4 + L;
  H.by = {};
  for (const c of H.cars) {
    c.off = o;
    o += c.len;
    c.g = b.subarray(o, o + c.gnd);
    o += c.gnd;
    c.H = H;
    H.by[c.id] = c;
  }
  H.b = b;
  // джантите от Ranked не са във файла: правят се върху гумата, диска и спирачките на Grizzly
  if (!into)
    for (const q of RKRIM)
      for (const l of ['', '.l'])
        if (H.by['vihren' + l]) H.by[q.id + l] = { id: q.id + l, dim: H.by['vihren' + l].dim, rr: q.rank, base: 'vihren' + l };
  if (into) {
    into.cars.push(...H.cars);
    Object.assign(into.by, H.by);
  }
  return H;
}

const lin = h => {
  const c = new THREE.Color(h);
  return [c.r, c.g, c.b].map(x => Math.round(255 * Math.pow(x, 1 / 2.2)));
};

const normals =
  ({ u, v }, q) =>
  i => {
    let x = u[i] / q,
      y = v[i] / q;
    const z = 1 - Math.abs(x) - Math.abs(y);
    if (z < 0) {
      const t = x;
      x = (1 - Math.abs(y)) * (t >= 0 ? 1 : -1);
      y = (1 - Math.abs(t)) * (y >= 0 ? 1 : -1);
    }
    const l = Math.hypot(x, y, z);
    return [x / l, y / l, z / l];
  };
// При Нощна смяна през фугите до фаровете прозира тъмната вътрешна стена: там тя взима цвета и светлината на боята над нея
function sink(p, q, at) {
  const { u, v, ao } = p,
    nor = normals(p, q),
    out = [];
  const inn = i => {
    const [x, y, z] = at(i);
    return Math.abs(x) > 0.2 && Math.abs(x) < 0.9 && y > 0.2 && y < 0.72 && z > 1.4 && z < 2.5;
  };
  for (let i = 0; i < p.n; i++) if (ao[i] > 200 && inn(i)) out.push([at(i), nor(i), i]);
  for (let i = 0; i < p.n; i++) {
    if (ao[i] > 200 || !inn(i)) continue;
    const a = at(i),
      n = nor(i);
    let d = 0.06,
      b = -1;
    for (const [e, m, j] of out) {
      const g = Math.hypot(e[0] - a[0], e[1] - a[1], e[2] - a[2]);
      if (g < d && m[0] * n[0] + m[1] * n[1] + m[2] * n[2] < 0) {
        d = g;
        b = j;
      }
    }
    if (b >= 0) for (const t of [u, v, ao]) t[i] = t[b];
  }
}
// Зад фаровете на Донка калникът е тънък и на места се вижда вътрешната му стена като черни точки.
// Върховете от вътрешната стена, които стърчат навън, се качват върху боята.
function pits(ic, p, q, at) {
  const { X, Y, Z, ao, u, v } = p,
    to = new Map(),
    nor = normals(p, q);
  for (let i = 0; i < ic.length; i += 3) {
    const [x, y, z] = at(ic[i]);
    if (Math.abs(x) < 0.55 || y < 0.33 || y > 0.78 || z < 1.38 || z > 1.85) continue;
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 3; k++) {
        const a = ic[i + j],
          b = ic[i + k];
        if (ao[a] > 128 || ao[b] < 205) continue;
        const m = nor(a),
          n = nor(b);
        if (m[0] * n[0] + m[1] * n[1] + m[2] * n[2] < -0.5) to.set(a, b);
      }
  }
  for (const [a, b] of to) for (const t of [X, Y, Z, u, v, ao]) t[a] = t[b];
}

// Част от файла към масиви по възли: body, wheelF, wheelR, hubF, hubR
function decode(H, c) {
  const b = H.b,
    q = (1 << (H.nb - 1)) - 1,
    N = {};
  let o = c.off;
  const plane = (n, k) => {
    const a = new Int32Array(n);
    for (let j = 0; j < k; j++) {
      const s = 8 * j;
      for (let i = 0; i < n; i++) a[i] |= b[o + i] << s;
      o += n;
    }
    return a;
  };
  const un = a => {
    let p = 0;
    for (let i = 0; i < a.length; i++) {
      const v = a[i];
      p += v & 1 ? -((v + 1) >> 1) : v >> 1;
      a[i] = p;
    }
    return a;
  };
  for (const m of c.meshes) {
    const n = m.v,
      X = un(plane(n, 2)),
      Y = un(plane(n, 2)),
      Z = un(plane(n, 2)),
      u = un(plane(n, 2)),
      v = un(plane(n, 2)),
      ao = new Uint8Array(n);
    let p = 0;
    for (let i = 0; i < n; i++) {
      p = (p + b[o + i]) & 255;
      ao[i] = (p * 255) / H.ao;
    }
    o += n;
    const ic = plane(m.i, n < 65536 ? 2 : 3);
    let hw = 0;
    for (let i = 0; i < m.i; i++) {
      const x = hw - ic[i];
      ic[i] = x;
      if (x === hw) hw++;
    }
    if (c.id === 'donka' && m.m.startsWith('paint'))
      pits(ic, { X, Y, Z, u, v, ao }, q, i => [(X[i] + m.c[0]) * H.step, (Y[i] + m.c[1]) * H.step, (Z[i] + m.c[2]) * H.step]);
    if (c.id === 'smyana' && m.m.startsWith('paint'))
      sink({ X, Y, Z, u, v, ao, n }, q, i => [(X[i] + m.c[0]) * H.step, (Y[i] + m.c[1]) * H.step, (Z[i] + m.c[2]) * H.step]);
    const kind =
      m.m === 'glass' || m.m === 'lens'
        ? 'glass'
        : m.m === 'ledR' || m.m === 'ledR2'
          ? 'red'
          : m.m === 'ledW' || m.m === 'beam' || m.m === 'beamY'
            ? 'white'
            : 'solid';
    const side = m.o.startsWith('wheel') || m.o.startsWith('hub');
    (N[m.o + '|' + kind] ||= []).push({
      n,
      X,
      Y,
      Z,
      u,
      v,
      ao,
      ic,
      t: T[m.m] || T.satin,
      lens: m.m === 'lens',
      mir: m.r && !side,
      m,
      q,
    });
  }
  return N;
}

const DISC = [93, 91, 90]; // цветът на спирачния диск в моделите
function geom(H, list, off = [0, 0, 0]) {
  let nv = 0,
    ni = 0;
  for (const p of list) {
    const k = p.mir ? 2 : 1;
    nv += p.n * k;
    ni += p.ic.length * k;
  }
  const P = new Float32Array(nv * 3),
    Nn = new Int8Array(nv * 4),
    A = new Uint8Array(nv * 4),
    B = new Uint8Array(nv * 4),
    I = new Uint32Array(ni);
  let v = 0,
    k = 0;
  for (const p of list) {
    const c = lin(p.t[0]),
      mr = [p.t[1] * 255, p.t[2] * 255, p.t[3] * 255];
    for (let s = 0; s < (p.mir ? 2 : 1); s++) {
      const sg = s ? -1 : 1,
        b0 = v;
      for (let i = 0; i < p.n; i++, v++) {
        P[v * 3] = (p.X[i] + p.m.c[0]) * H.step * sg + off[0];
        P[v * 3 + 1] = (p.Y[i] + p.m.c[1]) * H.step + off[1];
        P[v * 3 + 2] = (p.Z[i] + p.m.c[2]) * H.step + off[2];
        let x = p.u[i] / p.q,
          y = p.v[i] / p.q;
        const z = 1 - Math.abs(x) - Math.abs(y);
        if (z < 0) {
          const t = x;
          x = (1 - Math.abs(y)) * (t >= 0 ? 1 : -1);
          y = (1 - Math.abs(t)) * (y >= 0 ? 1 : -1);
        }
        const l = 127 / Math.hypot(x, y, z);
        Nn[v * 4] = x * l * sg;
        Nn[v * 4 + 1] = y * l;
        Nn[v * 4 + 2] = z * l;
        A.set([c[0], c[1], c[2], p.t[4]], v * 4);
        B.set([mr[0], mr[1], mr[2], p.lens ? 255 : p.ao[i]], v * 4);
      }
      const ic = p.ic;
      if (s)
        for (let i = 0; i < ic.length; i += 3) {
          I[k++] = ic[i] + b0;
          I[k++] = ic[i + 2] + b0;
          I[k++] = ic[i + 1] + b0;
        }
      else for (let i = 0; i < ic.length; i++) I[k++] = ic[i] + b0;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Nn, 4, true));
  g.setAttribute('cr', new THREE.BufferAttribute(A, 4));
  g.setAttribute('mr', new THREE.BufferAttribute(B, 4, true));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  g.computeBoundingSphere();
  return g;
}

// --- вид на колата, избран в гаража ---
// fin: гланц, мат, металик, перла; rim: id на колата, от която са джантите; str: ленти; num: номер; stk: стикер
export const FINS = [
  { id: 'gloss', name: 'Гланц', price: 0, m: 0.04, r: 0.3, cc: 1 },
  { id: 'metal', name: 'Металик', price: 300, m: 0.62, r: 0.33, cc: 1 },
  { id: 'matte', name: 'Мат', price: 400, m: 0.12, r: 0.62, cc: 0 },
  { id: 'pearl', name: 'Перла', price: 600, m: 0.42, r: 0.26, cc: 1 },
];
// Боите от Ranked: не се купуват, отключва ги стигнатият ранг (rank). e е отблясъкът
// Наградите от поредицата: боя „Огън“ на 7 дни и джанти „Син огън“ на 30
export const STFIN = { id: 'st7', rank: 5, c: '#120f12', e: '#ff7a1e', m: 0.45, r: 0.2, cc: 1 };
export const STRIM = { id: 'st30', rank: 5, c: '#0b1a3a', e: '#59c8ff' };
export const RKFIN = [
  { id: 'rk0', rank: 0, c: '#b4581f', e: '#ffc18a', m: 0.5, r: 0.24, cc: 1 },
  { id: 'rk1', rank: 1, c: '#cfd9e4', e: '#ffffff', m: 0.6, r: 0.14, cc: 1 },
  { id: 'rk2', rank: 2, c: '#f0ad10', e: '#fff2a8', m: 0.55, r: 0.16, cc: 1 },
  { id: 'rk3', rank: 3, c: '#33b4ff', e: '#f0ddff', m: 0.45, r: 0.1, cc: 1 },
  { id: 'rk4', rank: 4, c: '#a80018', e: '#ffb43a', m: 0.5, r: 0.12, cc: 1 },
];
// Джантите от Ranked: отключва ги рангът. id се пази и за формата (rim), и за движещия се цвят (rimF); c и e са за бутона
// Mastery: боята на ниво 10, само за своята кола (car)
export const MSFIN = [
  { id: 'mszmey', car: 'zmey', rank: 6, c: '#0b6a38', e: '#ff8a1e', m: 0.42, r: 0.24, cc: 1 },
  { id: 'mskrivets', car: 'krivets', rank: 7, c: '#5fc4ee', e: '#ffffff', m: 0.2, r: 0.1, cc: 1 },
  { id: 'msdonka', car: 'donka', rank: 8, c: '#ff4f8a', e: '#ffd0e2', m: 0.02, r: 0.12, cc: 1 },
];
export const RKRIM = [
  { id: 'rr0', rank: 0, c: '#7a3a16', e: '#ff9a3c' },
  { id: 'rr1', rank: 1, c: '#8d9aa8', e: '#ffffff' },
  { id: 'rr2', rank: 2, c: '#c98a0c', e: '#fff2a8' },
  { id: 'rr3', rank: 3, c: '#0c4fae', e: '#9fe4ff' },
  { id: 'rr4', rank: 4, c: '#8a0014', e: '#ffb43a' },
];
export const STRIPES = [
  { id: 0, name: 'Без', price: 0 },
  { id: 1, name: 'Две ленти', price: 200 },
  { id: 2, name: 'Една широка', price: 200 },
  { id: 3, name: 'Странична', price: 250 },
  { id: 4, name: 'Двуцветна', price: 350 },
  { id: 5, name: 'Наклонени', price: 300 },
];
export const STICKERS = [
  { id: 0, name: 'Без', price: 0 },
  { id: 1, name: 'Вихър', price: 150 },
  { id: 2, name: 'Мълния', price: 150 },
  { id: 3, name: 'Пламък', price: 200 },
  { id: 4, name: 'Връх', price: 200 },
  { id: 5, name: 'Звезда', price: 150 },
  { id: 6, name: 'Sixth Gear', price: 250 },
];
// Лепенките от Grandpa Pencho: не се купуват, взимат се с победа над возилото на седмицата (tourney.js) и важат за всички коли
export const RIDESTK = [
  { id: 11, name: 'Диванът', ride: 'sofa' },
  { id: 12, name: 'Ваната', ride: 'tub' },
  { id: 13, name: 'Тракторът', ride: 'tractor' },
  { id: 14, name: 'Количката', ride: 'cart' },
  { id: 15, name: 'Косачката', ride: 'mower' },
];
// Картинките им идват от мрежата чак когато потрябват: ready се вика, щом картинката е тук
const art = {};
function rideArt(id, ready) {
  const q = (art[id] ||= (() => {
    const im = new Image(),
      o = { im, wait: [] };
    im.onload = () => {
      o.ok = true;
      for (const f of o.wait.splice(0)) f();
    };
    im.onerror = () => delete art[id]; // следващия път пак
    im.src = `icons/ride/${RIDESTK.find(k => k.id === id).ride}-s.webp`;
    return o;
  })());
  if (q.ok) return q.im;
  if (ready) q.wait.push(ready);
  return null;
}

const FONT = 'SofiaX,"Arial Narrow",sans-serif';
// own: свой цвят от гаража вместо фабричните на стикера
// ready: за лепенките с картинка, вика се, ако още не е дошла и трябва да се нарисува наново
export function drawSticker(x, id, s, c1 = '#fff', c2 = '#d3261c', own, ready) {
  if (own) c1 = own;
  // рисува в квадрат s на s
  x.save();
  x.scale(s / 100, s / 100);
  x.lineJoin = x.lineCap = 'round';
  if (id === 1) {
    // вихрушка
    x.strokeStyle = c1;
    x.lineWidth = 9;
    for (let i = 0; i < 4; i++) {
      const w = 38 - i * 8.5,
        y = 22 + i * 18;
      x.beginPath();
      x.ellipse(50 + (i % 2 ? 3 : -3), y, w, 7.5, 0, 0.25, 5.4);
      x.stroke();
    }
  } else if (id === 2) {
    x.fillStyle = own || '#ffd23e';
    x.strokeStyle = '#1b2436';
    x.lineWidth = 5;
    x.beginPath();
    [
      [60, 4],
      [22, 56],
      [45, 56],
      [34, 96],
      [80, 38],
      [54, 38],
      [72, 4],
    ].forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...p));
    x.closePath();
    x.stroke();
    x.fill();
  } else if (id === 3) {
    for (const [c, k] of [
      ['#d3261c', 1],
      ['#f08a1c', 0.7],
      ['#ffd23e', 0.42],
    ]) {
      x.fillStyle = own ? '#' + new THREE.Color(own).lerp(new THREE.Color('#ffffff'), (1 - k) * 0.9).getHexString() : c; // свой цвят, по-светъл към средата
      x.save();
      x.translate(50, 94);
      x.scale(k, k);
      x.beginPath();
      x.moveTo(0, 0);
      x.bezierCurveTo(-46, -4, -42, -44, -18, -58);
      x.bezierCurveTo(-20, -40, -8, -38, -4, -52);
      x.bezierCurveTo(2, -70, -6, -80, 2, -92);
      x.bezierCurveTo(12, -74, 42, -52, 36, -24);
      x.bezierCurveTo(32, -8, 18, 0, 0, 0);
      x.fill();
      x.restore();
    }
  } else if (id === 4) {
    x.fillStyle = c1;
    x.beginPath();
    [
      [2, 84],
      [30, 34],
      [42, 52],
      [60, 14],
      [98, 84],
    ].forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...p));
    x.fill();
    x.fillStyle = c2;
    x.beginPath();
    [
      [22, 84],
      [34, 62],
      [46, 74],
      [62, 44],
      [84, 84],
    ].forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...p));
    x.fill();
  } else if (id === 5) {
    x.fillStyle = c1;
    x.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2,
        r = i % 2 ? 20 : 47;
      x[i ? 'lineTo' : 'moveTo'](50 + Math.cos(a) * r, 53 + Math.sin(a) * r);
    }
    x.fill();
  } else if (id > 10) {
    const im = rideArt(id, ready);
    if (im) x.drawImage(im, 0, 0, 100, 100);
  } else if (id === 6) {
    x.fillStyle = c1;
    x.textAlign = 'center';
    let f = 44;
    do x.font = `italic 900 ${f}px ${FONT}`;
    while (x.measureText('Sixth Gear').width > 90 && --f > 10);
    x.fillText('Sixth Gear', 49, 60);
    x.fillStyle = c2;
    x.fillRect(12, 70, 76, 7);
  }
  x.restore();
}
// Рисунката за една кола: вляво номер с кръг, вдясно стикер
function decalTexture(t) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const x = c.getContext('2d');
  if (t.num >= 0) {
    if (t.plate !== 0) {
      x.fillStyle = t.plate === 2 ? '#14161c' : '#fbf5f1';
      x.beginPath();
      x.arc(128, 128, 122, 0, 7);
      x.fill();
    }
    x.fillStyle = t.numC || (t.plate === 1 || t.plate === undefined ? '#14161c' : '#fbf5f1');
    x.textAlign = 'center';
    x.font = `italic 900 ${String(t.num).length > 1 ? 186 : 216}px ${FONT}`;
    if (t.plate === 0) {
      x.strokeStyle = '#14161c';
      x.lineWidth = 16;
      x.lineJoin = 'round';
      x.strokeText(String(t.num), 120, String(t.num).length > 1 ? 190 : 202);
    } // без кръг: с тъмен кант, за да личи и на бяла кола
    x.fillText(String(t.num), 120, String(t.num).length > 1 ? 190 : 202);
  }
  const stick = () => {
    x.save();
    x.translate(256 + 6, 6);
    drawSticker(x, t.stk, 244, undefined, undefined, t.stkC, () => {
      stick();
      q.needsUpdate = true;
    });
    x.restore();
  };
  if (t.stk) stick();
  const q = new THREE.CanvasTexture(c);
  q.colorSpace = THREE.SRGBColorSpace;
  q.anisotropy = 8;
  return q;
}

// Секундите за движещите се бои; main.js ги върти на всеки кадър
export const CLOCK = { value: 0 };
export function carMaterial(car, o = {}, same) {
  const C = h => ({ value: new THREE.Color(h) }),
    pl = PLACE[car.id];
  const U = same || {
    p1: C(car.c),
    pe: C(car.e),
    p2: C(car.c2),
    pr: C(car.rim),
    p4: C(o.suit || '#c2281d'),
    p5: C(o.helmet || '#f7f1ec'),
    p6: C('#c2281d'),
    p7: C('#fbf5f1'),
    pm: { value: new THREE.Vector3(car.m, car.r, 1) },
    dap: { value: car.dapple || 0 },
    str: { value: 0 },
    fade: { value: 1 },
    tin: { value: 0 },
    rk: { value: 0 }, // боя от Ranked: 1 до 5, 0 е обикновена
    rr: { value: 0 }, // движещ се цвят на джантите от Ranked: 1 до 5
    rkN: { value: 0 }, // при нов ранг: боята, която залива колата (0: няма), докъде е стигнала (от носа назад) и блясъкът ѝ
    wv: { value: 9 },
    pmN: { value: new THREE.Vector3(0, 0, 1) },
    tm: CLOCK, // общ часовник за всички коли
    dec: { value: null },
    dOn: { value: new THREE.Vector2(0, 0) },
    dA: { value: new THREE.Vector3(...pl.door) },
    dB: { value: new THREE.Vector2(...pl.top) },
    dC: { value: new THREE.Vector3(...pl.fen) },
  };
  const m = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      metalness: 1,
      roughness: 1,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
    }),
    cut = o.cut || [9, 9, 9, 9, 9, 9];
  m.userData.U = U;
  // fade под 1: през колата се минава, затова става на ситни точки. Спирачният апарат свети малко в своя цвят
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, {
      cLo: { value: new THREE.Vector3(...cut.slice(0, 3)) },
      cHi: { value: new THREE.Vector3(...cut.slice(3)) },
    });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 cr, mr; varying vec4 vC, vM; varying vec3 vOP, vON;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=vec4(cr.rgb/255.0,cr.a>8.5?0.0:cr.a); vM=mr; vOP=position; vON=normal;')
      // черната подложка лежи точно под боята: малко по-назад по погледа, за да не прозира на точки
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nif(cr.a>8.5) gl_Position=projectionMatrix*vec4(mvPosition.xyz*1.0009,1.0);\n#ifdef DOUBLE_SIDED\nif(cr.a>9.5) gl_Position=vec4(2.0,2.0,2.0,1.0);\n#endif',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec4 vC, vM; varying vec3 vOP, vON; uniform vec3 p1,pe,p2,pr,p4,p5,p6,p7,pm,pmN,dA,dC,cLo,cHi; uniform vec2 dB,dOn; uniform float dap,str,tin,fade,rk,rkN,wv,tm,rr; uniform sampler2D dec; float kd, vivid=0.0, rkK=1.0, rq, tn, dq; vec3 pq;
        float h2(vec2 p){p=fract(p*vec2(.3183,.3678)+.1);p+=dot(p,p+19.19);return fract(p.x*p.y*95.43);}
        // боите от Ranked: всяка се движи по свой начин. q: място по купето, tm: секунди
        float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
        float fbm(vec2 p){ return vn(p)*.55+vn(p*2.1+3.7)*.29+vn(p*4.3+9.1)*.16; }
        vec3 rkE=vec3(0.0);
        // общото между златото, диаманта и легендата: четирилъчни искри, лъч, който минава по колата, и светлини, които летят назад (x цветни, y светли)
        float glint(vec2 q){
          float tw=0.0;
          for(int k=0;k<2;k++){
            vec2 g=q*(k==0?9.0:15.0)+float(k)*4.3, c=floor(g); float h=h2(c+float(k)*17.0); vec2 o=fract(g)-.5-(vec2(h2(c+2.1),h2(c+5.9))-.5)*.5;
            float on=pow(max(0.0,sin(tm*(1.1+h*2.0)+h*90.0)),10.0)*step(.62,h), r=length(o), m=min(abs(o.x),abs(o.y));
            tw+=on*((1.0-smoothstep(.0,.032,m))*(1.0-smoothstep(.03,.34,r))+(1.0-smoothstep(.0,.11,r)));
          }
          return tw;
        }
        float beam(){ float z=fract(vOP.z*.17-vOP.y*.12-tm*.20)-.5; return exp(-z*z*300.0); }
        vec2 trails(float cut){
          float y=vOP.y*1.2+abs(vOP.x)*.9; vec2 e=vec2(0.0);
          for(int k=0;k<3;k++){
            float m=float(k), f=y*(16.0+m*13.0)+m*3.7, i=floor(f), h=h2(vec2(i,m*7.0)), z=fract(vOP.z*(.22+.12*m)+tm*(1.3+h*2.6)*.22+h*9.0), t=smoothstep(.62,.985,z);
            t*=t*(1.0-smoothstep(.985,1.0,z))*(1.0-smoothstep(.04,.30,abs(fract(f)-.5)))*step(cut,h2(vec2(i,m+3.0)));
            if(h<.6) e.x+=t; else e.y+=t;
          }
          return e;
        }
        vec3 rkPaint(float nv){
          vec2 q=vec2(vOP.z,vOP.y*1.25+abs(vOP.x)*.9);
          if(rq>8.5){ // mastery, Bubblegum: лъскава дъвка, в която се издигат мехурчета
            vec3 c=mix(vec3(.62,.030,.16),vec3(1.0,.16,.38),smoothstep(.2,.8,fbm(q*vec2(1.1,1.6)+vec2(tm*.08,-tm*.10))+nv*.25));
            float ring=0.0, hi=0.0, in0=0.0;
            for(int k=0;k<3;k++){
              float m=float(k), sc=3.1+m*2.4; vec2 g=q*sc+vec2(m*3.7,-tm*(.38+.16*m)); vec2 i=floor(g), f=fract(g)-.5; float h=h2(i+m*13.0);
              if(h>.42){ vec2 o=(vec2(h2(i+3.1),h2(i+7.7))-.5)*.36+vec2(sin(tm*1.2+h*20.0)*.06,0.0); float R=.14+.17*h2(i+11.0), d=length(f-o);
                in0=max(in0,1.0-smoothstep(R-.03,R,d)); ring=max(ring,1.0-smoothstep(.0,.045,abs(d-R))); hi=max(hi,1.0-smoothstep(.02,.07,length(f-o-vec2(-.35,.40)*R))); }
            }
            rkE=vec3(1.0,.62,.80)*ring*.34+vec3(1.0)*hi*.85+vec3(1.0,.85,.92)*beam()*.28;
            return mix(c,vec3(1.0,.36,.56),in0*.45);
          }
          if(rq>7.5){ // mastery, Frostbite: дълбок лед с пукнатини, а скрежът расте и се дърпа
            vec2 p=q*vec2(2.1,2.6)+vec2(fbm(q*2.0),fbm(q*2.0+4.0))*.35, i=floor(p), f=fract(p), id=vec2(0.0); float d1=9.0, d2=9.0;
            for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)), r=g+vec2(h2(i+g),h2(i+g+17.3))*.8+.1-f; float d=dot(r,r); if(d<d1){ d2=d1; d1=d; id=i+g; } else if(d<d2) d2=d; }
            float e=sqrt(d2)-sqrt(d1), ln=1.0-smoothstep(.0,.035,e), gl=1.0-smoothstep(.0,.22,e), fr=fbm(q*7.0+id*3.0), gr=.5+.5*sin(tm*.55+q.x*1.1), fs=smoothstep(.60-gr*.16,.80-gr*.10,fr*.75+gl*.35);
            float run=pow(.5+.5*sin(q.x*3.0-tm*2.0+h2(id)*6.3),10.0);
            rkE=vec3(.45,.88,1.0)*(ln*(.35+run*.95)+glint(q)*1.4)+vec3(.30,.60,.75)*fs*.10;
            return mix(mix(vec3(.006,.060,.16),vec3(.05,.34,.58),h2(id+2.0)*.6+.4*fr),vec3(.72,.90,.98),fs*.85);
          }
          if(rq>6.5){ // mastery, Dragon: люспи една върху друга, а между тях диша жар
            vec2 p=vec2(q.x*7.2,q.y*7.6); float dd=9.0, hh=0.0; vec2 cc=vec2(0.0);
            for(int k=1;k>=-1;k--){ float i=floor(p.x)+float(k); float off=.5*mod(i,2.0), j=floor(p.y-off+.5); vec2 c=vec2(i,j+off); float d=length((p-c)*vec2(.80,1.0)); if(d<.72){ dd=d/.72; hh=h2(c); cc=c; break; } }
            float rim=smoothstep(.78,.98,dd), lit=smoothstep(.0,.9,dot(p-cc,vec2(.62,.0))+.35), pu=pow(.5+.5*sin(cc.x*.42+tm*2.1+hh*1.2),5.0), br=.5+.5*sin(cc.x*.21+tm*.9);
            rkE=vec3(1.0,.34,.03)*rim*(.20+pu*1.35)+vec3(.9,.72,.25)*pow(max(0.0,sin(hh*40.0+tm*1.3)),24.0)*(1.0-rim)*.30;
            return mix(mix(vec3(.002,.045,.022),vec3(.015,.36,.15),lit*(.45+.55*hh)+br*.12),vec3(.10,.018,.0),rim*.8);
          }
          if(rq>5.5){ // от поредицата: черна кола, по която от носа назад се стелят истински пламъци
            float s=(2.35-vOP.z)*.30, u=vOP.y*2.6+abs(vOP.x)*1.5;
            vec2 w=vec2(vOP.z*1.15+tm*1.55,u*1.7); float n=fbm(w+vec2(fbm(w*1.7+vec2(tm*.6,3.1))*1.5,0.0)), tg=vn(vec2(vOP.z*.75+tm*1.1,u*3.1+n*1.2));
            float f=.90-s*1.12+(n-.5)*1.35+(tg-.5)*1.05, a=smoothstep(.34,.44,f);
            vec3 c=mix(vec3(.55,.018,.0),vec3(1.0,.20,.004),smoothstep(.34,.60,f)); c=mix(c,vec3(1.0,.62,.05),smoothstep(.62,.95,f)); c=mix(c,vec3(1.0,.93,.55),smoothstep(1.05,1.45,f));
            float edge=exp(-pow((f-.38)*14.0,2.0));
            rkE=c*a*(.42+.30*smoothstep(.55,1.1,f))+vec3(1.0,.36,.03)*edge*.45;
            return mix(vec3(.010,.009,.011),c*.55,a);
          }
          if(rq<1.5){ // разтопен бронз: тъмен кован метал, а в тънките пукнатини тече жар
            vec2 w=vec2(fbm(q*1.4+vec2(tm*.07,0.0)),fbm(q*1.4+vec2(5.2,tm*.08)));
            float n=fbm(q*2.3+w*1.8), k=1.0-smoothstep(.0,.030,abs(n-.47)), g=1.0-smoothstep(.0,.13,abs(n-.47));
            float p=.55+.45*sin(tm*1.5+q.x*2.6);
            rkE=vec3(1.0,.52,.12)*k*1.1*p+vec3(.75,.13,.01)*g*g*.30*p;
            return mix(vec3(.10,.040,.020),vec3(.44,.205,.095),smoothstep(.25,.75,fbm(q*5.0+w)))*(1.0-g*.45);
          }
          if(rq<2.5){ // течен хром: по колата се плъзгат меки светли вълни, а между тях има тъмно отражение
            vec2 w=vec2(fbm(q*.9+vec2(tm*.13,1.7)),fbm(q*.9+vec2(8.1,-tm*.11)));
            float s=.5+.5*sin((q.x*.55+q.y*1.5+w.x*3.4+w.y*2.2)*5.2-tm*1.3+nv*2.0), l=pow(s,14.0);
            rkE=vec3(.80,.90,1.0)*l*.75;
            return mix(vec3(.20,.24,.30),vec3(.80,.86,.93),smoothstep(.0,.75,s));
          }
          float b=smoothstep(.22,.74,fbm(q*vec2(1.4,3.2)+vec2(tm*.10,0.0)));
          if(rq<3.5){ // злато с искри и лъч
            rkE=vec3(1.0,.86,.48)*(glint(q)*1.9+beam()*.55);
            return mix(vec3(.30,.115,.006),vec3(1.0,.62,.07),b);
          }
          if(rq<4.5){ // диамант: синият блясък на златото и светлини, които летят назад
            vec2 e=trails(.55); vec3 c=vec3(.40,.78,1.0)*e.x+vec3(1.0)*e.y;
            rkE=c*1.15+vec3(.80,.93,1.0)*(glint(q)*1.7+beam()*.45);
            return mix(vec3(.004,.050,.26),vec3(.06,.46,1.0),b)+c*.2;
          }
          // легенда: тъмен рубин с фасети, които проблясват, а по тях летят златни светлини
          vec2 p=q*vec2(2.7,2.6), i=floor(p), f=fract(p), id=vec2(0.0), dr=vec2(0.0); float d1=9.0, d2=9.0;
          for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)), r=g+vec2(h2(i+g),h2(i+g+17.3))*.8+.1-f; float d=dot(r,r); if(d<d1){ d2=d1; d1=d; id=i+g; dr=r; } else if(d<d2) d2=d; }
          float h=h2(id+3.1), fc=h2(id+floor(atan(dr.y,dr.x)*1.27+h*6.0)), sh=.5+.5*sin(fc*6.2832+tm+nv*5.0+q.x), ln=1.0-smoothstep(.0,.045,sqrt(d2)-sqrt(d1));
          vec2 e=trails(.64); vec3 c=vec3(1.0,.52,.10)*e.x+vec3(1.0,.84,.52)*e.y;
          rkE=c*1.1+vec3(1.0,.015,.025)*(pow(sh,12.0)*.34+ln*.13);
          return mix(vec3(.022,.0,.002),vec3(.34,.0,.006),clamp(b*.6+sh*.5-.08,0.0,1.0))+c*.08;
        }
        // джантите: шарката е в полярни координати, затова се върти с колелото
        vec3 rkRim(){
          float r=length(vOP.yz)*3.0, a=atan(vOP.z,vOP.y)/6.2832; vec2 q=vec2(a*6.0,r*2.4);
          if(rr>5.5){ // от поредицата: син огън, който излиза от главината към върховете
            float n=fbm(vec2(a*25.13,r*1.6-tm*1.25)), m=fbm(vec2(a*50.2+3.0,r*2.6-tm*1.9)), f=.92-r*1.02+(n-.5)*1.5+(m-.5)*.7, k=smoothstep(.30,.50,f);
            vec3 c=mix(vec3(.0,.06,.62),vec3(.03,.42,1.0),smoothstep(.36,.72,f)); c=mix(c,vec3(.62,.93,1.0),smoothstep(.80,1.20,f));
            rkE=c*k*1.25; return mix(vec3(.020,.024,.034),c*.6,k);
          }
          if(rr<1.5){ float h=1.0-smoothstep(.10,.62,r), n=fbm(vec2(vOP.y,vOP.z)*22.0+tm*.12); rkE=vec3(1.0,.30,.03)*h*(.75+.65*sin(tm*1.7+n*7.0))*(.35+n)*1.5; return mix(vec3(.12,.042,.016),vec3(.50,.20,.075),n); } // жар в главината
          if(rr<2.5){ float z=fract(r*.8-tm*.62+.13*sin(a*25.13+1.0)+.07*sin(a*43.98)), w=pow(z,3.0)*(1.0-smoothstep(.90,1.0,z)); rkE=vec3(.70,.86,1.0)*w*.6; return mix(vec3(.055,.066,.085),vec3(.74,.80,.88),clamp(w*1.7+.10,0.0,1.0)); } // пулс от тъмно към светло сребро
          if(rr<3.5){ rkE=vec3(1.0,.86,.48)*(glint(q*.8)*1.7+pow(.5+.5*sin(r*5.0-tm*2.2),8.0)*.25); return mix(vec3(.42,.17,.010),vec3(1.0,.62,.07),fbm(q+vec2(0.0,tm*.15))); } // злато с искри
          if(rr<4.5){ float k=floor(a*24.0), z=fract(r*.9-tm*.9+h2(vec2(k,3.0))); rkE=vec3(.42,.82,1.0)*pow(z,6.0)*(1.0-smoothstep(.90,1.0,z))*1.5; return mix(vec3(.010,.10,.42),vec3(.10,.55,1.0),clamp(r*1.1,0.0,1.0)); } // светлини от средата навън
          float z=fract(r*.75-tm*.62+.11*sin(a*31.42)), w=pow(z,3.0)*(1.0-smoothstep(.90,1.0,z)), g=smoothstep(.60,.68,r); // рубинът пулсира към златото, а върховете са златни
          rkE=mix(vec3(.50,.0,.008),vec3(1.0,.50,.06),g)*w*(.8-.1*g); return mix(mix(vec3(.085,.0,.005),vec3(.62,.0,.010),clamp(w*1.7+.12,0.0,1.0)),mix(vec3(.50,.20,.015),vec3(1.0,.56,.07),clamp(w*1.4+.25,0.0,1.0)),g);
        }
        float ed(float x){ float f=fwidth(x)+1e-5; return smoothstep(-f,f,x); }
        float box(float x,float a,float b){ return ed(x-a)*ed(b-x); }
        vec4 dcl(vec2 u,float off){ if(abs(u.x)>1.0||abs(u.y)>1.0) return vec4(0.0); return texture2D(dec,vec2(off+.25+u.x*.25,.5+u.y*.5)); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        if(fade<.99&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>fade) discard;
        kd=floor(vC.a+.5); rq=rk; tn=tin; dq=dap; pq=pm; float wd=9.0;
        if(rkN>.5){ wd=vOP.z-wv+(fbm(vec2(vOP.z*2.0-tm*2.0,vOP.y*4.0+abs(vOP.x)*3.0))-.5)*.9; if(wd>0.0){ rq=rkN; tn=1.0; dq=0.0; pq=pmN; } }
        if(kd<.5) diffuseColor.rgb=pow(vC.rgb,vec3(2.2));
        else if(kd<2.5||kd>6.5){
          float nv=saturate(dot(normalize(vNormal),normalize(vViewPosition)));
          vec3 pn=rq>.5&&(kd<1.5||kd>6.5)?rkPaint(nv):mix(p1,pe,pow(1.0-nv,2.2)*.6), base=kd<1.5?pn:kd<2.5?p2:mix(pow(vC.rgb,vec3(2.2)),pn,kd<7.5?tn:0.0);
          rkE+=vec3(1.0,.93,.82)*exp(-abs(wd)*6.0)*2.4;
          if(dq>0.0&&kd<1.5){ vec2 q=vec2(vOP.z,vOP.y*1.25+abs(vOP.x)*.9)*5.2; vec2 i=floor(q); float d=1.0; for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){ vec2 g=i+vec2(float(a),float(b)); float r=.20+.26*h2(g+7.0); d=min(d,length(q-g-vec2(h2(g),h2(g+3.7)))/r); } float k=(1.0-smoothstep(.72,1.05,d))*smoothstep(1.7,-.6,vOP.z)*.75; base=mix(base,vec3(.62,.65,.69),k); }
          float ax=abs(vOP.x), nx=max(0.0,vON.x*sign(vOP.x)), sm=0.0;
          if(str>.5){
            if(str<1.5) sm=box(ax,.09,.27);
            else if(str<2.5) sm=max(box(ax,-1.0,.24),box(ax,.29,.325));
            else if(str<3.5) sm=box(vOP.y-vOP.z*.055,.40,.53)*smoothstep(.25,.4,nx);
            else if(str<4.5) sm=ed(.55+vOP.z*.09-vOP.y);
            else sm=ed(.5-fract((vOP.z+vOP.y*.75)*2.3))*box(vOP.z,-1.75,-.55)*smoothstep(.3,.45,nx);
            base=mix(base,p7,sm); rkK*=1.0-sm;
          }
          if(dOn.x+dOn.y>.5){
            float sg=vOP.x>0.0?-1.0:1.0; vec4 t=vec4(0.0);
            if(nx>.45){
              if(dOn.x>.5) t=dcl(vec2((vOP.z-dA.x)*sg,vOP.y-dA.y)/dA.z,0.0);
              if(dOn.y>.5){ vec4 q=dcl(vec2((vOP.z-dC.x)*sg,vOP.y-dC.y)/dC.z,.5); t=mix(t,q,q.a); }
            } else if(vON.y>.55&&dOn.x>.5) t=dcl(vec2(-vOP.x,vOP.z-dB.x)/dB.y,0.0);
            base=mix(base,t.rgb,t.a); rkK*=1.0-t.a;
          }
          { float hi=max(base.r,max(base.g,base.b)), lo=min(base.r,min(base.g,base.b)); vivid=smoothstep(.12,.75,(hi-lo)/max(hi,.02)); } // колко цветна е боята: бялото, сивото и черното остават каквито са
          float lu=dot(base,vec3(.2126,.7152,.0722)); diffuseColor.rgb=max(vec3(0.0),mix(vec3(lu),base,1.0+.12*vivid));
        }
        else if(kd<3.5) diffuseColor.rgb=rr>.5?rkRim():pr; else if(kd<4.5) diffuseColor.rgb=p4; else if(kd<5.5) diffuseColor.rgb=p5; else diffuseColor.rgb=p6;
        #ifdef DOUBLE_SIDED
          if(kd<.5&&all(greaterThan(vOP,cLo))&&all(lessThan(vOP,cHi))) discard;
          bool inn=!gl_FrontFacing; if(inn) diffuseColor.rgb=vec3(.022,.023,.028); // тапицерията, вижда се само отвътре
        #else
          const bool inn=false;
        #endif`,
      )
      .replace('#include <roughnessmap_fragment>', 'bool isP=(kd>.5&&kd<1.5)||(kd>6.5&&kd<7.5&&tn>.5); float roughnessFactor=inn?.95:isP?pq.y:vM.y;')
      .replace('#include <metalnessmap_fragment>', 'bool isR=kd>2.5&&kd<3.5; float metalnessFactor=inn?0.0:isP?pq.x:isR?vM.x*.4:vM.x;')
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\nif(kd>5.5&&kd<6.5) totalEmissiveRadiance+=p6*.42;\nif(isR) totalEmissiveRadiance+=rr>.5?diffuseColor.rgb*.10+rkE:pr*.09;\nif(!inn&&(kd<1.5||(kd>6.5&&kd<7.5))) totalEmissiveRadiance+=rkE*rkK;\n',
      )
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=inn?0.0:isP?vM.z*pq.z:vM.z;\n#endif')
      // тонирането избледнява светлите цветове, затова наситеността им се връща накрая
      .replace(
        '#include <tonemapping_fragment>',
        '#include <tonemapping_fragment>\n{ float lv=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722)); gl_FragColor.rgb=clamp(mix(vec3(lv),gl_FragColor.rgb,1.0+.34*vivid)*(1.0+.05*vivid),0.0,1.0); }',
      )
      .replace(
        '#include <aomap_fragment>',
        'float aoV=vM.w*vM.w; reflectedLight.indirectDiffuse*=aoV;\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect*=smoothstep(0.0,.55,aoV+.02);\n#endif\n{ float dv=saturate(dot(geometryNormal,geometryViewDir)); reflectedLight.indirectSpecular*=computeSpecularOcclusion(dv,aoV,material.roughness); }',
      );
  };
  m.customProgramCacheKey = () => 'uber17';
  return m;
}

// Слага избрания вид върху вече направена кола
export function applyTune(mat, car, t) {
  const U = mat.userData.U,
    set = (u, h) => u.value.set(h);
  if (t?.paint) {
    const rk = [...RKFIN, STFIN, ...MSFIN].find(q => q.id === t.fin && t.paint),
      f = rk || FINS.find(q => q.id === (t.fin || 'gloss')),
      c = new THREE.Color(t.paint),
      hsl = {};
    set(U.p1, t.paint);
    c.getHSL(hsl);
    U.rk.value = rk ? rk.rank + 1 : 0;
    if (rk) set(U.pe, rk.e);
    else if (f.id === 'pearl') U.pe.value.setHSL((hsl.h + 0.22) % 1, Math.min(1, hsl.s + 0.35), Math.min(0.8, hsl.l + 0.3));
    else if (f.id === 'metal') U.pe.value.copy(c).lerp(new THREE.Color('#ffffff'), 0.45);
    else U.pe.value.copy(c).lerp(new THREE.Color('#ffffff'), 0.12);
    U.pm.value.set(f.m, f.r, f.cc);
    U.tin.value = 1; // купената боя покрива и ламарината
    U.dap.value = 0;
  } else {
    U.rk.value = 0;
    set(U.p1, car.c);
    set(U.pe, car.e);
    U.pm.value.set(car.m, car.r, 1);
    U.dap.value = car.dapple || 0;
    U.tin.value = 0;
  }
  set(U.p2, (car.sec && t?.secC) || car.c2);
  set(U.pr, t?.rimC || car.rim);
  U.rr.value = ([...RKRIM, STRIM].find(q => q.id === t?.rimF)?.rank ?? -1) + 1;
  set(U.p6, t?.cal || '#c2281d');
  set(U.p7, t?.strC || '#fbf5f1');
  U.str.value = t?.str || 0;
  const num = t?.num ?? -1,
    stk = t?.stk || 0,
    key = [num, t?.plate ?? 1, stk, t?.numC, t?.stkC].join('/');
  if (key !== mat.userData.key) {
    mat.userData.key = key;
    U.dec.value?.dispose();
    U.dec.value =
      num >= 0 || stk
        ? decalTexture({
            num,
            plate: t.plate ?? 1,
            stk,
            numC: t.numC,
            stkC: t.stkC,
          })
        : null;
    U.dOn.value.set(num >= 0 ? 1 : 0, stk ? 1 : 0);
  }
}

// Джанти за ранг k върху колелото base: гумата, дискът и наплатът остават, спиците са нови. Навън е към минус x
function rankRim(base, k) {
  const P0 = base.attributes.position.array,
    A0 = base.attributes.cr.array,
    M0 = base.attributes.mr.array,
    N0 = base.attributes.normal.array,
    I0 = base.index.array,
    R = i => Math.hypot(P0[i * 3 + 1], P0[i * 3 + 2]),
    keep = [];
  for (let i = 0; i < I0.length; i += 3) {
    const t = [I0[i], I0[i + 1], I0[i + 2]];
    if (t.every(v => A0[v * 4 + 3] === 3) ? t.every(v => R(v) > 0.234) : t.every(v => A0[v * 4 + 3] !== 3 && !(A0[v * 4] === 200 && R(v) < 0.07)))
      keep.push(...t);
  }
  const tau = Math.PI * 2,
    pos = [],
    kind = [],
    at = (r, a) => new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r),
    // f: от контура {r, ъгъл}; face(r): докъде навън стига лицето на това разстояние от средата; d: дебелина
    slab = (pts, face, d, holes = [], bev = 0.0045) => {
      const s = new THREE.Shape(pts.map(p => at(...p)));
      for (const h of holes) s.holes.push(new THREE.Path(h.map(p => at(...p))));
      const g = new THREE.ExtrudeGeometry(s, {
          depth: d,
          bevelEnabled: true,
          bevelSize: bev * 0.8,
          bevelThickness: bev,
          bevelSegments: 1,
          curveSegments: 8,
        }),
        q = g.attributes.position;
      for (let i = 0; i < q.count; i++) {
        const u = q.getX(i),
          v = q.getY(i);
        pos.push(-face(Math.hypot(u, v)) - q.getZ(i) + d, u, -v);
        kind.push(q.getZ(i) > d * 0.6 ? 255 : 140);
      }
      g.dispose();
    },
    ring = (n, f) => {
      for (let i = 0; i < n; i++) f((i / n) * tau, i);
    },
    dish = (h, r) => q => h + (r - h) * Math.pow(Math.min(1, q / 0.235), 1.5), // h: средата, r: при наплата
    side = (r0, r1, a0, a1, w0, w1, n = 5, bow = 0) => {
      // лопатка от r0, ъгъл a0 до r1, ъгъл a1 с половин ширини w0 и w1 (в метри)
      const L = [],
        Q = [];
      for (let i = 0; i <= n; i++) {
        const f = i / n,
          r = r0 + (r1 - r0) * f,
          a = a0 + (a1 - a0) * Math.pow(f, 1.4),
          w = (w0 + (w1 - w0) * f + bow * Math.sin(Math.PI * f)) / r;
        L.push([r, a - w]);
        Q.unshift([r, a + w]);
      }
      return [...L, ...Q];
    },
    disc = (n, r, x, d, r2 = r) =>
      slab(
        Array.from({ length: n }, (_, i) => [i % 2 ? r2 : r, (i / n) * tau]),
        () => x,
        d,
      );
  // винт или топче на разстояние r от средата
  const bolt = (r, a, q, x, n = 6, d = 0.012) =>
    slab(
      Array.from({ length: n }, (_, i) => {
        const u = r * Math.cos(a) + q * Math.cos((i / n) * tau),
          v = r * Math.sin(a) + q * Math.sin((i / n) * tau);
        return [Math.hypot(u, v), Math.atan2(v, u)];
      }),
      () => x,
      d,
      [],
      0.002,
    );
  // права летва между две точки {r, ъгъл} с половин ширина w
  const bar = ([r0, a0], [r1, a1], w, n = 4) => {
    const p = at(r0, a0),
      q = at(r1, a1),
      o = new THREE.Vector2(p.y - q.y, q.x - p.x).setLength(w),
      L = [],
      Q = [];
    for (let i = 0; i <= n; i++) {
      const c = p.clone().lerp(q, i / n);
      for (const [T, e] of [
        [L, -1],
        [Q, 1],
      ]) {
        const v = c.clone().addScaledVector(o, e),
          z = [v.length(), Math.atan2(v.y, v.x)];
        e < 0 ? T.push(z) : T.unshift(z);
      }
    }
    return [...L, ...Q];
  };
  if (k === 0) {
    // Bronze: шест ковани спици с прорез и винтове
    const f = dish(0.062, 0.098);
    ring(6, a => {
      slab(side(0.036, 0.232, a, a, 0.024, 0.031, 4), f, 0.03, [side(0.105, 0.198, a, a, 0.0065, 0.0125, 3)]);
      bolt(0.058, a, 0.007, 0.077);
    });
    disc(12, 0.04, 0.076, 0.03);
  } else if (k === 1) {
    // Silver: мрежа от прави кръстосани летви в два слоя и винтове по наплата
    ring(16, a => {
      slab(bar([0.066, a], [0.2345, a + 0.98], 0.0052, 5), dish(0.07, 0.104), 0.02, [], 0.003);
      slab(bar([0.066, a], [0.2345, a - 0.98], 0.0052, 5), dish(0.064, 0.098), 0.02, [], 0.003);
      bolt(0.23, a + tau / 32, 0.005, 0.112);
    });
    disc(32, 0.074, 0.08, 0.03);
    disc(6, 0.04, 0.092, 0.022);
    disc(24, 0.022, 0.1, 0.02);
  } else if (k === 2) {
    // Gold: петолъчка, а между лъчите ѝ тънки двойни спици
    const f = dish(0.066, 0.104);
    slab(
      Array.from({ length: 10 }, (_, i) => [i % 2 ? 0.088 : 0.236, (i / 10) * tau]),
      f,
      0.026,
      [Array.from({ length: 10 }, (_, i) => [i % 2 ? 0.05 : 0.128, (i / 10) * tau])],
    );
    ring(5, a => {
      slab(side(0.036, 0.15, a, a, 0.006, 0.003, 2), dish(0.074, 0.09), 0.02, [], 0.002);
      for (const e of [-1, 1])
        slab(side(0.092, 0.233, a + tau / 10 + e * 0.03, a + tau / 10 + e * 0.2, 0.0055, 0.0075, 4), dish(0.056, 0.092), 0.018, [], 0.003);
    });
    disc(10, 0.05, 0.084, 0.03, 0.03);
  } else if (k === 3) {
    // Diamond: девет шлифовани камъка с ръб отгоре и тънък пръстен
    ring(9, a => {
      const o = [at(0.05, a), at(0.142, a - 0.19), at(0.236, a - 0.03), at(0.236, a + 0.03), at(0.142, a + 0.19)],
        top = at(0.142, a),
        put = (p, x, s) => {
          pos.push(x, p.x, -p.y);
          kind.push(s);
        };
      o.forEach((p, i) => {
        const q = o[(i + 1) % o.length],
          X = v => -(0.05 + 0.04 * (v.length() / 0.236));
        put(p, X(p), 255);
        put(q, X(q), 255);
        put(top, -0.108, 255);
        put(p, X(p) + 0.032, 130);
        put(q, X(q) + 0.032, 130);
        put(q, X(q), 200);
        put(p, X(p) + 0.032, 130);
        put(q, X(q), 200);
        put(p, X(p), 200);
      });
      slab(side(0.036, 0.234, a + tau / 18, a + tau / 18, 0.004, 0.005, 3), dish(0.05, 0.088), 0.016, [], 0.002);
    });
    disc(9, 0.056, 0.078, 0.03);
    disc(9, 0.034, 0.092, 0.02);
  } else {
    // Legend: корона. Обръч, от който излизат пет големи и пет малки върха със златни топчета
    slab(
      Array.from({ length: 40 }, (_, i) => [0.122, (i / 40) * tau]),
      () => 0.094,
      0.026,
      [Array.from({ length: 40 }, (_, i) => [0.096, (i / 40) * tau])],
    );
    ring(5, a => {
      const h = tau / 10;
      slab(
        [
          [0.112, a - h * 0.86],
          [0.158, a - h * 0.34],
          [0.224, a - 0.028],
          [0.237, a - 0.03],
          [0.237, a + 0.03],
          [0.224, a + 0.028],
          [0.158, a + h * 0.34],
          [0.112, a + h * 0.86],
        ],
        dish(0.088, 0.106),
        0.024,
        [
          [
            [0.132, a - h * 0.34],
            [0.188, a],
            [0.132, a + h * 0.34],
          ],
        ],
        0.004,
      );
      bolt(0.216, a, 0.0145, 0.12, 12, 0.03);
      slab(side(0.112, 0.236, a + h, a + h, 0.013, 0.0045, 3), dish(0.074, 0.096), 0.018, [], 0.003);
      bolt(0.217, a + h, 0.0105, 0.108, 10, 0.026);
      slab(side(0.036, 0.108, a, a, 0.013, 0.017, 2), dish(0.074, 0.094), 0.02, [], 0.003);
    });
    disc(10, 0.046, 0.092, 0.03, 0.034);
    disc(5, 0.026, 0.104, 0.02);
  }
  const n0 = P0.length / 3,
    n1 = pos.length / 3,
    P = new Float32Array((n0 + n1) * 3),
    Nn = new Int8Array((n0 + n1) * 4),
    A = new Uint8Array((n0 + n1) * 4),
    B = new Uint8Array((n0 + n1) * 4),
    I = new Uint32Array(keep.length + n1),
    r0 = A0.findIndex((v, i) => i % 4 === 3 && v === 3) - 3; // металът е като на другите джанти
  P.set(P0);
  P.set(pos, n0 * 3);
  Nn.set(N0);
  A.set(A0);
  B.set(M0);
  I.set(keep);
  const u = new THREE.Vector3(),
    v = new THREE.Vector3(),
    w = new THREE.Vector3();
  for (let i = 0; i < n1; i += 3) {
    const o = i * 3;
    u.fromArray(pos, o);
    v.fromArray(pos, o + 3).sub(u);
    w.fromArray(pos, o + 6).sub(u);
    v.cross(w).normalize();
    for (let j = 0; j < 3; j++) {
      const q = (n0 + i + j) * 4;
      Nn.set([v.x * 127, v.y * 127, v.z * 127], q);
      A.set(A0.subarray(r0, r0 + 4), q);
      B.set([M0[r0], M0[r0 + 1], M0[r0 + 2], kind[i + j]], q);
      I[keep.length + i + j] = n0 + i + j;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Nn, 4, true));
  g.setAttribute('cr', new THREE.BufferAttribute(A, 4));
  g.setAttribute('mr', new THREE.BufferAttribute(B, 4, true));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  g.computeBoundingSphere();
  return g;
}

// Спирачките да се виждат между спиците: дискът е по-голям и по-светъл, апаратът е по-дълъг и по-висок и не потъва в сянката на джантата
function brakes(g, name) {
  if (!/^(wheel|hub)/.test(name)) return g;
  const P = g.attributes.position.array,
    N = g.attributes.normal.array,
    A = g.attributes.cr.array,
    B = g.attributes.mr.array,
    n = P.length / 3;
  let sy = 0,
    sz = 0,
    R = 0;
  for (let i = 0; i < n; i++)
    if (A[i * 4 + 3] === 6) {
      const y = P[i * 3 + 1],
        z = P[i * 3 + 2],
        r = Math.hypot(y, z);
      sy += y / r;
      sz += z / r;
      R = Math.max(R, r);
    }
  const D = R / 1.09,
    a0 = Math.atan2(sy, sz);
  for (let i = 0; i < n; i++) {
    const j = i * 3,
      q = i * 4,
      y = P[j + 1],
      z = P[j + 2],
      r = Math.hypot(y, z);
    if (A[q + 3] === 6) {
      const a = Math.atan2(y, z),
        d = Math.atan2(Math.sin(a - a0), Math.cos(a - a0)),
        t = d * 0.7,
        r1 = D * (0.55 + ((r / D - 0.6) / 0.49) * 0.63),
        C = Math.cos(t),
        S = Math.sin(t),
        ny = N[q + 1],
        nz = N[q + 2];
      P[j] *= 1.12;
      P[j + 1] = Math.sin(a + t) * r1;
      P[j + 2] = Math.cos(a + t) * r1;
      N[q + 1] = ny * C + nz * S;
      N[q + 2] = nz * C - ny * S;
      B[q + 3] = 255;
    } else if (!A[q + 3] && A[q] === DISC[0] && A[q + 1] === DISC[1] && A[q + 2] === DISC[2]) {
      P[j + 1] = y * 1.09;
      P[j + 2] = z * 1.09;
      A[q] = 186;
      A[q + 1] = 188;
      A[q + 2] = 192;
      B[q + 3] = Math.max(B[q + 3], 235);
    }
  }
  return g;
}

const shared = { glass: null };
function glassMat() {
  if (shared.glass) return shared.glass;
  const g = (shared.glass = new THREE.MeshStandardMaterial({
    color: '#0a0d10',
    roughness: 0.02,
    metalness: 0,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
    envMapIntensity: 1.2,
  }));
  g.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      '{ float fr=pow(1.0-saturate(abs(dot(normal,normalize(vViewPosition)))),4.0); diffuseColor.a=clamp(mix(opacity,1.0,fr*.9)+dot(outgoingLight,vec3(.18)),0.0,1.0); }\n#include <opaque_fragment>',
    );
  };
  return g;
}

// o: { tune, suit, helmet, driver, lod: лек модел, cabin: може да се гледа и отвътре, light: лек шофьор }
export function makeCar(H, id, o = {}) {
  const car = carOf(id),
    D = H.by[id].dim,
    sfx = o.lod ? '.l' : '',
    glass = glassMat();
  const mat = carMaterial(car, o),
    root = new THREE.Group(),
    body = new THREE.Group();
  root.add(body);
  const red = new THREE.MeshBasicMaterial({
      color: '#7a0b0b',
      toneMapped: false,
    }), // стоповете остават червени и нощем
    white = new THREE.MeshBasicMaterial({ color: '#cfd8e2' });
  // мрежите се правят веднъж на модел и се пазят
  const parts = cid => {
    const c = H.by[cid];
    if (!c.geo && c.base) {
      const B = parts(c.base);
      c.geo = {};
      for (const k in B) if (/^(wheel|hub)/.test(k)) c.geo[k] = k.startsWith('wheel') ? rankRim(B[k], c.rr) : B[k];
    }
    if (!c.geo) {
      const N = decode(c.H, c);
      c.geo = {};
      for (const k in N) if (!(cid.startsWith('driver') && k !== 'body|solid')) c.geo[k] = brakes(geom(c.H, N[k]), k);
    }
    return c.geo;
  };
  const add = (g, m, par) => {
    if (!g) return null;
    const x = new THREE.Mesh(g, m);
    x.userData.keep = true;
    if (m === glass) x.renderOrder = 4;
    par.add(x);
    return x;
  };
  const P = parts(id + sfx);
  const shell = add(P['body|solid'], mat, body),
    trim = [add(P['body|glass'], glass, body), add(P['body|red'], red, body), add(P['body|white'], white, body)].filter(Boolean);
  // в Tin Can седи Grandpa Pencho, в другите коли пилот с каска
  const old = o.driver !== false && id === 'tenekiata' ? driver(!!(o.lod || o.light)) : null,
    drv = old ? old.g : o.driver !== false ? add(parts('driver' + sfx)['body|solid'], mat, body) : null;
  if (old) body.add(old.g);
  else if (drv) drv.position.set(...D.seat);
  const out = { car, dim: D, root, body, mat, old, wheels: [] };

  const setRims = donor => {
    if (out.rims === donor) return;
    out.rims = donor;
    for (const w of out.wheels) root.remove(w.g);
    out.wheels = [];
    const W = parts(donor + sfx),
      Dd = H.by[donor].dim;
    for (const a of ['F', 'R']) {
      const w = D['wheel' + a],
        k = w[1] / Dd['wheel' + a][1];
      for (const s of [1, -1]) {
        const g = new THREE.Group(),
          sp = new THREE.Group();
        g.position.set(-w[0] * s, w[1], w[2]);
        g.scale.set(s * k, k, k);
        g.add(sp);
        add(W['wheel' + a + '|solid'], mat, sp);
        add(W['hub' + a + '|solid'], mat, g);
        root.add(g);
        out.wheels.push({ g, sp, f: a === 'F', r: w[1] });
      }
    }
  };
  if (o.cabin) {
    // същата обвивка, но видима и отвътре, плюс таблото; шофьорът се скрива
    const inn = carMaterial(car, { ...o, cut: cutOf(id) }, mat.userData.U),
      in2 = add(P['body|solid'], inn, body),
      cab = (out.cabin = makeCabin(car, {
        paint: car.c,
        suit: o.suit || '#c2281d',
      }));
    inn.side = THREE.DoubleSide;
    in2.visible = false;
    body.add(cab.root);
    out.inside = on => {
      if (out.isIn === on) return;
      out.isIn = on;
      shell.visible = !on;
      in2.visible = cab.root.visible = on;
      if (drv) drv.visible = !on;
    };
    out.freeCabin = () => {
      inn.dispose();
      cab.dispose();
    };
  }
  out.tune = t => {
    applyTune(mat, car, t);
    out.cabin?.paint(t?.paint || car.c);
    setRims(t?.rim && H.by[t.rim] ? t.rim : rimOf(id));
  };
  out.tune(o.tune);
  out.setSteer = a => {
    for (const w of out.wheels) if (w.f) w.g.rotation.y = a;
  };
  out.spin = d => {
    for (const w of out.wheels) w.sp.rotation.x += d / w.r;
  };
  out.brake = k => red.color.setRGB(0.24 + k * 0.76, 0.006 + k * 0.022, 0.005 + k * 0.01);
  out.lamps = k => white.color.setRGB(0.75 + k * 3, 0.8 + k * 3, 0.88 + k * 3);
  // Нов ранг: боята му (i) залива колата от носа (z 2.6) до опашката (-2.8); i под нула я маха
  out.flood = (i, z) => {
    const U = mat.userData.U,
      f = RKFIN[i];
    U.rkN.value = f ? i + 1 : 0;
    U.wv.value = z;
    if (f) U.pmN.value.set(f.m, f.r, f.cc);
  };
  out.fade = f => {
    mat.userData.U.fade.value = f;
    for (const x of trim) x.visible = f > 0.8;
    if (old) old.g.visible = f > 0.8;
  }; // 1 плътна, 0 невидима
  out.brake(0);
  out.lamps(0);
  out.dispose = () => {
    out.freeCabin?.();
    mat.userData.U.dec.value?.dispose();
    mat.dispose();
    red.dispose();
    white.dispose();
  };
  return out;
}

// Освобождава мрежите на коли, които вече не се виждат
export function dropGeo(H, keep) {
  for (const c of H.cars)
    if (c.geo && !keep.some(k => c.id === k || c.id === k + '.l' || c.id.startsWith('driver'))) {
      for (const g of Object.values(c.geo)) g.dispose();
      c.geo = null;
    }
}
