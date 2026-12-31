// Всичко край пътя: дървета, камъни, сгради, хангари, кранове, лампи, табели, публика
import * as THREE from 'three';
import { STEP } from './track.js';
import { marbleMat, rockMat } from './mats.js';
import { canvasTex } from './stage.js';
import { places } from './places.js';
import { scenery } from './views.js';
import { winter } from './winter.js';
import { t as tr, lang } from './lang.js';

const V = (...a) => new THREE.Vector3(...a),
  C = h => new THREE.Color(h);
const FONT = 'SofiaX,"Arial Narrow",sans-serif';

const geom = (pos, nor, col, ix) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  if (ix) g.setIndex(ix);
  if (!nor) g.computeVertexNormals();
  return g;
};

// Събира прости форми в една мрежа с цвят по върховете: [[геометрия, цвят, [x,y,z], [завъртане]]]
export function merge(list) {
  const pos = [],
    nor = [],
    col = [],
    M = new THREE.Matrix4(),
    N = new THREE.Matrix3(),
    v = V(),
    E = new THREE.Euler();
  for (const [g0, c, p = [0, 0, 0], r = [0, 0, 0]] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0,
      k = C(c),
      a = g.attributes.position,
      b = g.attributes.normal;
    M.makeRotationFromEuler(E.set(...r)).setPosition(...p);
    N.setFromMatrix4(M);
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i).applyMatrix4(M);
      pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(b, i).applyMatrix3(N);
      nor.push(v.x, v.y, v.z);
      col.push(k.r, k.g, k.b);
    }
  }
  return geom(pos, nor, col);
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d),
  cyl = (a, b, h, n = 10, o = false) => new THREE.CylinderGeometry(a, b, h, n, 1, o);

function tree(kind) {
  const pos = [],
    col = [],
    nor = [],
    ix = [];
  const cone = (y0, y1, r, c, K = 7) => {
    const b = pos.length / 3;
    for (let i = 0; i <= K; i++) {
      const a = (i / K) * 6.2832,
        x = Math.cos(a),
        z = Math.sin(a),
        w = 1 + 0.13 * Math.sin(i * 2.7 + y0 * 3);
      pos.push(x * r * w, y0, z * r * w, 0, y1, 0);
      nor.push(x * 0.8, 0.6, z * 0.8, x * 0.5, 0.86, z * 0.5);
      col.push(c * 0.5, c * 0.5, c * 0.5, c * 1.3, c * 1.3, c * 1.3);
      if (i < K) {
        const k = b + i * 2;
        ix.push(k, k + 1, k + 2);
      }
    }
  };
  const blob = (cx, cy, cz, r, c, tall = 0.86) => {
    const g = new THREE.IcosahedronGeometry(r, 1),
      p = g.attributes.position,
      b = pos.length / 3;
    for (let i = 0; i < p.count; i++) {
      const v = V(p.getX(i), p.getY(i), p.getZ(i)),
        n = v.clone().normalize(),
        w = 1 + 0.22 * Math.sin(n.x * 7 + n.y * 5) * Math.cos(n.z * 6 + n.y * 3);
      v.multiplyScalar(w);
      pos.push(v.x + cx, v.y * tall + cy, v.z + cz);
      nor.push(n.x, n.y * 0.8 + 0.35, n.z);
      const q = c * (0.62 + 0.5 * (n.y * 0.5 + 0.5));
      col.push(q, q, q);
      ix.push(b + i);
    }
  };
  if (kind === 'pine') {
    cone(0, 2.0, 0.15, 0.45, 5);
    cone(0.8, 3.0, 1.05, 1);
    cone(1.8, 4.0, 0.82, 1);
    cone(2.9, 5.2, 0.55, 1.05);
  } else if (kind === 'poplar') {
    cone(0, 1.6, 0.14, 0.45, 5);
    blob(0, 3.0, 0, 0.78, 0.95, 2.5);
    blob(0.06, 4.6, 0.04, 0.46, 1.1, 2.2);
  } else {
    cone(0, 2.6, 0.17, 0.45, 5);
    blob(0, 3.0, 0, 1.25, 1);
    blob(0.55, 2.5, 0.4, 0.85, 0.9);
  }
  return geom(pos, nor, col, ix);
}

export function dress({ S, scene, key, inst, spot, yaw, R, q, wl, h, L, P, id, cfg, floorY }) {
  const tq = () => new THREE.Quaternion().setFromEuler(new THREE.Euler((R() - 0.5) * 0.08, R() * 6.28, (R() - 0.5) * 0.08));
  const dry = y => floorY === null || y > floorY + (L.sea === 'field' ? -9 : 0.9);
  const trees = (kind, n, a, b, color, sz, side = 0) => {
    const base = C(color),
      l = spot(
        n * q,
        a,
        b,
        (x, y, z, nn, i) => {
          if (!dry(y)) return null;
          const s = sz * (0.65 + R() * 0.8);
          return {
            i,
            p: V(x, y - 0.15, z),
            q: tq(),
            s: V(s * (0.85 + R() * 0.3), s, s * (0.85 + R() * 0.3)),
            c: base.clone().offsetHSL((R() - 0.5) * 0.04, (R() - 0.5) * 0.12, (R() - 0.5) * 0.06),
          };
        },
        side,
      );
    inst(
      tree(kind),
      new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true, side: kind === 'pine' ? THREE.DoubleSide : THREE.FrontSide }),
      l,
      150,
    );
  };
  const rocks = (n, a, b, color, sz, side = 0) => {
    const g = new THREE.IcosahedronGeometry(1, 1),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = V(p.getX(i), p.getY(i), p.getZ(i));
      v.multiplyScalar(0.8 + 0.35 * Math.sin(v.x * 4 + v.z * 3) * Math.cos(v.y * 5));
      p.setXYZ(i, v.x, v.y * 0.7, v.z);
    }
    g.computeVertexNormals();
    const bc = C(color);
    inst(
      g,
      new THREE.MeshStandardMaterial({ roughness: 0.95 }),
      spot(
        n * q,
        a,
        b,
        (x, y, z, nn, i) => {
          const s = sz * (0.3 + Math.pow(R(), 2.4) * 1.6);
          return {
            i,
            p: V(x, y, z),
            q: new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 6, R() * 6, R() * 6)),
            s: V(s, s * (0.6 + R() * 0.7), s),
            c: bc.clone().multiplyScalar(0.8 + R() * 0.35),
          };
        },
        side,
      ),
      110,
    );
  };
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  const put = (g, m, x, y, z, a) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.rotation.y = a;
    scene.add(o);
    return o;
  };

  // табели с измислени надписи по външната страна на пътя
  const boards = (texts, every, from, colors) => {
    const H = 128,
      tx = canvasTex(1024, H * texts.length, (x, w) =>
        texts.forEach((t, i) => {
          const [bg, fg] = colors[i % colors.length];
          x.fillStyle = bg;
          x.fillRect(0, i * H, w, H);
          x.fillStyle = fg;
          x.textAlign = 'center';
          let fs = 112;
          do x.font = `italic 900 ${fs}px ${FONT}`;
          while (x.measureText(t).width > w - 60 && (fs -= 4) > 40);
          x.fillText(t, w / 2, i * H + 64 + fs * 0.34);
        }),
      );
    const p = [],
      uv = [],
      ix = [],
      posts = [];
    let k = 0;
    for (let i = from; i < P.n - 6; i += every + Math.floor(R() * every * 0.5)) {
      if (Math.abs(P.k[i]) > 0.009) {
        i -= every - 3;
        continue;
      }
      const sd = P.k[i] > 0.001 ? -1 : P.k[i] < -0.001 ? 1 : k % 2 ? 1 : -1,
        o = p.length / 3,
        r = k % texts.length;
      const a = S.at(i, sd * (wl + 1.1), 0),
        b = S.at(Math.min(P.n - 1, i + 2), sd * (wl + 1.1), 0),
        A = sd > 0 ? b : a,
        B = sd > 0 ? a : b; // чете се от пътя
      for (const [Q, u] of [
        [A, 1],
        [B, 0],
      ])
        for (const [y, v] of [
          [0.15, 0],
          [1.25, 1],
        ]) {
          p.push(Q.x, Q.y + y - 0.5, Q.z);
          uv.push(u, 1 - (r + 1 - v) / texts.length);
        }
      ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
      posts.push({ p: a.clone().add(V(0, -0.4, 0)), q: yaw(P.h[i]) }, { p: b.clone().add(V(0, -0.4, 0)), q: yaw(P.h[i]) });
      k++;
    }
    if (!p.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    scene.add(
      new THREE.Mesh(
        g,
        new THREE.MeshStandardMaterial({
          map: tx,
          roughness: 0.7,
          side: THREE.DoubleSide,
          emissive: '#fff',
          emissiveMap: tx,
          emissiveIntensity: L.night ? 0.35 : 0.04,
        }),
      ),
    );
    inst(box(0.1, 1.9, 0.1), new THREE.MeshStandardMaterial({ color: '#6d7276', roughness: 0.7 }), posts, 80);
  };

  // публика зад мантинелата: подскача
  const crowd = (s0, s1, n) => {
    const u = { value: 0 },
      hop = m => {
        m.onBeforeCompile = s => {
          s.uniforms.tm = u;
          s.vertexShader = s.vertexShader
            .replace('#include <common>', '#include <common>\nuniform float tm;')
            .replace(
              '#include <begin_vertex>',
              '#include <begin_vertex>\nfloat ph=instanceMatrix[3].x*3.7+instanceMatrix[3].z*2.3; transformed.y+=max(0.0,sin(tm*(5.0+fract(ph)*2.0)+ph))*.16;',
            );
        };
        return m;
      };
    const body = merge([
      [cyl(0.17, 0.21, 0.62, 7), '#ffffff', [0, 1.12, 0]],
      [cyl(0.075, 0.06, 0.8, 5), '#5d6270', [0.09, 0.42, 0]],
      [cyl(0.075, 0.06, 0.8, 5), '#5d6270', [-0.09, 0.42, 0]],
      [cyl(0.05, 0.05, 0.6, 5), '#ffffff', [0.27, 1.42, 0], [0, 0, -0.5]],
      [cyl(0.05, 0.05, 0.6, 5), '#ffffff', [-0.27, 1.42, 0], [0, 0, 0.5]],
    ]);
    const head = merge([
      [new THREE.IcosahedronGeometry(0.135, 1), '#d9a582', [0, 1.6, 0]],
      [new THREE.SphereGeometry(0.142, 7, 4, 0, 6.3, 0, 1.5), '#2b211c', [0, 1.62, 0], [-0.35, 0, 0]],
    ]);
    const cols = ['#d3261c', '#2467d6', '#fbf5f1', '#e0a92e', '#3f8f57', '#7a4a9c', '#e06a3a', '#2b3550'],
      l = [];
    for (let i = 0; i < n; i++) {
      const s = s0 + R() * (s1 - s0),
        sd = R() < 0.5 ? 1 : -1,
        j = Math.floor(s / STEP),
        row = Math.floor(R() * 3),
        p = S.at(P.at(j), sd * (wl + 0.9 + row * 0.85 + R() * 0.3), 0).lerp(S.at(P.at(j) + 1, sd * (wl + 0.9 + row * 0.85), 0), s / STEP - j);
      p.y += -0.85 + row * 0.28;
      l.push({
        i: j,
        p,
        q: yaw(P.h[P.at(j)] + (sd > 0 ? -Math.PI / 2 : Math.PI / 2) + (R() - 0.5) * 0.8),
        s: V(1, 0.9 + R() * 0.2, 1),
        c: C(cols[Math.floor(R() * cols.length)]),
      });
    }
    inst(body, hop(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })), l, 90);
    inst(
      head,
      hop(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })),
      l.map(o => ({ ...o, c: undefined })),
      90,
    );
    // стъпала, на които стоят
    const steps = [];
    for (let s = s0; s < s1; s += STEP)
      for (const sd of [1, -1])
        for (let r = 0; r < 3; r++) {
          const j = P.at(Math.floor(s / STEP));
          steps.push({ p: S.at(j, sd * (wl + 1.05 + r * 0.85), -1.06 + r * 0.28), q: yaw(P.h[j]), s: V(0.85, 0.42 + r * 0.28, STEP * 1.02) });
        }
    inst(box(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#8d8a86', roughness: 0.9 }), steps, 120);
    S.tick.push(t => {
      u.value = t;
    });
  };

  // колчета с отражател: по тях се усеща скоростта
  const pegs = () => {
    const l = [];
    for (let i = 3; i < P.n - 1; i += 5)
      for (const sd of [-1, 1]) if (P.k[i] * sd < 0.006) l.push({ p: S.at(i, sd * (h + 1.5), 0.32), q: yaw(P.h[i]) });
    inst(
      merge([
        [box(0.1, 0.8, 0.05), '#e9e7e2'],
        [box(0.105, 0.16, 0.055), '#16171b', [0, 0.22, 0]],
        [box(0.05, 0.1, 0.06), '#ff7a1c', [0, 0.22, 0]],
      ]),
      solid,
      l,
      90,
    );
  };

  // панелни блокове със светещи прозорци
  const blocks = (n, a, b, lit) => {
    const win = canvasTex(512, 512, (x, w, H) => {
      x.fillStyle = L.night < 1 ? '#57525c' : '#23211f';
      x.fillRect(0, 0, w, H);
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 8; j++) {
          x.fillStyle = L.night < 1 ? ['#6b646c', '#756a68', '#625e6a'][Math.floor(R() * 3)] : '#2f2c29';
          x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
          const X = i * 64,
            Y = j * 64,
            dusk = L.night < 1,
            bal = i % 3 === 1;
          x.fillStyle = R() < lit ? ['#ffd48a', '#ffe9bd', '#ffbf6a', '#cfe6ff'][Math.floor(R() * 4)] : dusk ? '#2a2c3a' : '#0f1218';
          if (bal) {
            x.fillRect(X + 10, Y + 12, 44, 28);
            x.fillStyle = dusk ? ['#8b7f74', '#7d8a86', '#93826a'][(i + j) % 3] : '#3a3632';
            x.fillRect(X + 6, Y + 36, 52, 17);
            x.fillStyle = 'rgba(0,0,0,.35)';
            x.fillRect(X + 30, Y + 12, 3, 24);
          } else {
            x.fillRect(X + 18, Y + 18, 28, 25);
            x.fillStyle = 'rgba(0,0,0,.35)';
            x.fillRect(X + 31, Y + 18, 2, 25);
          }
        }
    });
    win.wrapS = win.wrapT = THREE.RepeatWrapping;
    const p = [],
      uv = [],
      ix = [];
    spot(n * q, a, b, (x, y, z, nn, i) => {
      const w = 9 + R() * 26,
        d = 9 + R() * 4,
        H = [12, 15, 24, 24, 24, 48][Math.floor(R() * 6)],
        t = P.h[i] + (R() < 0.5 ? 0 : Math.PI / 2) + (R() - 0.5) * 0.3,
        c = Math.cos(t),
        s = Math.sin(t);
      const q4 = [
          [-w, -d],
          [w, -d],
          [w, d],
          [-w, d],
        ].map(([u, v]) => [x + (c * u) / 1.6 + (s * v) / 1.6, z - (s * u) / 1.6 + (c * v) / 1.6]),
        o0 = R();
      for (let k = 0; k < 4; k++) {
        const A = q4[k],
          B = q4[(k + 1) % 4],
          ln = Math.hypot(A[0] - B[0], A[1] - B[1]) / 24,
          o = p.length / 3;
        p.push(A[0], y - 2, A[1], B[0], y - 2, B[1], B[0], y + H, B[1], A[0], y + H, A[1]);
        uv.push(o0, 0, o0 + ln, 0, o0 + ln, H / 24, o0, H / 24);
        ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
      const o = p.length / 3;
      for (const A of q4) {
        p.push(A[0], y + H, A[1]);
        uv.push(0.005, 0.005);
      }
      ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
      return { i };
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: win, side: THREE.DoubleSide })));
  };
  const lamps = (every, sides, k) => {
    const lp = [],
      hd = [];
    for (let i = 6; i < P.n - 1; i += every)
      for (const sd of sides) {
        lp.push({ p: S.at(i, sd * (wl + 0.7), 3.8), q: yaw(P.h[i]) });
        hd.push({ p: S.at(i, sd * (wl - 1.0), 8.35), q: yaw(P.h[i]) });
      }
    inst(cyl(0.07, 0.12, 9.4, 6), new THREE.MeshStandardMaterial({ color: '#565b61', roughness: 0.6 }), lp, 50);
    inst(box(2.4, 0.12, 0.34), new THREE.MeshBasicMaterial({ color: C('#ffc27a').multiplyScalar(k) }), hd, 50);
  };

  const bg = lang() === 'bg';
  if (cfg.mode === 'laps' || cfg.mode === 'drift') {
    crowd(P.line * STEP - 34, P.line * STEP + 60, 190 * q);
    if (!cfg.tight)
      boards(
        [
          'Sixth Gear',
          bg ? 'Вулканизатор Донка' : "Donna's Tyres",
          bg ? 'Шкембе до зори' : 'Soup till sunrise',
          bg ? 'Лимонада Гларус' : 'Seagull Lemonade',
          bg ? 'Пробвай пак' : 'Try again',
          bg ? 'Гуми втора ръка' : 'Second-hand tyres',
          bg ? 'Баничарница Вихър' : 'Whirl Bakery',
          bg ? 'Кафе за два лева' : 'Coffee, two coins',
        ],
        26,
        30,
        [
          ['#1b2436', '#fbf5f1'],
          ['#d3261c', '#fbf5f1'],
          ['#fbf5f1', '#1b2436'],
          ['#2467d6', '#fbf5f1'],
        ],
      );
  } else if (cfg.mode === 'race') {
    crowd(P.line * STEP - 40, P.line * STEP + 40, 110 * q);
    crowd(P.end * STEP - 60, P.end * STEP + 40, 130 * q);
  }
  if (id !== 'okolovrastno' && !cfg.loop && !cfg.tight && !L.snow) pegs();
  places({ S, scene, key, inst, spot, yaw, R, q, wl, L, P, id, floorY, trees, rocks, put, solid, box, cyl, merge, geom });

  if (id === 'yazovira') {
    trees('pine', 1900, wl + 4, 150, '#26482e', 1.7, 1);
    trees('leaf', 330, wl + 5, 60, '#64782f', 1.25);
    trees('poplar', 90, wl + 5, 30, '#6d8a35', 1.7, -1);
    rocks(190, wl + 6, 46, '#8f897d', 0.9, -1);
    // платноходки по водата
    const hull = merge([
      [
        (() => {
          const g = new THREE.CylinderGeometry(0.9, 0.55, 0.9, 10);
          g.scale(1, 1, 3.2);
          return g;
        })(),
        '#f4f1ea',
        [0, 0.3, 0],
      ],
      [cyl(0.05, 0.06, 8.4, 6), '#8f6f4c', [0, 4.6, 0.3]],
      [box(1.3, 0.5, 2.2), '#8a5a36', [0, 0.9, -0.8]],
    ]);
    const sail = new THREE.BufferGeometry();
    sail.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([0, 1.3, 0.2, 0, 8.5, 0.3, 0.5, 1.3, -3.4, 0, 1.3, 0.45, 0, 7.6, 0.4, 0.35, 1.2, 2.9], 3),
    );
    sail.computeVertexNormals();
    const sm = new THREE.MeshStandardMaterial({ color: '#fbf5f1', roughness: 0.9, side: THREE.DoubleSide }),
      got = [];
    spot(
      8,
      60,
      190,
      (x, y, z, n, i) => (y < floorY - 2 && got.every(t => Math.hypot(t.x - x, t.z - z) > 40) ? got.push({ x, z }) && { i, x, z } : null),
      -1,
    ).forEach((t, k) => {
      const o = put(hull, solid, t.x, floorY, t.z, R() * 6),
        b = new THREE.Mesh(sail, sm);
      o.add(b);
      S.tick.push(a => {
        o.position.y = floorY + Math.sin(a * 1.1 + k) * 0.12;
        o.rotation.z = Math.sin(a * 0.8 + k * 2) * 0.05 + 0.08;
      });
    });
  }

  if (id === 'letishte') {
    trees('leaf', 150, 60, 230, '#7a7a34', 1.3);
    trees('poplar', 170, 90, 230, '#69752f', 2.2);
    const bale = new THREE.CylinderGeometry(0.75, 0.75, 1.3, 14).rotateZ(Math.PI / 2);
    inst(
      bale,
      new THREE.MeshStandardMaterial({ color: '#c9a94f', roughness: 1 }),
      spot(260 * q, wl + 5, 130, (x, y, z, n, i) => ({ i, p: V(x, y + 0.7, z), q: yaw(R() * 6), c: C('#ffffff').multiplyScalar(0.8 + R() * 0.35) })),
      90,
    );
    // хангари, кула и самолетчета за пръскане на ниви
    const arc = (w, d) => {
      const g = new THREE.CylinderGeometry(w / 2, w / 2, d, 18, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2);
      g.rotateX(0);
      return g;
    };
    const tin = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.55,
      metalness: 0.35,
      side: THREE.DoubleSide,
      map: canvasTex(256, 256, (x, w) => {
        for (let i = 0; i < 32; i++) {
          x.fillStyle = i % 2 ? '#aeb3b2' : '#8f9594';
          x.fillRect(0, i * 8, w, 8);
        }
        for (let i = 0; i < 40; i++) {
          x.fillStyle = `rgba(126,74,40,${0.08 + R() * 0.2})`;
          x.fillRect(R() * w, R() * w, 4 + R() * 40, 3 + R() * 12);
        }
      }),
    });
    const front = new THREE.CircleGeometry(1, 18, 0, Math.PI),
      dark = new THREE.MeshStandardMaterial({ color: '#3a3d3e', roughness: 0.9, side: THREE.DoubleSide }),
      at = [];
    const free = (x, z, r) => at.every(t => Math.hypot(t[0] - x, t[1] - z) > r);
    spot(9, wl + 26, 90, (x, y, z, n, i) => (free(x, z, 62) ? at.push([x, z]) && { i, x, y, z } : null)).forEach((t, k) => {
      const a = P.h[t.i] + ((S.at(t.i, 1).distanceTo(V(t.x, 0, t.z)) > S.at(t.i, -1).distanceTo(V(t.x, 0, t.z)) ? 1 : -1) * Math.PI) / 2,
        w = 24,
        d = 34;
      const o = put(arc(w, d), tin, t.x, t.y - 0.3, t.z, a);
      for (const e of [-1, 1]) {
        const f = new THREE.Mesh(front, dark);
        f.scale.set(w / 2 - 0.1, w / 2 - 0.1, 1);
        f.position.z = (e * d) / 2 - e * 0.4;
        o.add(f);
      }
      const n = new THREE.Mesh(box(9, 5.4, 0.3), new THREE.MeshStandardMaterial({ color: k % 2 ? '#a83a26' : '#2f5d86', roughness: 0.8 }));
      n.position.set(-2, 2.7, d / 2 - 0.1);
      o.add(n);
    });
    const plane = merge([
      [
        (() => {
          const g = new THREE.CylinderGeometry(0.62, 0.3, 7.2, 10).rotateX(Math.PI / 2);
          return g;
        })(),
        '#e8b423',
        [0, 1.7, -0.6],
      ],
      [(() => new THREE.CylinderGeometry(0.5, 0.62, 1.0, 10).rotateX(Math.PI / 2))(), '#2b2d31', [0, 1.7, 3.4]],
      [box(11.4, 0.13, 1.6), '#f2efe6', [0, 1.35, 0.9]],
      [box(11.4, 0.13, 1.5), '#f2efe6', [0, 3.05, 1.2]],
      [box(0.08, 1.7, 0.5), '#5b5e62', [3.9, 2.2, 1.05]],
      [box(0.08, 1.7, 0.5), '#5b5e62', [-3.9, 2.2, 1.05]],
      [box(3.8, 0.1, 1.0), '#e8b423', [0, 1.95, -3.9]],
      [box(0.1, 1.4, 1.1), '#d3261c', [0, 2.6, -3.9]],
      [box(0.7, 0.5, 1.2), '#9fc3d6', [0, 2.35, 0.2]],
      [box(0.18, 2.6, 0.06), '#6b4a2c', [0, 1.7, 3.95]],
      [cyl(0.36, 0.36, 0.2, 10).rotateZ(Math.PI / 2), '#17181a', [1.1, 0.36, 1.6]],
      [cyl(0.36, 0.36, 0.2, 10).rotateZ(Math.PI / 2), '#17181a', [-1.1, 0.36, 1.6]],
    ]);
    spot(8, wl + 9, 46, (x, y, z, n, i) => (free(x, z, 26) ? at.push([x, z]) && { i, x, y, z } : null)).forEach(t =>
      put(plane, solid, t.x, t.y, t.z, R() * 6),
    );
    spot(1, wl + 14, 30, (x, y, z, n, i) => (free(x, z, 36) ? { i, x, y, z } : null)).forEach(t =>
      put(
        merge([
          [box(5, 13, 5), '#d8d0be', [0, 6, 0]],
          [box(6.6, 3, 6.6), '#4d7f94', [0, 14, 0]],
          [box(7.4, 0.5, 7.4), '#c9c2b2', [0, 15.7, 0]],
          [box(7.4, 0.4, 7.4), '#c9c2b2', [0, 12.4, 0]],
          [cyl(0.06, 0.08, 6, 6), '#d3261c', [1.5, 18.6, 1.5]],
        ]),
        solid,
        t.x,
        t.y - 0.4,
        t.z,
        P.h[t.i],
      ),
    );
  }

  if (id === 'karierata') {
    const mm = marbleMat(S.nTex, true),
      bl = [];
    spot(230 * q, wl + 6, 110, (x, y, z, n, i) => {
      if (
        [
          [3, 0],
          [-3, 0],
          [0, 3],
          [0, -3],
        ].some(([a, b]) => Math.abs(S.heightAt(x + a, z + b).y - y) > 1.1)
      )
        return null; // само на равно
      const w = 1.2 + R() * 2.2,
        c = 1 + Math.floor(R() * 3),
        a = R() < 0.7 ? P.h[i] + (R() - 0.5) * 0.3 : R() * 6;
      for (let k = 0, t = y - 0.9; k < c; k++) {
        const hh = 1.0 + R() * 1.1;
        bl.push({
          i,
          p: V(x + (R() - 0.5) * 0.5, t + hh / 2, z + (R() - 0.5) * 0.5),
          q: yaw(a + (R() - 0.5) * 0.14),
          s: V(w * (1.2 + R() * 0.6), hh, w),
        });
        t += hh;
      }
      return { i };
    });
    inst(
      box(1, 1, 1),
      mm,
      bl.sort((a, b) => a.i - b.i),
      90,
    );
    // отвесни стени от двете страни, на парчета с различна височина
    const wm = marbleMat(S.nTex, false);
    for (const sd of [-1, 1]) {
      const p = [],
        ix = [],
        quad = (a, b, c, d) => {
          const o = p.length / 3;
          for (const v of [a, b, c, d]) p.push(v.x, v.y, v.z);
          ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
        };
      for (let i = 0; i < P.n - 1;) {
        const n = Math.min(P.n - 1 - i, 3 + Math.floor(R() * 6)),
          H = [0, 2.6, 4.7, 4.7, 6.8, 9.0][Math.floor(R() * 6)],
          off = wl + 1.0 + Math.floor(R() * 3) * 0.7,
          open = i * STEP > P.line * STEP - 48 && i * STEP < P.line * STEP + 72;
        if (H && !open) {
          const W = (j, y, e = 0) => S.at(j, sd * (off + e), y);
          for (let j = i; j < i + n; j++) {
            quad(W(j, -1.4), W(j + 1, -1.4), W(j + 1, H), W(j, H));
            quad(W(j, H), W(j + 1, H), W(j + 1, H, 6), W(j, H, 6));
          }
          quad(W(i, -1.4), W(i, H), W(i, H, 6), W(i, -1.4, 6));
          quad(W(i + n, -1.4), W(i + n, H), W(i + n, H, 6), W(i + n, -1.4, 6));
        }
        i += n;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
      scene.add(new THREE.Mesh(g, wm));
    }
    // кранове за блокове
    const crane = merge([
        [box(0.7, 17, 0.7), '#e2a81f', [0, 8.5, 0]],
        [box(0.5, 0.5, 19), '#e2a81f', [0, 14.5, 7.5], [-0.18, 0, 0]],
        [box(0.12, 0.12, 17), '#3a3d42', [0, 17.0, 7.2], [-0.05, 0, 0]],
        [cyl(0.04, 0.04, 9, 4), '#22242a', [0, 11.4, 15]],
        [box(2.2, 1.4, 1.8), '#efece6', [0, 6.4, 15]],
        [box(3, 6, 3), '#8b8780', [0, -1.8, 0]],
      ]),
      seen = [];
    spot(6, wl + 16, 60, (x, y, z, n, i) =>
      seen.every(t => Math.hypot(t[0] - x, t[1] - z) > 80) ? seen.push([x, z]) && { i, x, y, z } : null,
    ).forEach(t => put(crane, solid, t.x, t.y, t.z, R() * 6));
    trees('pine', 170, wl + 40, 190, '#3f5636', 1.5);
  }

  if (id === 'predela') {
    trees('pine', 2900, wl + 4.2, 135, '#26452f', 1.7);
    trees('leaf', 260, wl + 5.6, 60, '#5d6b2a', 1.25);
    rocks(150, wl + 4, 60, '#7b7772', 1.0);
  }
  if (id === 'prohoda') winter({ S, scene, inst, spot, yaw, R, q, wl, h, L, P, put, solid, box, cyl, merge, geom, canvasTex });
  if (id === 'koncheto') {
    rocks(700, wl + 3.6, 80, '#d6d1cf', 2.0);
    trees('pine', 90, wl + 5.6, 40, '#3b4a31', 0.6);
  }
  if (id === 'defileto') {
    trees('leaf', 900, wl + 5, 95, '#33472a', 1.25);
    trees('pine', 420, wl + 7.6, 110, '#243b2c', 1.3);
    rocks(520, wl + 3.8, 50, '#6a6864', 1.7);
  }

  if (id === 'kaliakra') {
    rocks(380, wl + 4.6, 90, '#cbb993', 1.1);
    trees('leaf', 170, wl + 6.6, 80, '#77763a', 0.62);
    const tw = cyl(0.55, 1.15, 44, 10),
      wm = new THREE.MeshStandardMaterial({ color: '#f2f3f3', roughness: 0.5 }),
      p = [],
      ix = [],
      at = [];
    for (let b = 0; b < 3; b++) {
      const a = b * 2.0944,
        c = Math.cos(a),
        s = Math.sin(a),
        o = p.length / 3;
      for (const [r, w] of [
        [1, 0.55],
        [5, 1.0],
        [20, 0.16],
      ])
        for (const e of [-1, 1]) p.push(c * r - s * w * e, s * r + c * w * e, e * 0.12);
      ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4, o + 3, o + 5, o + 4);
    }
    const bg = geom(p, null, null, ix),
      bm = wm.clone();
    bm.side = THREE.DoubleSide;
    spot(15, 46, 84, (x, y, z, n, i) =>
      y > floorY + 20 && at.every(t => Math.hypot(t[0] - x, t[1] - z) > 95) ? at.push([x, z]) && { i, x, y, z } : null,
    ).forEach((t, k) => {
      const g = new THREE.Group(),
        T = new THREE.Mesh(tw, wm),
        nb = new THREE.Mesh(box(1.7, 1.7, 4.4), wm),
        b = new THREE.Mesh(bg, bm);
      T.position.y = 22;
      nb.position.set(0, 44, 0.6);
      b.position.set(0, 44, 3.0);
      g.add(T, nb, b);
      g.position.set(t.x, t.y - 0.5, t.z);
      g.rotation.y = 2.2;
      scene.add(g);
      S.tick.push(a => {
        b.rotation.z = a * 1.1 + k * 1.7;
      });
    });
  }

  if (id === 'lunapark') {
    const HUE = ['#ff5a4d', '#ffc44d', '#5fd0ff', '#b57bff', '#6df08a', '#ff8ad0'],
      glow = (c, k) => C(c).multiplyScalar(k),
      one = V(1, 1, 1);
    trees('leaf', 260, wl + 9, 120, '#3a4a2c', 1.35);
    trees('poplar', 80, wl + 14, 110, '#42522e', 2);
    blocks(26, 150, 230, 0.4);
    // гирлянди от крушки между стълбове покрай целия път
    const post = [],
      bulb = [];
    for (const sd of [-1, 1])
      for (let i = 0; i + 6 <= P.n - 1; i += 6) {
        const top = j => S.at(j, sd * (wl + 0.9), 4.9);
        post.push({ p: S.at(i, sd * (wl + 0.9), 2), q: yaw(P.h[i]) });
        const a = top(i),
          b = top(i + 6);
        for (let k = 0; k < 9; k++) {
          const f = (k + 0.5) / 9,
            p = S.at(i + Math.floor(f * 6), sd * (wl + 0.9), 0).lerp(
              S.at(Math.min(P.n - 1, i + Math.floor(f * 6) + 1), sd * (wl + 0.9), 0),
              (f * 6) % 1,
            );
          p.y = a.y + (b.y - a.y) * f - 1.5 * 4 * f * (1 - f);
          bulb.push({ i, p, q: yaw(0), c: glow(HUE[((k + i / 6) % 6) | 0], 2.6) });
        }
      }
    inst(cyl(0.06, 0.09, 6, 6), new THREE.MeshStandardMaterial({ color: '#4b4a55', roughness: 0.6 }), post, 60);
    inst(new THREE.IcosahedronGeometry(0.23, 0), new THREE.MeshBasicMaterial({ color: '#ffffff' }), bulb, 270);
    // места за атракциите: далече едно от друго и на равно
    const at = [],
      free = (x, z, r) => at.every(t => Math.hypot(t[0] - x, t[1] - z) > r + t[2]),
      place = (n, a, b, r, side) =>
        spot(n, a, b, (x, y, z, nn, i) => (free(x, z, r) && nn.d > wl + r * 0.9 ? at.push([x, z, r]) && { i, x, y, z } : null), side);
    // виенски колела
    const frame = new THREE.MeshStandardMaterial({ color: '#d9d6e4', roughness: 0.45, metalness: 0.35 });
    place(4, 42, 84, 32, 0).forEach((t, n) => {
      const Rw = n % 2 ? 19 : 27,
        K = n % 2 ? 12 : 16,
        H = Rw + 4,
        g = new THREE.Group(),
        w = new THREE.Group(),
        spokes = [];
      for (const e of [-1.5, 1.5]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(Rw, 0.2, 5, 48), frame),
          inner = new THREE.Mesh(new THREE.TorusGeometry(Rw * 0.55, 0.12, 5, 32), frame);
        ring.position.z = inner.position.z = e;
        w.add(ring, inner);
        for (let k = 0; k < K; k++) {
          const a = (k / K) * 6.28318;
          spokes.push([box(0.14, Rw, 0.14), '#ffffff', [(Math.cos(a) * Rw) / 2, (Math.sin(a) * Rw) / 2, e], [0, 0, a - Math.PI / 2]]);
        }
      }
      w.add(new THREE.Mesh(merge(spokes), frame));
      // крушките по обръча: две групи, които светят на смени
      const N = K * 4,
        B = [0, 1].map(o => {
          const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.46, 0), new THREE.MeshBasicMaterial({ color: '#ffffff' }), N),
            M = new THREE.Matrix4();
          for (let k = 0; k < N; k++) {
            const a = ((k + o * 0.5) / N) * 6.28318;
            M.makeTranslation(Math.cos(a) * Rw, Math.sin(a) * Rw, (k % 2 ? 1 : -1) * 1.75);
            m.setMatrixAt(k, M);
            m.setColorAt(k, C(HUE[(k + n) % 6]));
          }
          w.add(m);
          return m;
        });
      // кабинките висят прави
      const cab = new THREE.InstancedMesh(
          merge([
            [box(2.1, 1.5, 1.9), '#ffffff', [0, -1.5, 0]],
            [cyl(0.1, 1.5, 0.8, 8), '#f4efe6', [0, -0.1, 0]],
            [cyl(0.05, 0.05, 1.2, 4), '#8c8894', [0.9, -0.6, 0]],
            [cyl(0.05, 0.05, 1.2, 4), '#8c8894', [-0.9, -0.6, 0]],
          ]),
          new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0.05 }),
          K,
        ),
        M = new THREE.Matrix4();
      for (let k = 0; k < K; k++) cab.setColorAt(k, C(HUE[(k + n) % 6]));
      cab.frustumCulled = false;
      const legs = new THREE.Mesh(
          merge([-1, 1].flatMap(e => [-1, 1].map(s => [box(0.5, H * 1.12, 0.5), '#ffffff', [s * H * 0.22, -H / 2, e * 2.6], [0, 0, s * 0.4]]))),
          frame,
        ),
        hub = new THREE.Mesh(cyl(0.9, 0.9, 6, 12).rotateX(Math.PI / 2), frame),
        gl = new THREE.Group();
      gl.position.y = H;
      gl.add(w, legs, hub, cab);
      g.add(gl);
      g.position.set(t.x, t.y - 0.3, t.z);
      g.rotation.y = P.h[t.i] + (n % 2 ? 0.5 : -0.35) + Math.PI / 2;
      scene.add(g);
      S.tick.push(x => {
        const a = x * (n % 2 ? 0.16 : 0.11) + n;
        w.rotation.z = a;
        for (let k = 0; k < K; k++) {
          const q = a + (k / K) * 6.28318;
          cab.setMatrixAt(k, M.makeTranslation(Math.cos(q) * Rw, Math.sin(q) * Rw, 0));
        }
        cab.instanceMatrix.needsUpdate = true;
        const f = Math.floor(x * 2.4) % 2;
        B[0].material.color.setScalar(f ? 2.8 : 0.5);
        B[1].material.color.setScalar(f ? 0.5 : 2.8);
      });
    });
    // раирани шатри
    const tent = (a, b) => {
      const K = 14,
        p = [],
        nor = [],
        col = [],
        tri = (A, B, D, c) => {
          const k = C(c),
            n = B.clone().sub(A).cross(D.clone().sub(A)).normalize();
          for (const v of [A, B, D]) {
            p.push(v.x, v.y, v.z);
            nor.push(n.x, n.y, n.z);
            col.push(k.r, k.g, k.b);
          }
        };
      for (let i = 0; i < K; i++) {
        const u = (i / K) * 6.28318,
          v = ((i + 1) / K) * 6.28318,
          c = i % 2 ? a : b,
          q = (r, y, w) => V(Math.cos(w) * r, y, Math.sin(w) * r);
        tri(q(8, 0, u), q(8, 3.6, u), q(8, 3.6, v), c);
        tri(q(8, 0, u), q(8, 3.6, v), q(8, 0, v), c);
        tri(q(8.8, 3.4, u), q(2.2, 7, u), q(2.2, 7, v), c);
        tri(q(8.8, 3.4, u), q(2.2, 7, v), q(8.8, 3.4, v), c);
        tri(q(2.2, 7, u), q(0.05, 10.5, u), q(2.2, 7, v), c);
      }
      return geom(p, nor, col);
    };
    const cloth = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.8,
      side: THREE.DoubleSide,
      emissive: '#ffd9a8',
      emissiveIntensity: 0.1,
    });
    place(9, 22, 70, 12, 0).forEach((t, k) => {
      const o = put(tent(['#d3261c', '#2467d6', '#e0a92e', '#7a4a9c'][k % 4], '#fbf5f1'), cloth, t.x, t.y - 0.2, t.z, R() * 6),
        f = new THREE.Mesh(
          merge([
            [cyl(0.05, 0.05, 2.4, 5), '#d9d6e4', [0, 11.4, 0]],
            [box(1.3, 0.7, 0.04), '#ffc44d', [0.7, 12.2, 0]],
          ]),
          solid,
        );
      o.add(f);
    });
    // будки със сенници и светещи витрини, обърнати към пътя
    const stall = merge([
        [box(4.2, 2.2, 2.4), '#5a4a66', [0, 1.1, 0]],
        [box(4.6, 0.14, 3.2), '#ffffff', [0, 2.75, 0.5], [0.18, 0, 0]],
        [box(4.2, 0.12, 0.7), '#cbb8a0', [0, 1.05, 1.5]],
      ]),
      st = [],
      lit = [];
    spot(44, wl + 5.5, wl + 16, (x, y, z, nn, i) => {
      if (!free(x, z, 3.4)) return null;
      at.push([x, z, 3.4]);
      const a = Math.atan2(P.x[nn.i] - x, P.z[nn.i] - z),
        c = HUE[Math.floor(R() * 6)];
      st.push({ i, p: V(x, y - 0.1, z), q: yaw(a), c: C(c).lerp(C('#ffffff'), 0.35) });
      lit.push({ i, p: V(x + Math.sin(a) * 1.23, y + 1.62, z + Math.cos(a) * 1.23), q: yaw(a), c: glow('#ffd79a', 2.1) });
      return { i };
    });
    inst(stall, solid, st, 24);
    inst(box(3.7, 0.85, 0.06), new THREE.MeshBasicMaterial({ color: '#ffffff' }), lit, 24);
    lamps(13, [-1, 1], 2.4);
  }

  if (id === 'okolovrastno') {
    trees('leaf', 420, wl + 5.6, 46, '#2c3a1c', 1.05);
    lamps(9, [-1, 1], 2.6);
    blocks(210, 62, 215, 0.34);
  }

  if (cfg.loop) {
    // правата: редове от стълбове и тополи, горички надалеч, на всеки километър портал с изминатото
    const T = cfg.loop,
      end = (P.n - 1) * STEP,
      by = (a, b) => a.p.z - b.p.z;
    const rep = l => l.flatMap(o => (o.p.z + T < end ? [o, { ...o, p: o.p.clone().setZ(o.p.z + T) }] : [o])).sort(by); // повтаря се през T метра
    const row = (step, from, f) => {
      const l = [];
      for (let z = from; z < T; z += step) {
        const o = f(z);
        if (o) l.push(o);
      }
      return rep(l);
    };
    const wood = kind => new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true, side: THREE.FrontSide }),
      up = V(0, 1, 0);
    const plant = (x, z, s, col, dark) => ({
      p: V(x, S.heightAt(x, z).y - 0.15, z),
      q: new THREE.Quaternion().setFromAxisAngle(up, R() * 6.28),
      s: V(s * (0.9 + R() * 0.2), s * (0.92 + R() * 0.16), s * (0.9 + R() * 0.2)),
      c: C(col)
        .offsetHSL((R() - 0.5) * 0.03, 0, (R() - 0.5) * 0.04)
        .multiplyScalar(dark),
    });
    // изгледите имат свои дървета и сгради (js/views.js); при „Залез“ е както винаги
    if (!scenery(S.look, { S, scene, R, q, T, end, rep, tree, geom, merge, box, cyl, canvasTex, solid, wl, h, L, P, floorY, rock: S.look === 'pustinya' && rockMat(S.nTex, 0.74) })) {
      // алея от тополи
      for (const sd of [-1, 1])
        inst(
          tree('poplar'),
          wood(),
          row(25, 12.5, z => plant(sd * (wl + 13 + R() * 0.8), z, 1.75, '#46552f', 1)),
          80,
        );
      // горички в полето
      const far = [];
      for (let k = 0; k < 16; k++) {
        const sd = k % 2 ? 1 : -1,
          cx = sd * (62 + R() * 62),
          cz = (k + 0.5) * (T / 16),
          n = 5 + Math.floor(R() * 7);
        for (let j = 0; j < n; j++)
          far.push(plant(cx + (R() - 0.5) * 26, Math.max(1, Math.min(T - 1, cz + (R() - 0.5) * 46)), 1.5 + R() * 0.8, '#3a462a', 0.95));
      }
      inst(tree('leaf'), wood(), rep(far), 60);
    }
    // стълбове с лампи от двете страни, където е тъмно
    for (const sd of L.night > 0.01 ? [-1, 1] : []) {
      const y = z => S.at(z / STEP, sd * (wl + 0.8), 0);
      inst(
        merge([
          [cyl(0.075, 0.13, 9.2, 8), '#5d636b', [0, 4.0, 0]],
          [cyl(0.05, 0.06, 2.3, 6), '#5d636b', [-sd * 1.05, 8.62, 0], [0, 0, Math.PI / 2 + sd * 0.1]],
          [box(0.3, 0.55, 0.3), '#4a4f56', [0, -0.35, 0]],
          [box(0.92, 0.1, 0.32), '#33373d', [-sd * 2.3, 8.76, 0]],
        ]),
        solid,
        row(40, 20, z => ({ p: y(z), q: yaw(0) })),
        60,
      );
      inst(
        box(0.8, 0.05, 0.24),
        new THREE.MeshBasicMaterial({ color: C('#ffd29a').multiplyScalar(2.6) }),
        row(40, 20, z => ({ p: y(z).add(V(-sd * 2.3, 8.69, 0)), q: yaw(0) })),
        60,
      );
    }
    // колчета с отражатели
    for (const sd of [-1, 1])
      inst(
        merge([
          [box(0.1, 0.8, 0.05), '#e9e7e2'],
          [box(0.105, 0.16, 0.055), '#16171b', [0, 0.22, 0]],
          [box(0.05, 0.1, 0.06), sd > 0 ? '#ff7a1c' : '#ffd9a0', [0, 0.22, 0]],
        ]),
        solid,
        row(25, 12.5, z => ({ p: S.at(0, sd * (h + 1.35), 0.32).setZ(z), q: yaw(0) })),
        90,
      );
    // портали: на табелата пише колко километра си минал
    const steel = new THREE.MeshStandardMaterial({ color: '#6c727a', roughness: 0.55, metalness: 0.4 }),
      st = [],
      boards = [];
    for (let z = 200, k = 0; z < end; z += 1000, k++) {
      for (const sd of [-1, 1]) st.push({ p: V(sd * (wl + 1.4), 3.4, z), q: yaw(0), s: V(0.34, 8, 0.34) });
      st.push({ p: V(0, 7.2, z), q: yaw(0), s: V(wl * 2 + 3.1, 0.3, 0.3) });
      const cv = document.createElement('canvas'),
        x = cv.getContext('2d');
      cv.width = 512;
      cv.height = 160;
      const tx = new THREE.CanvasTexture(cv);
      tx.colorSpace = THREE.SRGBColorSpace;
      tx.anisotropy = 8;
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(6.4, 2.0).rotateY(Math.PI),
        new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6, emissive: '#fff', emissiveMap: tx, emissiveIntensity: 0.42 }),
      );
      m.position.set(0, 7.2, z - 0.22);
      scene.add(m);
      boards.push({ k, x, tx });
    }
    inst(box(1, 1, 1), steel, st.sort(by), 12);
    S.km = base => {
      // base: колко километра са минали преди началото на показаната права
      for (const { k, x, tx } of boards) {
        x.fillStyle = '#1c6b43';
        x.fillRect(0, 0, 512, 160);
        x.strokeStyle = '#fbf5f1';
        x.lineWidth = 6;
        x.strokeRect(10, 10, 492, 140);
        x.fillStyle = '#fbf5f1';
        x.textAlign = 'center';
        x.font = `italic 900 112px ${FONT}`;
        x.fillText(tr('{0} км', Math.abs(base + k)), 256, 119);
        tx.needsUpdate = true;
      }
    };
    S.km(0);
  }
}
