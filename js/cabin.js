// Купето от шофьорското място: табло със скоростомер, волан, който се върти, и ръцете на шофьора
import * as THREE from 'three';
import { merge } from './dress.js';
import { t } from './lang.js';

// За всяка кола, в метри: eye очите [x, y, z], base къде започва предното стъкло [y, z], near ръбът на таблото към шофьора (z), w половин ширина на таблото,
// cut кутия, в която старото табло на модела се маха, за да не закрива новото,
// frame ръбът на предното стъкло (долен ъгъл, средата на колоната, горен ъгъл, средата горе, средата долу), door горният ръб на вратата
const FIT = {
  vihren: { eye: [0.35, 0.97, -0.49], base: [0.87, 0.4], near: 0.05, w: 0.68 },
  krivets: { eye: [0.35, 0.925, 0.05], base: [0.82, 0.84], near: 0.64, w: 0.68 },
  petrohan: { eye: [0.35, 1.07, -0.4], base: [0.94, 0.55], near: 0.2, w: 0.7 },
  donka: { eye: [0.26, 0.865, 0.01], base: [0.73, 0.68], near: 0.57, w: 0.6 },
  tenekiata: { eye: [0, 0.9, -0.26], base: [0.76, 0.33], near: 0.23, w: 0.25, cut: [-0.27, 0.6, 0.08, 0.27, 0.757, 0.31] },
  sharkolia: { eye: [0.37, 1.03, -0.5], base: [0.91, 0.41], near: 0.1, w: 0.71 },
  glarus: { eye: [0.35, 0.95, -0.3], base: [0.83, 0.38], near: 0.24, w: 0.6, cut: [-0.7, 0.55, 0.05, 0.7, 0.86, 0.36] },
  trakia: { eye: [0.365, 0.95, -0.51], base: [0.845, 0.44], near: 0.1, w: 0.68 },
  tok: { eye: [0.35, 0.955, -0.08], base: [0.85, 1.16], near: 0.52, w: 0.7 },
  smyana: { eye: [0, 0.85, 0.09], base: [0.7, 1.08], near: 0.68, w: 0.47 },
  sokol: {
    eye: [0.28, 0.935, -0.05],
    base: [0.862, 0.7],
    near: 0.5,
    w: 0.67,
    frame: [
      [0.497, 0.832, 0.655],
      [0.499, 0.941, 0.42],
      [0.48, 1.05, 0.145],
      [0, 1.075, 0.158],
      [0, 0.841, 0.88],
    ],
  },
  brasnach: {
    eye: [0.28, 0.925, -0.06],
    base: [0.845, 0.7],
    near: 0.49,
    w: 0.68,
    frame: [
      [0.531, 0.851, 0.618],
      [0.521, 0.955, 0.368],
      [0.492, 1.042, 0.128],
      [0, 1.058, 0.133],
      [0, 0.826, 0.868],
    ],
  },
  zmey: {
    eye: [0.28, 0.94, -0.05],
    base: [0.88, 0.67],
    near: 0.47,
    w: 0.68,
    frame: [
      [0.52, 0.838, 0.688],
      [0.511, 0.946, 0.439],
      [0.478, 1.054, 0.155],
      [0, 1.071, 0.164],
      [0, 0.857, 0.875],
    ],
  },
  hala: {
    eye: [0.24, 0.94, 0.02],
    base: [0.8, 0.86],
    near: 0.54,
    w: 0.645,
    door: 0.822,
    frame: [
      [0.402, 0.828, 0.705],
      [0.416, 0.949, 0.457],
      [0.396, 1.066, 0.16],
      [0, 1.091, 0.184],
      [0, 0.784, 0.915],
    ],
  },
  musala: {
    eye: [0.28, 0.91, -0.03],
    base: [0.838, 0.74],
    near: 0.52,
    w: 0.66,
    frame: [
      [0.515, 0.842, 0.662],
      [0.502, 0.932, 0.435],
      [0.487, 1.012, 0.236],
      [0, 1.035, 0.254],
      [0, 0.826, 0.86],
    ],
  },
  overkill: {
    eye: [0.27, 0.9, 0.03],
    base: [0.81, 0.86],
    near: 0.54,
    w: 0.64,
    frame: [
      [0.47, 0.8, 0.72],
      [0.47, 0.9, 0.5],
      [0.45, 1.0, 0.24],
      [0, 1.03, 0.25],
      [0, 0.78, 0.98],
    ],
  },
};
// Очите на шофьора и камерата над капака
export const eyeOf = id => FIT[id].eye;
export const cutOf = id => FIT[id].cut;
export const hoodOf = id => [0, FIT[id].base[0] + 0.26, FIT[id].base[1] - 0.04];

const V = (x, y, z) => new THREE.Vector3(x, y, z),
  UP = V(0, 1, 0);

// Повърхност през редица сечения: f(u, v) дава точка, u е по ширина, v по профила
function skin(nu, nv, f) {
  const p = [],
    ix = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.push(...f(i / nu, j));
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j,
        b = a + nv + 1;
      ix.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
const tube = (pts, r, n = 24, k = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), n, r, k);
const ball = (r, a = 12, b = 9) => new THREE.SphereGeometry(r, a, b);
const cyl = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
function plate(w, h, r, d) {
  // заоблен правоъгълник с дебелина d, лицето му е към -z (към шофьора)
  const s = new THREE.Shape(),
    x = w / 2,
    y = h / 2;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r);
  s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y);
  s.quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r);
  s.quadraticCurveTo(-x, -y, -x + r, -y);
  return new THREE.ExtrudeGeometry(s, {
    depth: d,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 5,
  }).translate(0, 0, -d / 2);
}

// Ръкавица, хванала волана. s: 1 е лявата (наляво е +x). Връща части за merge и къде е китката.
function glove(s, x, y) {
  const L = [],
    G = '#1d1e23',
    K = '#2b2d34',
    at = (a, b, c) => [s * a, b, c];
  L.push(
    [ball(1).scale(0.031, 0.047, 0.03), G, at(x + 0.036, y - 0.004, -0.01)],
    [ball(1).scale(0.024, 0.036, 0.012), K, at(x + 0.04, y + 0.004, -0.033)],
  );
  for (let i = 0; i < 4; i++) {
    // пръстите минават зад венеца и се показват отвътре
    const h = y + 0.032 - i * 0.0215,
      R = 0.0255 - (i === 3 ? 0.002 : 0),
      pts = [];
    for (let k = 0; k <= 9; k++) {
      const f = -0.35 + (k / 9) * 4.0;
      pts.push(V(s * (x + R * Math.cos(f) * 1.12), h - k * 0.0006, R * Math.sin(f) * 1.02));
    }
    L.push(
      [tube(pts, 0.0108 - (i === 3 ? 0.001 : 0), 14, 7), G],
      [ball(0.0112, 8, 6), G, pts[9].toArray()],
      [ball(0.0125, 8, 6), K, [s * (x + 0.029), h + 0.001, -0.012]],
    );
  }
  const th = [V(s * (x + 0.034), y + 0.02, -0.024), V(s * (x + 0.016), y + 0.042, -0.029), V(s * (x - 0.008), y + 0.058, -0.026)];
  L.push([tube(th, 0.0128, 8, 8), G], [ball(0.0128, 9, 7), G, th[2].toArray()], [ball(0.0135, 9, 7), G, th[0].toArray()]);
  return { L, wrist: V(s * (x + 0.052), y - 0.046, -0.034) };
}

// В затворената кола покривът пази сянка, затова пряката светлина вътре е по-слаба
function shaded(m, k) {
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <aomap_fragment>',
      `#include <aomap_fragment>\nreflectedLight.directDiffuse*=${k.toFixed(2)}; reflectedLight.directSpecular*=${k.toFixed(2)};`,
    );
  };
  m.customProgramCacheKey = () => 'cab' + k;
  return m;
}

export function makeCabin(car, { paint, suit }) {
  const F = FIT[car.id],
    [ex, ey, ez] = F.eye,
    [yb, zb] = F.base,
    zn = F.near,
    w = F.w,
    old = car.id === 'donka';
  const yd = Math.min(yb - 0.012, ey - 0.098); // горният ръб на таблото
  const sun = car.id === 'glarus' || car.id === 'tenekiata' ? 0.8 : 0.34,
    std = o => shaded(new THREE.MeshStandardMaterial(o), sun);
  const root = new THREE.Group(),
    soft = std({ vertexColors: true, roughness: 0.94, metalness: 0, envMapIntensity: 0.42 }),
    hard = std({ vertexColors: true, roughness: 0.34, metalness: 0.82, envMapIntensity: 0.8 }),
    tint = std({ color: paint, roughness: 0.42, metalness: 0.1, envMapIntensity: 0.55 });
  const geos = [],
    add = (list, m, to = root) => {
      const g = merge(list),
        x = new THREE.Mesh(g, m);
      geos.push(g);
      x.userData.keep = true;
      x.frustumCulled = false;
      to.add(x);
      return x;
    };

  // --- табло: над приборите има козирка, към вратите ръбът се отдръпва
  const X = u => -w + u * 2 * w,
    bump = x => 0.036 * Math.exp(-Math.pow((x - ex) / 0.185, 6)),
    back = x => 0.055 * Math.pow(Math.abs(x) / w, 3) + (Math.abs(x - ex) > 0.2 ? 0.012 : 0),
    far = Math.max(zn + 0.1, zb + 0.07);
  const top = x => {
    const h = bump(x),
      n = zn + back(x),
      m = Math.min(n + 0.15, (n + far) / 2 + 0.02);
    return [
      [Math.min(yb - 0.07, yd - 0.045), far],
      [yd - 0.004 + h * 0.55, m],
      [yd + 0.002 + h, n + 0.045],
      [yd - 0.002 + h, n + 0.014],
      [yd - 0.013 + h, n],
      [yd - 0.028 + h, n + 0.006],
      [yd - 0.034 + h, n + 0.03],
    ];
  };
  const face = x => {
    const h = bump(x),
      n = zn + back(x);
    return [
      [yd - 0.034 + h, n + 0.03],
      [yd - 0.04 + h, n + 0.058],
      [yd - 0.15, n + 0.04],
      [yd - 0.168, n + 0.018],
      [yd - 0.185, n + 0.02],
      [yd - 0.3, n + 0.07],
      [yd - 0.52, n + 0.15],
    ];
  };
  const S = [
    [
      skin(56, 6, (u, j) => {
        const x = X(u),
          q = top(x)[j];
        return [x, q[0], q[1]];
      }),
      '#1a1b20',
    ],
    [
      skin(56, 6, (u, j) => {
        const x = X(u),
          q = face(x)[j];
        return [x, q[0], q[1]];
      }),
      '#24262d',
    ],
  ];
  const M = [],
    C = [];
  C.push([
    skin(56, 1, (u, j) => {
      const x = X(u),
        n = zn + back(x);
      return [x, yd - 0.1675 - j * 0.0155, n + 0.0165 + j * 0.001];
    }),
    '#fff',
  ]); // лента в цвета на колата
  // врати: тъмна тапицерия с подлакътник, лента в цвета на колата и дръжка
  if (w > 0.3)
    for (const s of [1, -1]) {
      const T = F.door || yb - 0.05,
        q = [
          [0, 0],
          [0.012, -0.014],
          [0.014, -0.15],
          [0.052, -0.182],
          [0.054, -0.232],
          [0.016, -0.262],
          [0.01, -0.62],
        ],
        z0 = zn + 0.11,
        z1 = ez - 0.5,
        P = (u, j, k = 0) => {
          const v = s > 0 ? u : 1 - u;
          return [s * (w + 0.012 - q[j][0] - k), T + q[j][1], z0 + (z1 - z0) * v];
        };
      S.push([skin(10, 6, (u, j) => P(u, j)), '#1c1d22']);
      C.push([
        skin(10, 1, (u, j) => {
          const a = P(u, 1, 0.0015),
            b = P(u, 2, 0.0015),
            k = 0.52 + j * 0.11;
          return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2]];
        }),
        '#fff',
      ]);
      M.push([
        tube(
          [
            V(s * (w - 0.004), T - 0.055, zn - 0.02),
            V(s * (w - 0.026), T - 0.055, zn - 0.05),
            V(s * (w - 0.026), T - 0.055, zn - 0.13),
            V(s * (w - 0.004), T - 0.055, zn - 0.16),
          ],
          0.0055,
          20,
          6,
        ),
        '#aeb3ba',
      ]);
    }
  // рамка около предното стъкло и плотът от таблото до него
  if (F.frame) {
    const [A, m, B, T, D] = F.frame.map(p => V(...p)),
      H = [],
      n = V(0, 0, 0),
      t = V(0, 0, 0),
      W = [
        [-0.004, -0.008],
        [-0.003, 0.007],
        [0.008, 0.014],
        [0.044, 0.014],
        [0.058, 0.008],
        [0.066, -0.012],
      ];
    const oP = V(0.74, -0.12, -0.66).normalize(),
      oT = V(0, -0.12, -0.99).normalize(),
      on = (f, q = V(0, 0, 0)) => q.set(...['x', 'y', 'z'].map(k => A[k] * (1 - f) * (1 - 2 * f) + 4 * m[k] * f * (1 - f) + B[k] * f * (2 * f - 1)));
    for (let i = -1; i <= 8; i++)
      H.push([
        i < 0 ? A.clone().sub(m).setLength(0.1).add(A) : on(i / 8),
        i < 0
          ? on(0.1).sub(A).normalize()
          : on(Math.min(1, i / 8 + 0.05))
              .sub(on(Math.max(0, i / 8 - 0.05)))
              .normalize(),
        oP,
      ]);
    const tP = H[9][1],
      tT = T.clone().sub(B).normalize();
    for (let i = 1; i <= 6; i++)
      H.push([
        B,
        tP
          .clone()
          .lerp(tT, i / 6)
          .normalize(),
        oP
          .clone()
          .lerp(oT, i / 6)
          .normalize(),
      ]);
    for (let i = 1; i <= 6; i++)
      H.push([
        B.clone()
          .lerp(T, i / 6)
          .setY(B.y + (T.y - B.y) * Math.sin(((i / 6) * Math.PI) / 2)),
        tT,
        oT,
      ]);
    for (const s of [1, -1])
      S.push([
        skin(H.length - 1, 5, (u, j) => {
          const [c, tg, o] = H[Math.round((s > 0 ? u : 1 - u) * (H.length - 1))];
          n.crossVectors(tg, o).normalize();
          if (n.y > 0 || n.z > 0.3) n.negate(); // навътре към шофьора
          n.multiplyScalar(1 - 0.5 * o.dot(oT) ** 4); // горе е по-тънка, за да не стеснява гледката
          return [s * (c.x + o.x * W[j][0] + n.x * W[j][1]), c.y + o.y * W[j][0] + n.y * W[j][1], c.z + o.z * W[j][0] + n.z * W[j][1]];
        }),
        '#141519',
      ]);
    S.push([
      skin(48, 3, (u, j) => {
        // до ъгъла на стъклото следва ръба му, нататък отива към вратата
        const x = (-1 + u * 2) * (w - 0.01),
          ax = Math.abs(x),
          k = Math.pow(Math.min(1, ax / A.x), 5),
          e = Math.max(0, (ax - A.x) / (w - A.x)),
          zd = zn + 0.055 + back(x);
        const y = D.y + (A.y - D.y) * k - e * 0.012,
          z = Math.max(D.z + (A.z - D.z) * k - e * (A.z - 0.52), zd + 0.02),
          q = [
            [y - 0.03, z],
            [y + 0.007, z - 0.006],
            [y + 0.006, z - 0.016],
            [yd - 0.006, zd],
          ][j];
        return [x, q[0], q[1]];
      }),
      '#17181d',
    ]);
  }
  // уреди: кутия зад екрана, духалки, копчета
  const sw = Math.min(0.31, w * 1.5),
    sh = sw * 0.36,
    sy = yd - 0.034 + 0.036 - sh / 2 - 0.008,
    sz = zn + 0.046;
  S.push([plate(sw + 0.022, sh + 0.02, 0.014, 0.02), '#0b0c0f', [ex, sy, sz + 0.014]]);
  if (w > 0.4)
    for (const x of [ex - 0.245, ex + 0.245, ex - 0.47]) {
      if (Math.abs(x) > w - 0.07) continue;
      const z = zn + back(x) + 0.04,
        y = yd - 0.095;
      M.push([new THREE.TorusGeometry(0.036, 0.0055, 8, 24), '#aeb3ba', [x, y, z - 0.006]]);
      S.push(
        [cyl(0.034, 0.034, 0.012, 20), '#08090b', [x, y, z + 0.004], [Math.PI / 2, 0, 0]],
        [new THREE.BoxGeometry(0.066, 0.005, 0.01), '#2f3138', [x, y, z - 0.005]],
        [new THREE.BoxGeometry(0.005, 0.066, 0.01), '#2f3138', [x, y, z - 0.005]],
      );
    }
  if (w > 0.4)
    for (let i = 0; i < 4; i++) {
      // ключета в средата
      const x = ex - Math.sign(ex || -1) * 0.355 + (i - 1.5) * 0.03,
        z = zn + back(x) + 0.03;
      M.push(
        [cyl(0.0035, 0.0045, 0.024, 8), '#c9ccd1', [x, yd - 0.137, z - 0.012], [1.15, 0, 0]],
        [cyl(0.008, 0.008, 0.006, 12), '#7d828a', [x, yd - 0.143, z], [Math.PI / 2, 0, 0]],
      );
    }

  // --- екран с уредите
  const cv = document.createElement('canvas'),
    x = cv.getContext('2d');
  cv.width = 512;
  cv.height = 184;
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 4;
  const lit = new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }),
    sg = new THREE.PlaneGeometry(sw, sh).rotateY(Math.PI),
    screen = new THREE.Mesh(sg, lit);
  geos.push(sg);
  screen.userData.keep = true;
  screen.position.set(ex, sy, sz - 0.0015);
  root.add(screen);

  // --- волан
  const pivot = new THREE.Group(),
    spin = new THREE.Group(),
    wy = old ? yd - 0.205 : Math.max(yd - 0.142, ey - 0.24) - (w < 0.5 ? 0.05 : 0), // в тясното купе воланът е по-ниско, за да не закрива скоростта
    wz = zn - 0.105,
    tilt = 0.38;
  pivot.position.set(ex, wy, wz);
  pivot.rotation.x = tilt;
  root.add(pivot);
  pivot.add(spin);
  S.push([cyl(0.026, 0.034, 0.16, 14), '#141519', [ex, wy - 0.035, wz + 0.085], [Math.PI / 2 - tilt, 0, 0]]);
  const W = [],
    WM = [],
    WC = [];
  if (old) {
    // тънък кръгъл волан с дървен венец и три спици
    W.push([new THREE.TorusGeometry(0.155, 0.0125, 10, 56), '#5d3419'], [cyl(0.03, 0.034, 0.022, 22), '#17181c', [0, 0, -0.01], [Math.PI / 2, 0, 0]]);
    for (const a of [0, Math.PI, -Math.PI / 2])
      WM.push([new THREE.BoxGeometry(0.136, 0.022, 0.004), '#c9ccd1', [Math.cos(a) * 0.086, Math.sin(a) * 0.086, 0], [0, 0, a]]);
    WM.push([new THREE.TorusGeometry(0.031, 0.003, 8, 24), '#c9ccd1', [0, 0, -0.021]]);
    WC.push(
      [cyl(0.02, 0.02, 0.004, 20), '#fff', [0, 0, -0.023], [Math.PI / 2, 0, 0]],
      [new THREE.TorusGeometry(0.155, 0.0131, 10, 6, 0.13).rotateZ(Math.PI / 2 - 0.065), '#fff'],
    );
  } else {
    // състезателен, отворен отгоре, за да се виждат уредите
    const half = [
        [0.098, 0.112],
        [0.14, 0.098],
        [0.163, 0.055],
        [0.166, 0],
        [0.157, -0.055],
        [0.12, -0.105],
        [0.06, -0.122],
      ],
      P = [
        ...half.map(p => V(p[0], p[1], 0)),
        ...half
          .slice()
          .reverse()
          .map(p => V(-p[0], p[1], 0)),
      ];
    W.push([tube(P, 0.0148, 96, 10), '#1b1c21'], [plate(0.15, 0.086, 0.022, 0.016), '#24262c', [0, -0.006, 0.002]]);
    for (const s of [1, -1]) {
      W.push(
        [ball(0.0148, 10, 8), '#1b1c21', [s * 0.098, 0.112, 0]],
        [new THREE.BoxGeometry(0.082, 0.03, 0.01), '#24262c', [s * 0.122, 0.006, 0.003], [0, 0, s * 0.1]],
        [new THREE.BoxGeometry(0.03, 0.036, 0.01), '#24262c', [s * 0.05, -0.09, 0.003], [0, 0, -s * 0.2]],
      );
      WC.push(
        [new THREE.TorusGeometry(0.015, 0.0022, 6, 16), '#fff', [s * 0.1605, 0.064, 0], [Math.PI / 2, 0, 0]],
        [new THREE.TorusGeometry(0.015, 0.0022, 6, 16), '#fff', [s * 0.1605, -0.05, 0], [Math.PI / 2, 0, 0]],
      );
      ['#d3261c', '#e9b13a', '#2467d6'].forEach((c, i) =>
        W.push([cyl(0.0068, 0.0074, 0.008, 12), i === 1 && s < 0 ? '#3f8f57' : c, [s * 0.056, 0.02 - i * 0.026, -0.011], [Math.PI / 2, 0, 0]]),
      );
    }
    for (const [a, b] of [
      [0.022, 0.023],
      [-0.022, 0.023],
      [0, -0.036],
    ])
      WM.push([cyl(0.0045, 0.0045, 0.004, 8), '#aeb3ba', [a, b, -0.01], [Math.PI / 2, 0, 0]]);
    WC.push([plate(0.046, 0.026, 0.008, 0.004), '#fff', [0, -0.006, -0.011]]);
  }
  add(S, soft);
  if (M.length) add(M, hard);
  add(C, tint);

  // --- ръце: ръкавиците се въртят с волана, ръкавите гледат към лактите
  const gx = old ? 0.152 : 0.1655,
    gy = old ? 0.03 : 0.006,
    H = [glove(1, gx, gy), glove(-1, gx, gy)],
    sleeve = new THREE.LatheGeometry(
      [
        [0.028, 0.012],
        [0.036, 0.01],
        [0.0385, -0.02],
        [0.0365, -0.055],
        [0.0345, -0.075],
        [0.0385, -0.11],
        [0.0375, -0.15],
        [0.0405, -0.2],
        [0.0395, -0.25],
        [0.0435, -0.34],
        [0.0455, -0.55],
        [0.05, -1],
      ]
        .map(q => new THREE.Vector2(q[0], q[1]))
        .reverse(),
      18,
    ),
    cuff = [],
    arms = [];
  geos.push(sleeve);
  for (const h of H) {
    W.push(...h.L);
    cuff.push([ball(0.0335, 12, 9), '#17181c', h.wrist.toArray()]);
  }
  add([...W, ...cuff], soft, spin);
  add(WM, hard, spin);
  add(WC, tint, spin);
  const cloth = std({ color: new THREE.Color(suit).multiplyScalar(0.62), roughness: 0.96, envMapIntensity: 0.5 });
  H.forEach((h, i) => {
    const s = i ? -1 : 1,
      m = new THREE.Mesh(sleeve, cloth);
    m.userData.keep = true;
    m.frustumCulled = false;
    root.add(m);
    arms.push({ m, wrist: h.wrist, elbow: V(ex + s * 0.27, wy - 0.31, wz - 0.24) });
  });

  const a = V(0, 0, 0),
    d = V(0, 0, 0);
  const turn = r => {
    // + е наляво
    spin.rotation.z = -r;
    pivot.updateMatrix();
    spin.updateMatrix();
    for (const q of arms) {
      a.copy(q.wrist).applyMatrix4(spin.matrix).applyMatrix4(pivot.matrix);
      d.copy(a).sub(q.elbow);
      const l = d.length();
      q.m.position.copy(a);
      q.m.quaternion.setFromUnitVectors(UP, d.multiplyScalar(1 / l)); // ръкавът сочи надолу от китката
      q.m.scale.set(1, l, 1);
    }
  };
  turn(0);

  // --- цифрите: рисуват се само когато нещо се смени
  let key = '';
  const show = (kmh, gear, rpm, boost, burn) => {
    const r = Math.round(rpm * 24),
      b = Math.round(boost * 30),
      k = [kmh, gear, r, b, burn].join();
    if (k === key) return;
    key = k;
    const W0 = 512,
      H0 = 184;
    x.fillStyle = '#05070b';
    x.fillRect(0, 0, W0, H0);
    for (let i = 0; i < 24; i++) {
      x.fillStyle = i < r ? (i > 20 ? '#ff4a3a' : i > 15 ? '#ffc94a' : '#fbf5f1') : '#1a2130';
      x.fillRect(14 + i * 20.3, 146, 16, 26);
    }
    x.textAlign = 'right';
    x.fillStyle = '#fbf5f1';
    x.font = 'italic 900 148px SofiaX,"Arial Narrow",sans-serif';
    x.fillText(String(kmh), 344, 122);
    x.textAlign = 'left';
    x.font = '700 32px SofiaX,"Arial Narrow",sans-serif';
    x.fillText(t('км/ч'), 358, 122);
    x.fillStyle = '#1a2130';
    x.fillRect(14, 14, 84, 116);
    x.fillStyle = '#ffd98a';
    x.textAlign = 'center';
    x.font = '900 104px SofiaX,"Arial Narrow",sans-serif';
    x.fillText(String(gear), 56, 108);
    x.fillStyle = '#1a2130';
    x.fillRect(358, 14, 140, 50);
    x.fillStyle = burn ? '#fbf5f1' : '#2f78f0';
    x.fillRect(358, 14, (140 * b) / 30, 50);
    x.textAlign = 'left';
    x.font = '700 36px SofiaX,"Arial Narrow",sans-serif';
    x.fillStyle = burn ? '#1b2436' : '#fbf5f1';
    x.fillText(t('Турбо'), 368, 51);
    tx.needsUpdate = true;
  };
  show(0, 1, 0, 0, 0);

  root.visible = false;
  return {
    root,
    turn,
    show,
    paint: h => tint.color.set(h),
    dispose: () => {
      for (const g of geos) g.dispose();
      for (const m of [soft, hard, tint, lit, cloth]) m.dispose();
      tx.dispose();
    },
  };
}
