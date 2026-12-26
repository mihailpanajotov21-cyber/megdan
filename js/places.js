// Пейзажът на по-новите писти за обиколки: Солниците, Дюните, Старият град, Каньонът
import * as THREE from 'three';
import { STEP } from './track.js';
import { rockMat } from './mats.js';
import { canvasTex } from './stage.js';

const V = (...a) => new THREE.Vector3(...a),
  C = h => new THREE.Color(h),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  ss = (a, b, x) => {
    x = clamp((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };

export function places(E) {
  const { S, scene, inst, spot, yaw, R, q, wl, L, P, id, floorY, key, trees, rocks, put, solid, box, cyl, merge, geom } = E,
    tau = 6.28318,
    N = P.n - 1; // последната точка повтаря първата
  // далече ли е i от старта, в метри: край него стои публиката
  const fromLine = i => {
    const d = Math.abs((((i - P.line) % N) + N) % N);
    return Math.min(d, N - d) * STEP;
  };
  const nd = S.nTex.image.data,
    nz = (x, z, f, ch = 0) => {
      const X = ((((x * f) % 1) + 1) % 1) * 256,
        Z = ((((z * f) % 1) + 1) % 1) * 256,
        i = X | 0,
        j = Z | 0,
        a = X - i,
        b = Z - j,
        g = (p, r) => nd[((r & 255) * 256 + (p & 255)) * 4 + ch] / 255;
      return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b;
    };
  const apart = () => {
    const at = [];
    return (x, z, r) => at.every(t => Math.hypot(t[0] - x, t[1] - z) > r) && !!at.push([x, z]);
  };
  const mesh = (p, uv, ix, m) => {
    if (!p.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    const o = new THREE.Mesh(g, m);
    scene.add(o);
    return o;
  };

  // --- Солниците: бели купчини сол, плитка розова вода, фламинги и вятърни мелници
  if (id === 'solnitsite') {
    const heap = new THREE.ConeGeometry(1, 1, 14, 3),
      p = heap.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 1 + 0.09 * Math.sin(p.getX(i) * 9 + p.getZ(i) * 7);
      p.setXYZ(i, p.getX(i) * k, p.getY(i) + 0.5, p.getZ(i) * k);
    }
    heap.computeVertexNormals();
    const free = apart(),
      l = [];
    // купчините са на редици, както ги трупат работниците
    spot(70 * q, wl + 7, 120, (x, y, z, n, i) => {
      if (y < floorY + 0.15 || !free(x, z, 26)) return null;
      const a = R() * tau,
        n2 = 2 + Math.floor(R() * 4),
        r = 2.6 + R() * 2.2;
      for (let k = 0; k < n2; k++) {
        const X = x + Math.cos(a) * k * r * 1.75,
          Z = z + Math.sin(a) * k * r * 1.75,
          h = S.heightAt(X, Z);
        if (!h.n || h.n.d < wl + 6 || h.y < floorY) continue;
        const s = r * (0.85 + R() * 0.3);
        l.push({ i, p: V(X, h.y - 0.15, Z), q: yaw(R() * 6), s: V(s, s * (0.72 + R() * 0.12), s) });
      }
      return { i };
    });
    inst(heap, new THREE.MeshStandardMaterial({ color: '#fdfaf5', roughness: 0.85 }), l, 40);
    // фламинги на ята в плиткото
    const bird = merge([
        [new THREE.IcosahedronGeometry(0.3, 1).scale(0.8, 0.75, 1.35), '#ff8fa3', [0, 1.05, 0]],
        [new THREE.ConeGeometry(0.16, 0.5, 6).rotateX(-1.9), '#f2566f', [0, 1.06, -0.5]],
        [cyl(0.05, 0.07, 0.62, 6), '#ff9db0', [0, 1.4, 0.46], [0.35, 0, 0]],
        [cyl(0.045, 0.05, 0.34, 6), '#ff9db0', [0, 1.78, 0.5], [-0.5, 0, 0]],
        [new THREE.IcosahedronGeometry(0.1, 1), '#ffa9b9', [0, 1.94, 0.44]],
        [new THREE.ConeGeometry(0.05, 0.24, 5).rotateX(2.2), '#2b2226', [0, 1.87, 0.58]],
        [cyl(0.018, 0.018, 1.0, 4), '#e0607a', [0.09, 0.45, 0]],
        [cyl(0.018, 0.018, 1.0, 4), '#e0607a', [-0.09, 0.45, 0.05]],
      ]),
      flock = [],
      far = apart();
    spot(26 * q, wl + 6, 80, (x, y, z, n, i) => {
      if (y > floorY - 0.1 || y < floorY - 2.6 || !far(x, z, 34)) return null;
      for (let k = 0, m = 5 + Math.floor(R() * 9); k < m; k++) {
        const X = x + (R() - 0.5) * 13,
          Z = z + (R() - 0.5) * 13,
          h = S.heightAt(X, Z);
        if (h.y < floorY + 0.1 && h.n?.d > wl + 3)
          flock.push({ i, p: V(X, floorY - 0.12, Z), q: yaw(R() * 6), s: V(1, 1, 1).multiplyScalar(1.1 + R() * 0.35) });
      }
      return { i };
    });
    inst(bird, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), flock, 60);
    // мелници, които качват водата в басейните
    const mill = merge([
        [cyl(1.7, 2.9, 8.6, 14), '#fbf7ee', [0, 4.1, 0]],
        [new THREE.ConeGeometry(2.1, 2.3, 14), '#8f4a34', [0, 9.5, 0]],
        [box(1.1, 2.1, 0.3), '#5a4030', [0, 1.1, 2.72], [-0.13, 0, 0]],
        [box(0.7, 0.8, 0.3), '#33506b', [0, 5.2, 2.18], [-0.13, 0, 0]],
        [cyl(0.16, 0.16, 1.6, 8).rotateX(Math.PI / 2), '#4c3526', [0, 8.1, 2.4]],
      ]),
      sails = merge(
        [0, 1, 2, 3].flatMap(k => {
          const a = (k * Math.PI) / 2,
            c = Math.cos(a),
            s = Math.sin(a);
          return [
            [box(5.6, 0.14, 0.12), '#6b4a30', [c * 2.8, s * 2.8, 0], [0, 0, a]],
            [box(4.2, 1.15, 0.05), k % 2 ? '#f4e9d4' : '#efe0c6', [c * 3.4 - s * 0.62, s * 3.4 + c * 0.62, 0.03], [0, 0, a]],
          ];
        }),
      ),
      mf = apart();
    spot(7, wl + 13, 60, (x, y, z, n, i) => (y > floorY + 0.1 && mf(x, z, 170) ? { i, x, y, z } : null)).forEach((t, k) => {
      const a = Math.atan2(P.x[t.i] - t.x, P.z[t.i] - t.z) + (R() - 0.5) * 0.7,
        o = put(mill, solid, t.x, t.y - 0.3, t.z, a),
        b = new THREE.Mesh(sails, solid);
      b.position.set(0, 8.1, 3.1);
      o.add(b);
      S.tick.push(x => {
        b.rotation.z = x * 0.55 + k;
      });
    });
    // дървени колове, които делят басейните
    const st = [];
    for (let i = 4; i < N; i += 2)
      for (const sd of [-1, 1])
        if (nz(P.x[i], P.z[i], 0.004, sd > 0 ? 1 : 2) > 0.5) {
          const a = S.at(i, sd * (wl + 2.6 + nz(P.x[i], P.z[i], 0.02) * 2), 0);
          st.push({ p: a.setY(a.y + 0.05), q: yaw(R() * 6), s: V(1, 0.8 + R() * 0.5, 1) });
        }
    inst(cyl(0.09, 0.12, 2.0, 6), new THREE.MeshStandardMaterial({ color: '#7a6350', roughness: 0.95 }), st, 90);
  }

  // --- Дюните: палми, останки от колони, балони в небето
  if (id === 'dyunite') {
    const pos = [],
      nor = [],
      col = [],
      tri = (a, b, c, k) => {
        const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
        for (const v of [a, b, c]) {
          pos.push(v.x, v.y, v.z);
          nor.push(n.x * 0.4, Math.abs(n.y) * 0.5 + 0.5, n.z * 0.4);
          col.push(k.r, k.g, k.b);
        }
      },
      bark = C('#8a6a48'),
      bend = y => 0.012 * y * y;
    for (let k = 0; k < 6; k++)
      for (let j = 0; j < 6; j++) {
        const at = (kk, jj) => {
          const y = kk * 1.15,
            r = 0.24 - kk * 0.018,
            a = (jj / 6) * tau;
          return V(bend(y) + Math.cos(a) * r, y, Math.sin(a) * r);
        };
        const sh = bark.clone().multiplyScalar(k % 2 ? 1 : 0.8);
        tri(at(k, j), at(k + 1, j), at(k, j + 1), sh);
        tri(at(k, j + 1), at(k + 1, j), at(k + 1, j + 1), sh);
      }
    for (let j = 0; j < 11; j++) {
      const a = (j / 11) * tau,
        up = j % 2 ? 0.75 : 0.25,
        c = Math.cos(a),
        s = Math.sin(a),
        at = (t, w) => V(bend(6.9) + c * t * 3 - s * w, 6.9 + up * Math.sin(t * 2.2) * 1.5 - t * t * 1.7, s * t * 3 + c * w);
      for (let k = 0; k < 4; k++) {
        const t0 = k / 4,
          t1 = (k + 1) / 4,
          w = t => 0.42 * Math.sin(Math.PI * (0.18 + t * 0.8)),
          g = C(j % 2 ? '#7d9a3f' : '#5f7f34').multiplyScalar(0.8 + 0.3 * t0);
        for (const e of [-1, 1]) {
          const A = at(t0, 0).add(V(0, 0.08, 0)),
            B = at(t1, 0).add(V(0, 0.08, 0)),
            D = at(t0, e * w(t0)).add(V(0, -0.12, 0)),
            F = at(t1, e * w(t1)).add(V(0, -0.12, 0));
          tri(A, B, D, g);
          tri(D, B, F, g);
        }
      }
    }
    const palm = geom(pos, nor, col),
      oasis = apart(),
      l = [];
    spot(46 * q, wl + 5, 90, (x, y, z, n, i) => {
      if (!oasis(x, z, 30)) return null;
      for (let k = 0, m = 2 + Math.floor(R() * 6); k < m; k++) {
        const X = x + (R() - 0.5) * 15,
          Z = z + (R() - 0.5) * 15,
          h = S.heightAt(X, Z),
          s = 0.85 + R() * 0.6;
        if (h.n?.d > wl + 3.6) l.push({ i, p: V(X, h.y - 0.2, Z), q: yaw(R() * 6), s: V(s, s * (0.9 + R() * 0.3), s) });
      }
      return { i };
    });
    inst(palm, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), l, 50);
    rocks(150, wl + 6, 110, '#c08a5a', 1.5);
    // колони от стар град: едни стоят, други са се счупили
    const stone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
      whole = merge([
        [box(1.9, 0.5, 1.9), '#dcc6a0', [0, 0.2, 0]],
        [cyl(0.62, 0.74, 7, 14), '#e6d2ae', [0, 3.9, 0]],
        [cyl(0.95, 0.62, 0.7, 14), '#dcc6a0', [0, 7.7, 0]],
        [box(1.9, 0.4, 1.9), '#e6d2ae', [0, 8.2, 0]],
      ]),
      half = merge([
        [box(1.9, 0.5, 1.9), '#dcc6a0', [0, 0.2, 0]],
        [cyl(0.68, 0.74, 2.8, 14), '#e6d2ae', [0, 1.8, 0], [0, 0, 0.03]],
        [cyl(0.6, 0.66, 2.4, 14), '#dcc6a0', [2.6, 0.5, 0.8], [0, 0.6, 1.5]],
      ]),
      old = apart();
    spot(7, wl + 8, 34, (x, y, z, n, i) => (fromLine(i) > 120 && old(x, z, 190) ? { i, x, y, z } : null)).forEach(t => {
      const a = P.h[t.i];
      for (let k = 0; k < 7; k++) {
        const X = t.x + Math.sin(a) * (k - 3) * 5.4,
          Z = t.z + Math.cos(a) * (k - 3) * 5.4,
          h = S.heightAt(X, Z);
        if (!h.n || h.n.d < wl + 3) continue;
        const up = R() < 0.62;
        put(up ? whole : half, stone, X, h.y - 0.3, Z, a);
        // греда между две здрави колони
        if (up && k % 3 === 1) put(box(1.7, 0.9, 5.4), new THREE.MeshStandardMaterial({ color: '#d9c39b', roughness: 0.9 }), X, h.y + 8.5, Z, a);
      }
    });
    // балони
    const pr = [];
    for (let k = 0; k <= 16; k++) {
      const a = (k / 16) * Math.PI;
      pr.push(
        new THREE.Vector2(Math.max(0.7, Math.sin(a) * (a > 1.7 ? 7.6 : 7.6 * (0.72 + 0.28 * (a / 1.7)))), -Math.cos(a) * 8.6 * (a < 1.57 ? 1.25 : 1)),
      );
    }
    const hue = [
        ['#d3261c', '#fbf1dc', '#f0a92e'],
        ['#2467d6', '#fbf1dc', '#55b7e8'],
        ['#e06a2a', '#7a2f6a', '#fbd68a'],
        ['#2f8f6b', '#fbf1dc', '#f0c84a'],
      ],
      skin = h => {
        const g = new THREE.LatheGeometry(pr, 24),
          c = new Float32Array(g.attributes.position.count * 3);
        for (let i = 0; i < c.length / 3; i++) {
          const seg = Math.floor(i / 17),
            v = i % 17,
            k = C(h[v === 8 || v === 9 ? 2 : seg % 4 < 2 ? 0 : 1]);
          c.set([k.r, k.g, k.b], i * 3);
        }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3));
        return g;
      },
      G = hue.map(skin),
      cloth = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.65,
        side: THREE.DoubleSide,
        emissive: '#ffb070',
        emissiveIntensity: 0.08,
      }),
      basket = merge([
        [box(2, 1.4, 2), '#7a4f2c', [0, -14.6, 0]],
        ...[-1, 1].flatMap(a => [-1, 1].map(b => [cyl(0.03, 0.03, 4.4, 4), '#3a2a1c', [a * 0.8, -12, b * 0.8]])),
      ]),
      sky = apart();
    spot(13, 40, 210, (x, y, z, n, i) => (sky(x, z, 90) ? { i, x, y, z } : null)).forEach((t, k) => {
      const o = put(G[k % 4], cloth, t.x, 0, t.z, R() * 6),
        y0 = t.y + 34 + R() * 60,
        s = 0.85 + R() * 0.7;
      o.scale.setScalar(s);
      o.add(new THREE.Mesh(basket, solid));
      S.tick.push(a => {
        o.position.y = y0 + Math.sin(a * 0.22 + k * 2) * 3.5;
        o.rotation.y = a * 0.03 + k;
      });
    });
  }

  // --- Старият град: къщи плътно до улицата, порти с кули, фенери и лампички между стрехите
  if (id === 'gradat') {
    const K = 8,
      W = 256,
      H = 512,
      SPLIT = 0.4, // долният етаж е до тук
      plaster = ['#c8643c', '#d9a441', '#5f8f9c', '#e9dcc3', '#a8443a', '#8aa06a', '#d8b48a', '#6f7fa8'],
      warm = ['#ffd48a', '#ffe2ac', '#ffbf6a'],
      lit = Array.from({ length: K * 8 }, () => R() < 0.55);
    // glow: само светещите прозорци, за да греят в сумрака
    const face = glow =>
      canvasTex(K * W, H, x => {
        x.fillStyle = '#000';
        x.fillRect(0, 0, K * W, H);
        for (let k = 0; k < K; k++) {
          const X = k * W,
            y0 = H * (1 - SPLIT);
          if (!glow) {
            x.fillStyle = plaster[k];
            x.fillRect(X, 0, W, y0);
            for (let i = 0; i < 260; i++) {
              x.fillStyle = `rgba(${i % 2 ? '255,240,215' : '40,20,15'},${0.03 + R() * 0.05})`;
              x.fillRect(X + R() * W, R() * y0, 6 + R() * 40, 2 + R() * 9);
            }
            // греди
            x.fillStyle = '#4a2f20';
            for (const gx of [0, W - 10]) x.fillRect(X + gx, 0, 10, y0);
            x.fillRect(X, 0, W, 12);
            x.fillRect(X, y0 - 16, W, 16);
            // каменен долен етаж
            for (let j = 0; j < 9; j++)
              for (let i = -1; i < 7; i++) {
                const v = 0.75 + R() * 0.35;
                x.fillStyle = `rgb(${(132 * v) | 0},${(120 * v) | 0},${(104 * v) | 0})`;
                x.fillRect(X + Math.max(0, i * 40 + (j % 2) * 20) + 1, y0 + j * 23 + 1, 38, 21);
              }
          }
          const win = (wx, wy, w, h, on, col) => {
            if (glow) {
              if (!on) return;
              x.fillStyle = warm[(k + (wx | 0)) % 3];
              x.fillRect(X + wx, wy, w, h);
            } else {
              x.fillStyle = '#f0e6d2';
              x.fillRect(X + wx - 5, wy - 5, w + 10, h + 10);
              x.fillStyle = on ? '#ffd48a' : '#26303f';
              x.fillRect(X + wx, wy, w, h);
              if (col) {
                x.fillStyle = col;
                x.fillRect(X + wx - 24, wy - 3, 18, h + 6);
                x.fillRect(X + wx + w + 6, wy - 3, 18, h + 6);
              }
            }
            x.fillStyle = glow ? '#000' : '#4a2f20';
            x.fillRect(X + wx + w / 2 - 2, wy, 4, h);
            x.fillRect(X + wx, wy + h * 0.4, w, 4);
          };
          const sh = ['#3c5a44', '#6b2f22', '#2f4766', '#5a3a26'][k % 4];
          for (let r = 0; r < 2; r++)
            for (let i = 0; i < 3; i++) win(32 + i * 72, 44 + r * 136, 36, 74, lit[k * 8 + r * 3 + i], i % 2 || k % 2 ? sh : 0);
          if (k % 2) {
            // дюкян: голяма витрина и сенник
            win(24, y0 + 68, 120, 86, true);
            if (!glow)
              for (let i = 0; i < 8; i++) {
                x.fillStyle = i % 2 ? '#fbf5f1' : ['#d3261c', '#2467d6', '#3f8f57', '#e0a92e'][k >> 1];
                x.fillRect(X + 14 + i * 18, y0 + 34, 18, 28);
              }
          } else win(34, y0 + 62, 52, 62, lit[k * 8 + 6]);
          if (!glow) {
            x.fillStyle = '#e4d8c0';
            x.fillRect(X + 164, y0 + 40, 66, H - y0 - 40);
            x.fillStyle = sh;
            x.fillRect(X + 171, y0 + 48, 52, H - y0 - 48);
            x.fillStyle = 'rgba(0,0,0,.3)';
            x.fillRect(X + 196, y0 + 48, 3, H - y0 - 48);
          }
        }
      });
    const front = new THREE.MeshStandardMaterial({
        map: face(false),
        emissiveMap: face(true),
        emissive: '#ffffff',
        emissiveIntensity: 0.95,
        roughness: 0.9,
        side: THREE.DoubleSide,
      }),
      tile = new THREE.MeshStandardMaterial({
        roughness: 0.85,
        side: THREE.DoubleSide,
        map: canvasTex(256, 256, (x, w) => {
          x.fillStyle = '#8a3d26';
          x.fillRect(0, 0, w, w);
          for (let j = 0; j < 16; j++)
            for (let i = 0; i < 16; i++) {
              const v = 0.7 + R() * 0.5;
              x.fillStyle = `rgb(${(168 * v) | 0},${(78 * v) | 0},${(48 * v) | 0})`;
              x.fillRect(i * 16 + 1, j * 16, 13, 14);
            }
        }),
      });
    tile.map.wrapS = tile.map.wrapT = THREE.RepeatWrapping;
    const eave = []; // къде са стрехите, за лампичките
    for (const sd of [-1, 1]) {
      let p = [],
        uv = [],
        ix = [],
        rp = [],
        ru = [],
        rx = [],
        from = 0;
      const quad = (P4, U4, a = p, b = uv, c = ix) => {
        const o = a.length / 3;
        P4.forEach(v => a.push(v.x, v.y, v.z));
        U4.forEach(u => b.push(...u));
        c.push(o, o + 1, o + 2, o, o + 2, o + 3);
      };
      let kind = 0;
      for (let i = 0; i < N;) {
        const n = Math.min(N - i, N - i < 5 ? N - i : 2 + Math.floor(R() * 3)),
          sq = fromLine(i) < 74 || fromLine(i + n) < 74, // площадът с публиката
          o = sq ? 4.6 : 0.95 + Math.floor(R() * 3) * 0.3,
          hh = 7.6 + R() * 2.8,
          h1 = hh * SPLIT,
          out = R() < 0.7 ? 0.65 : 0.1; // горният етаж е издаден над улицата
        kind = (kind + 1 + Math.floor(R() * (K - 1))) % K;
        const y0 = -1.3,
          at = (j, lat, y) => {
            const v = S.at(j, sd * (wl + lat), 0);
            return v.setY(v.y + sd * S.bank(j) * (wl + lat) + y); // къщите са прави, макар че пътят е наклонен
          },
          top = Math.max(...Array.from({ length: n + 1 }, (_, k) => P.y[i + k])),
          Y = (j, y) => y + top - P.y[j]; // покривът е равен
        const u = k => (kind + 0.004 + 0.992 * (k / n)) / K;
        for (let k = 0; k < n; k++) {
          const a = i + k,
            b = a + 1,
            [ua, ub] = sd > 0 ? [u(n - k), u(n - k - 1)] : [u(k), u(k + 1)];
          quad(
            [at(a, o, y0), at(b, o, y0), at(b, o, Y(b, h1)), at(a, o, Y(a, h1))],
            [
              [ua, 0],
              [ub, 0],
              [ub, SPLIT],
              [ua, SPLIT],
            ],
          );
          quad(
            [at(a, o, Y(a, h1)), at(b, o, Y(b, h1)), at(b, o - out, Y(b, h1)), at(a, o - out, Y(a, h1))],
            [
              [ua, SPLIT + 0.015],
              [ub, SPLIT + 0.015],
              [ub, SPLIT + 0.02],
              [ua, SPLIT + 0.02],
            ],
          );
          quad(
            [at(a, o - out, Y(a, h1)), at(b, o - out, Y(b, h1)), at(b, o - out, Y(b, hh)), at(a, o - out, Y(a, hh))],
            [
              [ua, SPLIT],
              [ub, SPLIT],
              [ub, 1],
              [ua, 1],
            ],
          );
          const e = o - out - 0.6;
          quad(
            [at(a, e, Y(a, hh - 0.25)), at(b, e, Y(b, hh - 0.25)), at(b, o + 4.6, Y(b, hh + 2.6)), at(a, o + 4.6, Y(a, hh + 2.6))],
            [
              [a, 0],
              [b, 0],
              [b, 1.5],
              [a, 1.5],
            ].map(([s, t]) => [s * 1.0, t]),
            rp,
            ru,
            rx,
          );
        }
        // страничните стени се виждат, когато съседът е по-нисък или по-навътре
        for (const j of [i, i + n]) {
          const c = [(kind + 0.02) / K, 0.72];
          quad([at(j, o - out, Y(j, h1)), at(j, o + 9, Y(j, h1)), at(j, o + 4.6, Y(j, hh + 2.5)), at(j, o - out, Y(j, hh))], [c, c, c, c]);
          quad([at(j, o, y0), at(j, o + 9, y0), at(j, o + 9, Y(j, h1)), at(j, o, Y(j, h1))], [c, c, c, c]);
        }
        for (let k = 0; k < n; k++) (eave[i + k] ||= {})[sd] = at(i + k, o - out - 0.1, Y(i + k, hh - 0.6));
        i += n;
        if (i - from > 60 || i >= N) {
          mesh(p, uv, ix, front);
          mesh(rp, ru, rx, tile);
          [p, uv, ix, rp, ru, rx] = [[], [], [], [], [], []];
          from = i;
        }
      }
    }
    // лампички през улицата
    const bulb = [],
      hot = ['#ffd48a', '#ffb257', '#ffe9c4'];
    for (let i = 5; i < N; i += 5) {
      const a = eave[i]?.[-1],
        b = eave[i]?.[1];
      if (!a || !b) continue;
      for (let k = 0; k < 15; k++) {
        const f = (k + 0.5) / 15,
          v = a.clone().lerp(b, f);
        v.y = Math.min(a.y, b.y) + (a.y > b.y ? (1 - f) * (a.y - b.y) : f * (b.y - a.y)) - 5.2 * f * (1 - f);
        bulb.push({ p: v, q: yaw(0), c: C(hot[k % 3]).multiplyScalar(2.6) });
      }
    }
    inst(new THREE.IcosahedronGeometry(0.13, 0), new THREE.MeshBasicMaterial({ color: '#ffffff' }), bulb, 150);
    // фенери по стените
    const arm = [],
      lamp = [];
    for (let i = 3; i < N; i += 6)
      for (const sd of [-1, 1]) {
        if (fromLine(i) < 80) continue;
        const v = S.at(i, sd * (wl + 0.45), 2.75);
        arm.push({ p: v.clone(), q: yaw(P.h[i]) });
        lamp.push({ p: v.clone().add(V(0, 0.02, 0)), q: yaw(P.h[i]) });
      }
    inst(
      merge([
        [box(0.9, 0.06, 0.06), '#1f2024', [0, 0.42, 0]],
        [box(0.34, 0.06, 0.34), '#1f2024', [0, 0.3, 0]],
        [box(0.26, 0.05, 0.26), '#1f2024', [0, -0.3, 0]],
      ]),
      solid,
      arm,
      40,
    );
    inst(box(0.24, 0.5, 0.24), new THREE.MeshBasicMaterial({ color: C('#ffc987').multiplyScalar(2.3) }), lamp, 40);
    // порти с кули над улицата, на най-правите места
    const wall = new THREE.MeshStandardMaterial({
      roughness: 0.95,
      map: canvasTex(256, 256, (x, w) => {
        x.fillStyle = '#5d5448';
        x.fillRect(0, 0, w, w);
        for (let j = 0; j < 8; j++)
          for (let i = -1; i < 5; i++) {
            const v = 0.75 + R() * 0.4;
            x.fillStyle = `rgb(${(166 * v) | 0},${(148 * v) | 0},${(122 * v) | 0})`;
            x.fillRect(i * 64 + (j % 2) * 32 + 2, j * 32 + 2, 60, 28);
          }
      }),
    });
    wall.map.wrapS = wall.map.wrapT = THREE.RepeatWrapping;
    wall.map.repeat.set(0.25, 0.25);
    const w0 = wl + 0.5,
      shape = new THREE.Shape(
        [
          [-w0 - 4, -2],
          [w0 + 4, -2],
          [w0 + 4, 12],
          [-w0 - 4, 12],
        ].map(a => new THREE.Vector2(...a)),
      ),
      hole = new THREE.Path();
    hole.moveTo(-w0, -1.9);
    hole.lineTo(-w0, 3.2);
    hole.absellipse(0, 3.2, w0, 4, Math.PI, 0, true);
    hole.lineTo(w0, -1.9);
    hole.closePath();
    shape.holes.push(hole);
    const arch = new THREE.ExtrudeGeometry(shape, { depth: 5, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -2.5),
      teeth = [],
      gates = [];
    for (const f of [0.2, 0.45, 0.72]) {
      let best = 0,
        bk = 9;
      for (let i = Math.round((f - 0.07) * N); i < (f + 0.07) * N; i++) {
        const k = Math.abs(P.k[i - 2]) + Math.abs(P.k[i]) + Math.abs(P.k[i + 2]);
        if (k < bk && fromLine(i) > 110) [bk, best] = [k, i];
      }
      gates.push(best);
      put(arch, wall, P.x[best], P.y[best], P.z[best], P.h[best]);
      for (let k = -6; k <= 6; k++)
        for (const e of [-2.1, 2.1])
          teeth.push({
            p: V((k * (w0 + 3.6)) / 6, 12.5, e)
              .applyAxisAngle(V(0, 1, 0), P.h[best])
              .add(V(P.x[best], P.y[best], P.z[best])),
            q: yaw(P.h[best]),
          });
    }
    inst(box(0.9, 1.1, 0.8), new THREE.MeshStandardMaterial({ color: '#94846c', roughness: 0.95 }), teeth, 26);
    // часовникови кули и камбанарии над покривите
    const tower = merge([
        [box(5, 20, 5), '#b7a488', [0, 9, 0]],
        [box(5.7, 0.6, 5.7), '#8d7a60', [0, 13.5, 0]],
        [box(5.7, 0.6, 5.7), '#8d7a60', [0, 19.2, 0]],
        [new THREE.ConeGeometry(4.3, 5, 4).rotateY(Math.PI / 4), '#8a3d26', [0, 22, 0]],
        [cyl(0.05, 0.08, 2.4, 5), '#e0b04a', [0, 25.4, 0]],
      ]),
      dial = new THREE.MeshBasicMaterial({ color: C('#ffe6b0').multiplyScalar(1.5) }),
      tf = apart();
    spot(6, wl + 14, wl + 26, (x, y, z, n, i) => (tf(x, z, 130) ? { i, x, y, z } : null)).forEach(t => {
      const o = put(tower, solid, t.x, t.y - 1, t.z, P.h[t.i]);
      for (let k = 0; k < 4; k++) {
        const d = new THREE.Mesh(new THREE.CircleGeometry(1.55, 20), dial);
        d.position.set(Math.sin((k * Math.PI) / 2) * 2.55, 16.4, Math.cos((k * Math.PI) / 2) * 2.55);
        d.rotation.y = (k * Math.PI) / 2;
        o.add(d);
      }
    });
    // къщи по хълмовете отзад
    const small = (c, r) =>
        merge([
          [box(8, 6, 7), c, [0, 2.4, 0]],
          [new THREE.CylinderGeometry(0.1, 6.2, 2.8, 4, 1).rotateY(Math.PI / 4), r, [0, 6.8, 0]],
        ]),
      win = [];
    ['#cdb894', '#b9785a', '#d8c9a8'].forEach((c, k) => {
      inst(
        small(c, '#8a3d26'),
        solid,
        spot(80 * q, 34, 170, (x, y, z, n, i) => {
          const a = Math.atan2(P.x[n.i] - x, P.z[n.i] - z) + (R() - 0.5) * 0.4;
          for (const e of [-2.2, 0.2, 2.4])
            if (R() < 0.55)
              win.push({
                i,
                p: V(x + Math.sin(a) * 3.56 + Math.cos(a) * e, y + 2.9 + (R() < 0.4 ? 1.4 : 0), z + Math.cos(a) * 3.56 - Math.sin(a) * e),
                q: yaw(a),
                c: C(warm[k]).multiplyScalar(1.7),
              });
          return { i, p: V(x, y, z), q: yaw(a) };
        }),
        60,
      );
    });
    inst(
      box(0.9, 1.2, 0.08),
      new THREE.MeshBasicMaterial({ color: '#ffffff' }),
      win.sort((a, b) => a.i - b.i),
      120,
    );
    trees('poplar', 130, 30, 150, '#33452b', 1.9);
    trees('leaf', 160, 32, 160, '#3a4a2a', 1.4);
  }

  // --- Каньонът: отвесни скали на пластове и три тунела през тях
  if (id === 'kanyona') {
    const m = rockMat(S.nTex),
      RW = [-1.6, 2.2, 5.4, 9, 13.5, 19, 25, 31],
      RO = [0, 0.2, 1.3, 1.5, 3.4, 3.8, 6.6, 7.2],
      gap = i => 1 + 9 * (1 - ss(50, 110, fromLine(i))); // край старта каньонът се отваря за публиката
    for (const sd of [-1, 1])
      for (let c = 0; c < N; c += 48) {
        const p = [],
          ix = [],
          e = Math.min(N, c + 48),
          w = RW.length + 1;
        for (let i = c; i <= e; i++) {
          const j = i % N,
            tall = 0.62 + 0.75 * nz(P.x[j] + sd * 60, P.z[j], 0.006);
          for (let r = 0; r < w; r++) {
            const k = Math.min(r, RW.length - 1),
              y = RW[k] * (k > 1 ? tall : 1),
              n = nz(P.x[j] + sd * 31 + k * 13, P.z[j] + y * 3, 0.031, 1) + 0.6 * nz(P.x[j] - k * 9, P.z[j] + sd * 17, 0.11, 2),
              lat = gap(j) + RO[k] + n * (k < 2 ? 0.9 : 2.6) + (r === w - 1 ? 14 : 0), // отгоре е платото
              v = S.at(j, sd * (wl + lat), 0);
            p.push(v.x, P.y[j] + y, v.z);
            if (i < e && r < w - 1) {
              const o = (i - c) * w + r;
              ix.push(o, o + 1, o + w, o + 1, o + w + 1, o + w);
            }
          }
        }
        mesh(p, null, ix, m);
      }
    // тунелите: на места, където завоят е по-плавен
    const inside = rockMat(S.nTex, 0.42),
      A = 12,
      hw = wl + 0.75,
      prof = k => {
        const a = Math.PI * (1 - k / A);
        return [Math.cos(a) * hw, 2.7 + Math.sin(a) * 5];
      },
      lampAt = [],
      holes = [];
    for (const [f, len] of [
      [0.2, 22],
      [0.5, 30],
      [0.79, 18],
    ]) {
      let best = 0,
        bk = 9;
      for (let i = Math.round((f - 0.06) * N); i < (f + 0.06) * N; i++) {
        let k = 0;
        for (let j = 0; j < len; j += 2) k = Math.max(k, Math.abs(P.k[i + j]));
        if (k < bk && fromLine(i) > 130 && fromLine(i + len) > 130) [bk, best] = [k, i];
      }
      const a = best,
        b = best + len,
        line = j =>
          [[-hw, -1.7], ...Array.from({ length: A + 1 }, (_, k) => prof(k)), [hw, -1.7]].map(([x, y]) => {
            const v = S.at(j, x, 0);
            return v.setY(P.y[j] + y);
          }),
        shell = (j, z) =>
          Array.from({ length: A + 3 }, (_, k) => {
            const an = Math.PI * (1 - clamp(k - 1, 0, A) / A),
              n = nz(P.x[j] + k * 23, P.z[j] + k * 11, 0.05, 1),
              v = S.at(j, Math.cos(an) * (hw + 11 + n * 5), 0);
            v.y = P.y[j] + (k === 0 || k === A + 2 ? -1.7 : 3 + Math.sin(an) * (19 + n * 12));
            v.x += Math.sin(P.h[j]) * z * (n - 0.4) * 7;
            v.z += Math.cos(P.h[j]) * z * (n - 0.4) * 7;
            return v;
          });
      const tube = (rows, mat) => {
        const p = [],
          ix = [],
          w = rows[0].length;
        rows.forEach((r, i) =>
          r.forEach((v, k) => {
            p.push(v.x, v.y, v.z);
            if (i < rows.length - 1 && k < w - 1) {
              const o = i * w + k;
              ix.push(o, o + 1, o + w, o + 1, o + w + 1, o + w);
            }
          }),
        );
        mesh(p, null, ix, mat);
      };
      const J = Array.from({ length: len + 1 }, (_, k) => a + k);
      tube(J.map(line), inside);
      tube(
        J.map((j, k) => shell(j, k === 0 ? -1 : k === len ? 1 : 0)),
        m,
      );
      for (const [j, z] of [
        [a, -1],
        [b, 1],
      ]) {
        const A0 = line(j),
          B0 = shell(j, z),
          mid = A0.map((v, k) => {
            const o = v.clone().lerp(B0[k], 0.4);
            const n = nz(o.x + k * 7, o.z, 0.09, 2) * 1.6 * z;
            o.x += Math.sin(P.h[j]) * n;
            o.z += Math.cos(P.h[j]) * n;
            return o;
          });
        tube([A0, mid, B0], m); // скалата около входа
      }
      for (let j = a + 1; j < b; j += 2)
        for (const sd of [-1, 1]) {
          const v = S.at(j, sd * (hw - 0.22), 0);
          v.y = P.y[j] + 3.1;
          lampAt.push({ p: v, q: yaw(P.h[j]) });
        }
      holes.push([a, b]);
    }
    inst(box(0.16, 0.22, 1.5), new THREE.MeshBasicMaterial({ color: C('#ffc27a').multiplyScalar(2.4) }), lampAt, 30);
    // в тунела светлината отвън намалява
    const cam = { position: { x: 0, z: 0 } },
      k0 = key.intensity,
      e0 = scene.environmentIntensity;
    let dark = 0;
    S.follow.push(cam);
    S.tick.push(() => {
      let to = 0;
      for (const [a, b] of holes) for (let j = a + 1; j < b; j += 2) if (Math.hypot(P.x[j] - cam.position.x, P.z[j] - cam.position.z) < 8) to = 1;
      dark += (to - dark) * 0.12;
      key.intensity = k0 * (1 - 0.78 * dark);
      scene.environmentIntensity = e0 * (1 - 0.5 * dark);
    });
    rocks(420, wl + 2.4, wl + 8, '#b4623c', 0.8);
    trees('leaf', 200, 26, 120, '#7c7a3a', 0.9);
  }
}
