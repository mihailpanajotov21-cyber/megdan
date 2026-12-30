// Изгледите на магистралата в „Между колите“: пътят е един и същ, сменят се пейзажът, небето и светлината.
// Небето и светлината са в looks.js (LOOK и RELIEF под същите имена). Тук е какво расте и стои край пътя и картинките за менюто.
// Всичко се слага в първите T метра и се повтаря след тях, за да няма снадка, когато колата се върне с T назад.
import * as THREE from 'three';

export const VIEWS = [
  { id: 'zalez', name: 'Залез' },
  { id: 'grad', name: 'Нощен град' },
  { id: 'planina', name: 'Планина' },
  { id: 'pustinya', name: 'Пустиня' },
  { id: 'more', name: 'Море' },
  { id: 'gora', name: 'Гора' },
  { id: 'snyag', name: 'Снежен път' },
];
export const viewOf = id => (VIEWS.some(v => v.id === id) ? id : 'zalez');

const V = (...a) => new THREE.Vector3(...a),
  C = h => new THREE.Color(h),
  UP = V(0, 1, 0);

// k: общите неща от dress.js; връща true, ако изгледът си има собствени дървета и стълбове
export function scenery(look, k) {
  const f = { planina, pustinya, more, grad, gora, snyag }[look];
  if (!f) return false;
  f({ ...k, ...kit(k) });
  return true;
}

function kit({ S, scene, R, T, end, rep, q }) {
  const dense = Math.min(1.1, q / 0.8); // на слаб телефон по-рядко
  const shown = [];
  S.eyes.push(cam => {
    const z = cam.position.z;
    for (const o of shown) o.m.visible = o.a - z < o.far && z - o.b < 40;
  });
  // Много еднакви неща на парчета по дължината; far: по-далечните от толкова метра не се рисуват
  const many = (g, m, list, far = 1900, step = 250) => {
    const M = new THREE.Matrix4(),
      one = V(1, 1, 1),
      by = new Map();
    for (const o of rep(list)) {
      const c = Math.floor(o.p.z / step);
      by.has(c) ? by.get(c).push(o) : by.set(c, [o]);
    }
    for (const part of by.values()) {
      const q = new THREE.InstancedMesh(g, m, part.length);
      let a = 1e9,
        b = -1e9;
      part.forEach((t, i) => {
        M.compose(t.p, t.q, t.s || one);
        q.setMatrixAt(i, M);
        if (t.c) q.setColorAt(i, t.c);
        a = Math.min(a, t.p.z);
        b = Math.max(b, t.p.z);
      });
      q.computeBoundingSphere();
      scene.add(q);
      shown.push({ m: q, a, b, far });
    }
  };
  // Готова мрежа, която стои на едно място, и повторението ѝ след T метра
  const twice = (g, m, z0, z1, far = 1900, set) => {
    for (const dz of [0, T]) {
      if (z0 + dz > end) continue;
      const o = new THREE.Mesh(g, m);
      o.position.z = dz;
      set?.(o);
      scene.add(o);
      shown.push({ m: o, a: z0 + dz, b: z1 + dz, far });
    }
  };
  // n случайни места: на d0..d1 метра от средата на пътя, pw над 1 ги сгъстява към пътя; side: 1 вляво, -1 вдясно
  const scatter = (n, d0, d1, side, f, pw = 1.6) => {
    const l = [];
    for (let i = 0; i < n * dense; i++) {
      const sd = side || (R() < 0.5 ? -1 : 1),
        x = sd * (d0 + (d1 - d0) * Math.pow(R(), pw)),
        z = R() * (T - 2) + 1,
        o = f(x, S.heightAt(x, z).y, z, sd);
      if (o) l.push(o);
    }
    return l;
  };
  const spin = (a = R() * 6.28) => new THREE.Quaternion().setFromAxisAngle(UP, a),
    tone = (c, h = 0.03, l = 0.05) => C(c).offsetHSL((R() - 0.5) * h, (R() - 0.5) * 0.08, (R() - 0.5) * l);
  return { many, twice, scatter, spin, tone };
}

const matte = o => new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true, ...o });

// Камък: неравен многостен
function stone(sq = 0.7, seed = 0) {
  const g = new THREE.IcosahedronGeometry(1, 1),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = V(p.getX(i), p.getY(i), p.getZ(i));
    v.multiplyScalar(0.8 + 0.34 * Math.sin(v.x * 4 + v.z * 3 + seed) * Math.cos(v.y * 5 + seed));
    p.setXYZ(i, v.x, v.y * sq, v.z);
  }
  g.computeVertexNormals();
  return g;
}

// Бор на етажи; snow: колко сняг има по клоните
function fir(geom, snow = 0, tiers = 4, wide = 1) {
  const pos = [],
    col = [],
    nor = [],
    ix = [];
  const cone = (y0, y1, r, a, b, K = 8) => {
    const o = pos.length / 3;
    for (let i = 0; i <= K; i++) {
      const t = (i / K) * 6.2832,
        x = Math.cos(t),
        z = Math.sin(t),
        w = 1 + 0.16 * Math.sin(i * 2.7 + y0 * 3);
      pos.push(x * r * w, y0 - 0.12 * (i % 2), z * r * w, 0, y1, 0);
      nor.push(x * 0.8, 0.55, z * 0.8, x * 0.45, 0.88, z * 0.45);
      col.push(...a, ...b);
      if (i < K) ix.push(o + i * 2, o + i * 2 + 1, o + i * 2 + 2);
    }
  };
  cone(-0.2, 1.8, 0.14, [0.34, 0.24, 0.18], [0.34, 0.24, 0.18], 5);
  for (let i = 0; i < tiers; i++) {
    const f = i / (tiers - 1),
      y = 0.75 + f * 3.1,
      r = (1.12 - 0.66 * f) * wide,
      s = snow * (0.55 + 0.45 * f),
      // със сняг цветът е в самите върхове, а оттенъкът на всяко дърво само леко го мени
      dark = snow ? [0.035, 0.085, 0.07] : [0.5, 0.5, 0.5],
      top = snow ? [0.05 + s * 0.85, 0.12 + s * 0.84, 0.1 + s * 0.92] : [1.25, 1.25, 1.25];
    cone(y, y + 1.55 + 0.1 * i, r, dark, top);
  }
  return geom(pos, nor, col, ix);
}

function planina({ geom, merge, box, many, scatter, spin, tone, R, wl, S }) {
  const pine = (x, y, z) => {
    const s = 1.7 + R() * 1.5;
    return { p: V(x, y - 0.25, z), q: spin(), s: V(s * (0.88 + R() * 0.3), s * (0.95 + R() * 0.3), s * (0.88 + R() * 0.3)), c: C('#ffffff').multiplyScalar(0.82 + R() * 0.3) };
  };
  // гора по склоновете, сгъстена на петна
  const lone = scatter(1250, wl + 8, 132, 0, (x, y, z) => (S.nz(x, z, 0.0135) > 0.44 || R() < 0.12 ? pine(x, y, z) : null), 1.35);
  many(fir(geom, 0.62), matte({ side: THREE.DoubleSide }), lone, 1900, 250);
  // камъни
  many(
    stone(0.8, 2),
    new THREE.MeshStandardMaterial({ roughness: 0.95 }),
    scatter(90, wl + 6, 80, 0, (x, y, z) => {
      const s = 0.8 + Math.pow(R(), 2) * 3.4;
      return { p: V(x, y, z), q: spin(), s: V(s * 1.2, s, s), c: tone('#8d939b', 0.01, 0.12) };
    }),
    900,
  );
  // дървени къщи със сняг на покрива
  const roof = (w, h, d, c, y) => {
    const g = new THREE.CylinderGeometry(0.001, w, h, 4, 1).rotateY(Math.PI / 4);
    g.scale(1, 1, d);
    return [g, c, [0, y, 0]];
  };
  const house = merge([
    [box(7, 2.2, 6), '#8b8a86', [0, 0.6, 0]],
    [box(7.2, 2.8, 6.2), '#6d4528', [0, 3.0, 0]],
    roof(6.6, 3.0, 0.86, '#f2f6fa', 5.85),
    [box(0.9, 2.6, 0.9), '#7a7672', [1.6, 6.0, 0.6]],
    [box(1.1, 0.35, 1.1), '#f2f6fa', [1.6, 7.4, 0.6]],
    [box(7.6, 0.16, 1.5), '#54351f', [0, 2.2, 3.7]],
    [box(7.6, 0.75, 0.1), '#7d5231', [0, 2.75, 4.4]],
  ]);
  const wins = merge([-2.2, 0, 2.2].flatMap(x => [[box(1.1, 1.1, 0.08), '#ffcf86', [x, 3.4, 3.13]], [box(1.1, 1.1, 0.08), '#ffcf86', [x, 3.4, -3.13]]]));
  const at = [];
  for (let i = 0; i < 9; i++) {
    const sd = i % 2 ? 1 : -1,
      z = (i + 0.5) * (2000 / 9) + (R() - 0.5) * 60,
      x = sd * (30 + R() * 16);
    at.push({ p: V(x, S.heightAt(x, z).y - 0.6, z), q: spin((sd > 0 ? -Math.PI / 2 : Math.PI / 2) + (R() - 0.5) * 0.7) });
  }
  many(house, matte({ roughness: 0.85 }), at, 1500, 500);
  many(wins, new THREE.MeshBasicMaterial({ vertexColors: true }), at, 420, 500);
}

function pustinya({ geom, merge, cyl, box, many, twice, scatter, spin, tone, R, wl, S, T, end, rock }) {
  // кактуси: ствол с две ръце, които се извиват нагоре
  const arm = (r, h, x, y, a = 0) => [
      [cyl(r, r * 1.04, h, 7), '#ffffff', [x, y + h / 2, 0]],
      [new THREE.SphereGeometry(r, 7, 3, 0, 6.2832, 0, 1.5708), '#f0f0f0', [x, y + h, 0]],
      ...(a ? [[cyl(r * 0.95, r * 0.95, Math.abs(a), 7), '#cfcfcf', [x - a / 2, y + r * 0.4, 0], [0, 0, Math.PI / 2]], [new THREE.SphereGeometry(r, 7, 4), '#d8d8d8', [x, y + r * 0.4, 0]]] : []),
    ],
    cactus = [
      merge([...arm(0.34, 4.6, 0, -0.3), ...arm(0.23, 1.7, 1.05, 1.9, 1.05), ...arm(0.21, 1.25, -0.95, 2.45, -0.95)]),
      merge([...arm(0.3, 3.2, 0, -0.3), ...arm(0.2, 1.1, 0.8, 1.5, 0.8)]),
    ];
  cactus.forEach((g, i) =>
    many(
      g,
      matte({ roughness: 0.95 }),
      scatter(i ? 70 : 85, wl + 5, 74, 0, (x, y, z) => {
        const s = 0.85 + R() * 0.75;
        return { p: V(x, y, z), q: spin(), s: V(s, s * (0.9 + R() * 0.35), s), c: tone('#5f7f45', 0.04, 0.06) };
      }),
      750,
    ),
  );
  // сухи храсти и червени камъни
  many(
    stone(0.7, 1),
    new THREE.MeshStandardMaterial({ roughness: 1 }),
    scatter(330, wl + 3, 80, 0, (x, y, z) => {
      const s = 0.35 + R() * 0.6;
      return { p: V(x, y + s * 0.25, z), q: spin(), s: V(s * 1.3, s, s * 1.2), c: tone(R() < 0.6 ? '#9a8a45' : '#7d7a3c', 0.04, 0.08) };
    }),
    420,
  );
  many(
    stone(0.75, 3),
    new THREE.MeshStandardMaterial({ roughness: 0.96 }),
    scatter(120, wl + 4.5, 110, 0, (x, y, z) => {
      const s = 0.5 + Math.pow(R(), 2.4) * 4;
      return { p: V(x, y, z), q: spin(), s: V(s * 1.2, s, s), c: tone('#a8512c', 0.02, 0.08) };
    }),
    900,
  );
  // маси от червена скала: стъпаловидни, с отвесни стени и сипей отдолу
  const pos = [],
    ix = [];
  const butte = (cx, cz, r, h, seed) => {
    const K = 16,
      y0 = S.heightAt(cx, cz).y - 3,
      prof = [
        [1.75, 0],
        [1.32, 0.2],
        [1.02, 0.34],
        [0.96, 0.62],
        [0.86, 0.66],
        [0.8, 0.97],
        [0.72, 1.0],
        [0, 1.02],
      ],
      o = pos.length / 3;
    prof.forEach(([q, y], j) => {
      for (let i = 0; i < K; i++) {
        const a = (i / K) * 6.2832,
          w = 1 + 0.2 * Math.sin(a * 2 + seed) + 0.11 * Math.sin(a * 5 + seed * 2.3) + (j > 1 && j < 6 ? 0.06 * Math.sin(a * 9 + seed * 3) : 0);
        pos.push(cx + Math.cos(a) * r * q * w, y0 + h * y * (1 + 0.03 * Math.sin(a * 3 + seed)), cz + Math.sin(a) * r * q * w * 1.25);
      }
    });
    for (let j = 0; j < prof.length - 1; j++)
      for (let i = 0; i < K; i++) {
        const a = o + j * K + i,
          b = o + j * K + ((i + 1) % K);
        ix.push(a, a + K, b, b, a + K, b + K);
      }
  };
  for (let i = 0; i < 11; i++) {
    const r = 9 + R() * 15;
    butte((i % 2 ? 1 : -1) * (84 + R() * 46), (i + 0.5) * (T / 11) + (R() - 0.5) * 50, r, 20 + r * (0.9 + R() * 0.9), i * 1.7);
  }
  // две тънки скални кули по-близо до пътя
  butte(48, 640, 3.6, 19, 5);
  butte(-52, 1530, 4.2, 23, 9);
  twice(geom(pos, null, null, ix), rock, 0, T);
  // дървени стълбове с жици
  const pole = merge([
      [cyl(0.11, 0.16, 9, 6), '#5a4030', [0, 4.0, 0]],
      [box(2.3, 0.14, 0.14), '#4c3626', [0, 7.7, 0]],
      [box(1.7, 0.12, 0.12), '#4c3626', [0, 6.9, 0]],
      ...[-1.02, -0.4, 0.4, 1.02].map(x => [cyl(0.045, 0.045, 0.2, 5), '#d9d4c6', [x, 7.87, 0]]),
    ]),
    X = -(wl + 6.5),
    ps = [],
    wire = [],
    at = z => S.heightAt(X, z).y;
  for (let z = 25; z < T; z += 50) ps.push({ p: V(X, at(z) - 0.4, z), q: spin(0) });
  for (let z = 25; z < end - 50; z += 50) {
    const a = at(z % T),
      b = at((z + 50) % T);
    for (const x of [-1.02, -0.4, 0.4, 1.02])
      for (let j = 0; j < 5; j++) {
        const p = f => [X + x, a + (b - a) * f + 7.55 - 4 * 0.85 * f * (1 - f), z + 50 * f];
        wire.push(...p(j / 5), ...p((j + 1) / 5));
      }
  }
  many(pole, matte(), ps, 1100, 500);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
  const w = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#3d2c22', transparent: true, opacity: 0.55 }));
  S.scene.add(w);
}

function more({ geom, merge, cyl, box, tree, many, twice, scatter, spin, tone, R, wl, S, T, end, floorY, solid, scene }) {
  // палми край брега
  const palm = (() => {
    const pos = [],
      nor = [],
      col = [],
      ix = [],
      K = 6,
      bend = y => 0.024 * y * y;
    [0, 2.2, 4.4, 6.6].forEach((y, j) => {
      for (let i = 0; i < K; i++) {
        const a = (i / K) * 6.2832,
          r = 0.2 - 0.022 * j;
        pos.push(Math.cos(a) * r + bend(y), y - 0.3, Math.sin(a) * r);
        nor.push(Math.cos(a), 0.2, Math.sin(a));
        const c = 0.9 + 0.25 * (j % 2);
        col.push(0.42 * c, 0.32 * c, 0.22 * c);
        if (j) {
          const o = (j - 1) * K + i,
            n = (j - 1) * K + ((i + 1) % K);
          ix.push(o, o + K, n, n, o + K, n + K);
        }
      }
    });
    const x0 = bend(6.6),
      N = 11;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.2832 + (i % 2) * 0.2,
        c = Math.cos(a),
        s = Math.sin(a),
        up = 0.5 + 0.35 * (i % 3),
        o = pos.length / 3,
        q = 0.8 + 0.3 * (i % 2);
      // листът: извит, по-широк в средата
      [
        [0.1, 0, 0.05],
        [1.2, up, 0.42],
        [2.4, up * 0.75, 0.36],
        [3.4, -0.55, 0.04],
      ].forEach(([d, y, w], j) => {
        for (const e of [-1, 1]) {
          pos.push(x0 + c * d - s * w * e, 6.3 + y - Math.abs(w) * 0.35, s * d + c * w * e);
          nor.push(c * 0.2, 0.95, s * 0.2);
          col.push(0.2 * q, 0.42 * q, 0.13 * q);
        }
        if (j) ix.push(o + j * 2 - 2, o + j * 2, o + j * 2 - 1, o + j * 2 - 1, o + j * 2, o + j * 2 + 1);
      });
    }
    return geom(pos, nor, col, ix);
  })();
  const pl = [];
  for (let z = 14; z < T; z += 28) {
    pl.push([-(wl + 3.6), z]);
    if ((z / 28) % 2 < 1) pl.push([wl + 5.5, z + 10]);
  }
  many(
    palm,
    matte({ side: THREE.DoubleSide }),
    pl.map(([x, z]) => {
      const s = 0.95 + R() * 0.35;
      return { p: V(x, S.heightAt(x, z).y - 0.1, z), q: spin(), s: V(s, s, s) };
    }),
    1500,
  );
  // хълмът отляво: кипариси, маслини и бели къщи с червени покриви
  const plant = (c, s0, s1) => (x, y, z) => {
    const s = s0 + R() * s1;
    return { p: V(x, y - 0.2, z), q: spin(), s: V(s * (0.9 + R() * 0.25), s, s * (0.9 + R() * 0.25)), c: tone(c, 0.03, 0.06) };
  };
  many(tree('poplar'), matte(), scatter(60, wl + 12, 120, 1, plant('#3c5a30', 1.3, 0.8)), 1300);
  many(tree('leaf'), matte(), scatter(125, wl + 9, 125, 1, plant('#6f8446', 0.9, 0.8)), 1100);
  const roof = (w, d, y) => {
    const g = new THREE.CylinderGeometry(0.4 * w, w, 1.5, 4, 1).rotateY(Math.PI / 4);
    g.scale(1, 1, d);
    return [g, '#c4623a', [0, y, 0]];
  };
  const win = (x, y, z, c = '#3f6f94') => [box(0.95, 1.25, 0.5), c, [x, y, z]]; // изпъкнали са, за да не трептят отдалече
  const home = [
    merge([
      [box(8, 5.4, 7), '#f6f1e6', [0, 2.2, 0]],
      roof(6.4, 0.9, 5.65),
      win(-2.3, 3.4, 3.52),
      win(0, 3.4, 3.52),
      win(2.3, 3.4, 3.52),
      win(-2.3, 1.1, 3.52),
      [box(1.2, 2.1, 0.5), '#2f5d86', [1.4, 0.75, 3.52]],
    ]),
    merge([
      [box(6, 3.4, 6), '#fbf7ee', [0, 1.2, 0]],
      roof(5, 1, 3.65),
      win(-1.6, 1.5, 3.02),
      [box(1.1, 2.0, 0.5), '#7a4a30', [1.2, 0.7, 3.02]],
    ]),
  ];
  const hs = [[], []];
  for (let i = 0; i < 7; i++) {
    const cz = (i + 0.5) * (T / 7);
    for (let j = 0; j < 6; j++) {
      const x = 34 + R() * 74,
        z = cz + (R() - 0.5) * 120;
      if (hs.flat().some(o => Math.hypot(o.p.x - x, o.p.z - z) < 15)) continue;
      hs[j % 2].push({ p: V(x, S.heightAt(x, z).y - 0.5, z), q: spin(-Math.PI / 2 + (R() - 0.5) * 0.9) });
    }
  }
  home.forEach((g, i) => many(g, solid, hs[i], 1500, 500));
  // камъни по брега
  many(
    stone(0.75, 1),
    new THREE.MeshStandardMaterial({ roughness: 0.95 }),
    scatter(210, 19, 40, -1, (x, y, z) => {
      const s = 0.6 + Math.pow(R(), 2) * 2.6;
      return y < floorY - 2.2 ? null : { p: V(x, y, z), q: spin(), s: V(s * 1.2, s, s), c: tone('#b7a68a', 0.02, 0.14) };
    }, 1),
    800,
  );
  // фарът: на скала във водата
  const LX = -88,
    LZ = 1080,
    band = (y0, y1, c) => {
      const r = y => 3.1 - y * 0.055;
      return [cyl(r(y1), r(y0), y1 - y0, 16), c, [0, (y0 + y1) / 2, 0]];
    };
  const tower = merge([
    ...[0, 1, 2, 3, 4, 5].map(i => band(i * 4.4, (i + 1) * 4.4, i % 2 ? '#c8352b' : '#fbf7f0')),
    [cyl(2.7, 2.7, 0.4, 16), '#3a3f47', [0, 26.6, 0]],
    [cyl(2.6, 2.6, 0.9, 16, true), '#c9ccd0', [0, 27.2, 0]],
    [cyl(1.35, 1.35, 2.4, 10), '#ffe9b0', [0, 28.0, 0]],
    [cyl(0.05, 1.8, 1.5, 12), '#c8352b', [0, 29.9, 0]],
    [box(6, 3.6, 5), '#fbf7f0', [6.2, 1.4, 1]],
    [new THREE.CylinderGeometry(1.4, 4.9, 1.7, 4, 1).rotateY(Math.PI / 4), '#c4623a', [6.2, 4.0, 1]],
  ]);
  const isle = stone(0.42, 4);
  for (const dz of [0, T]) {
    if (LZ + dz > end) continue;
    const g = new THREE.Group(),
      a = new THREE.Mesh(tower, solid),
      b = new THREE.Mesh(isle, new THREE.MeshStandardMaterial({ color: '#a8987e', roughness: 0.96 }));
    a.position.y = 5.2;
    b.scale.set(17, 17, 21);
    b.position.y = -0.6;
    g.add(a, b);
    g.position.set(LX, floorY, LZ + dz);
    scene.add(g);
  }
  // платноходки и рибарски лодки
  const hull = (l, w, c, d) => {
      const g = new THREE.CylinderGeometry(w, w * 0.6, 1.1, 12);
      g.scale(1, 1, l);
      return [g, c, [0, 0.3, 0], [0, 0, 0]].concat(d || []);
    },
    // платната са в самата лодка, с лице от двете страни
    canvas = q => {
      const a = [0, 1.7, 0.3, 0, 10.2, 0.4, 0.7, 1.7, -4.2, 0, 1.7, 0.6, 0, 9.0, 0.5, 0.5, 1.6, 3.5],
        g = new THREE.BufferGeometry(),
        p = [];
      for (const o of [0, 9]) for (const j of q ? [0, 1, 2] : [0, 2, 1]) p.push(...a.slice(o + j * 3, o + j * 3 + 3));
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.computeVertexNormals();
      return [g, '#ffffff'];
    },
    boat = merge([canvas(0), canvas(1), hull(3.4, 1.05, '#fbf7f0').slice(0, 4), [cyl(0.05, 0.07, 10, 6), '#8f6f4c', [0, 5.4, 0.4]], [box(1.3, 0.55, 2.6), '#a9713f', [0, 1.0, -0.9]]]),
    fish = merge([hull(2.6, 1.15, '#2f6f9c').slice(0, 4), [box(1.4, 1.5, 1.6), '#fbf7f0', [0, 1.5, 0.7]], [box(1.6, 0.14, 1.9), '#c8352b', [0, 2.3, 0.7]], [cyl(0.04, 0.05, 3, 5), '#5b5e62', [0, 2.6, -1.2]]]);
  for (let i = 0; i < 11; i++) {
    const x = -(62 + R() * 210),
      z = (i + 0.5) * (T / 11) + (R() - 0.5) * 70,
      a = R() * 6.28,
      sails = i % 3 !== 2;
    if (Math.hypot(x - LX, z - LZ) < 45) continue;
    const m = sails ? boat : fish,
      s = 1.15 + R() * 0.4;
    twice(m, solid, z, z, 1000, o => {
      const dz = o.position.z;
      o.position.set(x, floorY, z + dz);
      o.rotation.y = a;
      o.scale.setScalar(s);
      S.tick.push(t => {
        o.position.y = floorY + Math.sin(t * 1.1 + i) * 0.14;
        o.rotation.z = Math.sin(t * 0.8 + i * 2) * 0.05 + (sails ? 0.08 : 0);
      });
    });
  }
}

function grad({ geom, merge, box, cyl, canvasTex, tree, many, twice, spin, tone, R, wl, S, T, solid }) {
  // прозорци: една картинка от четири вида фасади, рисувана с код
  const tex = canvasTex(512, 512, (x, w) => {
    x.fillStyle = '#0c0e16';
    x.fillRect(0, 0, w, w);
    const warm = ['#ffd48a', '#ffe7b8', '#ffbf6a', '#ffcf9a'],
      cold = ['#cfe6ff', '#a9d0ff', '#e6f1ff'];
    for (let q = 0; q < 4; q++) {
      const X = (q % 2) * 256,
        Y = Math.floor(q / 2) * 256,
        [cols, rows, ww, hh, wall, lit, set] = [
          [8, 8, 0.52, 0.5, '#1c1a24', 0.42, warm],
          [16, 8, 0.78, 0.62, '#10141f', 0.3, cold],
          [6, 10, 0.7, 0.34, '#211c22', 0.38, warm],
          [10, 12, 0.6, 0.56, '#151823', 0.34, [...warm, ...cold]],
        ][q],
        a = 256 / cols,
        b = 256 / rows;
      x.fillStyle = wall;
      x.fillRect(X, Y, 256, 256);
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < rows; j++) {
          x.fillStyle = R() < lit ? set[Math.floor(R() * set.length)] : ['#232838', '#1a1e2b', '#2b2e3c'][Math.floor(R() * 3)];
          x.globalAlpha = R() < 0.3 ? 0.65 : 1;
          x.fillRect(X + a * (i + (1 - ww) / 2), Y + b * (j + (1 - hh) / 2), a * ww, b * hh);
          x.globalAlpha = 1;
        }
    }
  });
  const pos = [],
    uv = [],
    ix = [],
    shop = [],
    tops = [],
    red = [];
  // сграда: четири стени с прозорци и покрив; картинката не се повтаря през ръба на своя квадрат, затова стената е на парчета
  const tower = (cx, cz, w, d, h, kind) => {
    const y0 = S.heightAt(cx, cz).y - 1.5,
      cell = 24,
      U = (kind % 2) * 0.5,
      W0 = 0.5 - Math.floor(kind / 2) * 0.5,
      e = 0.002;
    const wall = (ax, az, bx, bz) => {
      const L = Math.hypot(bx - ax, bz - az),
        nu = Math.max(1, Math.round(L / cell)),
        nv = Math.max(1, Math.round(h / cell));
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++) {
          const o = pos.length / 3,
            P = (f, y) => pos.push(ax + (bx - ax) * f, y0 + y, az + (bz - az) * f);
          P(i / nu, (h * j) / nv);
          P((i + 1) / nu, (h * j) / nv);
          P((i + 1) / nu, (h * (j + 1)) / nv);
          P(i / nu, (h * (j + 1)) / nv);
          uv.push(U + e, W0 + e, U + 0.5 - e, W0 + e, U + 0.5 - e, W0 + 0.5 - e, U + e, W0 + 0.5 - e);
          ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
        }
    };
    const x0 = cx - w / 2,
      x1 = cx + w / 2,
      z0 = cz - d / 2,
      z1 = cz + d / 2;
    // от пътя се виждат стената към него и тази към идващите; другите две гледат настрани
    wall(x1, z0, x0, z0);
    cx > 0 ? wall(x0, z0, x0, z1) : wall(x1, z1, x1, z0);
    tops.push([box(w + 0.6, 0.9, d + 0.6), '#262a36', [cx, y0 + h + 0.4, cz]]);
    if (h > 60) {
      tops.push([box(w * 0.5, 6, d * 0.5), '#1b1e28', [cx, y0 + h + 3.5, cz]], [cyl(0.12, 0.3, 16, 5), '#3c4150', [cx, y0 + h + 14, cz]]);
      red.push({ p: V(cx, y0 + h + 22, cz), q: spin(0) });
    } else tops.push([box(w * 0.3, 2.4, d * 0.25), '#1b1e28', [cx + w * 0.15, y0 + h + 1.8, cz]]);
    return y0;
  };
  const signs = [];
  for (const sd of [-1, 1]) {
    // първа редица до улицата, зад нея по-високи, най-отзад небостъргачи
    for (let z = 6 + (sd > 0 ? 9 : 0); z < T - 20; ) {
      const d = 18 + R() * 16;
      if (z + d > T - 4) break;
      const w = 14 + R() * 8,
        h = [18, 24, 24, 36, 48][Math.floor(R() * 5)],
        x = sd * (31 + w / 2 + R() * 4);
      const y = tower(x, z + d / 2, w, d, h, Math.floor(R() * 4));
      // светещ партер
      shop.push({ p: V(x - sd * (w / 2 + 0.6), y + 3.4, z + d / 2), q: spin(0), s: V(1, 3, d - 2), c: C(['#ffc07a', '#ffd9a0', '#9fd0ff', '#ff9ac0', '#ffe3b5'][Math.floor(R() * 5)]).multiplyScalar(0.95) });
      if (R() < 0.62) signs.push({ sd, x: x - sd * (w / 2), y, z: z + 1.5, h });
      z += d + (R() < 0.25 ? 14 : 2 + R() * 4);
    }
    for (let z = 20; z < T - 40; z += 44 + R() * 26) tower(sd * (72 + R() * 14), z + 14, 20 + R() * 10, 20 + R() * 8, [48, 60, 72, 96][Math.floor(R() * 4)], Math.floor(R() * 4));
    for (let z = 60; z < T - 60; z += 120 + R() * 70) tower(sd * (116 + R() * 18), z, 26 + R() * 8, 26, [120, 144, 168, 96][Math.floor(R() * 4)], 1 + 2 * Math.floor(R() * 2));
  }
  const g = new THREE.BufferGeometry();
  // на парчета по дължината, за да се крият извън кадър
  const N = 8,
    F = new THREE.MeshBasicMaterial({ map: tex });
  for (let c = 0; c < N; c++) {
    const p2 = [],
      u2 = [],
      i2 = [];
    for (let q = 0; q < ix.length; q += 6) {
      const o = ix[q];
      if (Math.min(N - 1, Math.floor(pos[o * 3 + 2] / (T / N))) !== c) continue;
      const n = p2.length / 3;
      for (let j = 0; j < 4; j++) {
        p2.push(pos[(o + j) * 3], pos[(o + j) * 3 + 1], pos[(o + j) * 3 + 2]);
        u2.push(uv[(o + j) * 2], uv[(o + j) * 2 + 1]);
      }
      i2.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
    const b = new THREE.BufferGeometry();
    b.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3));
    b.setAttribute('uv', new THREE.Float32BufferAttribute(u2, 2));
    b.setIndex(i2);
    twice(b, F, (c * T) / N, ((c + 1) * T) / N);
  }
  g.dispose();
  for (let c = 0; c < 4; c++) {
    const part = tops.filter(t => Math.min(3, Math.floor(t[2][2] / (T / 4))) === c);
    twice(merge(part), solid, (c * T) / 4, ((c + 1) * T) / 4);
  }
  // витрини: стъкла, врати и рафтове, всяка в своята светлина
  const front = canvasTex(512, 64, (x, w, h) => {
    x.fillStyle = '#17141c';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      const X = i * 64,
        door = i % 3 === 1,
        q = x.createLinearGradient(0, 8, 0, h);
      q.addColorStop(0, '#ffffff');
      q.addColorStop(1, door ? '#7d7a78' : '#b9b3ac');
      x.fillStyle = q;
      x.fillRect(X + (door ? 14 : 4), 8, door ? 36 : 56, h - (door ? 8 : 20));
      x.fillStyle = 'rgba(20,16,24,.55)';
      if (door) x.fillRect(X + 31, 8, 2, h);
      else for (let j = 0; j < 5; j++) x.fillRect(X + 8 + j * 11, h - 20 - 6 - R() * 16, 6, 24);
    }
  });
  const pane = new THREE.PlaneGeometry(1, 1).rotateY(-Math.PI / 2);
  many(pane, new THREE.MeshBasicMaterial({ map: front, side: THREE.DoubleSide }), shop, 900, 500);
  many(new THREE.IcosahedronGeometry(0.75, 0), new THREE.MeshBasicMaterial({ color: C('#ff3b30').multiplyScalar(1.8), fog: false }), red, 1900, 1000);
  // неон: отвесни табели, изнесени от стената към улицата, и светлината им наоколо
  const words = ['HOTEL', 'CAFE', 'BAR', '24 H', 'KARAOKE', 'PIZZA', 'CINEMA', 'DISCO'],
    hue = ['#ff4d8d', '#4de1ff', '#ffb13d', '#7dff8a', '#c77dff', '#ff6a4d', '#ffe14d', '#5f9bff'],
    neon = canvasTex(1024, 512, (x, w, h) => {
      x.fillStyle = '#08070d';
      x.fillRect(0, 0, w, h);
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      words.forEach((t, i) => {
        const X = i * 128 + 64,
          n = [...t],
          st = Math.min(92, 440 / n.length);
        x.strokeStyle = hue[i];
        x.shadowColor = hue[i];
        x.shadowBlur = 16;
        x.lineWidth = 6;
        x.strokeRect(X - 50, 14, 100, 484);
        x.fillStyle = '#ffffff';
        n.forEach((c, j) => {
          x.font = `900 ${Math.min(80, st * 0.98)}px SofiaX,"Arial Narrow",sans-serif`;
          for (let r = 0; r < 2; r++) {
            x.fillStyle = r ? '#ffffff' : hue[i];
            x.globalAlpha = r ? 0.9 : 1;
            x.fillText(c, X, 256 + (j - (n.length - 1) / 2) * st);
          }
          x.globalAlpha = 1;
        });
        x.shadowBlur = 0;
      });
    });
  const sp = [],
    su = [],
    si = [],
    glow = [];
  signs.forEach((s, i) => {
    const k = Math.floor(R() * words.length),
      H = Math.min(s.h * 0.55, 13),
      W = H * 0.27,
      y = s.y + 7,
      xa = s.x,
      xb = s.x - s.sd * W,
      o = sp.length / 3,
      [l, r] = s.sd > 0 ? [xa, xb] : [xb, xa]; // чете се от идващите: вляво на екрана е +x
    sp.push(l, y, s.z, r, y, s.z, r, y + H, s.z, l, y + H, s.z);
    su.push(k / 8, 0, (k + 1) / 8, 0, (k + 1) / 8, 1, k / 8, 1);
    si.push(o, o + 1, o + 2, o, o + 2, o + 3);
    glow.push({ p: V((xa + xb) / 2, y + H / 2, s.z - 0.15), q: spin(Math.PI), s: V(W * 4.6, H * 1.7, 1), c: C(hue[k]).multiplyScalar(0.34) });
  });
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  sg.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2));
  sg.setIndex(si);
  twice(sg, new THREE.MeshBasicMaterial({ map: neon, side: THREE.DoubleSide, toneMapped: false }), 0, T);
  const soft = canvasTex(64, 64, (x, w) => {
    const q = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    q.addColorStop(0, 'rgba(255,255,255,1)');
    q.addColorStop(0.35, 'rgba(255,255,255,.35)');
    q.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = q;
    x.fillRect(0, 0, w, w);
  });
  many(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: soft, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true, side: THREE.DoubleSide }),
    glow,
    900,
    500,
  );
  // нощем задните светлини на колите отпред светят в червено; колите ги слага traffic.js, тук само се намират в сцената
  const tail = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateY(Math.PI),
      new THREE.MeshBasicMaterial({ map: soft, color: '#ff1c12', transparent: true, depthWrite: false, toneMapped: false }),
      220,
    ),
    M = new THREE.Matrix4();
  let autos = null;
  tail.count = 0;
  tail.frustumCulled = false;
  tail.renderOrder = 3;
  S.scene.add(tail);
  S.eyes.push(cam => {
    if (!autos?.length) autos = S.scene.children.filter(o => o.isInstancedMesh && o.sg);
    let n = 0;
    for (const m of autos) {
      const b = m.geometry.boundingBox || (m.geometry.computeBoundingBox(), m.geometry.boundingBox),
        a = m.instanceMatrix.array;
      for (let i = 0; i < m.count; i++) {
        const o = i * 16,
          z = a[o + 14] + b.min.z - 0.06,
          d = z - cam.position.z;
        if (a[o + 10] < 0.5 || d < 0 || d > 420) continue; // само които карат в моята посока и са отпред
        const big = b.max.y > 2.2,
          r = (big ? 1.0 : 0.85) + d * 0.006;
        for (const e of [-1, 1]) {
          if (n >= 220) break;
          const x = e * b.max.x * 0.74;
          tail.setMatrixAt(n++, M.makeScale(r, r * 0.8, 1).setPosition(a[o + 12] + x * a[o], a[o + 13] + (big ? 0.95 : 0.78), z - x * a[o + 2]));
        }
      }
    }
    tail.count = n;
    tail.instanceMatrix.needsUpdate = true;
  });
  // луната: върви с камерата, над края на улицата
  const moon = new THREE.Mesh(
    new THREE.PlaneGeometry(560, 560).rotateY(Math.PI),
    new THREE.MeshBasicMaterial({
      map: canvasTex(128, 128, (x, w) => {
        x.arc(64, 64, 26, 0, 6.2832);
        x.fillStyle = '#fff1c4';
        x.fill();
        x.globalCompositeOperation = 'destination-out';
        x.beginPath();
        x.arc(76, 55, 24, 0, 6.2832);
        x.fill();
        // сиянието е отзад и минава и през тъмната част, та да не личи кръг
        x.globalCompositeOperation = 'destination-over';
        const q = x.createRadialGradient(58, 69, 6, 62, 66, 62);
        q.addColorStop(0, 'rgba(255,240,200,.3)');
        q.addColorStop(0.45, 'rgba(255,240,200,.12)');
        q.addColorStop(1, 'rgba(255,240,200,0)');
        x.fillStyle = q;
        x.fillRect(0, 0, w, w);
      }),
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  moon.frustumCulled = false;
  moon.renderOrder = -9;
  S.scene.add(moon);
  S.eyes.push(cam => moon.position.set(cam.position.x + 420, 1950, cam.position.z + 6200));
  // дръвчета по тротоара
  const tr = [];
  for (const sd of [-1, 1])
    for (let z = 32; z < T; z += 40) {
      const x = sd * (wl + 6.5),
        s = 1 + R() * 0.3;
      tr.push({ p: V(x, S.heightAt(x, z).y - 0.1, z), q: spin(), s: V(s, s, s), c: tone('#3f5a34', 0.03, 0.05) });
    }
  many(tree('leaf'), matte(), tr, 700, 500);
}

function gora({ geom, cyl, many, scatter, spin, tone, tree, R, wl, S }) {
  const pine = (s0, s1, c) => (x, y, z) => {
    const s = s0 + R() * s1;
    return { p: V(x, y - 0.3, z), q: spin(), s: V(s * (0.8 + R() * 0.25), s * (1 + R() * 0.35), s * (0.8 + R() * 0.25)), c: tone(c, 0.04, 0.05) };
  };
  const fine = fir(geom, 0, 5, 0.92),
    rough = fir(geom, 0, 3, 0.95),
    m = matte({ side: THREE.DoubleSide });
  // стена от борове до пътя, зад нея все по-рехави: мъглата ги скрива
  many(fine, m, scatter(520, wl + 6.5, wl + 26, 0, pine(2.7, 1.5, '#33552f'), 1.1), 640);
  many(rough, m, scatter(620, wl + 24, 96, 0, pine(3.1, 1.9, '#2c4b2c'), 1), 640);
  // млади широколистни, храсти и папрат отпред
  many(
    tree('leaf'),
    matte(),
    scatter(70, wl + 5.5, wl + 14, 0, (x, y, z) => {
      const s = 0.8 + R() * 0.6;
      return { p: V(x, y - 0.1, z), q: spin(), s: V(s, s * 1.1, s), c: tone('#7d9a3f', 0.04, 0.06) };
    }),
    480,
  );
  many(
    stone(0.62, 1),
    new THREE.MeshStandardMaterial({ roughness: 1 }),
    scatter(300, wl + 2.6, wl + 11, 0, (x, y, z) => {
      const s = 0.4 + R() * 0.75;
      return { p: V(x, y + s * 0.2, z), q: spin(), s: V(s * 1.4, s, s * 1.4), c: tone(R() < 0.8 ? '#55752f' : '#7f8f3d', 0.04, 0.08) };
    }),
    320,
  );
  // паднали дънери с мъх и камъни
  const lay = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2);
  many(
    cyl(0.34, 0.42, 6, 8),
    new THREE.MeshStandardMaterial({ roughness: 1 }),
    scatter(34, wl + 5, wl + 16, 0, (x, y, z) => ({ p: V(x, y + 0.25, z), q: spin().multiply(lay), s: V(1, 0.7 + R() * 0.7, 1), c: tone('#5d4a35', 0.02, 0.08) })),
    400,
  );
  many(
    stone(0.72, 2),
    new THREE.MeshStandardMaterial({ roughness: 1 }),
    scatter(70, wl + 4.5, wl + 26, 0, (x, y, z) => {
      const s = 0.5 + Math.pow(R(), 2) * 1.9;
      return { p: V(x, y, z), q: spin(), s: V(s * 1.2, s, s), c: tone(R() < 0.5 ? '#6f7d57' : '#85867c', 0.02, 0.1) };
    }),
    480,
  );
}

// Снегът вали през цялото време; борове под дебел сняг, хижи със светнали прозорци, дървена ограда и снежни човеци
function snyag({ geom, merge, box, cyl, many, scatter, spin, tone, R, wl, S, T, scene, q }) {
  const pine = (s0, s1) => (x, y, z) => {
    const s = s0 + R() * s1;
    return { p: V(x, y - 0.3, z), q: spin(), s: V(s * (0.9 + R() * 0.25), s * (0.95 + R() * 0.3), s * (0.9 + R() * 0.25)), c: C('#ffffff').multiplyScalar(1.5 + R() * 0.5) };
  };
  many(fir(geom, 0.95, 4, 1.08), matte({ side: THREE.DoubleSide }), scatter(210, wl + 6, wl + 24, 0, pine(1.9, 1.3), 1.2), 900);
  many(fir(geom, 0.8, 3, 1), matte({ side: THREE.DoubleSide }), scatter(640, wl + 22, 125, 0, (x, y, z) => (S.nz(x, z, 0.0135) > 0.4 ? pine(2.1, 1.8)(x, y, z) : null), 1.1), 1000);
  // преспи покрай пътя и заснежени камъни
  many(
    stone(0.42, 2),
    new THREE.MeshStandardMaterial({ roughness: 1, color: '#f3f7ff' }),
    scatter(330, wl + 2.2, wl + 9, 0, (x, y, z) => {
      const s = 0.8 + R() * 1.7;
      return { p: V(x, y - 0.1, z), q: spin(), s: V(s * 1.6, s * 0.8, s * 1.5) };
    }),
    420,
  );
  // дървена ограда със сняг отгоре: колове и две греди на всеки 4 метра
  const fence = merge([
      [box(0.2, 1.5, 0.2), '#5a4130', [0, 0.65, 0]],
      [box(0.26, 0.12, 0.26), '#ffffff', [0, 1.46, 0]],
      [box(0.09, 0.17, 4), '#6d5039', [0, 1.12, 2]],
      [box(0.13, 0.07, 4), '#ffffff', [0, 1.24, 2]],
      [box(0.09, 0.17, 4), '#6d5039', [0, 0.6, 2]],
    ]),
    line = [];
  for (const sd of [-1, 1])
    for (let z = 2; z < T - 4; z += 4) {
      if (Math.sin(z * 0.011 + sd) < -0.35) continue; // на места я няма
      const x = sd * (wl + 4.2),
        a = S.heightAt(x, z).y,
        b = S.heightAt(x, z + 4).y;
      line.push({ p: V(x, a - 0.05, z), q: new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), V(0, b - a, 4).normalize()) });
    }
  many(fence, matte({ roughness: 0.95 }), line, 380);
  // хижи: греди, дебел сняг на покрива, комин, топла светлина
  const roof = (w, h, d, c, y) => {
      const g = new THREE.CylinderGeometry(0.001, w, h, 4, 1).rotateY(Math.PI / 4);
      g.scale(1, 1, d);
      return [g, c, [0, y, 0]];
    },
    house = merge([
      [box(8, 1.4, 7), '#7d7f86', [0, 0.2, 0]],
      ...[0, 1, 2, 3, 4].map(i => [box(8.1 + (i % 2) * 0.12, 0.6, 7.1 + (i % 2) * 0.12), i % 2 ? '#7a4d2c' : '#6a4226', [0, 1.2 + i * 0.6, 0]]),
      roof(7.6, 3.6, 0.9, '#f4f8ff', 5.6),
      roof(7.7, 0.5, 0.9, '#dfe8f8', 4.0),
      [box(1, 3, 1), '#8a5a48', [1.9, 6.2, 0.8]],
      [box(1.25, 0.4, 1.25), '#ffffff', [1.9, 7.8, 0.8]],
      [box(1.3, 2.3, 0.2), '#3d2517', [0, 1.9, 3.7]],
      [box(3.2, 0.5, 2), '#f4f8ff', [0, 0.35, 4.6]],
    ]),
    wins = merge([-2.7, 2.7].flatMap(x => [[box(1.4, 1.2, 0.1), '#ffc873', [x, 2.7, 3.7]], [box(1.4, 1.2, 0.1), '#ffc873', [x, 2.7, -3.7]]]).concat([-1.6, 1.6].flatMap(z => [[box(0.1, 1.2, 1.4), '#ffc873', [4.15, 2.7, z]], [box(0.1, 1.2, 1.4), '#ffc873', [-4.15, 2.7, z]]]))),
    at = [],
    men = [];
  for (let i = 0; i < 16; i++) {
    const sd = i % 2 ? 1 : -1,
      z = (i + 0.5) * (T / 16) + (R() - 0.5) * 50,
      x = sd * (wl + 15 + R() * 16);
    at.push({ p: V(x, S.heightAt(x, z).y - 0.3, z), q: spin((sd > 0 ? -Math.PI / 2 : Math.PI / 2) + (R() - 0.5) * 0.8) });
    if (i % 2 === 0) {
      const mx = sd * (wl + 7.4),
        mz = z - 9;
      men.push({ p: V(mx, S.heightAt(mx, mz).y - 0.1, mz), q: spin(Math.PI + sd * 0.7), s: V(1.25, 1.25, 1.25) });
    }
  }
  many(house, matte({ roughness: 0.9 }), at, 1300, 500);
  many(wins, new THREE.MeshBasicMaterial({ vertexColors: true }), at, 900, 500);
  const ball = (r, y) => [new THREE.SphereGeometry(r, 14, 10), '#fbfdff', [0, y, 0]];
  many(
    merge([
      ball(0.8, 0.65),
      ball(0.58, 1.75),
      ball(0.4, 2.55),
      [new THREE.ConeGeometry(0.08, 0.5, 6).rotateX(Math.PI / 2), '#ff8a2a', [0, 2.55, 0.6]],
      [new THREE.SphereGeometry(0.06, 6, 5), '#15161a', [-0.15, 2.68, 0.36]],
      [new THREE.SphereGeometry(0.06, 6, 5), '#15161a', [0.15, 2.68, 0.36]],
      [cyl(0.28, 0.28, 0.45, 12), '#1d2230', [0, 3.05, 0]],
      [cyl(0.46, 0.46, 0.06, 12), '#1d2230', [0, 2.85, 0]],
      [new THREE.TorusGeometry(0.42, 0.11, 6, 14).rotateX(Math.PI / 2), '#d3262f', [0, 2.2, 0]],
    ]),
    matte({ roughness: 0.9 }),
    men,
    500,
  );
  // снегът: кутия от снежинки около камерата, които се въртят в нея
  const n = Math.round(2300 * Math.min(1, q / 0.8)),
    B = [44, 20, 90],
    p = new Float32Array(n * 3).map((_, i) => R() * B[i % 3]),
    g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { t: { value: 0 }, c: { value: V() }, k: { value: 1 } },
    vertexShader: `uniform float t,k; uniform vec3 c; varying float a; const vec3 B=vec3(${B.map(v => v.toFixed(1)).join(',')});
      void main(){ vec3 p=position; p.y-=t*(2.6+fract(position.x*7.)*1.6); p.x+=sin(t*1.3+position.z)*.5+t*1.2;
        vec3 o=vec3(c.x-B.x*.5,c.y-B.y*.45,c.z-6.); p=mod(p-o,B)+o; vec4 v=modelViewMatrix*vec4(p,1.); float d=-v.z;
        a=smoothstep(1.2,5.,d)*(1.-smoothstep(60.,84.,d)); gl_Position=projectionMatrix*v; gl_PointSize=clamp(k*(.11+.1*fract(position.y*3.))/max(d,.5),1.5,k*.02); }`,
    fragmentShader: 'varying float a; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(1.,1.,1.,a*.9*smoothstep(.5,.15,r)); }',
  });
  const f = new THREE.Points(g, m);
  f.frustumCulled = false;
  f.renderOrder = 5;
  const size = new THREE.Vector2();
  f.onBeforeRender = (r, _, cam) => {
    r.getDrawingBufferSize(size);
    m.uniforms.k.value = (size.y * cam.projectionMatrix.elements[5]) / 2;
    m.uniforms.c.value.copy(cam.position);
    m.uniformsNeedUpdate = true;
  };
  scene.add(f);
  S.tick.push(t => (m.uniforms.t.value = t));
}
