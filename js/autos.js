// Обикновените коли по магистралата. Формата е от сечения, а дребното (фуги, дръжки, стъкла, светлини, надписи) е рисунка върху тях.
// Мерки в метри: z напред, x наляво, y нагоре.
import * as THREE from 'three';
import { lang } from './lang.js';

const N = 2048,
  FONT = 'SofiaX,"Arial Narrow",sans-serif',
  PI = Math.PI;
const mix = (a, b, t) => a + (b - a) * t,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  ss = (a, b, x) => {
    x = clamp((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };
// Материали в рисунката: [колко взима цвета на колата, грапавост, метал]
const PAINT = [1, 0.3, 0],
  GLASS = [0, 0.05, 0],
  PLAST = [0, 0.74, 0],
  RUB = [0, 0.92, 0],
  CHROME = [0, 0.16, 1],
  LENS = [0, 0.12, 0],
  TIN = [0, 0.42, 0.7],
  CLOTH = [0, 0.9, 0],
  FLAT = [0, 0.55, 0];
// Кодове по върховете: какво прави шейдърът с тях
const STOP = 1,
  LEFT = 2,
  RIGHT = 3,
  FRONT = 4,
  WHEEL = 5,
  VARI = 6;

// Плавна крива през точки [[x, y]...] без излишни вълни
function curve(P) {
  const n = P.length,
    d = [],
    m = [];
  for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  return x => {
    if (x <= P[0][0]) return P[0][1];
    if (x >= P[n - 1][0]) return P[n - 1][1];
    let i = 0;
    while (x > P[i + 1][0]) i++;
    const h = P[i + 1][0] - P[i][0],
      t = (x - P[i][0]) / h,
      t2 = t * t,
      t3 = t2 * t;
    return P[i][1] * (2 * t3 - 3 * t2 + 1) + m[i] * h * (t3 - 2 * t2 + t) + P[i + 1][1] * (3 * t2 - 2 * t3) + m[i + 1] * h * (t3 - t2);
  };
}

// Рисува едновременно цвета и материала. Мерките са в метри, y расте нагоре.
class Pen {
  constructor() {
    const mk = (n, k) => {
      const c = document.createElement('canvas');
      c.width = c.height = n;
      const x = c.getContext('2d');
      x.k = k;
      x.lineJoin = x.lineCap = 'round';
      return x;
    };
    this.a = mk(N, 1);
    this.b = mk(N / 2, 0.5);
    this.sky = new Int32Array(N / 4);
    this.top = 0;
  }
  // Място w на h метра при s точки на метър: където е най-ниско
  slot(w, h, s) {
    const W = Math.ceil((Math.ceil(w * s) + 8) / 4),
      H = Math.ceil(h * s) + 8,
      k = this.sky;
    let by = 1e9,
      bx = 0;
    for (let x = 0; x + W <= k.length; x++) {
      let y = 0;
      for (let i = x; i < x + W && y < by; i++) y = Math.max(y, k[i]);
      if (y < by) {
        by = y;
        bx = x;
      }
    }
    if (by + H > N) throw new Error('няма място за рисунката');
    k.fill(by + H, bx, bx + W);
    this.top = Math.max(this.top, by + H);
    return { x: bx * 4 + 4, y: by + 4, w, h, s };
  }
  on(o, bg = '#ffffff', m = PAINT, half = false) {
    this.half = false;
    const e = 3.6 / o.s;
    for (const x of [this.a, this.b]) {
      if (this.o) x.restore();
      x.save();
      x.setTransform(o.s * x.k, 0, 0, -o.s * x.k, o.x * x.k, (o.y + o.h * o.s) * x.k);
      x.beginPath();
      x.rect(-e, -e, o.w + 2 * e, o.h + 2 * e);
      x.clip();
    }
    this.o = o;
    this.fill(
      [
        [-e, -e],
        [o.w + e, -e],
        [o.w + e, o.h + e],
        [-e, o.h + e],
      ],
      bg,
      m,
    );
    this.half = half;
    return this;
  }
  both(m, f) {
    const run = (x, k) => {
      f(x, k);
      if (this.half) {
        x.save();
        x.scale(-1, 1);
        f(x, k);
        x.restore();
      }
    };
    run(this.a);
    if (m) {
      this.b.fillStyle = this.b.strokeStyle = `rgb(${m.map(v => Math.round(v * 255)).join()})`;
      run(this.b, 1);
    }
  }
  path(x, P, open) {
    x.beginPath();
    P.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
    if (!open) x.closePath();
  }
  fill(P, c, m) {
    this.both(m, (x, k) => {
      if (!k) x.fillStyle = c;
      this.path(x, P);
      x.fill();
    });
  }
  line(P, w, c, m, closed) {
    this.both(m, (x, k) => {
      if (!k) x.strokeStyle = c;
      x.lineWidth = w;
      this.path(x, P, !closed);
      x.stroke();
    });
  }
  rect(x0, y0, w, h, c, m, r = 0) {
    this.both(m, (x, k) => {
      if (!k) x.fillStyle = c;
      x.beginPath();
      r ? x.roundRect(x0, y0, w, h, r) : x.rect(x0, y0, w, h);
      x.fill();
    });
  }
  disc(cx, cy, r, c, m) {
    this.both(m, (x, k) => {
      if (!k) x.fillStyle = c;
      x.beginPath();
      x.arc(cx, cy, r, 0, 7);
      x.fill();
    });
  }
  ring(cx, cy, r, w, c, m, a = 0, b = 7) {
    this.both(m, (x, k) => {
      if (!k) x.strokeStyle = c;
      x.lineWidth = w;
      x.beginPath();
      x.arc(cx, cy, r, a, b);
      x.stroke();
    });
  }
  // Преливане само в цвета: сянка или отблясък
  shade(P, a, b, stops) {
    const x = this.a,
      g = x.createLinearGradient(...a, ...b);
    for (const [t, c] of stops) g.addColorStop(t, c);
    x.fillStyle = g;
    this.path(x, P);
    x.fill();
  }
  text(t, cx, cy, h, c, m, w = 9, style = '900') {
    this.both(m, (x, k) => {
      if (!k) x.fillStyle = c;
      x.save();
      x.translate(cx, cy);
      x.scale(0.01, -0.01);
      let f = h * 100;
      do x.font = `${style} ${f}px ${FONT}`;
      while (x.measureText(t).width > w * 100 && (f *= 0.94) > 2);
      x.textAlign = 'center';
      x.fillText(t, 0, f * 0.35);
      x.restore();
    });
  }
}
const uv = (o, X, Y) => [(o.x + clamp(X, 0, o.w) * o.s) / N, 1 - (o.y + (o.h - clamp(Y, 0, o.h)) * o.s) / N];

// Натрупва триъгълници. Точка: [x, y, z, u, v]
class Soup {
  constructor() {
    this.t = [];
  }
  tri(a, b, c, k = 0, w = [0, 0]) {
    this.t.push([a, b, c, k, w]);
  }
  quad(a, b, c, d, k, w) {
    this.tri(a, b, c, k, w);
    this.tri(a, c, d, k, w);
  }
  // Същото и огледално по x
  tri2(a, b, c, k, w) {
    const f = p => [-p[0], ...p.slice(1)];
    this.tri(a, b, c, k, w);
    this.tri(f(a), f(c), f(b), k === LEFT ? RIGHT : k, w);
  }
  quad2(a, b, c, d, k, w) {
    this.tri2(a, b, c, k, w);
    this.tri2(a, c, d, k, w);
  }
  // Кутия с заоблени отвесни ръбове; o: място в рисунката за всички страни или { side, back, top }
  box(x, y, z, w, h, d, o, k) {
    const [a, b, c] = [w / 2, h / 2, d / 2],
      P = (i, j, l, q, U, V) => [x + i * a, y + j * b, z + l * c, ...uv(q, U * q.w, V * q.h)],
      S = o.side || o,
      B = o.back || o,
      T = o.top || o;
    this.quad(P(-1, -1, -1, B, 1, 0), P(-1, 1, -1, B, 1, 1), P(1, 1, -1, B, 0, 1), P(1, -1, -1, B, 0, 0), k);
    this.quad(P(-1, -1, 1, B, 0, 0), P(1, -1, 1, B, 1, 0), P(1, 1, 1, B, 1, 1), P(-1, 1, 1, B, 0, 1), k);
    this.quad(P(1, -1, -1, S, 0, 0), P(1, 1, -1, S, 0, 1), P(1, 1, 1, S, 1, 1), P(1, -1, 1, S, 1, 0), k);
    this.quad(P(-1, -1, -1, S, 0, 0), P(-1, -1, 1, S, 1, 0), P(-1, 1, 1, S, 1, 1), P(-1, 1, -1, S, 0, 1), k);
    this.quad(P(-1, 1, -1, T, 0, 0), P(-1, 1, 1, T, 0, 1), P(1, 1, 1, T, 1, 1), P(1, 1, -1, T, 1, 0), k);
    this.quad(P(-1, -1, -1, T, 0, 0), P(1, -1, -1, T, 1, 0), P(1, -1, 1, T, 1, 1), P(-1, -1, 1, T, 0, 1), k);
  }
  // Повърхност от решетка точки g[i][j]; flip обръща лицата; pick(i, j) дава друга рисунка чрез f
  grid(g, f, flip, both = true) {
    for (let i = 0; i < g.length - 1; i++)
      for (let j = 0; j < g[0].length - 1; j++) {
        const q = [g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]].map(p => [...p, ...f(p, i, j)]);
        if (flip) q.reverse();
        both ? this.quad2(...q) : this.quad(...q);
      }
  }
  // Нормали: съседните лица се заглаждат до ъгъл 38 градуса, острите ръбове остават
  done() {
    const T = this.t.filter(t => {
        const [a, b, c] = t;
        return Math.hypot(...cross(a, b, c)) > 1e-9;
      }),
      n = T.length,
      F = T.map(([a, b, c]) => cross(a, b, c)),
      at = new Map(),
      key = p => (Math.round(p[0] * 2000) * 73856093) ^ (Math.round(p[1] * 2000) * 19349663) ^ (Math.round(p[2] * 2000) * 83492791);
    T.forEach((t, i) => {
      for (let j = 0; j < 3; j++) {
        const k = key(t[j]);
        (at.get(k) || at.set(k, []).get(k)).push(i);
      }
    });
    const pos = [],
      nor = [],
      tex = [],
      kk = [],
      ww = [],
      ix = [],
      seen = new Map(),
      cut = Math.cos((38 * PI) / 180);
    for (let i = 0; i < n; i++) {
      const [f, l] = [F[i], Math.hypot(...F[i])];
      for (let j = 0; j < 3; j++) {
        const p = T[i][j],
          s = [0, 0, 0];
        for (const q of at.get(key(p))) {
          const g = F[q],
            m = Math.hypot(...g);
          if ((f[0] * g[0] + f[1] * g[1] + f[2] * g[2]) / (l * m) > cut) for (let e = 0; e < 3; e++) s[e] += g[e];
        }
        const m = Math.hypot(...s) || 1,
          nx = s[0] / m,
          ny = s[1] / m,
          nz = s[2] / m,
          id = [
            p[0].toFixed(4),
            p[1].toFixed(4),
            p[2].toFixed(4),
            nx.toFixed(2),
            ny.toFixed(2),
            nz.toFixed(2),
            p[3].toFixed(4),
            p[4].toFixed(4),
            T[i][3],
          ].join();
        let v = seen.get(id);
        if (v === undefined) {
          v = pos.length / 3;
          seen.set(id, v);
          pos.push(p[0], p[1], p[2]);
          nor.push(nx, ny, nz);
          tex.push(p[3], p[4]);
          kk.push(T[i][3]);
          ww.push(...T[i][4]);
        }
        ix.push(v);
      }
    }
    const g = new THREE.BufferGeometry(),
      put = (nm, a, k) => g.setAttribute(nm, new THREE.Float32BufferAttribute(a, k));
    put('position', pos, 3);
    put('normal', nor, 3);
    put('uv', tex, 2);
    put('k', kk, 1);
    put('w', ww, 2);
    g.setIndex(ix);
    g.tris = n;
    return g;
  }
}
const cross = (a, b, c) => {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
};

// ---------------------------------------------------------------- леки коли, джипове и бусове
// top горният ръб на долната част по дължина, roof профилът на покрива от задното до предното стъкло (все [z, y])
// yb праг, r гума, wb оси, rc заобляне на ъглите отзад и отпред, face форма на задницата [y, навътре], doors [задна колона, между вратите, предна колона]
const CARS = {
  hatch: {
    L: 3.95,
    W: 1.74,
    H: 1.47,
    yb: 0.2,
    r: 0.31,
    wb: [1.24, -1.26],
    rc: 0.3,
    tum: 0.26,
    cp: 0.3,
    rail: 0.085,
    top: [
      [-1.975, 0.9],
      [-1.2, 0.95],
      [0.6, 0.93],
      [1.0, 0.925],
      [1.62, 0.82],
      [1.975, 0.64],
    ],
    roof: [
      [-1.9, 0.93],
      [-1.6, 1.36],
      [-1.25, 1.44],
      [-0.35, 1.47],
      [0.28, 1.43],
      [1.06, 0.935],
    ],
    step: [0.545, 0.6],
    face: [
      [0.18, 0.03],
      [0.3, -0.02],
      [0.54, -0.03],
      [0.6, 0.035],
      [0.78, 0.02],
      [0.92, 0.06],
      [1.5, 0.06],
    ],
    doors: [-1.02, -0.12, 0.74],
    wiper: 1,
    lip: 1,
    rim: 0,
  },
  sedan: {
    L: 4.62,
    W: 1.82,
    H: 1.46,
    yb: 0.19,
    r: 0.325,
    wb: [1.42, -1.38],
    rc: 0.34,
    tum: 0.27,
    cp: 0.26,
    rail: 0.085,
    top: [
      [-2.31, 0.93],
      [-2.05, 0.985],
      [-1.5, 0.985],
      [-0.6, 0.95],
      [0.9, 0.94],
      [1.35, 0.9],
      [1.95, 0.8],
      [2.31, 0.62],
    ],
    roof: [
      [-1.7, 0.99],
      [-0.95, 1.37],
      [-0.45, 1.45],
      [0.02, 1.46],
      [0.42, 1.42],
      [1.24, 0.935],
    ],
    step: [0.545, 0.6],
    face: [
      [0.18, 0.04],
      [0.3, -0.02],
      [0.54, -0.03],
      [0.6, 0.04],
      [0.8, 0.02],
      [0.95, 0.05],
      [1.5, 0.05],
    ],
    doors: [-1.12, -0.16, 0.86],
    exhaust: 2,
    chrome: 1,
    fin: 1,
    rim: 1,
  },
  wagon: {
    L: 4.68,
    W: 1.82,
    H: 1.5,
    yb: 0.2,
    r: 0.325,
    wb: [1.42, -1.38],
    rc: 0.32,
    tum: 0.25,
    cp: 0.16,
    rail: 0.085,
    top: [
      [-2.34, 0.93],
      [-1.6, 0.955],
      [0.9, 0.94],
      [1.35, 0.9],
      [1.98, 0.8],
      [2.34, 0.62],
    ],
    roof: [
      [-2.26, 0.95],
      [-1.98, 1.38],
      [-1.6, 1.46],
      [-0.4, 1.5],
      [0.4, 1.44],
      [1.24, 0.935],
    ],
    step: [0.545, 0.6],
    face: [
      [0.18, 0.04],
      [0.3, -0.02],
      [0.54, -0.03],
      [0.6, 0.04],
      [0.8, 0.02],
      [0.94, 0.05],
      [1.5, 0.05],
    ],
    doors: [-1.12, -0.16, 0.86],
    quarter: 1,
    wiper: 1,
    rails: 1,
    lip: 1,
    rim: 0,
  },
  suv: {
    L: 4.52,
    W: 1.88,
    H: 1.69,
    yb: 0.28,
    r: 0.375,
    wb: [1.36, -1.34],
    rc: 0.3,
    tum: 0.22,
    cp: 0.2,
    rail: 0.09,
    top: [
      [-2.26, 1.02],
      [-1.5, 1.075],
      [0.7, 1.05],
      [1.15, 1.03],
      [1.9, 0.97],
      [2.12, 0.9],
      [2.26, 0.74],
    ],
    roof: [
      [-2.2, 1.05],
      [-1.92, 1.55],
      [-1.55, 1.64],
      [-0.3, 1.69],
      [0.34, 1.63],
      [1.08, 1.04],
    ],
    step: [0.665, 0.72],
    face: [
      [0.26, 0.05],
      [0.4, -0.02],
      [0.66, -0.03],
      [0.72, 0.035],
      [0.92, 0.02],
      [1.05, 0.05],
      [1.8, 0.05],
    ],
    doors: [-1.1, -0.14, 0.78],
    quarter: 1,
    wiper: 1,
    rails: 1,
    clad: 1,
    lip: 1,
    rim: 2,
  },
  retro: {
    L: 4.12,
    W: 1.62,
    H: 1.44,
    yb: 0.24,
    r: 0.3,
    wb: [1.22, -1.2],
    rc: 0.12,
    tum: 0.2,
    cp: 0.3,
    rail: 0.08,
    top: [
      [-2.06, 0.92],
      [-1.98, 0.945],
      [-1.2, 0.945],
      [0.8, 0.935],
      [1.9, 0.9],
      [2.0, 0.87],
      [2.06, 0.8],
    ],
    roof: [
      [-1.46, 0.95],
      [-1.06, 1.36],
      [-0.95, 1.4],
      [-0.2, 1.44],
      [0.28, 1.39],
      [0.8, 0.935],
    ],
    step: [0.52, 0.57],
    face: [
      [0.22, 0.05],
      [0.4, 0.04],
      [0.62, 0.03],
      [0.92, 0.03],
      [1.5, 0.04],
    ],
    doors: [-0.86, -0.06, 0.62],
    retro: 1,
    rack: 1,
    rim: 3,
  },
  van: {
    L: 5.35,
    W: 1.96,
    H: 2.28,
    yb: 0.24,
    r: 0.34,
    wb: [1.72, -1.52],
    rc: 0.16,
    tum: 0.1,
    cp: 2.9,
    rail: 0.12,
    top: [
      [-2.675, 1.18],
      [1.6, 1.18],
      [2.02, 1.16],
      [2.45, 0.98],
      [2.675, 0.7],
    ],
    roof: [
      [-2.66, 1.18],
      [-2.62, 2.05],
      [-2.52, 2.24],
      [-1.0, 2.28],
      [0.95, 2.24],
      [1.22, 2.14],
      [2.02, 1.17],
    ],
    step: [0.45, 0.5],
    face: [
      [0.22, -0.04],
      [0.44, -0.05],
      [0.5, 0.02],
      [1.2, 0.02],
      [2.3, 0.02],
    ],
    doors: [0.55, 0.55, 1.62],
    van: 1,
    rim: 3,
  },
};

function wheels(P) {
  // четири вида джанти и гумата около тях, в квадрат 1 на 1
  return [0, 1, 2, 3, 4].map(k => {
    const o = P.slot(1, 1, 132),
      c = 0.5;
    P.on(o, '#0b0b0d', RUB);
    P.disc(c, c, 0.5, '#141417', RUB);
    P.ring(c, c, 0.455, 0.012, '#24252a', RUB);
    P.ring(c, c, 0.4, 0.01, '#0a0a0c', RUB);
    const R = k === 4 ? 0.3 : 0.35;
    P.disc(c, c, R, '#1b1d21', PLAST);
    if (k < 3) {
      const n = [5, 10, 6][k],
        al = ['#c3c8ce', '#a9afb7', '#8b9198'][k];
      P.disc(c, c, R * 0.8, '#6d5f5a', TIN);
      P.disc(c, c, R * 0.42, '#2a2c31', PLAST);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * PI,
          w = [0.085, 0.036, 0.06][k],
          f = (r, s) => [c + Math.cos(a) * r - Math.sin(a) * s, c + Math.sin(a) * r + Math.cos(a) * s];
        P.fill([f(0.03, -w * 0.62), f(R * 0.96, -w * (k ? 1 : 0.72)), f(R * 0.96, w * (k ? 1 : 0.72)), f(0.03, w * 0.62)], al, TIN);
        P.line([f(0.06, -w * 0.55), f(R * 0.92, -w * (k ? 0.9 : 0.66))], 0.008, 'rgba(0,0,0,.45)');
      }
      P.ring(c, c, R - 0.012, 0.026, al, TIN);
      P.disc(c, c, 0.062, al, TIN);
      P.disc(c, c, 0.04, '#2a2c31', PLAST);
    } else {
      // ламаринена с тас или камионска
      P.disc(c, c, R - 0.01, k === 3 ? '#b7bcc2' : '#c9ccd0', TIN);
      P.ring(c, c, R - 0.035, 0.016, '#6f747b', TIN);
      for (let i = 0; i < (k === 3 ? 9 : 10); i++) {
        const a = (i / (k === 3 ? 9 : 10)) * 2 * PI,
          r = k === 3 ? 0.235 : 0.19;
        P.disc(c + Math.cos(a) * r, c + Math.sin(a) * r, k === 3 ? 0.027 : 0.02, k === 3 ? '#26282d' : '#5a5f66', PLAST);
      }
      P.disc(c, c, k === 3 ? 0.11 : 0.13, '#8d939a', TIN);
      P.disc(c, c, 0.06, '#caced3', CHROME);
    }
    P.shade(
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
      [0, 1],
      [0, 0],
      [
        [0, 'rgba(255,255,255,.10)'],
        [0.5, 'rgba(0,0,0,0)'],
        [1, 'rgba(0,0,0,.45)'],
      ],
    );
    return o;
  });
}

// Табели, надписи и дребни цветове, общи за всички
function commons(P) {
  const bg = lang() === 'bg'; // надписите по колите са на български само в българската игра
  const C = {},
    plate = P.slot(0.52, 0.112 * 6, 300);
  P.on(plate, '#f4f4f2', [0, 0.5, 0]);
  (bg ? ['МГ 1902 ВТ', 'ВХ 4107 ДН', 'КР 7700 ЕК', 'ТР 0358 МХ', 'ГЛ 9241 СА', 'ДН 5063 РН'] : ['MG 1902 VT', 'VH 4107 DN', 'KR 7700 EK', 'TR 0358 MH', 'GL 9241 SA', 'DN 5063 RN']).forEach((t, i) => {
    const y = i * 0.112;
    P.rect(0, y, 0.52, 0.112, '#15171b', PLAST);
    P.rect(0.006, y + 0.006, 0.508, 0.1, '#f7f7f4', [0, 0.4, 0], 0.012);
    P.rect(0.006, y + 0.006, 0.046, 0.1, '#1f4fb0', [0, 0.4, 0], 0.01);
    P.text(t, 0.285, y + 0.054, 0.098, '#14161a', null, 0.43, '700');
  });
  C.plate = { ...plate, h: 0.112, y: plate.y + plate.s * 0.112 * 5, dv: (plate.s * 0.112) / N, n: 6 };
  // фирми по бусовете: горе е страната, долу вратата отзад
  const van = P.slot(1.9, 0.52 * 4, 128);
  P.on(van, '#ffffff', PAINT);
  [
    [bg ? 'Баничарница' : 'Bakery', bg ? 'ВИХЪР' : 'WHIRL', '#b5251c'],
    [bg ? 'ВиК' : 'Plumber', bg ? 'ПОТОП' : 'SPLASH', '#1d57b8'],
    [bg ? 'Доставки' : 'Delivery', bg ? 'БЪРЗАК' : 'RAPIDS', '#d9701a'],
    [bg ? 'Цветя' : 'Flowers', bg ? 'РОЗА' : 'ROSIE', '#a72a6c'],
  ].forEach(([a, b, c], i) => {
    const y = i * 0.52;
    P.text(a, 0.95, y + 0.4, 0.16, '#2a2d33', [0, 0.45, 0], 1.7, '700');
    P.text(b, 0.95, y + 0.18, 0.3, c, [0, 0.45, 0], 1.7, 'italic 900');
    P.rect(0.25, y + 0.015, 1.4, 0.022, c, [0, 0.45, 0]);
  });
  C.van = { ...van, h: 0.52, y: van.y + van.s * 0.52 * 3, dv: (van.s * 0.52) / N, n: 4 };
  const tr = P.slot(5.6, 1.5 * 4, 58);
  P.on(tr, '#ece9e2', [0, 0.55, 0]);
  [
    ['SIXTH GEAR', '#3d0c1b', '#ffb21e'],
    [bg ? 'ЛИМОНАДА ГЛАРУС' : 'SEAGULL LEMONADE', '#1d7a4a', '#f0b429'],
    [bg ? 'МЕБЕЛИ ДЪБРАВА' : 'OAK GROVE FURNITURE', '#6b3f1f', '#c98a3a'],
    [bg ? 'ХЛАДИЛЕН КРИВЕЦ' : 'NORTH WIND FROZEN', '#1a5fa8', '#7cc3ea'],
  ].forEach(([a, c, e], i) => {
    const y = i * 1.5;
    P.fill(
      [
        [0, y + 0.1],
        [5.6, y + 0.1],
        [5.6, y + 0.22],
        [0, y + 0.22],
      ],
      c,
      [0, 0.55, 0],
    );
    P.fill(
      [
        [0, y + 0.25],
        [5.6, y + 0.25],
        [5.6, y + 0.29],
        [0, y + 0.29],
      ],
      e,
      [0, 0.55, 0],
    );
    P.text(a, 2.8, y + 0.88, 0.92, c, [0, 0.55, 0], 5.2, 'italic 900');
  });
  C.truck = { ...tr, h: 1.5, y: tr.y + tr.s * 1.5 * 3, dv: (tr.s * 1.5) / N, n: 4 };
  // еднотонни петънца
  const sw = (c, m) => {
    const o = P.slot(0.2, 0.2, 60);
    P.on(o, c, m);
    return o;
  };
  Object.assign(C, {
    paint: sw('#ffffff', PAINT),
    black: sw('#0c0d10', PLAST),
    dark: sw('#050507', RUB),
    chrome: sw('#d9dde2', CHROME),
    grey: sw('#7c828a', TIN),
    red: sw('#d80e06', LENS),
    amber: sw('#ff7a08', LENS),
    white: sw('#fff3dc', LENS),
    blue: sw('#2b5fa8', CLOTH),
    wood: sw('#8a5a33', CLOTH),
    tarp: sw('#5f6b3d', CLOTH),
    sack: sw('#b8a27a', CLOTH),
    off: sw('#e9e6df', [0, 0.5, 0]),
  });
  const taxi = P.slot(0.62, 0.2, 260);
  P.on(taxi, '#ffc414', [0, 0.5, 0]);
  P.rect(0, 0, 0.62, 0.028, '#111216', FLAT);
  P.rect(0, 0.172, 0.62, 0.028, '#111216', FLAT);
  P.text('TAXI', 0.31, 0.1, 0.15, '#111216', null, 0.56, '900');
  C.taxi = taxi;
  C.rims = wheels(P);
  return C;
}

// Рисунките на една лека кола: отстрани, отзад, отпред, отгоре
function paint(P, t) {
  const { L, W, H, yb, r } = t,
    hl = L / 2,
    hw = W / 2,
    yt = curve(t.top),
    yg = curve(t.roof),
    [zc, zb, za] = t.doors,
    X = z => z + hl,
    A = {};
  const first = t.roof[0],
    last = t.roof.at(-1),
    line = '#3d3d40',
    G = '#0b1016',
    V = !!t.van;

  // --- отстрани
  P.on((A.side = P.slot(L, H + 0.04, V ? 104 : 128)));
  P.shade(
    [
      [0, 0],
      [L, 0],
      [L, H],
      [0, H],
    ],
    [0, 0.62],
    [0, yb],
    [
      [0, 'rgba(0,0,0,0)'],
      [1, 'rgba(0,0,0,.42)'],
    ],
  );
  const pane = (z0, z1, inset = 0) => {
    // стъкло между две колони под извивката на покрива
    const up = [],
      dn = [];
    for (let i = 0; i <= 24; i++) {
      const z = mix(z0, z1, i / 24),
        hi = yg(z) - t.rail - inset,
        lo = yt(z) + 0.035 + inset;
      if (hi - lo > 0.015) {
        up.push([X(z), hi]);
        dn.unshift([X(z), lo]);
      }
    }
    return up.length > 1 ? [...up, ...dn] : null;
  };
  const cab = V ? za - 1.1 : first[0] + t.cp,
    A0 = V ? 1.18 : za + 0.42,
    frame = pane(cab - 0.02, A0, -0.018);
  if (frame) P.fill(frame, '#0d0e11', PLAST);
  const panes = V
    ? [
        [cab, zb + 0.1],
        [zb + 0.16, A0],
      ]
    : t.quarter
      ? [
          [cab, zc - 0.03],
          [zc + 0.03, zb - 0.035],
          [zb + 0.035, A0],
        ]
      : [
          [cab, zb - 0.035],
          [zb + 0.035, A0],
        ];
  for (const [z0, z1] of panes) {
    const q = pane(z0, z1, 0.012);
    if (!q) continue;
    P.fill(q, G, GLASS);
    P.a.save();
    P.path(P.a, q);
    P.a.clip();
    const w = z1 - z0,
      y0 = yt((z0 + z1) / 2) + 0.03,
      z = z1 > za - 0.1 ? zb + 0.16 : z0 + 0.14; // облегалка и глава зад стъклото
    P.rect(X(z), y0 - 0.1, 0.17, 0.4, '#1b222b', null, 0.05);
    if (z1 > za - 0.1) {
      P.disc(X(z + 0.27), y0 + 0.24, 0.095, '#241d1c');
      P.rect(X(z + 0.16), y0 - 0.12, 0.26, 0.26, '#20262f', null, 0.08);
    }
    P.shade(
      q,
      [X(z0), H],
      [X(z0 + w), y0],
      [
        [0, 'rgba(255,255,255,.10)'],
        [0.45, 'rgba(255,255,255,.02)'],
        [0.5, 'rgba(255,255,255,.08)'],
        [1, 'rgba(255,255,255,0)'],
      ],
    );
    P.a.restore();
  }
  const belt = (z0, z1, d, w, c, m) => {
    const q = [];
    for (let i = 0; i <= 14; i++) {
      const z = mix(z0, z1, i / 14);
      q.push([X(z), yt(z) + d]);
    }
    P.line(q, w, c, m);
  };
  if (!V) belt(cab - 0.04, A0 + 0.12, 0.022, 0.016, t.chrome || t.retro ? '#d4d8dc' : '#101114', t.chrome || t.retro ? CHROME : PLAST);
  const w1 = t.wb[1],
    w0 = t.wb[0],
    ar = r + 0.055,
    cut = q =>
      P.line(
        q.map(([z, y]) => [X(z), y]),
        0.013,
        line,
        PAINT,
      );
  if (V) {
    cut([
      [za + 0.28, 1.1],
      [za + 0.2, 0.62],
      [za - 0.02, 0.4],
      [zb + 0.1, 0.4],
      [zb + 0.05, 0.62],
      [zb + 0.05, 2.02],
      [1.05, 2.02],
    ]); // предна врата
    cut([
      [zb - 0.1, 0.46],
      [zb - 0.1, 1.98],
      [-0.78, 1.98],
      [-0.78, 0.46],
      [zb - 0.1, 0.46],
    ]); // плъзгаща
    P.line(
      [
        [X(-2.5), 1.22],
        [X(-0.8), 1.22],
      ],
      0.018,
      '#4a4a4e',
      PAINT,
    );
    for (const y of [0.62, 1.55])
      P.line(
        [
          [X(-2.45), y],
          [X(-0.95), y],
        ],
        0.01,
        '#8c8c90',
        PAINT,
      );
    P.rect(X(-2.62), 0.36, 5.1, 0.1, '#16171a', PLAST);
  } else {
    cut([
      [za + 0.16, yt(za) + 0.01],
      [za + 0.13, 0.62],
      [za - 0.02, yb + 0.14],
      [zb, yb + 0.12],
      [zb, yt(zb) + 0.02],
    ]);
    cut([
      [zb, yb + 0.12],
      [w1 + ar + 0.13, yb + 0.14],
      [w1 + ar * 0.72 + 0.05, 0.66],
      [zc - 0.02, 0.8],
      [zc - 0.06, yt(zc) + 0.02],
    ]);
    if (!t.retro) {
      P.line(
        [
          [X(-hl + 0.3), 0.7],
          [X(-0.4), 0.685],
          [X(hl - 0.55), 0.6],
        ],
        0.01,
        'rgba(0,0,0,.30)',
      );
      P.line(
        [
          [X(-hl + 0.3), 0.712],
          [X(-0.4), 0.697],
          [X(hl - 0.55), 0.612],
        ],
        0.008,
        'rgba(255,255,255,.55)',
      );
    } else {
      P.line(
        [
          [X(-hl + 0.1), 0.6],
          [X(hl - 0.1), 0.585],
        ],
        0.03,
        '#24262a',
        PLAST,
      );
      P.line(
        [
          [X(-hl + 0.1), 0.6],
          [X(hl - 0.1), 0.585],
        ],
        0.012,
        '#c9cdd2',
        CHROME,
      );
    }
    P.rect(X(w1 + ar), yb, w0 - w1 - 2 * ar, 0.085, '#15161a', PLAST);
  }
  for (const z of V ? [zb + 0.14, -0.7] : [zb + 0.07, zc + 0.09]) {
    const y = V ? 1.06 : yt(z) - 0.115;
    P.rect(X(z), y - 0.008, 0.19, 0.034, 'rgba(0,0,0,.45)', null, 0.015);
    P.rect(
      X(z),
      y,
      0.19,
      0.028,
      t.chrome || t.retro ? '#d4d8dc' : V ? '#1b1c20' : '#f2f2f2',
      t.chrome || t.retro ? CHROME : V ? PLAST : PAINT,
      0.014,
    );
  }
  if (!V) {
    P.ring(X(w1 + 0.16), 0.8, 0.068, 0.01, line, PAINT);
  }
  for (const z of [w0, w1]) {
    // калници
    if (t.clad) P.ring(X(z), r + 0.01, ar + 0.045, 0.11, '#17181c', PLAST, -0.1, PI + 0.1);
    P.disc(X(z), r + 0.01, ar + 0.012, '#08080a', PLAST);
  }
  if (t.clad) P.rect(0, yb - 0.02, L, 0.17, '#17181c', PLAST);
  const lr = LAMPS[t.id];
  if (lr.wrap)
    P.fill(
      lr.wrap.map(([z, y]) => [z, y]),
      '#a3120c',
      LENS,
    ); // стоповете завиват и отстрани
  {
    // фарът завива и отстрани, с оранжев мигач в края
    const [, [, a], [, b]] = NOSES[t.id].lamp,
      w = V ? 0.22 : 0.3;
    if (t.retro) P.rect(L - 0.26, a + 0.02, 0.12, 0.055, '#d98316', LENS, 0.008);
    else {
      P.fill(
        [
          [L, a - 0.01],
          [L - w - 0.02, b - 0.034],
          [L - w + 0.03, b + 0.016],
          [L, b + 0.018],
        ],
        '#0d0e11',
        PLAST,
      );
      P.fill(
        [
          [L, a + 0.006],
          [L - w + 0.02, b - 0.022],
          [L - w + 0.05, b + 0.002],
          [L, b + 0.004],
        ],
        '#c2ccd5',
        LENS,
      );
      P.fill(
        [
          [L - w + 0.1, b - 0.036],
          [L - w + 0.02, b - 0.022],
          [L - w + 0.05, b + 0.002],
          [L - w + 0.12, b + 0.003],
        ],
        '#d98316',
        LENS,
      );
    }
  }
  P.rect(0.02, V ? 0.24 : yb + 0.12, 0.1, 0.05, '#c81f14', LENS, 0.01);
  if (t.retro)
    for (const [x, w] of [
      [0, 0.34],
      [L - 0.34, 0.34],
    ])
      P.rect(x, 0.37, w, 0.13, '#ccd1d6', CHROME, 0.02);

  // --- отзад: едната половина, другата е огледална
  const B = (A.rear = P.slot(hw + 0.02, H + 0.04, V ? 178 : 215));
  P.on(B, '#ffffff', PAINT, true);
  P.shade(
    [
      [0, 0],
      [hw, 0],
      [hw, H],
      [0, H],
    ],
    [0, 0.6],
    [0, yb],
    [
      [0, 'rgba(0,0,0,0)'],
      [1, 'rgba(0,0,0,.38)'],
    ],
  );
  const yw = first[1],
    top = V ? 2.05 : yg(t.roof[1][0]);
  if (V) {
    // две врати с прозорци, панти и дръжка
    P.fill(
      [
        [0.05, 1.3],
        [hw - 0.19, 1.3],
        [hw - 0.23, 1.92],
        [0.05, 1.92],
      ],
      '#0b0c0f',
      PLAST,
    );
    P.fill(
      [
        [0.075, 1.325],
        [hw - 0.215, 1.325],
        [hw - 0.25, 1.895],
        [0.075, 1.895],
      ],
      G,
      GLASS,
    );
    for (let i = 0; i < 9; i++)
      P.line(
        [
          [0.09, 1.38 + i * 0.058],
          [hw - 0.24, 1.38 + i * 0.058],
        ],
        0.004,
        '#28303a',
      );
    P.line(
      [
        [0, 0.52],
        [0, 2.12],
      ],
      0.024,
      '#2a2a2d',
      PAINT,
    );
    P.line(
      [
        [0, 0.52],
        [hw - 0.13, 0.52],
        [hw - 0.15, 2.1],
        [0, 2.12],
      ],
      0.016,
      line,
      PAINT,
    );
    for (const y of [0.74, 1.18, 1.98]) P.rect(hw - 0.17, y, 0.075, 0.055, '#1a1b1f', PLAST, 0.01);
    P.rect(0.03, 1.05, 0.12, 0.045, '#17181b', PLAST, 0.012);
    P.rect(0, 0.24, hw, 0.24, '#1a1b1f', PLAST);
    P.rect(0, 0.245, 0.34, 0.012, '#0a0a0c', PLAST);
    P.rect(0, 2.13, 0.13, 0.03, '#8d1410', LENS);
  } else {
    const wn = hw - 0.17,
      wu = hw - t.tum - 0.06,
      dn = yw + 0.045,
      up = top - 0.02;
    P.fill(
      [
        [0, dn - 0.02],
        [wn + 0.015, dn - 0.02],
        [wu + 0.012, up + 0.02],
        [0, up + 0.02],
      ],
      '#0a0b0e',
      PLAST,
    );
    const q = [
      [0, dn],
      [wn - 0.02, dn],
      [wu - 0.02, up],
      [0, up],
    ];
    P.fill(q, G, GLASS);
    P.a.save();
    P.path(P.a, q);
    P.a.clip();
    P.rect(0.1, dn - 0.05, 0.44, 0.07, '#151b22'); // седалки и облегалки за глава
    P.rect(0.2, dn - 0.02, 0.2, 0.2, '#1d242d', null, 0.06);
    P.rect(0.14, dn - 0.06, 0.32, 0.13, '#1a2028', null, 0.05);
    if (!t.retro)
      for (let i = 0; i < 9; i++) {
        const y = mix(dn + 0.03, up - 0.03, i / 8);
        P.line(
          [
            [0, y],
            [wn, y],
          ],
          0.0035,
          'rgba(110,90,70,.28)',
        );
      }
    P.shade(
      q,
      [0, up],
      [0.3, dn],
      [
        [0, 'rgba(255,255,255,.13)'],
        [0.5, 'rgba(255,255,255,.02)'],
        [1, 'rgba(255,255,255,0)'],
      ],
    );
    P.a.restore();
    if (t.wiper) {
      P.line(
        [
          [0, dn + 0.015],
          [0.31, dn + 0.05],
        ],
        0.014,
        '#08090b',
        PLAST,
      );
      P.disc(0, dn + 0.01, 0.026, '#101114', PLAST);
    }
    if (t.retro) {
      // капак, хромирана броня
      P.line(
        [
          [0, 0.905],
          [hw - 0.2, 0.905],
          [hw - 0.2, 0.58],
          [0, 0.58],
        ],
        0.013,
        line,
        PAINT,
      );
      P.rect(0, 0.37, hw + 0.02, 0.135, '#ccd1d6', CHROME, 0.02);
      P.rect(0, 0.425, hw + 0.02, 0.03, '#1c1d21', PLAST);
      P.disc(0.0, 0.84, 0.022, '#d4d8dc', CHROME);
    } else {
      const s =
        t.id === 'sedan'
          ? [
              [0, yw - 0.085],
              [hw - 0.33, yw - 0.085],
              [hw - 0.36, 0.585],
              [0, 0.585],
            ]
          : [
              [wn + 0.03, dn + 0.02],
              [hw - 0.3, yw - 0.13],
              [hw - 0.32, 0.6],
              [0, 0.6],
            ];
      P.line(s, 0.013, line, PAINT);
      P.line(
        [
          [0, 0.562],
          [hw, 0.562],
        ],
        0.012,
        '#4c4c50',
        PAINT,
      );
      P.fill(
        [
          [0, yb - 0.02],
          [hw + 0.02, yb - 0.02],
          [hw + 0.02, t.clad ? 0.5 : 0.33],
          [hw - 0.14, t.clad ? 0.47 : 0.3],
          [hw - 0.3, t.clad ? 0.47 : 0.37],
          [0, t.clad ? 0.47 : 0.37],
        ],
        '#15161a',
        PLAST,
      );
      P.rect(hw - 0.34, t.clad ? 0.4 : 0.285, 0.2, 0.035, '#b81a10', LENS, 0.008); // отражател
      for (const x of [0.24, 0.62]) P.disc(x, 0.475, 0.013, '#2a2a2e', PLAST); // датчици
      if (t.clad) {
        P.fill(
          [
            [0, yb],
            [0.42, yb],
            [0.36, yb + 0.09],
            [0, yb + 0.09],
          ],
          '#a6abb1',
          TIN,
        );
      }
      if (t.exhaust) {
        P.rect(0.5, 0.235, 0.17, 0.062, '#c9ced3', CHROME, 0.02);
        P.rect(0.515, 0.247, 0.14, 0.038, '#070708', PLAST, 0.014);
      }
      P.disc(0, t.id === 'sedan' ? yw - 0.13 : yw - 0.085, 0.04, '#cfd4d9', CHROME); // измислена емблема: пръстен
      P.disc(0, t.id === 'sedan' ? yw - 0.13 : yw - 0.085, 0.026, '#16181c', PLAST);
      if (t.chrome) P.rect(0, 0.742, 0.34, 0.02, '#cfd4d9', CHROME, 0.006);
    }
    P.rect(0, t.plate - 0.075, 0.285, 0.15, 'rgba(0,0,0,.40)', null, 0.02);
  }
  for (const [q, c, m] of lr.art) P.fill(q, c, m || LENS);

  // --- отпред: половината, другата е огледална
  P.on((A.front = P.slot(hw + 0.02, V ? 1.3 : 1.1, 200)), '#ffffff', PAINT, true);
  const yn = yt(hl),
    lf = NOSES[t.id];
  P.shade(
    [
      [0, 0],
      [hw, 0],
      [hw, 1.3],
      [0, 1.3],
    ],
    [0, 0.55],
    [0, yb],
    [
      [0, 'rgba(0,0,0,0)'],
      [1, 'rgba(0,0,0,.4)'],
    ],
  );
  P.line(
    [
      [0, yn - 0.012],
      [hw, yn - 0.03],
    ],
    0.016,
    line,
    PAINT,
  );
  if (t.retro) {
    // четвъртити фарове в хромирана рамка, броня
    P.rect(0, yn - 0.235, hw + 0.02, 0.19, '#0e0f12', PLAST);
    for (let i = 0; i < 6; i++)
      P.line(
        [
          [0, yn - 0.215 + i * 0.031],
          [hw - 0.34, yn - 0.215 + i * 0.031],
        ],
        0.01,
        '#c6cbd0',
        CHROME,
      );
    P.rect(0, 0.37, hw + 0.02, 0.135, '#ccd1d6', CHROME, 0.02);
    P.rect(0, 0.425, hw + 0.02, 0.03, '#1c1d21', PLAST);
  } else {
    const [g0, g1, gw] = lf.grille;
    P.fill(
      [
        [0, g0],
        [gw - 0.04, g0],
        [gw, g1],
        [0, g1],
      ],
      '#0b0c0f',
      PLAST,
    );
    for (let i = 1; i < 6; i++) {
      const y = mix(g0, g1, i / 6);
      P.line(
        [
          [0, y],
          [gw - 0.03, y],
        ],
        0.011,
        t.chrome ? '#c6cbd0' : '#3a3d44',
        t.chrome ? CHROME : PLAST,
      );
    }
    P.line(
      [
        [0, g1],
        [gw, g1],
        [gw - 0.04, g0],
        [0, g0],
      ],
      0.016,
      t.chrome || t.clad ? '#cfd4d9' : '#1c1d21',
      t.chrome || t.clad ? CHROME : PLAST,
    );
    P.fill(
      [
        [0, yb - 0.02],
        [hw - 0.2, yb - 0.02],
        [hw - 0.3, yb + 0.15],
        [0, yb + 0.17],
      ],
      '#0c0d10',
      PLAST,
    );
    for (let i = 0; i < 3; i++)
      P.line(
        [
          [0, yb + 0.03 + i * 0.04],
          [hw - 0.3, yb + 0.03 + i * 0.04],
        ],
        0.01,
        '#2d3036',
        PLAST,
      );
    P.fill(
      [
        [hw - 0.3, yb + 0.05],
        [hw - 0.1, yb + 0.07],
        [hw - 0.13, yb + 0.16],
        [hw - 0.28, yb + 0.14],
      ],
      '#101115',
      PLAST,
    );
    P.disc(hw - 0.2, yb + 0.105, 0.032, '#eef2f5', LENS);
    if (t.clad || V) P.rect(0, yb - 0.02, hw + 0.02, 0.1, '#15161a', PLAST);
    if (t.clad)
      P.fill(
        [
          [0, yb],
          [0.42, yb],
          [0.36, yb + 0.08],
          [0, yb + 0.08],
        ],
        '#a6abb1',
        TIN,
      );
  }
  P.fill(
    lf.lamp.map(([x, y]) => [x + Math.sign(x - lf.c[0]) * 0.014, y + Math.sign(y - lf.c[1]) * 0.012]),
    '#0d0e11',
    PLAST,
  );
  P.fill(lf.lamp, '#c9d2da', LENS);
  if (!t.retro) {
    // до ръба, където започва страничната част
    const [, [ax, ay], [bx, by]] = lf.lamp;
    P.fill(
      [
        [ax - 0.01, ay - 0.012],
        [hw + 0.02, ay - 0.008],
        [hw + 0.02, by + 0.018],
        [bx - 0.01, by + 0.012],
      ],
      '#0d0e11',
      PLAST,
    );
    P.fill(
      [
        [ax - 0.012, ay],
        [hw + 0.02, ay + 0.008],
        [hw + 0.02, by + 0.004],
        [bx - 0.012, by],
      ],
      '#c2ccd5',
      LENS,
    );
  }
  for (const [x, y, q] of lf.eyes) {
    P.disc(x, y, q, '#8f9aa5', LENS);
    P.disc(x, y, q * 0.66, '#f4f8fb', LENS);
  }
  P.disc(0, lf.badge, 0.05, '#cfd4d9', CHROME);
  P.disc(0, lf.badge, 0.034, '#16181c', PLAST);
  P.rect(0, lf.plate - 0.07, 0.285, 0.14, 'rgba(0,0,0,.45)', null, 0.02);

  // --- отгоре: капаци, предно стъкло, покрив
  P.on((A.top = P.slot(hw + 0.02, L, 62)), '#ffffff', PAINT, true);
  const rf = t.roof.at(-2)[0],
    cl = last[0];
  P.fill(
    [
      [0, X(rf) + 0.03],
      [hw - t.tum - 0.04, X(rf) + 0.02],
      [hw - 0.15, X(cl) - 0.03],
      [0, X(cl) + 0.01],
    ],
    '#0a0b0e',
    PLAST,
  );
  P.fill(
    [
      [0, X(rf) + 0.07],
      [hw - t.tum - 0.07, X(rf) + 0.06],
      [hw - 0.19, X(cl) - 0.06],
      [0, X(cl) - 0.03],
    ],
    G,
    GLASS,
  );
  P.line(
    [
      [0, X(hl) - 0.05],
      [hw - 0.3, X(hl) - 0.095],
      [hw - 0.2, X(cl) + 0.06],
    ],
    0.012,
    line,
    PAINT,
  );
  if (t.id === 'sedan' || t.retro)
    P.line(
      [
        [hw - 0.3, X(first[0]) - 0.08],
        [hw - 0.3, 0.1],
      ],
      0.014,
      line,
      PAINT,
    );
  if (t.id === 'suv' || t.id === 'hatch')
    P.fill(
      [
        [0, X(-0.95)],
        [hw - t.tum - 0.16, X(-0.95)],
        [hw - t.tum - 0.16, X(0.12)],
        [0, X(0.12)],
      ],
      '#090b0f',
      GLASS,
    );
  A.yt = yt;
  A.yg = yg;
  return A;
}

// Светлини отзад за всяка кола, половината с x > 0. art: рисунка, on: какво свети [полигон, код]; wrap: страничната част [z от задния край, y]
const NOSES = {
  hatch: {
    lamp: [
      [0.46, 0.5],
      [0.8, 0.54],
      [0.82, 0.66],
      [0.52, 0.59],
    ],
    c: [0.66, 0.58],
    eyes: [
      [0.62, 0.565, 0.04],
      [0.73, 0.595, 0.038],
    ],
    grille: [0.44, 0.56, 0.4],
    badge: 0.565,
    plate: 0.4,
  },
  sedan: {
    lamp: [
      [0.44, 0.5],
      [0.82, 0.53],
      [0.84, 0.63],
      [0.48, 0.565],
    ],
    c: [0.65, 0.56],
    eyes: [
      [0.58, 0.54, 0.034],
      [0.7, 0.565, 0.036],
    ],
    grille: [0.42, 0.57, 0.4],
    badge: 0.575,
    plate: 0.36,
  },
  wagon: {
    lamp: [
      [0.44, 0.5],
      [0.82, 0.53],
      [0.84, 0.63],
      [0.48, 0.565],
    ],
    c: [0.65, 0.56],
    eyes: [
      [0.58, 0.54, 0.034],
      [0.7, 0.565, 0.036],
    ],
    grille: [0.42, 0.57, 0.4],
    badge: 0.575,
    plate: 0.36,
  },
  suv: {
    lamp: [
      [0.48, 0.62],
      [0.84, 0.64],
      [0.86, 0.75],
      [0.5, 0.7],
    ],
    c: [0.67, 0.68],
    eyes: [
      [0.6, 0.665, 0.04],
      [0.73, 0.685, 0.04],
    ],
    grille: [0.5, 0.69, 0.44],
    badge: 0.6,
    plate: 0.42,
  },
  retro: {
    lamp: [
      [0.5, 0.6],
      [0.73, 0.6],
      [0.73, 0.74],
      [0.5, 0.74],
    ],
    c: [0.615, 0.67],
    eyes: [[0.615, 0.67, 0.055]],
    grille: [0.6, 0.74, 0.44],
    badge: 0.67,
    plate: 0.3,
  },
  van: {
    lamp: [
      [0.56, 0.56],
      [0.9, 0.6],
      [0.9, 0.8],
      [0.64, 0.68],
    ],
    c: [0.75, 0.66],
    eyes: [
      [0.7, 0.64, 0.05],
      [0.82, 0.69, 0.044],
    ],
    grille: [0.46, 0.62, 0.48],
    badge: 0.66,
    plate: 0.34,
  },
};
const box4 = (x, y, w, h) => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];
const LAMPS = {
  hatch: {
    art: [
      [
        [
          [0.52, 0.635],
          [0.85, 0.66],
          [0.85, 0.9],
          [0.62, 0.9],
        ],
        '#7c0f0b',
      ],
      [
        [
          [0.6, 0.665],
          [0.7, 0.672],
          [0.72, 0.74],
          [0.63, 0.74],
        ],
        '#e9ecee',
      ],
      [
        [
          [0.72, 0.673],
          [0.84, 0.682],
          [0.84, 0.74],
          [0.74, 0.74],
        ],
        '#c96a12',
      ],
    ],
    on: [
      [
        [
          [0.655, 0.765],
          [0.835, 0.765],
          [0.835, 0.872],
          [0.675, 0.872],
        ],
        STOP,
      ],
      [
        [
          [0.725, 0.68],
          [0.835, 0.688],
          [0.835, 0.735],
          [0.742, 0.735],
        ],
        LEFT,
      ],
    ],
    wrap: [
      [0, 0.66],
      [0.2, 0.7],
      [0.12, 0.9],
      [0, 0.9],
    ],
    third: [0.0, 1.405, 0.26],
  },
  sedan: {
    art: [
      [
        [
          [0.36, 0.7],
          [0.9, 0.7],
          [0.9, 0.885],
          [0.42, 0.885],
        ],
        '#7c0f0b',
      ],
      [
        [
          [0.42, 0.715],
          [0.54, 0.715],
          [0.56, 0.775],
          [0.45, 0.775],
        ],
        '#e6e9ec',
      ],
      [
        [
          [0.7, 0.715],
          [0.885, 0.715],
          [0.885, 0.765],
          [0.7, 0.765],
        ],
        '#c96a12',
      ],
    ],
    on: [
      [
        [
          [0.46, 0.795],
          [0.885, 0.795],
          [0.885, 0.868],
          [0.485, 0.868],
        ],
        STOP,
      ],
      [
        [
          [0.7, 0.72],
          [0.885, 0.72],
          [0.885, 0.76],
          [0.7, 0.76],
        ],
        LEFT,
      ],
    ],
    wrap: [
      [0, 0.7],
      [0.3, 0.735],
      [0.22, 0.885],
      [0, 0.885],
    ],
    third: [0, 0.975, 0.2],
  },
  wagon: {
    art: [
      [
        [
          [0.6, 0.64],
          [0.9, 0.66],
          [0.9, 1.02],
          [0.74, 1.02],
          [0.7, 0.9],
        ],
        '#7c0f0b',
      ],
      [
        [
          [0.68, 0.672],
          [0.78, 0.68],
          [0.79, 0.735],
          [0.7, 0.735],
        ],
        '#e6e9ec',
      ],
      [
        [
          [0.8, 0.682],
          [0.89, 0.69],
          [0.89, 0.735],
          [0.81, 0.735],
        ],
        '#c96a12',
      ],
    ],
    on: [
      [
        [
          [0.755, 0.76],
          [0.885, 0.76],
          [0.885, 0.915],
          [0.775, 0.915],
        ],
        STOP,
      ],
      [
        [
          [0.8, 0.685],
          [0.885, 0.692],
          [0.885, 0.735],
          [0.81, 0.735],
        ],
        LEFT,
      ],
    ],
    wrap: [
      [0, 0.66],
      [0.2, 0.7],
      [0.1, 0.98],
      [0, 1.02],
    ],
    third: [0, 1.43, 0.3],
  },
  suv: {
    art: [
      [
        [
          [0.4, 0.8],
          [0.93, 0.8],
          [0.93, 0.985],
          [0.4, 0.955],
        ],
        '#7c0f0b',
      ],
      [
        [
          [0.44, 0.815],
          [0.56, 0.815],
          [0.56, 0.862],
          [0.44, 0.862],
        ],
        '#e6e9ec',
      ],
      [
        [
          [0.74, 0.815],
          [0.915, 0.815],
          [0.915, 0.862],
          [0.74, 0.862],
        ],
        '#c96a12',
      ],
    ],
    on: [
      [
        [
          [0, 0.905],
          [0.915, 0.905],
          [0.915, 0.96],
          [0.4, 0.938],
          [0, 0.93],
        ],
        STOP,
      ],
      [
        [
          [0.74, 0.82],
          [0.915, 0.82],
          [0.915, 0.858],
          [0.74, 0.858],
        ],
        LEFT,
      ],
    ],
    wrap: [
      [0, 0.8],
      [0.3, 0.83],
      [0.2, 0.96],
      [0, 0.985],
    ],
    third: [0, 1.595, 0.3],
  },
  retro: {
    art: [
      [box4(0.42, 0.665, 0.375, 0.165), '#17181b', PLAST],
      [box4(0.44, 0.68, 0.13, 0.135), '#8d120c'],
      [box4(0.58, 0.68, 0.07, 0.135), '#e6e9ec'],
      [box4(0.66, 0.68, 0.12, 0.135), '#c96a12'],
    ],
    on: [
      [box4(0.447, 0.688, 0.116, 0.119), STOP],
      [box4(0.667, 0.688, 0.106, 0.119), LEFT],
    ],
    wrap: null,
  },
  van: {
    art: [
      [box4(0.855, 0.62, 0.115, 0.6), '#17181b', PLAST],
      [box4(0.865, 0.63, 0.098, 0.3), '#8d120c'],
      [box4(0.865, 0.94, 0.098, 0.13), '#c96a12'],
      [box4(0.865, 1.08, 0.098, 0.13), '#e6e9ec'],
    ],
    on: [
      [box4(0.87, 0.66, 0.088, 0.24), STOP],
      [box4(0.87, 0.945, 0.088, 0.12), LEFT],
    ],
    wrap: null,
    third: [0, 2.145, 0.11],
  },
};
CARS.hatch.plate = 0.69;
CARS.sedan.plate = 0.66;
CARS.wagon.plate = 0.69;
CARS.suv.plate = 0.79;
CARS.retro.plate = 0.74;
CARS.van.plate = 0.36;

// Мрежата на една лека кола; hi: подробната
function build(t, A, C, hi, extra) {
  const { L, W, H, yb, r, rc, tum } = t,
    hl = L / 2,
    hw = W / 2,
    M = new Soup(),
    { yt, yg } = A,
    face = curve(t.face),
    ar = r + 0.055,
    V = t.van,
    fr = Math.min(0.42, rc * 1.35);
  // половин ширина и колко сме навлезли в заобления ъгъл
  const edge = z => {
    const e = z < -hl + rc ? (-hl + rc - z) / rc : z > hl - fr ? (z - hl + fr) / fr : 0,
      q = z < 0 ? rc : fr;
    return { t: e, x: hw - q * 0.8 * (1 - Math.sqrt(Math.max(0, 1 - e * e))) - Math.max(0, z / hl) ** 2 * 0.035 };
  };
  const arch = z => {
    for (const c of t.wb) {
      const d = Math.abs(z - c);
      if (d < ar) return r + Math.sqrt(ar * ar - d * d);
    }
    return 0;
  };
  const sec = z => {
    const e = edge(z),
      y1 = yt(z),
      ym = Math.min(t.step[0], y1 - 0.2),
      yn = Math.min(t.step[1], y1 - 0.15),
      ys = mix(yn, y1, 0.62),
      a = arch(z),
      rear = z < 0,
      k = e.t * e.t;
    const Q = [
      [e.x * 0.84, yb],
      [e.x - 0.03, yb + 0.01],
      [e.x - 0.012, mix(yb, ym, 0.45)],
      [e.x, ym],
      [e.x, yn],
      [e.x - 0.008, ys],
      [e.x - (V ? 0.012 : 0.035), y1 - 0.022],
      [e.x - (V ? 0.016 : 0.075), y1],
      [e.x * 0.52, y1 + 0.012],
      [0, y1 + 0.016],
    ];
    return Q.map(([x, y], j) => {
      const Y = j < 6 ? Math.max(y, a ? a + 0.004 * j : 0) : y;
      return [x, Y, z + (rear ? face(Y) * k : -k * (0.02 + 0.1 * ss(0.45, y1, Y)) + k * 0.03 * (1 - ss(yb, 0.5, Y)))];
    });
  };
  const zs = new Set(),
    put = (...a) => a.forEach(z => zs.add(+z.toFixed(3))),
    qs = hi ? [0, 0.45, 0.72, 0.9, 1] : [0, 0.75, 1];
  qs.forEach(q => put(-hl + rc * (1 - q), hl - fr * (1 - q)));
  for (const c of t.wb) (hi ? [0, 0.38, 0.7, 0.92, 1] : [0, 0.72, 1]).forEach(q => put(c - ar * q, c + ar * q));
  if (hi) for (const [z] of t.top) if (Math.abs(z) < hl - 0.02) put(z);
  if (hi) put(-0.35, 0.35);
  let Z = [...zs].sort((a, b) => a - b);
  Z = Z.filter((z, i) => !i || z - Z[i - 1] > 0.028 || Math.abs(z) > hl - 0.03);
  const J = hi ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [1, 3, 6, 7, 9],
    g = Z.map(z => {
      const s = sec(z);
      return J.map(j => s[j]);
    });
  const side = p => uv(A.side, p[2] + hl, p[1]),
    rear = p => uv(A.rear, Math.abs(p[0]), p[1]),
    front = p => uv(A.front, Math.abs(p[0]), p[1]),
    top = p => uv(A.top, Math.abs(p[0]), p[2] + hl),
    nt = J.indexOf(7);
  const dk = uv(C.dark, 0.1, 0.1);
  M.grid(
    g,
    (p, i, j) => (hi && !j ? dk : j >= nt ? top(p) : Z[i + 1] < -hl + rc * 0.29 ? rear(p) : Z[i] > hl - fr * 0.29 ? front(p) : side(p)),
    true,
  );
  // задница и муцуна: редове от ръба до средата
  for (const [s, f, fl] of [
    [g[0], rear, true],
    [g.at(-1), front, false],
  ]) {
    const cols = hi ? [0, 0.5, 1] : [0, 1],
      sg = fl ? -1 : 1,
      q = cols.map(c =>
        s.slice(0, nt + 1).map(p => [p[0] * c, p[1] + (1 - c) * (p[1] > s[nt][1] - 0.03 ? 0.016 : 0), p[2] + sg * 0.045 * (1 - c * c)]),
      );
    M.grid(q, f, fl);
    const a = q[0][nt],
      tp = p => [...p, ...top(p)]; // ивицата между горния ръб на лицето и капака
    if (hi) {
      const m = q[1][nt],
        A = [a, m, s[nt + 1], s[nt + 2]].map(tp),
        B = [m, s[nt], s[nt + 1]].map(tp);
      if (fl) {
        M.quad2(...A.slice().reverse());
        M.tri2(B[2], B[1], B[0]);
      } else {
        M.quad2(...A);
        M.tri2(...B);
      }
    } else {
      const T = [a, s[nt], s[nt + 1]].map(tp);
      fl ? M.tri2(T[2], T[1], T[0]) : M.tri2(...T);
    }
  }
  // купе със стъклата
  const R = t.roof,
    yr = Math.max(...R.map(p => p[1])),
    zq = [];
  R.forEach(([z], i) => {
    if (i) {
      const a = R[i - 1][0],
        n = hi ? (i === 1 || i === R.length - 1 ? 3 : 2) : 1;
      for (let k = 1; k < n; k++) zq.push(mix(a, z, k / n));
    }
    zq.push(z);
  });
  const base = z => edge(z).x - (V ? 0.016 : 0.088) - ss(R.at(-2)[0], R.at(-1)[0], z) * (V ? 0.02 : 0.05),
    cab = zq
      .sort((a, b) => a - b)
      .map(z => {
        const y0 = yt(z) - 0.012,
          y1 = Math.max(yg(z), y0 + 0.004),
          b = base(z),
          at = y => b - (b - (hw - tum)) * Math.pow(clamp((y - y0) / (yr - y0), 0, 1), 1.12),
          re = Math.min(V ? 0.11 : 0.075, (y1 - y0) * 0.55);
        return [
          [b, y0],
          [at(mix(y0, y1 - re, 0.5)), mix(y0, y1 - re, 0.5)],
          [at(y1 - re), y1 - re],
          [at(y1) - re * 0.3, y1 - re * 0.3],
          [at(y1) - re, y1],
          [(at(y1) - re) * 0.5, y1 + 0.014],
          [0, y1 + 0.02],
        ].map(([x, y]) => [x, y, z]);
      });
  const zr0 = R[1][0],
    zr1 = R.at(-2)[0],
    K = hi ? [0, 1, 2, 3, 4, 5, 6] : [0, 2, 4, 6],
    cg = cab.map(s => K.map(j => s[j])),
    kt = K.indexOf(hi ? 3 : 2);
  M.grid(
    cg,
    (p, i, j) => {
      const z = (cg[i][0][2] + cg[i + 1][0][2]) / 2;
      return j < kt ? side(p) : z < zr0 ? rear(p) : top(p);
    },
    true,
  );
  if (V) {
    const s = cg[0],
      q = [0, 1].map(c => s.map(p => [p[0] * c, p[1], p[2]]));
    M.grid(q, rear, true);
  }
  // тъмна вътрешност: да не се вижда през калниците
  const bx = hw - 0.27;
  {
    const h = Math.min(0.85, yt(hl - 0.3) - 0.07),
      z = t.wb[0] - ar;
    M.box(0, (yb + 0.85) / 2, (z - hl + 0.275) / 2, bx * 2, 0.85 - yb, z + hl - 0.275, C.black);
    M.box(0, (yb + h) / 2, (z + hl - 0.275) / 2, bx * 2, h - yb, hl - 0.275 - z, C.black);
  }
  // колела
  const seg = hi ? 16 : 8,
    ww = V ? 0.21 : 0.2,
    X0 = hw - 0.025;
  for (const zc of t.wb) wheel(M, C.rims[t.rim], X0, r, zc, r, ww, seg, C.dark, hi);

  // къде е задната повърхност на височина y и отместване x
  const rows = sec(-hl)
      .slice(0, 8)
      .map(p => p[1]),
    fz = y => {
      let i = 0;
      while (i < 6 && y > rows[i + 1]) i++;
      return mix(face(rows[i]), face(rows[i + 1]), clamp((y - rows[i]) / (rows[i + 1] - rows[i]), 0, 1));
    };
  const at = (x, y) => {
    const ax = Math.abs(x),
      q = rc * 0.8,
      end = edge(-hl).x,
      e = ax <= end ? 1 : Math.sqrt(Math.max(0, 1 - Math.pow(1 - (hw - ax) / q, 2)));
    return y > yt(-hl) + 0.01 ? winZ(y) : ax <= end ? -hl + fz(y) - 0.045 * (1 - (ax / end) ** 2) : -hl + rc * (1 - e) + fz(y) * e * e;
  };
  const winZ = y => {
    let a = R[0][0],
      b = zr0;
    if (V && y < 2.05) return a;
    for (let i = 0; i < 12; i++) {
      const m = (a + b) / 2;
      yg(m) < y ? (a = m) : (b = m);
    }
    return a;
  };
  const lay = (q, k, o, off = 0.007) => {
    const c = q.reduce((s, p) => [s[0] + p[0] / q.length, s[1] + p[1] / q.length], [0, 0]),
      f = ([x, y]) => [x, y, at(x, y) - off, ...uv(o, 0.1, 0.1)];
    for (let i = 0; i < q.length; i++) {
      const a = q[i],
        b = q[(i + 1) % q.length];
      M.tri2(f(c), f(b), f(a), k);
    }
  };
  const lm = LAMPS[t.id];
  for (const [q, k] of lm.on) lay(q, k, k === STOP ? C.red : C.amber, hi ? 0.008 : 0.016);
  if (lm.third && hi) {
    const [, y, w] = lm.third,
      z = at(0, y) - 0.012,
      zz = at(0, y + 0.022) - 0.012,
      e = [0.1, 0.1];
    M.quad(
      [-w / 2, y, z, ...uv(C.red, ...e)],
      [-w / 2, y + 0.022, zz, ...uv(C.red, ...e)],
      [w / 2, y + 0.022, zz, ...uv(C.red, ...e)],
      [w / 2, y, z, ...uv(C.red, ...e)],
      STOP,
    );
  }
  const nose = (x, y) => {
    // къде е предната повърхност
    const ax = Math.abs(x),
      q = fr * 0.8,
      end = edge(hl).x,
      e = ax <= end ? 1 : Math.sqrt(Math.max(0, 1 - Math.pow(1 - (hw - 0.035 - ax) / q, 2))),
      k = e * e;
    return (
      hl -
      fr * (1 - e) +
      (-k * (0.02 + 0.1 * ss(0.45, yt(hl), y)) + k * 0.03 * (1 - ss(yb, 0.5, y))) +
      (ax <= end ? 0.045 * (1 - (ax / end) ** 2) : 0)
    );
  };
  {
    // фарове
    const lf = NOSES[t.id],
      f = uv(C.white, 0.1, 0.1),
      [cx, cy] = lf.c,
      q = lf.lamp.map(([x, y]) => [cx + (x - cx) * 0.8, cy + (y - cy) * 0.72]),
      at3 = ([x, y]) => [x, y, nose(x, y) + (hi ? 0.012 : 0.03), ...f];
    for (let i = 0; i < q.length; i++) M.tri2(at3([cx, cy]), at3(q[i]), at3(q[(i + 1) % q.length]), FRONT);
    if (hi) {
      const o = C.plate,
        y0 = lf.plate;
      M.quad(
        ...[
          [-0.26, y0 - 0.056, 0, 0],
          [0.26, y0 - 0.056, 1, 0],
          [0.26, y0 + 0.056, 1, 1],
          [-0.26, y0 + 0.056, 0, 1],
        ].map(([x, y, U, Q]) => [x, y, nose(0.2, y) + 0.024, ...uv(o, U * o.w, Q * o.h)]),
        VARI,
        [o.n, o.dv],
      );
    }
  }
  const decal = (o, x0, x1, y0, y1, off = 0.012) => {
    const q = [
      [x1, y0, 0, 0],
      [x1, y1, 0, 1],
      [x0, y1, 1, 1],
      [x0, y0, 1, 0],
    ].map(([x, y, U, Q]) => [x, y, at(x, y) - off, ...uv(o, U * o.w, Q * o.h)]);
    M.quad(q[3], q[2], q[1], q[0], VARI, [o.n, o.dv]);
  };
  if (hi) {
    decal(C.plate, -0.26, 0.26, t.plate - 0.056, t.plate + 0.056, 0.02);
    // огледала
    const mz = V ? 1.45 : R.at(-1)[0] - 0.36,
      my = V ? 1.36 : yt(mz) + 0.085,
      mx = hw + (V ? 0.1 : 0.055),
      mw = V ? 0.2 : 0.19,
      mh = V ? 0.3 : 0.125;
    for (const s of [1, -1]) {
      ball(M, s * mx, my, mz, mw / 2, mh / 2, 0.085, V || t.clad || t.retro ? C.black : C.paint);
      M.quad(
        ...[
          [-1, -1],
          [-1, 1],
          [1, 1],
          [1, -1],
        ].map(([a, b]) => [s * mx + a * mw * 0.38, my + b * mh * 0.36, mz - 0.074, ...uv(C.chrome, 0.1, 0.1)]),
      );
      M.box(s * (hw - 0.04), my - mh * 0.32, mz + 0.02, 0.16, 0.035, 0.06, C.black);
    }
    if (t.lip) {
      // малък спойлер над стъклото
      const z = zr0,
        y = yg(z),
        x = hw - tum - 0.03;
      M.quad2(
        [0, y + 0.04, z - 0.125, ...uv(C.paint, 0.1, 0.1)],
        [0, y + 0.045, z + 0.14, ...uv(C.paint, 0.1, 0.1)],
        [x, y + 0.028, z + 0.14, ...uv(C.paint, 0.1, 0.1)],
        [x, y + 0.018, z - 0.1, ...uv(C.paint, 0.1, 0.1)],
      );
      M.quad2(
        [0, y + 0.01, z - 0.115, ...uv(C.black, 0.1, 0.1)],
        [0, y + 0.04, z - 0.125, ...uv(C.black, 0.1, 0.1)],
        [x, y + 0.018, z - 0.1, ...uv(C.black, 0.1, 0.1)],
        [x, y - 0.01, z - 0.09, ...uv(C.black, 0.1, 0.1)],
      );
    }
    if (t.rails) {
      // релси по извивката на покрива
      const e = uv(t.clad ? C.chrome : C.black, 0.1, 0.1),
        x = hw - tum - 0.03,
        q = [0, 0.06, 0.35, 0.65, 0.94, 1].map((f, i) => {
          const z = mix(zr0 + 0.22, zr1 - 0.16, f),
            y = yg(z) + (i % 5 ? 0.045 : -0.02);
          return [
            [x + 0.018, y - 0.05, z],
            [x + 0.014, y, z],
            [x - 0.014, y, z],
            [x - 0.018, y - 0.05, z],
          ];
        });
      M.grid(q, () => e, true);
    }
    if (t.fin) M.box(0, H + 0.035, zr0 + 0.25, 0.03, 0.075, 0.17, C.paint);
    if (t.exhaust)
      for (const s of [1, -1]) M.box(s * 0.585, 0.262, at(0.58, 0.27) + 0.058, 0.13, 0.042, 0.14, { side: C.chrome, top: C.chrome, back: C.dark });
  }
  if (t.rack) cargo(M, C, H, hi);
  if (V) {
    // надпис на фирмата отстрани и на лявата врата отзад
    for (const s of [1, -1]) {
      const o = C.van,
        X = hw + 0.006,
        q = [
          [-2.42, 1.3, 0, 0],
          [-0.92, 1.3, 1, 0],
          [-0.92, 1.3 + 0.42, 1, 1],
          [-2.42, 1.72, 0, 1],
        ].map(([z, y, U, Q]) => [s * (X - (y - 1.18) * 0.085), y, z, ...uv(o, (s > 0 ? 1 - U : U) * o.w, Q * o.h)]);
      s > 0 ? M.quad(q[0], q[3], q[2], q[1], VARI, [o.n, o.dv]) : M.quad(q[0], q[1], q[2], q[3], VARI, [o.n, o.dv]);
    }
    decal(C.van, -0.8, -0.06, 0.8, 1.0, 0.01);
  }
  if (extra === 'taxi') {
    const y = H + 0.1;
    M.box(0, y, -0.15, 0.62, 0.17, 0.2, { side: C.black, top: C.black, back: C.taxi });
  }
  return M.done();
}

function ball(M, x, y, z, a, b, c, o) {
  // сплеснат елипсоид: корпус на огледало
  const g = [],
    e = uv(o, 0.1, 0.1);
  for (let i = 0; i <= 5; i++) {
    const u = mix(-1, 1, i / 5),
      r = Math.sqrt(1 - Math.min(1, Math.abs(u)) ** 3.2),
      row = [];
    for (let j = 0; j <= 8; j++) {
      const f = (j / 8) * 2 * PI;
      row.push([x + Math.cos(f) * a * (0.55 + 0.45 * r), y + Math.sin(f) * b * (0.55 + 0.45 * r), z + u * c * (u < 0 ? 0.85 : 1.1)]);
    }
    g.push(row);
  }
  M.grid(g, () => e, true, false);
  const l = g.at(-1);
  for (let j = 0; j < 8; j++) M.tri([x, y, z + c * 1.2, ...e], [...l[j + 1], ...e], [...l[j], ...e].slice(0, 5));
}

function wheel(M, o, X0, yc, zc, r, w, seg, dark, hi) {
  const c = [yc, zc],
    e = uv(dark, 0.1, 0.1),
    D = r * 2;
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * 2 * PI,
      b = ((i + 1) / seg) * 2 * PI,
      q = (x, f, k) => [x, yc + Math.sin(f) * k, zc + Math.cos(f) * k],
      F = (x, f, k) => [...q(x, f, k), ...uv(o, 0.5 + (Math.cos(f) * k) / D, 0.5 + (Math.sin(f) * k) / D)];
    M.tri2([X0 - (hi ? 0.03 : 0), yc, zc, ...uv(o, 0.5, 0.5)], F(X0, b, r * 0.97), F(X0, a, r * 0.97), WHEEL, c);
    M.quad2([...q(X0, b, r * 0.97), ...e], [...q(X0 - 0.02, b, r), ...e], [...q(X0 - 0.02, a, r), ...e], [...q(X0, a, r * 0.97), ...e], WHEEL, c);
    M.quad2([...q(X0 - 0.02, b, r), ...e], [...q(X0 - w, b, r), ...e], [...q(X0 - w, a, r), ...e], [...q(X0 - 0.02, a, r), ...e], WHEEL, c);
    M.tri2([X0 - w, yc, zc, ...e], [...q(X0 - w, a, r), ...e], [...q(X0 - w, b, r), ...e], WHEEL, c);
  }
}

function cargo(M, C, H, hi) {
  // багажник на покрива: куфари, маса с краката нагоре, чували
  const y = H + 0.07;
  if (hi) {
    for (const s of [1, -1]) M.box(s * 0.52, y, -0.35, 0.03, 0.03, 1.35, C.grey);
    for (let i = 0; i < 5; i++) M.box(0, y, -0.95 + i * 0.3, 1.06, 0.025, 0.03, C.grey);
    for (const s of [1, -1]) for (const z of [-0.85, 0.15]) M.box(s * 0.52, y - 0.05, z, 0.03, 0.1, 0.03, C.grey);
  }
  M.box(-0.22, y + 0.13, -0.55, 0.56, 0.22, 0.78, C.blue);
  M.box(0.27, y + 0.11, -0.62, 0.34, 0.18, 0.6, C.wood);
  M.box(0.24, y + 0.27, -0.58, 0.3, 0.13, 0.52, C.sack);
  M.box(-0.18, y + 0.31, -0.5, 0.44, 0.15, 0.58, C.tarp);
  M.box(0.12, y + 0.12, 0.1, 0.72, 0.2, 0.34, C.sack);
  if (hi)
    for (const [z, h] of [
      [-0.72, 0.4],
      [-0.36, 0.4],
      [0.12, 0.235],
    ]) {
      M.box(0, y + h, z, 1.04, 0.014, 0.035, C.dark);
      for (const s of [1, -1]) M.box(s * 0.515, y + h / 2, z, 0.014, h, 0.035, C.dark);
    }
}

// ---------------------------------------------------------------- камион и автобус
function truck(P, C) {
  const L = 9.4,
    W = 2.48,
    y0 = 1.12,
    y1 = 3.72,
    z0 = -4.66,
    z1 = 2.02,
    A = {};
  // каросерия отстрани: ребра, отражателна лента, долна греда
  P.on((A.side = P.slot(z1 - z0, y1 - y0, 60)), '#ece9e2', [0, 0.5, 0]);
  const LL = z1 - z0,
    HH = y1 - y0;
  P.shade(
    [
      [0, 0],
      [LL, 0],
      [LL, HH],
      [0, HH],
    ],
    [0, HH],
    [0, 0],
    [
      [0, 'rgba(0,0,0,0)'],
      [1, 'rgba(0,0,0,.22)'],
    ],
  );
  for (let i = 1; i < 12; i++)
    P.line(
      [
        [(i / 12) * LL, 0.12],
        [(i / 12) * LL, HH - 0.1],
      ],
      0.018,
      '#c9c5bb',
    );
  P.rect(0, 0, LL, 0.12, '#6f757c', TIN);
  P.rect(0, HH - 0.1, LL, 0.1, '#8d939a', TIN);
  for (let i = 0; i < 9; i++) P.rect(0.15 + i * 0.74, 0.025, 0.42, 0.055, i % 2 ? '#f3f3f0' : '#c41a12', LENS);
  // вратите отзад
  P.on((A.rear = P.slot(W, HH, 118)), '#ece9e2', [0, 0.5, 0]);
  P.shade(
    [
      [0, 0],
      [W, 0],
      [W, HH],
      [0, HH],
    ],
    [0, HH],
    [0, 0],
    [
      [0, 'rgba(0,0,0,0)'],
      [1, 'rgba(0,0,0,.25)'],
    ],
  );
  P.line(
    [
      [0.04, 0.05],
      [W - 0.04, 0.05],
      [W - 0.04, HH - 0.05],
      [0.04, HH - 0.05],
    ],
    0.09,
    '#80868d',
    TIN,
    true,
  );
  P.line(
    [
      [W / 2, 0.08],
      [W / 2, HH - 0.08],
    ],
    0.03,
    '#3c4046',
    PLAST,
  );
  for (const x of [0.42, 0.92, W - 0.92, W - 0.42]) {
    // заключващи лостове
    P.line(
      [
        [x, 0.12],
        [x, HH - 0.12],
      ],
      0.04,
      '#aeb4ba',
      TIN,
    );
    for (const y of [0.22, 1.05, HH - 0.22]) P.rect(x - 0.05, y - 0.035, 0.1, 0.07, '#5d636a', TIN, 0.01);
    P.rect(x - (x < W / 2 ? 0.02 : 0.24), 0.92, 0.26, 0.045, '#7b8188', TIN, 0.01);
  }
  for (const x of [0.1, W - 0.1]) for (const y of [0.35, 0.95, 1.55, 2.15]) P.rect(x - 0.055, y, 0.11, 0.1, '#5d636a', TIN, 0.015);
  for (const s of [0.16, W - 0.16 - 0.5])
    for (let i = 0; i < 1; i++) {
      P.rect(s, 0.135, 0.5, 0.055, '#c41a12', LENS);
      P.rect(s + 0.16, 0.135, 0.17, 0.055, '#f3f3f0', LENS);
    }
  P.disc(0.58, 1.62, 0.115, '#f7f7f4', FLAT);
  P.ring(0.58, 1.62, 0.1, 0.024, '#c41a12', FLAT);
  P.text('90', 0.58, 1.62, 0.12, '#15171b', null, 0.15, '900');
  // кабината отстрани и отпред
  const cz0 = 2.22,
    cz1 = 4.7,
    cy0 = 0.55,
    cy1 = 3.06;
  P.on((A.cab = P.slot(cz1 - cz0, cy1 - cy0, 82)));
  P.shade(
    [
      [0, 0],
      [2.5, 0],
      [2.5, 2.5],
      [0, 2.5],
    ],
    [0, 1.0],
    [0, 0],
    [
      [0, 'rgba(0,0,0,0)'],
      [1, 'rgba(0,0,0,.4)'],
    ],
  );
  P.fill(
    [
      [0.98, 1.36],
      [2.24, 1.3],
      [2.08, 2.06],
      [0.98, 2.06],
    ],
    '#0b0c0f',
    PLAST,
  );
  P.fill(
    [
      [1.02, 1.4],
      [2.18, 1.34],
      [2.04, 2.02],
      [1.02, 2.02],
    ],
    '#0b1016',
    GLASS,
  );
  P.line(
    [
      [0.94, 0.52],
      [0.94, 2.12],
      [2.12, 2.12],
      [2.3, 1.28],
      [2.28, 0.52],
    ],
    0.018,
    '#3d3d40',
    PAINT,
  );
  P.rect(1.02, 1.14, 0.24, 0.045, '#17181b', PLAST, 0.02);
  P.rect(0, 0, 2.48, 0.3, '#16171a', PLAST);
  P.disc(1.33, -0.05, 0.66, '#08080a', PLAST);
  P.rect(0.12, 1.55, 0.5, 0.36, '#0b1016', GLASS, 0.05);
  P.on((A.face = P.slot(1.24, cy1 - cy0 + 0.04, 118)), '#ffffff', PAINT, true);
  P.shade(
    [
      [0, 0],
      [1.24, 0],
      [1.24, 2.5],
      [0, 2.5],
    ],
    [0, 1.1],
    [0, 0],
    [
      [0, 'rgba(0,0,0,0)'],
      [1, 'rgba(0,0,0,.35)'],
    ],
  );
  P.fill(
    [
      [0, 1.24],
      [1.12, 1.24],
      [1.06, 2.1],
      [0, 2.14],
    ],
    '#0a0b0e',
    PLAST,
  );
  P.fill(
    [
      [0, 1.29],
      [1.07, 1.29],
      [1.02, 2.05],
      [0, 2.09],
    ],
    '#0b1016',
    GLASS,
  );
  P.rect(0.3, 1.27, 0.34, 0.34, '#1b222b', null, 0.06); // седалки и шофьор
  P.disc(0.47, 1.74, 0.11, '#241d1c');
  P.line(
    [
      [0.1, 1.3],
      [0.72, 1.4],
    ],
    0.018,
    '#060708',
    PLAST,
  );
  P.fill(
    [
      [0, 2.16],
      [1.1, 2.13],
      [1.08, 2.27],
      [0, 2.3],
    ],
    '#17181c',
    PLAST,
  );
  P.fill(
    [
      [0, 0.52],
      [0.82, 0.52],
      [0.9, 1.1],
      [0, 1.12],
    ],
    '#101115',
    PLAST,
  );
  for (let i = 0; i < 7; i++)
    P.line(
      [
        [0, 0.58 + i * 0.078],
        [0.8 + i * 0.012, 0.58 + i * 0.078],
      ],
      0.024,
      '#9aa1a9',
      TIN,
    );
  P.rect(0, 0, 1.24, 0.44, '#1b1c20', PLAST);
  P.rect(0, 0.02, 0.62, 0.1, '#0a0a0c', PLAST);
  P.fill(
    [
      [0.64, 0.14],
      [1.14, 0.16],
      [1.14, 0.36],
      [0.68, 0.34],
    ],
    '#0c0d10',
    PLAST,
  );
  P.fill(
    [
      [0.67, 0.165],
      [1.11, 0.185],
      [1.11, 0.335],
      [0.7, 0.315],
    ],
    '#cfd7de',
    LENS,
  );
  for (const x of [0.8, 0.98]) {
    P.disc(x, 0.25, 0.062, '#8f9aa5', LENS);
    P.disc(x, 0.25, 0.042, '#f4f8fb', LENS);
  }
  P.rect(1.04, 0.52, 0.08, 0.16, '#d98316', LENS, 0.01);
  P.disc(0, 1.17, 0.055, '#cfd4d9', CHROME);
  const cb = P.slot(0.2, 0.2, 60);
  P.on(cb, '#ffffff', PAINT);

  const make = hi => {
    const M = new Soup(),
      hw = W / 2,
      S = p => uv(A.side, p[2] - z0, p[1] - y0),
      B = p => uv(A.rear, hw - p[0], p[1] - y0),
      e = uv(C.off, 0.1, 0.1),
      put = (f, ...q) => q.map(p => [...p, ...f(p)]);
    M.quad(...put(B, [-hw, y0, z0], [-hw, y1, z0], [hw, y1, z0], [hw, y0, z0]));
    M.quad(...put(S, [hw, y0, z0], [hw, y1, z0], [hw, y1, z1], [hw, y0, z1]));
    M.quad(...put(S, [-hw, y0, z0], [-hw, y0, z1], [-hw, y1, z1], [-hw, y1, z0]));
    M.quad([-hw, y1, z0, ...e], [-hw, y1, z1, ...e], [hw, y1, z1, ...e], [hw, y1, z0, ...e]);
    M.quad([-hw, y0, z1, ...e], [hw, y0, z1, ...e], [hw, y1, z1, ...e], [-hw, y1, z1, ...e]);
    for (const s of [1, -1]) {
      const o = C.truck,
        x = s * (hw + 0.006),
        q = [
          [z0 + 0.55, 1.95, 0, 0],
          [z1 - 0.55, 1.95, 1, 0],
          [z1 - 0.55, 3.42, 1, 1],
          [z0 + 0.55, 3.42, 0, 1],
        ].map(([z, y, U, Q]) => [x, y, z, ...uv(o, (s > 0 ? 1 - U : U) * o.w, Q * o.h)]);
      s > 0 ? M.quad(q[0], q[3], q[2], q[1], VARI, [o.n, o.dv]) : M.quad(q[0], q[1], q[2], q[3], VARI, [o.n, o.dv]);
    }
    // рама, броня, калобрани, кош и резервоар
    M.box(0, 0.94, -0.2, 1.0, 0.3, 8.6, C.black);
    M.box(0, 0.62, z0 + 0.16, 2.34, 0.17, 0.11, C.black);
    if (hi) {
      for (let i = 0; i < 6; i++) M.box(-0.98 + i * 0.392, 0.62, z0 + 0.098, 0.22, 0.13, 0.012, i % 2 ? C.off : C.red);
      for (const s of [1, -1]) {
        M.box(s * 0.55, 0.8, z0 + 0.2, 0.08, 0.34, 0.08, C.black);
        M.box(s * 0.98, 0.92, z0 + 0.1, 0.44, 0.2, 0.06, C.black);
        M.box(s * 0.93, 0.56, z0 + 0.62, 0.52, 0.62, 0.025, C.dark);
        for (const y of [0.66, 0.92]) M.box(s * 1.16, y, -0.1, 0.04, 0.13, 2.9, C.grey);
        for (const z of [-1.2, 1.0]) M.box(s * 1.12, 0.82, z, 0.05, 0.5, 0.06, C.black);
        for (const y of [y1 - 0.06, y0 + 0.2]) M.box(s * 1.17, y, z0 - 0.01, 0.07, 0.06, 0.03, C.red, STOP);
      }
      M.quad(
        ...[
          [-0.26, 0.86, 0, 0],
          [-0.26, 0.972, 0, 1],
          [0.26, 0.972, 1, 1],
          [0.26, 0.86, 1, 0],
        ].map(([x, y, U, Q]) => [x, y, z0 + 0.092, ...uv(C.plate, (1 - U) * C.plate.w, Q * C.plate.h)]),
        VARI,
        [C.plate.n, C.plate.dv],
      );
    }
    const lz = z0 + 0.062;
    for (const s of [1, -1]) {
      const q = (a, b, k, o) => {
        const [l, h] = s > 0 ? [a, b] : [-b, -a],
          f = uv(o, 0.1, 0.1);
        M.quad([l, 0.845, lz, ...f], [l, 0.995, lz, ...f], [h, 0.995, lz, ...f], [h, 0.845, lz, ...f], k);
      };
      q(0.96, 1.18, STOP, C.red);
      q(0.86, 0.95, s > 0 ? LEFT : RIGHT, C.amber);
    }
    // кабина: заоблени ръбове отпред
    const cx = 1.22,
      K = p => uv(A.cab, p[2] - cz0, p[1] - cy0),
      pf = [
        [cz0, cy0, cx],
        [cz0, cy1 - 0.08, cx],
        [cz0 + 0.1, cy1, cx - 0.06],
        [cz1 - 0.75, cy1, cx - 0.06],
        [cz1 - 0.3, cy1 - 0.3, cx - 0.05],
        [cz1 - 0.02, 1.95, cx - 0.03],
        [cz1, 1.1, cx - 0.02],
        [cz1 - 0.02, cy0, cx - 0.02],
      ],
      g = pf.map(([z, y, x]) => [
        [0, y, z],
        [x - 0.1, y, z],
        [x, y, z - (z > 4 ? 0.1 : 0)],
      ]);
    M.grid(g, (p, i) => (i < 3 ? uv(cb, 0.1, 0.1) : uv(A.face, Math.abs(p[0]), p[1] - cy0)), false);
    for (const s of [1, -1]) {
      const c = [s * cx, 1.7, 3.3];
      for (let i = 0; i < g.length; i++) {
        const a = g[i][2],
          b = g[(i + 1) % g.length][2],
          A2 = [s * a[0], a[1], a[2]],
          B2 = [s * b[0], b[1], b[2]];
        const q = [c, A2, B2].map(p => [...p, ...K(p)]);
        s > 0 ? M.tri(q[0], q[1], q[2]) : M.tri(q[0], q[2], q[1]);
      }
    }
    if (hi) {
      M.box(0, cy1 + 0.3, 2.95, 2.1, 0.56, 0.9, C.paint);
      for (const s of [1, -1]) M.box(s * 1.42, 2.25, 4.45, 0.16, 0.62, 0.1, C.black);
      {
        const o = C.plate;
        M.quad(
          ...[
            [-0.26, 0.6, 0, 0],
            [0.26, 0.6, 1, 0],
            [0.26, 0.712, 1, 1],
            [-0.26, 0.712, 0, 1],
          ].map(([x, y, U, Q]) => [x, y, cz1 + 0.012, ...uv(o, U * o.w, Q * o.h)]),
          VARI,
          [o.n, o.dv],
        );
      }
    }
    {
      const f = uv(C.white, 0.1, 0.1);
      M.quad2(
        ...[
          [0.7, 0.735],
          [1.08, 0.752],
          [1.08, 0.868],
          [0.73, 0.848],
        ].map(([x, y]) => [x, y, cz1 + (hi ? 0.006 : 0.02), ...f]),
        FRONT,
      );
    }
    for (const zc of [3.55, -2.35, -3.62]) wheel(M, C.rims[4], 1.2, 0.5, zc, 0.5, zc > 0 ? 0.3 : 0.55, hi ? 16 : 8, C.dark, hi);
    return M.done();
  };
  return [make(true), make(false)];
}

function bus(P, C) {
  const L = 11,
    W = 2.5,
    H = 3.28,
    hl = L / 2,
    hw = W / 2,
    yb = 0.34,
    A = {},
    G = '#0b1016';
  P.on((A.side = P.slot(L, H + 0.04, 68)));
  P.shade(
    [
      [0, 0],
      [L, 0],
      [L, H],
      [0, H],
    ],
    [0, 1.2],
    [0, yb],
    [
      [0, 'rgba(0,0,0,0)'],
      [1, 'rgba(0,0,0,.40)'],
    ],
  );
  P.fill(
    [
      [0.16, 1.62],
      [L - 0.1, 1.62],
      [L - 0.34, 2.86],
      [0.34, 2.86],
    ],
    '#0b0c0f',
    PLAST,
  );
  for (let i = 0; i < 7; i++) {
    const a = 0.3 + i * 1.44,
      b = a + 1.38;
    P.fill(
      [
        [a, 1.68],
        [b, 1.68],
        [b, 2.78],
        [a, 2.78],
      ],
      G,
      GLASS,
    );
    P.rect(a + 0.22, 1.68, 0.3, 0.5, '#1c232c', null, 0.08);
    P.rect(a + 0.86, 1.68, 0.3, 0.5, '#1c232c', null, 0.08);
    if (i % 2) P.disc(a + 1.02, 2.28, 0.12, '#2a2220');
  }
  P.shade(
    [
      [0.3, 1.62],
      [L - 0.2, 1.62],
      [L - 0.3, 2.86],
      [0.3, 2.86],
    ],
    [0, 2.9],
    [2.4, 1.6],
    [
      [0, 'rgba(255,255,255,.10)'],
      [1, 'rgba(255,255,255,0)'],
    ],
  );
  P.fill(
    [
      [0, 1.02],
      [L * 0.55, 1.02],
      [L * 0.7, 1.4],
      [L, 1.4],
      [L, 1.52],
      [L * 0.68, 1.52],
      [L * 0.52, 1.14],
      [0, 1.14],
    ],
    '#d3261c',
    [0, 0.34, 0],
  );
  P.fill(
    [
      [0, 1.18],
      [L * 0.5, 1.18],
      [L * 0.66, 1.56],
      [L, 1.56],
      [L, 1.59],
      [L * 0.655, 1.59],
      [L * 0.495, 1.21],
      [0, 1.21],
    ],
    '#1b2436',
    [0, 0.34, 0],
  );
  for (let i = 0; i < 6; i++)
    P.line(
      [
        [3.0 + i * 0.98, 0.46],
        [3.0 + i * 0.98, 0.98],
      ],
      0.014,
      '#4a4a4e',
      PAINT,
    );
  P.line(
    [
      [2.9, 0.98],
      [8.0, 0.98],
    ],
    0.014,
    '#4a4a4e',
    PAINT,
  );
  P.text('SIXTH GEAR', 2.3, 0.74, 0.34, '#1b2436', [0, 0.4, 0], 2.4, 'italic 900');
  for (const z of [3.6, -3.3]) P.disc(z + hl, 0.49, 0.6, '#08080a', PLAST);
  P.rect(0, yb - 0.02, L, 0.1, '#16171a', PLAST);
  P.on((A.rear = P.slot(hw + 0.02, H + 0.04, 150)), '#ffffff', PAINT, true);
  P.shade(
    [
      [0, 0],
      [hw, 0],
      [hw, H],
      [0, H],
    ],
    [0, 1.1],
    [0, yb],
    [
      [0, 'rgba(0,0,0,0)'],
      [1, 'rgba(0,0,0,.38)'],
    ],
  );
  P.fill(
    [
      [0, 1.98],
      [hw - 0.16, 1.98],
      [hw - 0.24, 2.92],
      [0, 2.92],
    ],
    '#0b0c0f',
    PLAST,
  );
  P.fill(
    [
      [0, 2.03],
      [hw - 0.21, 2.03],
      [hw - 0.28, 2.66],
      [0, 2.66],
    ],
    G,
    GLASS,
  );
  P.shade(
    [
      [0, 2.03],
      [hw - 0.21, 2.03],
      [hw - 0.28, 2.66],
      [0, 2.66],
    ],
    [0, 2.7],
    [0.5, 2.0],
    [
      [0, 'rgba(255,255,255,.13)'],
      [0.6, 'rgba(255,255,255,0)'],
      [1, 'rgba(255,255,255,0)'],
    ],
  );
  P.line(
    [
      [0, 1.9],
      [hw - 0.24, 1.9],
      [hw - 0.24, 0.86],
      [0, 0.86],
    ],
    0.016,
    '#3d3d40',
    PAINT,
  ); // капак на двигателя с решетки
  P.rect(0, 1.18, hw - 0.34, 0.44, '#101114', PLAST, 0.02);
  for (let i = 0; i < 9; i++)
    P.line(
      [
        [0, 1.215 + i * 0.047],
        [hw - 0.36, 1.215 + i * 0.047],
      ],
      0.016,
      '#33363c',
      PLAST,
    );
  P.rect(0, yb - 0.02, hw + 0.02, 0.3, '#17181c', PLAST);
  P.fill(
    [
      [0, 1.7],
      [hw, 1.7],
      [hw, 1.8],
      [0, 1.8],
    ],
    '#d3261c',
    [0, 0.34, 0],
  );
  P.rect(hw - 0.205, 0.92, 0.165, 0.86, '#141518', PLAST, 0.04);
  for (const [y, c] of [
    [1.01, '#8d120c'],
    [1.21, '#8d120c'],
    [1.41, '#c96a12'],
    [1.61, '#e6e9ec'],
  ])
    P.disc(hw - 0.122, y, 0.07, c, LENS);
  for (const x of [hw - 0.4]) P.rect(x, 0.5, 0.26, 0.05, '#b81a10', LENS);
  P.rect(0, 0.635, 0.3, 0.16, 'rgba(0,0,0,.4)', null, 0.02);
  P.on((A.front = P.slot(hw + 0.02, H + 0.04, 118)), '#ffffff', PAINT, true);
  P.shade(
    [
      [0, 0],
      [hw, 0],
      [hw, H],
      [0, H],
    ],
    [0, 1.0],
    [0, yb],
    [
      [0, 'rgba(0,0,0,0)'],
      [1, 'rgba(0,0,0,.35)'],
    ],
  );
  P.fill(
    [
      [0, 1.18],
      [hw + 0.02, 1.24],
      [hw + 0.02, 2.98],
      [0, 3.04],
    ],
    '#0a0b0e',
    PLAST,
  );
  P.fill(
    [
      [0, 1.24],
      [hw - 0.05, 1.29],
      [hw - 0.08, 2.62],
      [0, 2.66],
    ],
    G,
    GLASS,
  );
  P.rect(0.34, 1.22, 0.42, 0.4, '#1b222b', null, 0.07);
  P.disc(0.55, 1.8, 0.13, '#241d1c');
  P.line(
    [
      [0.04, 1.26],
      [0.86, 1.52],
    ],
    0.02,
    '#060708',
    PLAST,
  );
  P.fill(
    [
      [0, 0.98],
      [hw, 0.98],
      [hw, 1.08],
      [0, 1.08],
    ],
    '#d3261c',
    [0, 0.34, 0],
  );
  P.rect(0, yb - 0.02, hw + 0.02, 0.24, '#17181c', PLAST);
  P.rect(0, 0.6, 0.46, 0.13, '#101115', PLAST, 0.02);
  P.fill(
    [
      [0.66, 0.62],
      [1.14, 0.66],
      [1.14, 0.92],
      [0.72, 0.88],
    ],
    '#0c0d10',
    PLAST,
  );
  P.fill(
    [
      [0.69, 0.65],
      [1.11, 0.69],
      [1.11, 0.89],
      [0.75, 0.85],
    ],
    '#cfd7de',
    LENS,
  );
  for (const x of [0.82, 1.0]) {
    P.disc(x, 0.77, 0.068, '#8f9aa5', LENS);
    P.disc(x, 0.77, 0.046, '#f4f8fb', LENS);
  }
  P.disc(0, 0.86, 0.06, '#cfd4d9', CHROME);
  const led = P.slot(1.5, 0.24, 170);
  P.on(led, '#08090a', PLAST);
  P.text(lang() === 'bg' ? '7 ПРЕДЕЛА' : '7 DOWNTOWN', 0.75, 0.12, 0.2, '#ffb12a', null, 1.4, '900');

  const make = hi => {
    const M = new Soup(),
      rc = 0.3,
      zs = [],
      q = hi ? [0, 0.4, 0.7, 0.9, 1] : [0, 0.75, 1],
      edge = z => {
        const e = Math.max(0, (Math.abs(z) - hl + rc) / rc);
        return hw - rc * 0.72 * (1 - Math.sqrt(Math.max(0, 1 - e * e)));
      };
    for (const k of q) zs.push(-hl + rc * (1 - k), hl - rc * (1 - k));
    const ar = 0.56,
      arch = z => {
        for (const c of [3.6, -3.3]) {
          const d = Math.abs(z - c);
          if (d < ar) return 0.49 + Math.sqrt(ar * ar - d * d);
        }
        return 0;
      };
    for (const c of [3.6, -3.3]) for (const k of hi ? [-1, -0.9, -0.6, 0, 0.6, 0.9, 1] : [-1, -0.7, 0.7, 1]) zs.push(c + ar * k);
    zs.sort((a, b) => a - b);
    const g = zs.map(z => {
      const x = edge(z),
        a = arch(z),
        Y = y => Math.max(y, a);
      return [
        [x - 0.16, Y(yb)],
        [x - 0.01, Y(yb + 0.02)],
        [x, Math.max(1.3, a + 0.02)],
        [x - 0.045, 2.75],
        [x - 0.085, 3.08],
        [x - 0.2, H - 0.04],
        [x - 0.42, H],
        [0, H + 0.03],
      ].map(([a2, b]) => [a2, b, z]);
    });
    const side = p => uv(A.side, p[2] + hl, p[1]),
      rear = p => uv(A.rear, Math.abs(p[0]), p[1]),
      pt = () => uv(C.paint, 0.1, 0.1);
    M.grid(
      g,
      (p, i, j) =>
        !j
          ? uv(C.dark, 0.1, 0.1)
          : j >= 5
            ? pt()
            : zs[i + 1] < -hl + rc * 0.31
              ? rear(p)
              : zs[i] > hl - rc * 0.31
                ? uv(A.front, Math.abs(p[0]), p[1])
                : side(p),
      true,
    );
    M.grid(
      [0, 0.5, 1].map(c => g[0].map(p => [p[0] * c, p[1], p[2] - 0.04 * (1 - c * c)])),
      rear,
      true,
    );
    M.grid(
      [0, 1].map(c => g.at(-1).map(p => [p[0] * c, p[1], p[2] + 0.05 * (1 - c * c)])),
      p => uv(A.front, Math.abs(p[0]), p[1]),
      false,
    );
    M.box(0, 0.75, 0, 1.9, 0.8, L - 0.7, C.black);
    const z = -hl - 0.045,
      F = (o, x0, x1, y0, y1, d, k = 0, w) =>
        M.quad(
          ...[
            [x0, y0, 0, 0],
            [x0, y1, 0, 1],
            [x1, y1, 1, 1],
            [x1, y0, 1, 0],
          ].map(([x, y, U, Q]) => [x, y, z - d, ...uv(o, (1 - U) * o.w, Q * o.h)]),
          k,
          w,
        );
    F(led, -0.75, 0.75, 2.7, 2.92, 0.01);
    if (hi) F(C.plate, -0.26, 0.26, 0.66, 0.772, 0.012, VARI, [C.plate.n, C.plate.dv]);
    for (const s of [1, -1])
      for (const [y, o, k] of [
        [1.01, C.red, STOP],
        [1.21, C.red, STOP],
        [1.41, C.amber, s > 0 ? LEFT : RIGHT],
      ]) {
        const cx = s * (hw - 0.122),
          n = hi ? 10 : 6,
          zz = -hl + 0.012,
          e = uv(o, 0.1, 0.1); // светят кръговете
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 2 * PI,
            b = ((i + 1) / n) * 2 * PI;
          M.tri(
            [cx, y, zz - 0.03, ...e],
            [cx + Math.cos(b) * 0.058, y + Math.sin(b) * 0.058, zz - 0.022, ...e],
            [cx + Math.cos(a) * 0.058, y + Math.sin(a) * 0.058, zz - 0.022, ...e],
            k,
          );
        }
      }
    {
      const f = uv(C.white, 0.1, 0.1);
      M.quad2(
        ...[
          [0.74, 0.69],
          [1.02, 0.71],
          [1.02, 0.85],
          [0.78, 0.835],
        ].map(([x, y]) => [x, y, hl + 0.05 * (1 - x / 1.034) + (hi ? 0.008 : 0.02), ...f]),
        FRONT,
      );
    }
    {
      const o = led,
        zf = hl + 0.065;
      M.quad(
        ...[
          [-0.62, 2.72, 0, 0],
          [0.62, 2.72, 1, 0],
          [0.62, 2.92, 1, 1],
          [-0.62, 2.92, 0, 1],
        ].map(([x, y, U, Q]) => [x, y, zf, ...uv(o, U * o.w, Q * o.h)]),
      );
    }
    if (hi) {
      const o = C.plate;
      M.quad(
        ...[
          [-0.26, 0.46, 0, 0],
          [0.26, 0.46, 1, 0],
          [0.26, 0.572, 1, 1],
          [-0.26, 0.572, 0, 1],
        ].map(([x, y, U, Q]) => [x, y, hl + 0.062, ...uv(o, U * o.w, Q * o.h)]),
        VARI,
        [o.n, o.dv],
      );
    }
    if (hi) {
      M.box(0, H + 0.11, -1.6, 1.7, 0.2, 2.6, C.off);
      M.box(0, H + 0.09, 2.4, 0.9, 0.12, 0.9, C.off);
      for (const s of [1, -1]) M.box(s * 1.36, 2.45, hl - 0.12, 0.16, 0.5, 0.1, C.black);
    }
    for (const zc of [3.6, -3.3]) wheel(M, C.rims[4], 1.215, 0.49, zc, 0.49, 0.32, hi ? 16 : 8, C.dark, hi);
    return M.done();
  };
  return [make(true), make(false)];
}

// Какви коли има по пътя: p колко често, L дължина, w ширина, far от коя лента нататък; col: само тези цветове
// само светли и ярки цветове: сива или тъмна кола се слива с пътя и се вижда чак когато е късно
const PALE = ['#f6f4ef', '#f6f4ef', '#ffd02e', '#ff8a1f', '#ef3125', '#57bdf5', '#27cbb8', '#b4e04a', '#ff86b3', '#c3a6ff', '#ffe9a8'];
export const AUTOS = [
  { n: 'hatch', p: 0.2 },
  { n: 'sedan', p: 0.19 },
  { n: 'wagon', p: 0.11 },
  { n: 'suv', p: 0.17 },
  { n: 'retro', p: 0.06, col: ['#f3e7b8', '#7fd0ea', '#f0623c', '#aede74', '#ffcf6b'] },
  { n: 'taxi', base: 'sedan', p: 0.06, col: ['#ffc414'] },
  { n: 'van', p: 0.1, col: ['#f1f0ec', '#f1f0ec', '#dfe3e6', '#e8d9a8'] },
  { n: 'truck', L: 9.45, w: 2.48, p: 0.07, slow: 1, col: ['#ea3a2c', '#3f9bf0', '#f2f3f4', '#35c98a', '#ff9428'] },
  { n: 'bus', L: 11, w: 2.5, p: 0.04, slow: 1, col: ['#f0efe9', '#e7ecef'] },
].map(o => {
  const c = CARS[o.base || o.n];
  return { L: c?.L, w: c?.W, col: PALE, ...o };
});

// Рисува всичко и връща мрежите: near подробна, far за далеч
export function makeAutos(maxAniso = 8) {
  const P = new Pen(),
    C = commons(P),
    A = {},
    geo = {};
  for (const k in CARS) {
    CARS[k].id = k;
    A[k] = paint(P, CARS[k]);
  }
  const big = { truck: truck(P, C), bus: bus(P, C) };
  for (const o of AUTOS) {
    const b = o.base || o.n;
    geo[o.n] = big[o.n] || [true, false].map(hi => build(CARS[b], A[b], C, hi, o.n));
  }
  const tex = (x, srgb) => {
    const t = new THREE.CanvasTexture(x.canvas);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    return t;
  };
  const map = tex(P.a, true),
    aux = tex(P.b),
    U = { aux: { value: aux }, hl: { value: new THREE.Vector4(0, 0.6, 0, 0) }, hd: { value: new THREE.Vector3(0, 0, 1) }, lift: { value: 0.2 } }; // lift: колко свети сама боята, за да личи в здрача
  const mat = new THREE.MeshStandardMaterial({ map, metalness: 1, roughness: 1 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float k; attribute vec2 w; attribute vec4 sg; varying float vL, vR; varying vec3 vP;',
      )
      .replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\nif(k>5.5) vMapUv.y+=w.y*floor(mod(sg.z+.01,w.x));\nvR=k>.5&&k<1.5?1.0+sg.x:0.0; vL=k<.5?0.0:k<1.5?.62+sg.x*1.1:k<2.5?step(.5,sg.y)*(sg.y>1.5?2.6:1.5):k<3.5?(step(.5,-sg.y)+step(1.5,sg.y)*1.73)*1.5:k<4.5?2.2+sg.x*5.0:0.0;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nif(k>4.5&&k<5.5){ float a=sg.w/max(w.x,.2), c=cos(a), n=sin(a); vec2 q=transformed.yz-w; transformed.yz=w+vec2(q.x*c-q.y*n,q.x*n+q.y*c); }',
      )
      .replace('#include <project_vertex>', '#include <project_vertex>\nvP=(instanceMatrix*vec4(transformed,1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vL, vR; varying vec3 vP; uniform sampler2D aux; uniform vec4 hl; uniform vec3 hd; uniform float lift;',
      )
      .replace(
        '#include <color_fragment>',
        'vec3 ax=texture2D(aux,vMapUv).rgb;\n#ifdef USE_COLOR\ndiffuseColor.rgb*=mix(vec3(1.0),vColor,ax.r);\n#endif\nvec3 lit=diffuseColor.rgb*vL; if(vL>0.0) diffuseColor.rgb*=.25;',
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=ax.g;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=ax.b;')
      // фаровете на играча осветяват задниците, а при присветване ги заливат
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        { vec3 d=vP-hl.xyz; float q=length(d); d/=max(q,.01); vec3 wn=inverseTransformDirection(normal,viewMatrix);
          float c=smoothstep(.955,.996,dot(d,hd)), f=hl.w*c*max(dot(wn,-d),0.0)/(1.0+q*q*.0011);
          totalEmissiveRadiance+=diffuseColor.rgb*(.05+lift*ax.r+vec3(1.0,.96,.88)*f)+vec3(1.0,.96,.9)*f*step(.1,ax.g)*(1.0-ax.g)*.035; }
        totalEmissiveRadiance+=lit;`,
      )
      // стоповете минават покрай тоновата корекция, иначе силното червено избелява
      .replace(
        '#include <tonemapping_fragment>',
        '#include <tonemapping_fragment>\nif(vR>.5) gl_FragColor.rgb=vec3(min(1.0,lit.r/vL*(.28+1.6*(vR-1.0))),lit.g*.2,lit.b*.16);',
      )
      .replace('#include <aomap_fragment>', 'if(ax.r<.5&&ax.g<.08) reflectedLight.indirectSpecular*=.36;');
  };
  mat.customProgramCacheKey = () => 'autos4';
  return {
    geo,
    mat,
    U,
    used: P.top,
    dispose() {
      for (const k in geo) for (const g of geo[k]) g.dispose();
      map.dispose();
      aux.dispose();
      mat.dispose();
    },
  };
}
