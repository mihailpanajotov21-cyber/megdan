// „Возилото на седмицата“: с какво се е качил Grandpa Pencho тази седмица. Диван, вана, трактор, косачка, количка от магазин.
// Всичко е от код, без файл за сваляне: едно тяло в една мрежа, колелата и няколко неща, които мърдат.
import * as THREE from 'three';
import { driver } from './pencho.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z),
  TAU = Math.PI * 2,
  clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
  wob = (t, s = 0) => Math.sin(t * 7.1 + s) * 0.5 + Math.sin(t * 11.7 + s * 2.3) * 0.3 + Math.sin(t * 19.3 + s * 5.1) * 0.2;

// Повърхности: [грапавост, метал, светене]
const MATTE = [0.88, 0, 0],
  CLOTH = [0.96, 0, 0],
  GLOSS = [0.26, 0.05, 0],
  WOOD = [0.62, 0, 0],
  CHROME = [0.16, 1, 0],
  STEEL = [0.38, 0.85, 0],
  RUBBER = [0.8, 0, 0],
  GLOW = [0.9, 0, 1.6];

// Събира форми в една мрежа: цветът и повърхността са във върховете
class Kit {
  constructor() {
    this.P = [];
    this.N = [];
    this.C = [];
    this.S = [];
    this.I = [];
    this.m = [new THREE.Matrix4()];
  }
  // всичко вътре във f се мести заедно
  at(x, y, z, rx, ry, rz, f, s = 1) {
    const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(s, s, s));
    this.m.push(this.m[this.m.length - 1].clone().multiply(m));
    f();
    this.m.pop();
  }
  add(g, c, s, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, k = [1, 1, 1]) {
    const m = this.m[this.m.length - 1]
        .clone()
        .multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...k))),
      n3 = new THREE.Matrix3().getNormalMatrix(m),
      p = g.attributes.position,
      n = g.attributes.normal,
      i0 = this.P.length / 3,
      v = V(0, 0, 0),
      q = new THREE.Color(c),
      flip = m.determinant() < 0;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m);
      this.P.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(n3).normalize();
      this.N.push(v.x, v.y, v.z);
      this.C.push(q.r, q.g, q.b);
      this.S.push(...s);
    }
    const I = g.index ? g.index.array : Uint32Array.from({ length: p.count }, (_, i) => i);
    for (let i = 0; i < I.length; i += 3) this.I.push(i0 + I[i], i0 + I[i + (flip ? 2 : 1)], i0 + I[i + (flip ? 1 : 2)]);
    g.dispose();
  }
  done() {
    const g = new THREE.BufferGeometry(),
      f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.P, 3));
    g.setAttribute('normal', f(this.N, 3));
    g.setAttribute('color', f(this.C, 3));
    g.setAttribute('srf', f(this.S, 3));
    g.setIndex(this.I);
    return g;
  }
}
// кутия със заоблени ръбове
const box = (w, h, d, r = 0.03, n = 2) => {
  r = Math.min(r, w / 2, h / 2, d / 2);
  const s = 2 * n + 1,
    g = new THREE.BoxGeometry(1, 1, 1, s, s, s),
    p = g.attributes.position,
    q = g.attributes.normal,
    v = V(0, 0, 0),
    c = V(0, 0, 0),
    H = [w / 2, h / 2, d / 2],
    // редовете стоят само в заоблената част, средата е една голяма плочка
    at = (x, H) => {
      const i = Math.round((x + 0.5) * s),
        e = i <= n ? -1 + i / n : (i - n - 1) / n;
      return [e, i <= n ? -(H - r) : H - r];
    };
  for (let i = 0; i < p.count; i++) {
    const a = [p.getX(i), p.getY(i), p.getZ(i)].map((x, j) => at(x, H[j]));
    v.set(...a.map(x => x[0]));
    c.set(...a.map(x => x[1]));
    // точка върху куб към точка върху сфера
    const { x, y, z } = v;
    v.set(
      x * Math.sqrt(1 - (y * y) / 2 - (z * z) / 2 + (y * y * z * z) / 3),
      y * Math.sqrt(1 - (z * z) / 2 - (x * x) / 2 + (z * z * x * x) / 3),
      z * Math.sqrt(1 - (x * x) / 2 - (y * y) / 2 + (x * x * y * y) / 3),
    );
    if (v.lengthSq() < 1e-6) v.fromBufferAttribute(q, i);
    q.setXYZ(i, v.x, v.y, v.z);
    c.addScaledVector(v, r);
    p.setXYZ(i, c.x, c.y, c.z);
  }
  return g;
};
const cyl = (a, b, h, n = 16, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open),
  tor = (r, t, n = 10, m = 24, arc = TAU) => new THREE.TorusGeometry(r, t, n, m, arc),
  ball = (r, n = 16) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7)),
  lathe = (P, n = 24) => new THREE.LatheGeometry(P.map(q => new THREE.Vector2(...q)), n),
  tube = (P, r, n = 16, m = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(q => V(...q))), n, r, m);

// колело с ос по x: r радиус, w ширина
const wheel = (r, w, o = {}) => {
  const K = new Kit(),
    { rim = '#e9e2d2', hub = '#c9ccd2', srf = GLOSS, k = 0.62, n = 28, tread = 0, tyre = '#1a1a1d' } = o,
    q = Math.min(w * 0.42, r * 0.3);
  K.at(0, 0, 0, 0, 0, Math.PI / 2, () => {
    K.add(
      lathe(
        [[r * k, -w * 0.42], [r - q, -w / 2], [r - q * 0.35, -w * 0.45], [r, -w * 0.26], [r, w * 0.26], [r - q * 0.35, w * 0.45], [r - q, w / 2], [r * k, w * 0.42]],
        n,
      ),
      tyre,
      RUBBER,
    );
    K.add(lathe([[0, w * 0.2], [r * k * 0.35, w * 0.24], [r * k * 0.8, w * 0.16], [r * k * 0.9, w * 0.36], [r * k * 1.02, w * 0.42]], n), rim, srf);
    K.add(lathe([[r * k * 1.02, -w * 0.42], [r * k * 0.9, -w * 0.3], [0, -w * 0.2]], n), rim, srf);
    K.add(cyl(r * k * 0.2, r * k * 0.26, w * 0.12, 14), hub, STEEL, 0, w * 0.29, 0);
    for (let i = 0; i < 5; i++) K.add(cyl(r * 0.035, r * 0.035, w * 0.08, 6), hub, STEEL, Math.cos((i * TAU) / 5) * r * k * 0.42, w * 0.25, Math.sin((i * TAU) / 5) * r * k * 0.42);
    // грайферите на трактора
    for (let i = 0; i < tread; i++)
      for (const s of [1, -1]) K.at(0, 0, 0, 0, ((i + (s > 0 ? 0.5 : 0)) * TAU) / tread, 0, () => K.add(box(0.075, w * 0.52, 0.075, 0.015, 1), tyre, RUBBER, r + 0.015, s * w * 0.24, 0, s * 0.62, 0, 0));
  });
  return K.done();
};
// краката на Grandpa Pencho: торсът му няма такива
const legs = (K, x, y, z, s, o = {}) => {
  const { thigh = 0.3, shin = 0.32, open = 0.09, drop = 1 } = o;
  K.at(x, y, z, 0, 0, 0, () => {
    K.add(ball(0.15, 16), '#4d4038', CLOTH, 0, 0, 0, 0, 0, 0, [1.15, 0.7, 0.95]);
    for (const q of [1, -1]) {
      K.add(tube([[q * 0.07, 0.01, 0.02], [q * open, 0.035, thigh * 0.55], [q * (open + 0.01), 0.015, thigh], [q * (open + 0.01), -shin * 0.35 * drop, thigh + 0.06], [q * (open + 0.01), -shin * drop, thigh + 0.05]], 0.068, 14, 10), '#4d4038', CLOTH);
      K.add(ball(0.06, 12), '#2a1a12', [0.5, 0, 0], q * (open + 0.01), -shin * drop - 0.02, thigh + 0.1, 0, 0, 0, [0.95, 0.65, 1.6]);
    }
  }, s);
};

// L и W размери за ударите, wb между осите, seat къде е средата на главата му и колко е голям, w колелата: [x, r, z, ширина, вид]
// build(K, E): тялото; E.part(K, [x, y, z]) прави отделна част, която мърда; E.red(x, y, z, r) стоп
const RIDES = {
  sofa: {
    name: 'Диванът',
    L: 2.5,
    W: 2.24,
    seat: [0.02, 1.5, -0.16, 1.62],
    scarf: 0, // шалът щеше да минава през облегалката
    wheels: { f: [0.93, 0.27, 0.86, 0.22], r: [0.93, 0.27, -0.8, 0.26], o: { rim: '#f2b632', n: 34 } },
    build(K, E) {
      const c = '#2f7d6b',
        d = '#276a5b',
        lt = '#3c917d';
      // рамата: две дъски и мотор
      for (const s of [1, -1]) K.add(box(0.12, 0.1, 2.3, 0.02), '#8a5a2e', WOOD, s * 0.62, 0.32, 0.05);
      for (const z of [0.86, -0.8]) K.add(cyl(0.035, 0.035, 1.8, 10), '#9a9ea6', STEEL, 0, 0.27, z, 0, 0, Math.PI / 2);
      K.add(box(1.5, 0.05, 0.62, 0.02), '#a06a36', WOOD, 0, 0.39, 0.86);
      // диванът: основа, възглавници, облегалка, ръкохватки
      K.add(box(1.94, 0.28, 0.98, 0.06, 3), d, CLOTH, 0, 0.5, -0.18);
      for (const s of [1, 0, -1]) K.add(box(0.53, 0.2, 0.74, 0.085, 4), lt, CLOTH, s * 0.535, 0.7, 0.0, -0.04);
      K.add(box(1.96, 0.66, 0.3, 0.13, 4), c, CLOTH, 0, 0.9, -0.62, -0.17);
      for (const s of [1, 0, -1]) K.add(box(0.54, 0.42, 0.2, 0.09, 4), lt, CLOTH, s * 0.535, 0.98, -0.44, -0.2);
      for (const s of [1, -1]) {
        K.add(box(0.24, 0.44, 0.98, 0.09, 3), c, CLOTH, s * 0.98, 0.72, -0.16);
        K.add(cyl(0.155, 0.155, 1.0, 18), lt, CLOTH, s * 0.99, 0.95, -0.16, Math.PI / 2);
        K.add(cyl(0.1, 0.1, 1.02, 16), d, CLOTH, s * 0.99, 0.95, -0.16, Math.PI / 2);
        for (const z of [0.28, -0.6]) K.add(cyl(0.035, 0.022, 0.1, 10), '#5b3417', WOOD, s * 0.84, 0.34, z);
      }
      // копчетата отзад и плетената покривка на облегалката
      for (let i = 0; i < 5; i++) for (const y of [0.86, 1.03]) K.add(ball(0.024, 8), '#e9c15a', GLOSS, -0.7 + i * 0.35, y, -0.772 - (y - 0.9) * 0.17, 0, 0, 0, [1, 1, 0.5]);
      K.add(box(0.46, 0.012, 0.36, 0.006, 1), '#f6efe0', CLOTH, -0.56, 1.245, -0.7, -0.16);
      K.add(box(0.46, 0.3, 0.012, 0.006, 1), '#f6efe0', CLOTH, -0.56, 1.09, -0.857, -0.17);
      for (let i = 0; i < 6; i++) K.add(ball(0.036, 8), '#f6efe0', CLOTH, -0.755 + i * 0.078, 0.945, -0.84, 0, 0, 0, [1, 1, 0.25]);
      // ауспуси и мотор под седалката
      K.add(box(0.62, 0.24, 0.4, 0.05), '#3a3d44', STEEL, 0, 0.38, -0.66);
      for (const s of [1, -1]) {
        K.add(tube([[s * 0.2, 0.4, -0.7], [s * 0.42, 0.36, -0.86], [s * 0.46, 0.4, -1.04], [s * 0.46, 0.46, -1.2]], 0.052, 14, 12), '#c9ccd2', CHROME);
        K.add(tor(0.052, 0.012, 8, 16), '#c9ccd2', CHROME, s * 0.46, 0.462, -1.2, -0.25);
        K.add(cyl(0.045, 0.045, 0.01, 12), '#0c0c0e', MATTE, s * 0.46, 0.458, -1.19, Math.PI / 2 - 0.25);
        E.red(s * 0.82, 0.72, -0.755, 0.05);
      }
      // масичка отпред с кафе и дистанционно
      K.add(box(0.92, 0.05, 0.42, 0.02), '#a86f39', WOOD, 0, 0.66, 0.88);
      for (const s of [1, -1]) for (const z of [0.72, 1.04]) K.add(cyl(0.022, 0.018, 0.26, 8), '#7b4c22', WOOD, s * 0.4, 0.52, z);
      K.add(lathe([[0, 0], [0.036, 0], [0.05, 0.08], [0.052, 0.1], [0.044, 0.1], [0.04, 0.02], [0, 0.02]], 16), '#fbf5f1', GLOSS, -0.28, 0.686, 0.92);
      K.add(cyl(0.044, 0.044, 0.004, 14), '#3a1f10', [0.3, 0, 0], -0.28, 0.766, 0.92);
      K.add(tor(0.028, 0.008, 6, 12), '#fbf5f1', GLOSS, -0.335, 0.735, 0.92);
      K.add(box(0.06, 0.022, 0.19, 0.009, 1), '#17181c', MATTE, 0.27, 0.7, 0.9, 0, 0.35);
      for (let i = 0; i < 6; i++) K.add(ball(0.007, 5), i ? '#d9dde2' : '#e23b2b', MATTE, 0.262 + (i % 2) * 0.018 + i * 0.006, 0.712, 0.95 - i * 0.02);
      // фарове от нощни лампи
      for (const s of [1, -1]) {
        K.add(cyl(0.075, 0.05, 0.1, 16), '#c9ccd2', CHROME, s * 0.36, 0.52, 1.1, Math.PI / 2);
        K.add(ball(0.066, 14), '#fff3cf', [0.3, 0, 0.9], s * 0.36, 0.52, 1.14, 0, 0, 0, [1, 1, 0.4]);
      }
      // шарена възглавница
      K.add(box(0.36, 0.34, 0.13, 0.065, 4), '#e2603a', CLOTH, 0.66, 0.96, -0.24, -0.3, -0.5, 0.35);
      // лампион: люлее се
      K.add(cyl(0.13, 0.15, 0.04, 20), '#8a6a2a', CHROME, -0.78, 0.44, 0.62);
      const l = new Kit();
      l.add(cyl(0.016, 0.018, 1.5, 10), '#c79a3e', CHROME, 0, 0.75, 0);
      l.add(cyl(0.13, 0.24, 0.3, 22, true), '#ffd98a', GLOW, 0, 1.55, 0);
      l.add(cyl(0.128, 0.238, 0.3, 22, true), '#ffeebf', GLOW, 0, 1.55, 0, 0, 0, 0, [-1, 1, 1]);
      for (const [r, y] of [[0.24, 1.4], [0.13, 1.7]]) l.add(tor(r, 0.011, 6, 26), '#b0572e', CLOTH, 0, y, 0, Math.PI / 2);
      for (let i = 0; i < 16; i++) l.add(ball(0.014, 6), '#b0572e', CLOTH, Math.cos((i * TAU) / 16) * 0.24, 1.375, Math.sin((i * TAU) / 16) * 0.24);
      E.lamp = E.part(l, [-0.78, 0.45, 0.62]);
      // котката лежи върху облегалката и гледа назад, към теб
      const k = new Kit(),
        cat = '#e08a35',
        dk = '#b9651d';
      k.add(ball(0.13, 20), cat, CLOTH, 0, 0.085, 0, 0, 0, 0, [1.7, 0.72, 0.9]);
      for (let i = 0; i < 6; i++) {
        const x = -0.13 + i * 0.05,
          f = Math.sqrt(1 - (x / 0.221) ** 2);
        k.add(tor(1, 0.05, 5, 16, Math.PI), dk, CLOTH, x, 0.085, 0, 0, Math.PI / 2, 0, [0.114 * f, 0.0925 * f, 0.13]);
      }
      k.add(ball(0.095, 18), cat, CLOTH, 0.235, 0.15, -0.045, 0, 0, 0, [1.08, 0.92, 0.95]);
      for (const s of [1, -1]) {
        k.add(cyl(0, 0.036, 0.075, 8), cat, CLOTH, 0.235 + s * 0.058, 0.245, -0.03, 0, 0, -s * 0.22);
        k.add(ball(0.021, 10), '#d7f25a', GLOSS, 0.235 + s * 0.038, 0.165, -0.123, 0, 0, 0, [1, 1, 0.5]);
        k.add(ball(0.011, 8), '#14161c', GLOSS, 0.235 + s * 0.038, 0.165, -0.13, 0, 0, 0, [0.6, 1.3, 0.6]);
        k.add(ball(0.026, 10), '#fff1dc', CLOTH, 0.235 + s * 0.02, 0.125, -0.122, 0, 0, 0, [1, 0.8, 0.8]);
        k.add(ball(0.034, 10), '#fff1dc', CLOTH, 0.16 + s * 0.05, 0.03, -0.1, 0, 0, 0, [0.9, 0.7, 1.2]);
      }
      k.add(ball(0.011, 8), '#c4583d', CLOTH, 0.235, 0.142, -0.142);
      k.add(tube([[-0.18, 0.06, 0], [-0.29, 0.03, -0.08], [-0.31, -0.12, -0.16], [-0.27, -0.25, -0.19], [-0.31, -0.31, -0.2]], 0.024, 16, 8), cat, CLOTH);
      E.cat = E.part(k, [0.45, 1.215, -0.69]);
      legs(K, 0.02, 0.9, -0.1, 1.55, { thigh: 0.31, shin: 0.25, open: 0.1 });
    },
    move(E, t, dt, v, m) {
      const w = Math.min(1, v / 50);
      E.lamp.rotation.set(-0.16 * w + 0.03 * w * wob(t), 0, clamp((m.ay || 0) * 0.012, -0.22, 0.22) + 0.03 * w * wob(t, 2));
      E.cat.scale.y = 1 + 0.045 * Math.sin(t * 2.4);
    },
  },

  tub: {
    name: 'Ваната',
    L: 2.75,
    W: 1.75,
    seat: [0, 1.32, -0.34, 1.6],
    wheels: { f: [0.72, 0.3, 0.92, 0.2], r: [0.76, 0.34, -0.84, 0.28], o: { rim: '#d9a92e', srf: CHROME, n: 34 } },
    build(K, E) {
      const w = '#f7f4ee';
      // ваната: разтегната чаша, малко по-висока отзад
      const g = lathe([[0, 0.02], [0.3, 0.02], [0.44, 0.08], [0.53, 0.24], [0.57, 0.46], [0.585, 0.6], [0.625, 0.63], [0.64, 0.655], [0.62, 0.68], [0.57, 0.675], [0.545, 0.62], [0.52, 0.4], [0.44, 0.17], [0.3, 0.1], [0, 0.1]], 44),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const z = p.getZ(i) * 1.95;
        p.setZ(i, z);
        p.setY(i, p.getY(i) + (z < 0 ? 0.13 : 0.03) * Math.min(1, z * z) * clamp(p.getY(i) * 2, 0, 1));
      }
      g.computeVertexNormals();
      K.add(g, w, [0.12, 0, 0], 0, 0.36, 0);
      K.add(tor(1, 0.016, 8, 52), '#d9a92e', CHROME, 0, 0.62, 0, Math.PI / 2, 0, 0, [0.578, 1.127, 1]);
      // златни лапи към осите
      for (const z of [0.92, -0.84]) {
        K.add(cyl(0.035, 0.035, 1.42, 10), '#9a9ea6', STEEL, 0, z > 0 ? 0.3 : 0.34, z, 0, 0, Math.PI / 2);
        for (const s of [1, -1]) {
          K.add(tube([[s * 0.3, 0.52, z * 0.86], [s * 0.45, 0.47, z * 0.94], [s * 0.5, 0.36, z]], 0.05, 10, 10), '#d9a92e', CHROME);
          K.add(ball(0.07, 12), '#d9a92e', CHROME, s * 0.5, 0.34, z);
        }
      }
      // пяната
      let q = 5;
      const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
      K.add(ball(0.5, 26), '#fdfeff', [0.7, 0, 0.06], 0, 0.9, 0.06, 0, 0, 0, [1, 0.24, 1.95]);
      for (let i = 0; i < 64; i++) {
        const a = R() * TAU,
          d = 0.16 + 0.3 * R() ** 0.5,
          r = 0.05 + R() * 0.085;
        K.add(ball(r, 9), i % 7 ? '#ffffff' : '#dff2ff', [0.55, 0, 0.06], Math.cos(a) * d, 0.96 + R() * 0.07 + (Math.sin(a) > 0.5 ? 0.05 : 0), 0.08 + Math.sin(a) * d * 1.9);
      }
      for (const [x, y, z, r] of [[-0.52, 1.0, 0.35, 0.1], [-0.57, 0.93, 0.27, 0.08], [0.54, 1.0, -0.3, 0.09], [0.57, 0.94, -0.21, 0.07], [0.1, 1.02, 1.05, 0.1]]) K.add(ball(r, 10), '#ffffff', [0.55, 0, 0.06], x, y, z);
      // душът отзад и кранчетата
      K.add(tube([[0, 0.6, -1.1], [0, 1.1, -1.2], [0, 1.85, -1.22], [0, 2.1, -1.1], [0, 2.12, -0.86], [0, 2.02, -0.72]], 0.028, 30, 10), '#c9ccd2', CHROME);
      K.add(cyl(0.05, 0.16, 0.09, 22), '#c9ccd2', CHROME, 0, 1.97, -0.68, 0.5);
      K.add(cyl(0.145, 0.145, 0.012, 22), '#5b6068', STEEL, 0, 1.928, -0.66, 0.5);
      for (const s of [1, -1]) {
        K.add(tube([[s * 0.2, 0.5, -1.02], [s * 0.26, 0.55, -1.2], [s * 0.26, 0.62, -1.34]], 0.05, 10, 12), '#c9ccd2', CHROME);
        K.add(cyl(0.042, 0.042, 0.01, 12), '#0c0c0e', MATTE, s * 0.26, 0.618, -1.335, Math.PI / 2 - 0.4);
        K.add(cyl(0.03, 0.03, 0.1, 10), '#c9ccd2', CHROME, s * 0.11, 1.16, -1.22, 0, 0, Math.PI / 2);
        for (let i = 0; i < 4; i++) K.add(ball(0.022, 8), s > 0 ? '#e23b2b' : '#2f7fe0', GLOSS, s * 0.17, 1.16 + Math.cos((i * TAU) / 4) * 0.045, -1.22 + Math.sin((i * TAU) / 4) * 0.045);
        E.red(s * 0.34, 0.8, -0.885, 0.052);
        // фарове
        K.add(cyl(0.085, 0.055, 0.12, 18), '#d9a92e', CHROME, s * 0.27, 0.8, 0.99, Math.PI / 2);
        K.add(ball(0.076, 14), '#fff3cf', [0.3, 0, 0.9], s * 0.27, 0.8, 1.04, 0, 0, 0, [1, 1, 0.4]);
      }
      // четка на борда
      K.add(cyl(0.013, 0.013, 0.62, 8), '#c98a4a', WOOD, -0.6, 1.1, -0.42, 1.1, 0.2);
      K.add(box(0.07, 0.05, 0.16, 0.02), '#c98a4a', WOOD, -0.65, 1.25, -0.72, 0.3);
      K.add(box(0.06, 0.05, 0.14, 0.01), '#ffe9b0', CLOTH, -0.65, 1.21, -0.735, 0.3);
      // патето на носа
      const d = new Kit(),
        y = '#ffcf1f';
      d.add(ball(0.13, 20), y, GLOSS, 0, 0.1, 0, 0, 0, 0, [0.92, 0.75, 1.2]);
      d.add(cyl(0, 0.055, 0.12, 10), y, GLOSS, 0, 0.17, -0.15, -0.9);
      d.add(ball(0.088, 18), y, GLOSS, 0, 0.255, 0.06);
      d.add(ball(0.035, 10), '#ff7a1a', GLOSS, 0, 0.245, 0.15, 0, 0, 0, [1.25, 0.45, 1.2]);
      for (const s of [1, -1]) {
        d.add(ball(0.016, 8), '#14161c', GLOSS, s * 0.043, 0.285, 0.127);
        d.add(ball(0.07, 10), '#ffbf0a', GLOSS, s * 0.108, 0.115, -0.02, 0, 0, 0, [0.35, 0.65, 1.15]);
      }
      E.duck = E.part(d, [0, 1.05, 0.98]);
      // мехурчета, които хвърчат назад
      const b = new Kit();
      b.add(ball(1, 9), '#ffffff', [0.15, 0, 0.15]);
      const bg = b.done();
      E.soap = Array.from({ length: 12 }, (_, i) => {
        const m = E.mesh(bg);
        m.userData.a = i / 12;
        m.userData.x = (R() - 0.5) * 1.1;
        m.userData.r = 0.03 + 0.05 * R();
        return m;
      });
    },
    move(E, t, dt, v, m) {
      const w = Math.min(1, v / 50);
      E.duck.rotation.set(-0.1 * w + 0.07 * w * wob(t), 0.1 * Math.sin(t * 2), clamp((m.ay || 0) * 0.014, -0.25, 0.25) + 0.05 * w * wob(t, 3));
      for (const q of E.soap) {
        const u = q.userData,
          a = (u.a = (u.a + dt * (0.35 + 0.5 * w)) % 1);
        q.visible = w > 0.05;
        q.position.set(u.x * (1 + a) + 0.1 * Math.sin(t * 3 + u.x * 9), 1.1 + 0.9 * a + 0.12 * Math.sin(a * 9 + u.x * 7), -0.5 - a * 3.4);
        q.scale.setScalar(u.r * Math.min(1, a * 6, (1 - a) * 5) + 1e-4);
      }
    },
  },

  tractor: {
    name: 'Тракторът',
    L: 3.3,
    W: 2.1,
    seat: [0, 1.86, -0.62, 1.62],
    wheels: { f: [0.62, 0.38, 1.12, 0.22], r: [0.82, 0.74, -0.74, 0.44], o: { rim: '#f3e6c4', n: 30 }, big: { tread: 15, k: 0.56 } },
    build(K, E) {
      const c = '#d8432b',
        d = '#a92f1d',
        k = '#2b2d33';
      // рама и мост
      K.add(box(0.34, 0.3, 2.3, 0.04), k, STEEL, 0, 0.72, 0.2);
      K.add(cyl(0.12, 0.12, 1.3, 16), k, STEEL, 0, 0.74, -0.74, 0, 0, Math.PI / 2);
      K.add(cyl(0.04, 0.04, 1.2, 10), k, STEEL, 0, 0.42, 1.12, 0, 0, Math.PI / 2);
      K.add(box(0.2, 0.3, 0.2, 0.04), k, STEEL, 0, 0.55, 1.12);
      // предният капак
      K.add(box(0.56, 0.52, 1.35, 0.13, 4), c, GLOSS, 0, 1.1, 0.72);
      K.add(box(0.5, 0.1, 1.2, 0.05, 3), d, GLOSS, 0, 1.36, 0.7);
      K.add(box(0.46, 0.44, 0.06, 0.05, 3), '#e9e2d2', GLOSS, 0, 1.08, 1.4);
      for (let i = 0; i < 7; i++) K.add(box(0.4, 0.022, 0.03, 0.008, 1), k, MATTE, 0, 0.93 + i * 0.05, 1.432);
      for (const s of [1, -1]) {
        for (let i = 0; i < 5; i++) K.add(box(0.02, 0.2, 0.06, 0.008, 1), k, MATTE, s * 0.282, 1.08, 0.5 + i * 0.13);
        K.add(cyl(0.12, 0.085, 0.13, 20), c, GLOSS, s * 0.42, 1.28, 1.2, Math.PI / 2);
        K.add(tor(0.12, 0.014, 8, 22), '#c9ccd2', CHROME, s * 0.42, 1.28, 1.265);
        K.add(ball(0.108, 16), '#fff3cf', [0.3, 0, 0.9], s * 0.42, 1.28, 1.25, 0, 0, 0, [1, 1, 0.35]);
        K.add(cyl(0.02, 0.02, 0.2, 8), k, STEEL, s * 0.32, 1.24, 1.18, 0, 0, Math.PI / 2);
        // калниците над големите колела
        const g = tor(0.86, 0.02, 4, 22, Math.PI * 0.62);
        K.add(g, c, GLOSS, s * 0.8, 0.76, -0.74, 0, Math.PI / 2, Math.PI * 0.13, [1, 1, 12.5]);
        K.add(box(0.05, 0.62, 0.92, 0.03, 2), c, GLOSS, s * 0.56, 1.28, -0.72);
        E.red(s * 0.8, 1.35, -1.41, 0.055);
        K.add(box(0.36, 0.05, 0.5, 0.02), k, MATTE, s * 0.42, 0.78, 0.02);
      }
      // комин, волан, седалка
      K.add(cyl(0.045, 0.045, 0.72, 14), '#8f949d', STEEL, 0.17, 1.74, 0.95);
      K.add(cyl(0.075, 0.075, 0.34, 14), '#6b7078', STEEL, 0.17, 1.62, 0.95);
      K.add(tube([[0.17, 2.08, 0.95], [0.17, 2.16, 0.94], [0.17, 2.2, 0.88]], 0.045, 8, 12), '#8f949d', STEEL);
      K.add(box(0.6, 0.42, 0.1, 0.04, 2), d, GLOSS, 0, 1.24, 0.02, -0.12);
      K.add(cyl(0.025, 0.025, 0.55, 8), k, STEEL, 0, 1.4, -0.14, -0.95);
      K.add(box(0.52, 0.09, 0.44, 0.045, 3), '#24262c', [0.5, 0, 0], 0, 1.1, -0.7);
      K.add(box(0.5, 0.36, 0.08, 0.04, 3), '#24262c', [0.5, 0, 0], 0, 1.32, -0.95, -0.12);
      K.add(cyl(0.03, 0.05, 0.36, 10), k, STEEL, 0, 0.94, -0.72);
      // щайга с домати отзад
      const x = 0,
        y = 0.98,
        z = -1.42;
      K.add(box(0.92, 0.03, 0.46, 0.01, 1), '#b98146', WOOD, x, y - 0.14, z);
      for (const s of [1, -1]) {
        for (let i = 0; i < 3; i++) {
          K.add(box(0.94, 0.07, 0.022, 0.008, 1), '#c98f52', WOOD, x, y - 0.1 + i * 0.095, z + s * 0.23);
          K.add(box(0.022, 0.07, 0.46, 0.008, 1), '#c98f52', WOOD, x + s * 0.46, y - 0.1 + i * 0.095, z);
        }
        K.add(cyl(0.02, 0.02, 0.5, 8), k, STEEL, s * 0.3, y - 0.12, z + 0.3, 1.2);
      }
      for (let i = 0; i < 24; i++) {
        const a = (i % 8) * 0.112 - 0.39,
          b = Math.floor(i / 8) * 0.14 - 0.14;
        K.add(ball(0.066, 12), i % 5 ? '#e0301e' : '#f0562a', GLOSS, x + a + (i % 3) * 0.008, y + 0.13 + ((i * 7) % 5) * 0.012, z + b, 0, i, 0, [1, 0.86, 1]);
        K.add(cyl(0, 0.025, 0.02, 5), '#4f8a32', CLOTH, x + a + (i % 3) * 0.008, y + 0.19 + ((i * 7) % 5) * 0.012, z + b, Math.PI);
      }
      // пушекът от комина
      const p = new Kit();
      p.add(ball(1, 14), '#77777e', [1, 0, 0]);
      const g = p.done();
      E.puff = Array.from({ length: 9 }, (_, i) => {
        const m = E.mesh(g);
        m.userData.a = i / 9;
        return m;
      });
      legs(K, 0, 1.2, -0.6, 1.55, { thigh: 0.3, shin: 0.24, open: 0.12 });
    },
    move(E, t, dt, v) {
      const w = Math.min(1, v / 50);
      for (const q of E.puff) {
        const a = (q.userData.a = (q.userData.a + dt * (0.9 + 1.1 * w)) % 1);
        q.position.set(0.17 + 0.1 * a * Math.sin(t * 2 + a * 5), 2.24 + (0.55 - 0.25 * w) * a, 0.86 - a * (0.25 + 3 * w));
        q.scale.setScalar(0.05 + 0.15 * a * Math.min(1, (1 - a) * 4));
      }
    },
  },

  mower: {
    name: 'Косачката',
    L: 2.3,
    W: 1.5,
    seat: [0, 1.5, -0.34, 1.6],
    wheels: { f: [0.5, 0.22, 0.86, 0.2], r: [0.56, 0.33, -0.56, 0.3], o: { rim: '#23252b', srf: GLOSS, n: 24 }, big: { tread: 12, k: 0.55 } },
    build(K, E) {
      const c = '#f4b81c',
        k = '#23252b';
      K.add(box(0.5, 0.16, 1.7, 0.04), k, STEEL, 0, 0.42, 0.12);
      // ножовете: широк капак ниско долу
      K.add(box(1.36, 0.17, 0.66, 0.08, 4), c, GLOSS, 0, 0.3, 0.2);
      K.add(box(1.2, 0.05, 0.5, 0.02, 2), k, MATTE, 0, 0.4, 0.2);
      K.add(box(0.3, 0.12, 0.34, 0.04, 2), k, MATTE, -0.78, 0.3, 0.16, 0, 0, 0.35);
      // капакът на мотора
      K.add(box(0.58, 0.44, 0.78, 0.15, 5), c, GLOSS, 0, 0.72, 0.74);
      K.add(box(0.44, 0.26, 0.05, 0.03, 2), k, MATTE, 0, 0.68, 1.115);
      for (let i = 0; i < 4; i++) K.add(box(0.4, 0.018, 0.02, 0.006, 1), '#5a5e67', STEEL, 0, 0.6 + i * 0.055, 1.145);
      for (const s of [1, -1]) {
        K.add(box(0.13, 0.08, 0.05, 0.03, 3), '#fff3cf', [0.3, 0, 0.9], s * 0.17, 0.86, 1.1);
        K.add(box(0.02, 0.1, 0.5, 0.008, 1), k, MATTE, s * 0.292, 0.76, 0.72);
        // калници
        K.add(box(0.34, 0.07, 0.8, 0.035, 3), c, GLOSS, s * 0.55, 0.74, -0.54);
        K.add(box(0.05, 0.26, 0.76, 0.02, 2), c, GLOSS, s * 0.4, 0.6, -0.54);
        E.red(s * 0.6, 0.72, -0.96, 0.045);
        K.add(box(0.3, 0.04, 0.42, 0.015, 1), k, MATTE, s * 0.4, 0.45, 0.02);
      }
      K.add(box(0.44, 0.3, 0.12, 0.05, 3), k, MATTE, 0, 0.86, 0.32, -0.3);
      K.add(cyl(0.022, 0.022, 0.4, 8), k, STEEL, 0, 1.03, 0.2, -0.75);
      // седалка с висока облегалка
      K.add(box(0.5, 0.1, 0.42, 0.05, 4), '#d8432b', [0.55, 0, 0], 0, 0.82, -0.42);
      K.add(box(0.48, 0.4, 0.1, 0.05, 4), '#d8432b', [0.55, 0, 0], 0, 1.04, -0.66, -0.14);
      K.add(box(0.7, 0.2, 0.7, 0.05, 2), k, MATTE, 0, 0.64, -0.5);
      // кошът за трева
      K.add(box(1.0, 0.56, 0.52, 0.09, 4), '#3b3f48', CLOTH, 0, 0.72, -1.08);
      K.add(box(1.02, 0.07, 0.54, 0.03, 2), c, GLOSS, 0, 0.98, -1.08);
      let q = 11;
      const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 90; i++) K.add(cyl(0, 0.014, 0.16 + 0.1 * R(), 4), ['#5fae2e', '#7cc43c', '#4a9226'][i % 3], CLOTH, (R() - 0.5) * 0.86, 1.05 + R() * 0.05, -1.08 + (R() - 0.5) * 0.4, (R() - 0.5) * 1.5, R() * 6, (R() - 0.5) * 1.5);
      K.add(ball(0.4, 16), '#5fae2e', CLOTH, 0, 0.98, -1.08, 0, 0, 0, [1.05, 0.22, 0.52]);
      // тревата, която хвърчи отстрани
      const b = new Kit();
      b.add(box(0.02, 0.11, 0.012, 0.004, 1), '#7cc43c', CLOTH);
      const g = b.done();
      E.grass = Array.from({ length: 26 }, (_, i) => {
        const m = E.mesh(g);
        m.userData = { keep: true, a: i / 26, x: R(), y: R(), s: R() * 9 };
        return m;
      });
      legs(K, 0, 0.93, -0.3, 1.5, { thigh: 0.3, shin: 0.26, open: 0.14 });
    },
    move(E, t, dt, v) {
      const w = Math.min(1, v / 50);
      for (const q of E.grass) {
        const u = q.userData,
          a = (u.a = (u.a + dt * (1 + 1.4 * w)) % 1);
        q.visible = w > 0.03;
        q.position.set(-0.9 - (0.25 + 1.1 * u.x) * a, 0.3 + (0.6 + 1.5 * u.y) * a - 1.7 * a * a, 0.1 - a * (0.4 + 4.2 * w));
        q.rotation.set(t * 9 + u.s, u.s, t * 7);
        q.scale.setScalar(Math.min(1, (1 - a) * 5));
      }
    },
  },

  cart: {
    name: 'Количката',
    L: 2.2,
    W: 1.45,
    seat: [0, 1.62, -0.24, 1.55],
    wheels: { f: [0.5, 0.17, 0.74, 0.11], r: [0.56, 0.17, -0.74, 0.11], o: { rim: '#d8432b', n: 20, k: 0.6 } },
    build(K, E) {
      const s0 = '#d3d7de',
        rod = (a, b, r = 0.011, n = 5) => {
          const p = V(...a),
            q = V(...b),
            d = q.clone().sub(p),
            e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())),
            m = p.add(q).multiplyScalar(0.5);
          K.add(cyl(r, r, d.length(), n, true), s0, CHROME, m.x, m.y, m.z, e.x, e.y, e.z);
        };
      // кошницата: долу по-тясна, отзад по-висока
      const pt = (u, v, w) => {
        // u -1..1 настрани, v 0 долу 1 горе, w -1 отзад 1 отпред
        const y0 = 0.62,
          top = 1.2 + (1 - w) * 0.08,
          x = (0.42 + 0.14 * v) * (1 - 0.09 * (w + 1) * 0.5),
          z = w > 0 ? w * (0.72 + 0.2 * v) : w * (0.7 + 0.08 * v);
        return [u * x, y0 + (top - y0) * v, z];
      };
      const N = 11;
      for (let i = 0; i <= N; i++) {
        const w = (i / N) * 2 - 1;
        for (const u of [1, -1]) rod(pt(u, 0, w), pt(u, 1, w));
        rod(pt(1, 0, w), pt(-1, 0, w));
      }
      for (let i = 1; i < 8; i++) {
        const u = (i / 8) * 2 - 1;
        for (const w of [1, -1]) rod(pt(u, 0, w), pt(u, 1, w));
        rod(pt(u, 0, -1), pt(u, 0, 1));
      }
      for (const v of [0, 0.34, 0.67, 1]) {
        const r = v === 1 ? 0.024 : 0.012;
        for (const u of [1, -1]) rod(pt(u, v, -1), pt(u, v, 1), r, 8);
        for (const w of [1, -1]) rod(pt(1, v, w), pt(-1, v, w), r, 8);
      }
      // рама, дръжка и вилките на колелцата
      for (const s of [1, -1]) {
        K.add(tube([[s * 0.5, 0.42, -0.74], [s * 0.45, 0.46, 0], [s * 0.42, 0.42, 0.72]], 0.026, 10, 8), s0, CHROME);
        K.add(tube([[s * 0.5, 0.4, -0.72], [s * 0.53, 0.9, -0.82], [s * 0.54, 1.34, -0.96]], 0.026, 14, 8), s0, CHROME);
        rod([s * 0.42, 0.44, 0.7], [s * 0.4, 0.64, 0.66], 0.022, 8);
        for (const z of [0.74, -0.74]) K.add(box(0.15, 0.13, 0.05, 0.02, 1), s0, CHROME, s * (z > 0 ? 0.48 : 0.54), 0.33, z);
        E.red(s * 0.42, 0.92, -0.84, 0.05);
        // ракетите: два пожарогасителя
        K.add(cyl(0.115, 0.115, 0.6, 20), '#e02a1c', GLOSS, s * 0.66, 0.72, -0.62, Math.PI / 2);
        K.add(ball(0.115, 18), '#e02a1c', GLOSS, s * 0.66, 0.72, -0.32);
        K.add(cyl(0.1, 0.05, 0.16, 18, true), '#5b6068', STEEL, s * 0.66, 0.72, -1.0, Math.PI / 2);
        for (const z of [-0.45, -0.8]) K.add(box(0.18, 0.05, 0.05, 0.015, 1), '#5b6068', STEEL, s * 0.52, 0.78, z);
        K.add(tor(0.117, 0.014, 6, 20), '#fbf5f1', GLOSS, s * 0.66, 0.72, -0.5);
        K.add(tor(0.117, 0.014, 6, 20), '#fbf5f1', GLOSS, s * 0.66, 0.72, -0.8);
        K.add(cyl(0.07, 0.045, 0.1, 16), s0, CHROME, s * 0.26, 0.94, 0.95, Math.PI / 2);
        K.add(ball(0.062, 12), '#fff3cf', [0.3, 0, 0.9], s * 0.26, 0.94, 0.99, 0, 0, 0, [1, 1, 0.4]);
      }
      K.add(cyl(0.036, 0.036, 1.08, 14), '#d8432b', GLOSS, 0, 1.36, -0.97, 0, 0, Math.PI / 2);
      // покупките отпред: диня, хляб, мляко, портокали
      K.add(ball(0.2, 22), '#2f8a3a', GLOSS, 0.15, 0.86, 0.5, 0, 0, 0.3, [1, 0.94, 1]);
      for (let i = 0; i < 7; i++) K.add(tor(0.2, 0.007, 4, 26, Math.PI), '#1c5a26', GLOSS, 0.15, 0.86, 0.5, 0, (i * Math.PI) / 7, 0.3, [1, 0.96, 1]);
      K.add(box(0.15, 0.34, 0.15, 0.015, 1), '#f4f6f8', MATTE, -0.24, 0.9, 0.62);
      K.add(box(0.153, 0.1, 0.153, 0.015, 1), '#2f7fe0', MATTE, -0.24, 0.94, 0.62);
      for (const [x, z, a] of [[-0.05, 0.28, 0.25], [-0.2, 0.33, 0.4]]) {
        K.add(box(0.1, 0.56, 0.1, 0.05, 4), '#d79a4e', CLOTH, x, 1.06, z, 0.2, 0, a);
        for (let i = 0; i < 4; i++) K.add(box(0.085, 0.018, 0.03, 0.008, 1), '#f0cf95', CLOTH, x - Math.sin(a) * (i * 0.1 - 0.1), 1.07 + i * 0.1 - 0.1, z + 0.06 + (i * 0.1 - 0.1) * 0.2, 0.2, 0, a + 0.5);
      }
      for (let i = 0; i < 7; i++) K.add(ball(0.062, 12), '#ff8f1f', [0.5, 0, 0], -0.28 + (i % 4) * 0.12, 0.7 + Math.floor(i / 4) * 0.09, 0.44 - Math.floor(i / 4) * 0.05);
      // пламъците на ракетите
      const p = new Kit();
      p.add(cyl(0.085, 0, 1, 14, true), '#ff9a2e', [1, 0, 2.6], 0, -0.5, 0);
      p.add(cyl(0.05, 0, 0.62, 12, true), '#fff0b8', [1, 0, 3], 0, -0.31, 0);
      const g = p.done();
      E.fire = [1, -1].map(s => {
        const m = E.mesh(g);
        m.position.set(s * 0.66, 0.72, -1.06);
        m.rotation.x = Math.PI / 2;
        return m;
      });
      legs(K, 0, 0.9, -0.24, 1.45, { thigh: 0.24, shin: 0.1, open: 0.1 });
    },
    move(E, t, dt, v, m) {
      const k = clamp((m.g ?? 1) * 0.5 + v / 90, 0, 1);
      E.fire.forEach((q, i) => q.scale.set(1, (0.25 + 0.75 * k) * (1 + 0.16 * wob(t * 4, i * 2)), 1));
    },
  },
};
const BIG = 1.18; // толкова по-големи от истинските: на телефон да се вижда кой кара
export const RIDE_IDS = Object.keys(RIDES);
export const rideOf = id => RIDES[id];

// Същото, което makeCar връща за обикновена кола. dim: размерите на Tin Can, от които тръгват липсващите
export function makeRide(id, dim, o = {}) {
  const T = RIDES[id],
    root = new THREE.Group(),
    body = new THREE.Group(),
    geos = new Set(),
    fade = { value: 1 },
    mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, metalness: 1 });
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 srf; varying vec3 vSrf;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSrf=srf;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSrf;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vSrf.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vSrf.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vSrf.z;');
  };
  mat.customProgramCacheKey = () => 'ride1';
  const red = new THREE.MeshBasicMaterial({ color: '#7a0b0b', toneMapped: false }),
    reds = new Kit();
  root.add(body);
  root.scale.setScalar(BIG);
  const mesh = (g, par = body) => {
      geos.add(g);
      const m = new THREE.Mesh(g, mat);
      par.add(m);
      return m;
    },
    E = {
      mesh,
      part(K, p) {
        const m = mesh(K.done());
        m.position.set(...p);
        return m;
      },
      red: (x, y, z, r) => reds.add(cyl(r, r, 0.03, 16), '#fff', GLOSS, x, y, z, Math.PI / 2),
    },
    K = new Kit();
  T.build(K, E);
  mesh(K.done());
  const rg = reds.done();
  geos.add(rg);
  body.add(new THREE.Mesh(rg, red));
  const old = driver(!!(o.lod || o.light)),
    [sx, sy, sz, ss] = T.seat;
  old.g.position.set(sx, sy, sz);
  old.g.scale.setScalar(ss);
  body.add(old.g);
  if (T.scarf === 0) old.g.children[2].visible = false;
  const wheels = [];
  for (const a of ['f', 'r']) {
    const [x, r, z, w] = T.wheels[a],
      g0 = wheel(r, w, { ...T.wheels.o, ...(a === 'r' ? T.wheels.big : {}) });
    for (const s of [1, -1]) {
      const g = new THREE.Group(),
        sp = new THREE.Group();
      g.position.set(x * s, r, z);
      sp.scale.x = -s; // лицето на джантата е навън
      mesh(g0, sp);
      g.add(sp);
      root.add(g);
      wheels.push({ g, sp, f: a === 'f', r });
    }
  }
  let t = Math.random() * 9;
  const out = {
    ride: id,
    root,
    body,
    mat,
    wheels,
    dim: { ...dim, L: T.L * BIG, W: T.W * BIG, H: 1.6, wb: (T.wheels.f[2] - T.wheels.r[2]) * BIG },
    old: {
      g: old.g,
      move(dt, m) {
        t += dt;
        old.move(dt, m);
        T.move?.(E, t, dt, m.v || 0, m);
      },
    },
    setSteer(a) {
      for (const w of wheels) if (w.f) w.g.rotation.y = a;
    },
    spin(d) {
      for (const w of wheels) w.sp.rotation.x += d / w.r / BIG;
    },
    brake: k => red.color.setRGB(0.24 + k * 0.76, 0.006 + k * 0.022, 0.005 + k * 0.01),
    lamps() {},
    fade(f) {
      fade.value = f;
      mat.transparent = f < 1;
      mat.opacity = f;
      old.g.visible = f > 0.8;
    },
    tune() {},
    flood() {},
    dispose() {
      for (const g of geos) g.dispose();
      mat.dispose();
      red.dispose();
    },
  };
  out.brake(0);
  return out;
}
