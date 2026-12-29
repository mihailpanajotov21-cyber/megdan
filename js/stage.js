// Строи сцената на едно трасе: небе, терен, път, мантинели, знаци, старт
import * as THREE from 'three';
import { t as tr } from './lang.js';
import { noiseTex, makeTerrain, bakeRing } from './world.js';
import { makePath, rng, STEP, STAGES } from './track.js';
import { LOOK, RELIEF } from './looks.js';
import { skirt } from './race.js';
import { skyUniforms, skyMat, terrainMat, roadMat, seaMat, paintRing } from './mats.js';
import { addThings } from './props.js';
import { dress } from './dress.js';
import { viewOf } from './views.js';

const V = (...a) => new THREE.Vector3(...a),
  C = h => new THREE.Color(h);
const ss = (a, b, x) => {
  x = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const mix = (a, b, t) => a + (b - a) * t;
const breathe = () => new Promise(r => setTimeout(r));
const FONT = 'SofiaX,"Arial Narrow",sans-serif';

export const canvasTex = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

// q: колко гъсти са дърветата и теренът; onStep(0..1) за лентата на зареждане; look: изгледът на магистралата (js/views.js)
export async function buildStage(renderer, id, q = 1, onStep = () => {}, look) {
  const cfg = STAGES.find(s => s.id === id),
    view = cfg.loop ? viewOf(look) : null,
    land = view && view !== 'zalez' ? view : cfg.look || id, // чии небе, светлина и терен
    L = LOOK[land],
    P = makePath(cfg),
    R = rng(cfg.seed + 5),
    h = P.w / 2;
  const wl = h + (cfg.sh ?? 4.4),
    e0 = wl + 1.6,
    scene = new THREE.Scene(),
    nTex = noiseTex(256, 7),
    sun = V(...L.sun).normalize();
  const S = { id, look: view, cfg, P, scene, L, h, wall: wl, tick: [], follow: [], eyes: [], nTex }; // eyes: викат се с камерата на всеки кадър
  const U = skyUniforms(L, sun, nTex);

  // --- небе и светлина
  const dome = new THREE.Mesh(new THREE.SphereGeometry(9000, 32, 20), skyMat(U));
  dome.frustumCulled = false;
  dome.renderOrder = 10; // последно: смята се само където няма нищо друго отпред
  scene.add(dome);
  scene.fog = new THREE.FogExp2(L.fog, L.fd);
  const key = new THREE.DirectionalLight(L.key, L.ki);
  key.position.copy(L.kd ? V(...L.kd).normalize() : sun);
  scene.add(key);
  if (L.night > 0.01) scene.add(new THREE.HemisphereLight('#ffb877', '#20150c', 0.55 * L.night + (L.night < 1 ? 0.25 : 0)));
  S.bake = () => {
    if (S.ring) bakeRing(renderer, S.ring);
    // отраженията в боята; наново, ако телефонът изгуби картината
    const pm = new THREE.PMREMGenerator(renderer),
      es = new THREE.Scene(),
      n = L.night || 0;
    const g = new THREE.Mesh(
      new THREE.CircleGeometry(4000, 32),
      new THREE.MeshBasicMaterial({ color: C(L.g1).multiplyScalar(n > 0.5 ? 0.25 : 0.55), toneMapped: false }),
    );
    g.rotation.x = -Math.PI / 2;
    g.position.y = -1.5;
    es.add(dome.clone(), g);
    if (n > 0.01)
      for (let i = 0; i < 8; i++) {
        // лампите се отразяват в боята
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(1.4, 0.5),
          new THREE.MeshBasicMaterial({ color: C('#ffb060').multiplyScalar(16 * Math.max(n, 0.5)), side: 2, toneMapped: false }),
        );
        m.position.set(i % 2 ? 5 : -5, 7, (i - 3.5) * 9);
        m.rotation.x = Math.PI / 2;
        es.add(m);
      }
    const v = U.disc.value;
    U.disc.value = 0;
    S.env?.dispose();
    S.env = pm.fromScene(es, 0, 0.1, 12000, { size: 256 });
    U.disc.value = v;
    scene.environment = S.env.texture;
    scene.environmentIntensity = 1 + n * 0.5;
    pm.dispose();
    for (const o of es.children)
      if (o.geometry !== dome.geometry) {
        o.geometry.dispose();
        o.material.dispose();
      }
  };
  S.bake();
  onStep(0.1);
  await breathe();

  // --- решетка с точките на пътя: бързо намира най-близкото
  const FAR = cfg.far || 236,
    B = 40;
  let x0 = 1e9,
    x1 = -1e9,
    z0 = 1e9,
    z1 = -1e9,
    ymin = 1e9;
  for (let i = 0; i < P.n; i++) {
    x0 = Math.min(x0, P.x[i]);
    x1 = Math.max(x1, P.x[i]);
    z0 = Math.min(z0, P.z[i]);
    z1 = Math.max(z1, P.z[i]);
    ymin = Math.min(ymin, P.y[i]);
  }
  x0 -= FAR + 60;
  z0 -= FAR + 60;
  x1 += FAR + 60;
  z1 += FAR + 60;
  const bw = Math.ceil((x1 - x0) / B) + 1,
    bh = Math.ceil((z1 - z0) / B) + 1,
    cnt = new Int32Array(bw * bh + 1),
    bk = new Int32Array(P.n),
    items = new Int32Array(P.n);
  for (let i = 0; i < P.n; i++) {
    bk[i] = Math.floor((P.z[i] - z0) / B) * bw + Math.floor((P.x[i] - x0) / B);
    cnt[bk[i] + 1]++;
  }
  for (let i = 0; i < bw * bh; i++) cnt[i + 1] += cnt[i];
  {
    const at = cnt.slice();
    for (let i = 0; i < P.n; i++) items[at[bk[i]]++] = i;
  }
  const mask = new Uint8Array(bw * bh),
    mr = Math.ceil(FAR / B) + 1;
  for (let i = 0; i < P.n; i += 4) {
    const cx = bk[i] % bw,
      cz = Math.floor(bk[i] / bw);
    for (let b = Math.max(0, cz - mr); b <= Math.min(bh - 1, cz + mr); b++)
      mask.fill(1, b * bw + Math.max(0, cx - mr), b * bw + Math.min(bw - 1, cx + mr) + 1);
  }
  const near = (x, zz, rad) => {
    const r = Math.ceil(rad / B),
      cx = Math.floor((x - x0) / B),
      cz = Math.floor((zz - z0) / B);
    let bd = 1e9,
      bi = -1,
      sw = 0,
      sy = 0,
      sl = 0;
    for (let b = Math.max(0, cz - r); b <= Math.min(bh - 1, cz + r); b++)
      for (let a = Math.max(0, cx - r); a <= Math.min(bw - 1, cx + r); a++) {
        const k = b * bw + a;
        for (let j = cnt[k]; j < cnt[k + 1]; j++) {
          const i = items[j],
            dx = x - P.x[i],
            dz = zz - P.z[i],
            d2 = dx * dx + dz * dz;
          if (d2 < bd) {
            bd = d2;
            bi = i;
          }
          const w = 1 / (d2 * d2 + 4),
            sd = dx * Math.cos(P.h[i]) - dz * Math.sin(P.h[i]);
          sw += w;
          sy += w * P.y[i];
          sl += w * Math.max(-1, Math.min(1, sd / (L.snow ? Math.max(14, Math.sqrt(d2) * 0.8) : 14))); // по снега склонът зад старта и финала преминава плавно от едната страна в другата
        }
      }
    return bi < 0 ? null : { d: Math.sqrt(bd), i: bi, y: sy / sw, l: sl / sw };
  };

  const nd = nTex.image.data;
  const nz = (x, zz, f, ch = 0) => {
    const X = ((((x * f) % 1) + 1) % 1) * 256,
      Z = ((((zz * f) % 1) + 1) % 1) * 256,
      i = X | 0,
      j = Z | 0,
      a = X - i,
      b = Z - j;
    const g = (p, r) => nd[((r & 255) * 256 + (p & 255)) * 4 + ch] / 255;
    return mix(mix(g(i, j), g(i + 1, j), a), mix(g(i, j + 1), g(i + 1, j + 1), a), b);
  };
  S.nz = nz;
  const relief = RELIEF[land]({ e0, nz, ss, mix, h }),
    floorY = (S.floorY = L.sea ? ymin + L.floor : null);
  const crowdAt = cfg.mode === 'traffic' ? [] : P.closed ? [P.line + 3, P.line + 3 + P.n - 1] : [P.line, P.end];
  const flat = i => {
    let f = 0;
    for (const c of crowdAt) f = Math.max(f, 1 - ss(16, 30, Math.abs(i - c)));
    return f;
  };
  const height = (n, x, zz) => {
    if (!n) return floorY ?? ymin + L.floor;
    let y = n.y + relief(n.d, n.l, x, zz);
    const inWater = (L.sea === 'lake' || L.shore) && n.l < 0;
    const edge = L.rim === 'up' && !inWater ? n.y + L.rimY : L.rim === 'deep' || inWater ? Math.min(y, floorY - 4) : (floorY ?? n.y + L.floor);
    y = mix(y, edge, ss(FAR * 0.64, FAR, n.d));
    const f = Math.max(flat(n.i), id === 'karierata' ? 0.75 : 0); // край старта и финала е равно, там стои публиката; в кариерата склонът почва зад стените
    const sd = (x - P.x[n.i]) * Math.cos(P.h[n.i]) - (zz - P.z[n.i]) * Math.sin(P.h[n.i]); // под пътя земята е наклонена като него
    return mix(n.y - S.bank(n.i) * Math.max(-wl - 6, Math.min(wl + 6, sd)) - 0.8, y, ss(e0 - 1.5 + f * 4, e0 + 9 + f * 7, n.d));
  };
  S.bank = i => Math.max(-0.065, Math.min(0.065, P.k[i] * 5));
  let ground = () => null; // височината на готовия терен, за да не висят и да не потъват дърветата
  S.heightAt = (x, zz) => {
    const n = near(x, zz, 200);
    return { y: ground(x, zz) ?? height(n, x, zz), n };
  };

  // --- терен на парчета
  {
    const cell = cfg.cell || 8 / Math.sqrt(q),
      G = 14,
      tm = terrainMat(nTex, L, id);
    const nx = Math.ceil((x1 - x0) / cell / G) * G,
      nzz = Math.ceil((z1 - z0) / cell / G) * G,
      W = nx + 1;
    const H = new Float32Array(W * (nzz + 1)),
      D = new Float32Array(W * (nzz + 1)).fill(1e3);
    for (let j = 0; j <= nzz; j++) {
      for (let i = 0; i <= nx; i++) {
        const x = x0 + i * cell,
          zz = z0 + j * cell,
          bx = Math.floor((x - x0) / B),
          bz = Math.floor((zz - z0) / B);
        if (bx >= bw || bz >= bh || !mask[bz * bw + bx]) continue;
        const n = near(x, zz, FAR);
        if (n && n.d < FAR + 14) {
          H[j * W + i] = height(n, x, zz);
          D[j * W + i] = n.d;
        }
      }
      if (j % 40 === 0) {
        onStep(0.1 + (0.4 * j) / nzz);
        await breathe();
      }
    }
    // триъгълникът под дадена точка: трите му върха и колко тежи всеки
    const tri = (x, zz) => {
      const u = (x - x0) / cell,
        v = (zz - z0) / cell,
        a = Math.floor(u),
        b = Math.floor(v),
        f = u - a,
        g = v - b,
        o = b * W + a;
      if (a < 0 || b < 0 || a >= nx || b >= nzz) return null;
      return f + g <= 1 ? [o, o + 1, o + W, 1 - f - g, f, g] : [o + W + 1, o + W, o + 1, f + g - 1, 1 - f, 1 - g];
    };
    // клетките са едри и склонът може да легне върху банкета: там земята се сваля, докато се скрие под пътя
    for (let k = 0, bad = 1; bad && k < 12; k++) {
      bad = 0;
      for (let i = 0; i < P.n; i++)
        for (let j = -8; j <= 8; j++) {
          const l = (j / 8) * (wl + 0.4),
            t = tri(P.x[i] + Math.cos(P.h[i]) * l, P.z[i] - Math.sin(P.h[i]) * l);
          if (!t) continue;
          const [a, b, c, p, q2, r2] = t,
            over = H[a] * p + H[b] * q2 + H[c] * r2 - (P.y[i] - S.bank(i) * l - skirt(Math.abs(l) - h, wl - h) - 0.13);
          if (over < 0.005) continue;
          const m = over / (p * p + q2 * q2 + r2 * r2);
          H[a] -= m * p;
          H[b] -= m * q2;
          H[c] -= m * r2;
          bad++;
        }
    }
    ground = (x, zz) => {
      const t = tri(x, zz);
      return !t || D[t[0]] > 990 || D[t[1]] > 990 || D[t[2]] > 990 ? null : H[t[0]] * t[3] + H[t[1]] * t[4] + H[t[2]] * t[5];
    };
    const n = G + 1;
    for (let cj = 0; cj < nzz; cj += G)
      for (let ci = 0; ci < nx; ci += G) {
        let any = false;
        for (let j = cj; j <= cj + G && !any; j++)
          for (let i = ci; i <= ci + G; i++)
            if (D[j * W + i] < FAR) {
              any = true;
              break;
            }
        if (!any) continue;
        const p = new Float32Array(n * n * 3),
          no = new Float32Array(n * n * 3),
          dd = new Float32Array(n * n),
          ix = [];
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++) {
            const k = (cj + j) * W + ci + i,
              o = j * n + i;
            const gy = (a, b) => {
              const kk = Math.max(0, Math.min(nzz, b)) * W + Math.max(0, Math.min(nx, a));
              return D[kk] < 999 ? H[kk] : H[k];
            };
            p[o * 3] = x0 + (ci + i) * cell;
            p[o * 3 + 1] = D[k] < 999 ? H[k] : 0;
            p[o * 3 + 2] = z0 + (cj + j) * cell;
            const ax = gy(ci + i - 1, cj + j) - gy(ci + i + 1, cj + j),
              az = gy(ci + i, cj + j - 1) - gy(ci + i, cj + j + 1),
              ln = Math.hypot(ax, 2 * cell, az);
            no[o * 3] = ax / ln;
            no[o * 3 + 1] = (2 * cell) / ln;
            no[o * 3 + 2] = az / ln;
            dd[o] = D[k];
          }
        for (let j = 0; j < G; j++)
          for (let i = 0; i < G; i++) {
            const a = j * n + i,
              b = a + 1,
              c = a + n,
              d = c + 1;
            if (dd[a] > 990 || dd[b] > 990 || dd[c] > 990 || dd[d] > 990) continue;
            ix.push(a, c, b, b, c, d);
          }
        if (!ix.length) continue;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(p, 3));
        g.setAttribute('normal', new THREE.BufferAttribute(no, 3));
        g.setAttribute('rd', new THREE.BufferAttribute(dd, 1));
        g.setIndex(ix);
        scene.add(new THREE.Mesh(g, tm));
      }
  }
  onStep(0.55);
  await breathe();

  // --- път
  S.at = (i, l, up = 0) => {
    const a = Math.cos(P.h[i]),
      b = -Math.sin(P.h[i]);
    return V(P.x[i] + a * l, P.y[i] - S.bank(i) * l + up, P.z[i] + b * l);
  };
  const strip = (lat, up, mat, CH, extra) => {
    // лента по пътя: lat отмествания, up височини
    const m = lat.length;
    for (let c = 0; c < P.n - 1; c += CH) {
      const e = Math.min(P.n - 1, c + CH),
        p = [],
        uv = [],
        kk = [],
        ix = [];
      for (let i = c; i <= e; i++)
        for (let j = 0; j < m; j++) {
          const v = S.at(i, lat[j], up[j]);
          p.push(v.x, v.y, v.z);
          if (extra) {
            uv.push(lat[j], i * STEP);
            kk.push(P.k[i]);
          }
          if (i < e && j < m - 1) {
            const a = (i - c) * m + j;
            ix.push(a, a + m, a + 1, a + 1, a + m, a + m + 1);
          }
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      if (extra) {
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.setAttribute('kv', new THREE.Float32BufferAttribute(kk, 1));
      }
      g.setIndex(ix);
      g.computeVertexNormals();
      scene.add(new THREE.Mesh(g, mat));
    }
  };
  strip(
    [-wl - 2.6, -h - 1.2, -h, -h * 0.5, 0, h * 0.5, h, h + 1.2, wl + 2.6],
    [-1, -0.05, 0, 0.035, 0.05, 0.035, 0, -0.05, -1],
    roadMat(nTex, L, S),
    60,
    true,
  );

  // --- мантинели
  const yaw = a => new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a);
  const inst = (g, m, list, chunk = 70) => {
    // много еднакви неща на групи, за да се крият извън кадър
    const M = new THREE.Matrix4(),
      one = V(1, 1, 1);
    for (let c = 0; c < list.length; c += chunk) {
      const part = list.slice(c, c + chunk),
        k = new THREE.InstancedMesh(g, m, part.length);
      part.forEach((t, i) => {
        M.compose(t.p, t.q, t.s || one);
        k.setMatrixAt(i, M);
        if (t.c) k.setColorAt(i, t.c);
      });
      k.computeBoundingSphere();
      scene.add(k);
    }
  };
  const gy = -0.72 * Math.min(1, (wl - h) / 4.4 + 0.2);
  {
    const steel = new THREE.MeshStandardMaterial({ color: '#b9bfc4', roughness: 0.42, metalness: 0.75, side: THREE.DoubleSide });
    const conc = new THREE.MeshStandardMaterial({ color: cfg.barC || '#8f8c86', roughness: 0.9, side: THREE.DoubleSide });
    for (const sd of [-1, 1]) {
      const bar =
        cfg.bar ||
        { okolovrastno: 'conc', karierata: 'conc', letishte: 'conc', koncheto: 'rope' }[cfg.look || id] ||
        (cfg.mode === 'traffic' && sd > 0 ? 'conc' : 'steel');
      if (bar === 'rope') {
        for (const y of [0.55, 0.95])
          for (let c = 0; c < P.n - 1; c += 90) {
            const e = Math.min(P.n - 1, c + 90),
              p = [],
              ix = [],
              no = [];
            for (let i = c; i <= e; i++)
              for (let k = 0; k < 4; k++) {
                const a = (k * Math.PI) / 2,
                  v = S.at(i, sd * wl + Math.cos(a) * 0.025, gy + y + Math.sin(a) * 0.025);
                p.push(v.x, v.y, v.z);
                no.push(Math.cos(P.h[i]) * Math.cos(a), Math.sin(a), -Math.sin(P.h[i]) * Math.cos(a));
                if (i < e) {
                  const o = (i - c) * 4,
                    b = o + k,
                    d = o + ((k + 1) % 4);
                  ix.push(b, d, b + 4, d, d + 4, b + 4);
                }
              }
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
            g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3));
            g.setIndex(ix);
            scene.add(new THREE.Mesh(g, steel));
          }
      } else {
        const prof =
          bar === 'conc'
            ? [
                [-0.05, 0.3],
                [0.34, 0.16],
                [0.92, 0.1],
                [0.92, -0.1],
                [-0.05, -0.2],
              ]
            : [
                [0.42, 0.02],
                [0.49, 0.09],
                [0.57, 0.02],
                [0.65, 0.09],
                [0.74, 0.02],
              ];
        strip(
          prof.map(a => sd * (wl - a[1])),
          prof.map(a => gy + a[0]),
          bar === 'conc' ? conc : steel,
          90,
        );
      }
      if (bar !== 'conc') {
        const l = [],
          rope = bar === 'rope';
        for (let i = 0; i < P.n - 1; i += rope ? 2 : 1) l.push({ p: S.at(i, sd * (wl + 0.06), gy + (rope ? 0.42 : 0.3)), q: yaw(P.h[i]) });
        inst(new THREE.BoxGeometry(0.09, rope ? 1.2 : 1.0, 0.12), steel, l, 160);
      }
    }
  }

  // --- шеврони по острите завои
  if (cfg.mode !== 'traffic') {
    const mk = d =>
      canvasTex(256, 128, (x, w, hh) => {
        x.fillStyle = '#c21f1a';
        x.fillRect(0, 0, w, hh);
        x.fillStyle = '#fff';
        const f = v => (d > 0 ? v : w - v);
        for (let i = -1; i < 4; i++) {
          const X = i * 86 + 20;
          x.beginPath();
          [
            [X, 0],
            [X + 40, 0],
            [X + 84, hh / 2],
            [X + 40, hh],
            [X, hh],
            [X + 44, hh / 2],
          ].forEach((p, j) => x[j ? 'lineTo' : 'moveTo'](f(p[0]), p[1]));
          x.fill();
        }
      });
    const A = [[], []],
      posts = [];
    let last = -9;
    for (let i = P.closed ? 4 : 30; i < P.n - 10; i++)
      if (Math.abs(P.k[i]) > 0.0105 && i - last >= 3) {
        last = i;
        const sg = Math.sign(P.k[i]);
        A[sg > 0 ? 0 : 1].push({ p: S.at(i, -sg * (wl + 0.5), 0.62), q: yaw(P.h[i] + Math.PI + sg * 0.25) });
        posts.push({ p: S.at(i, -sg * (wl + 0.55), -0.1), q: yaw(P.h[i]) });
      }
    A.forEach((l, k) => {
      if (l.length)
        inst(
          new THREE.PlaneGeometry(1.9, 0.95),
          new THREE.MeshStandardMaterial({
            map: mk(k ? 1 : -1),
            roughness: 0.5,
            side: THREE.DoubleSide,
            emissive: '#ffffff',
            emissiveIntensity: L.night ? 0.12 : 0,
          }),
          l,
          60,
        );
    });
    if (posts.length) inst(new THREE.BoxGeometry(0.07, 1.2, 0.07), new THREE.MeshStandardMaterial({ color: '#8b8f93', roughness: 0.6 }), posts, 120);
  }

  // --- старт, финал, места на решетката
  const gate = (i, t, col) => {
    const g = new THREE.Group(),
      w = wl * 2 - 0.6;
    const tx = canvasTex(1024, 112, (x, W, H) => {
      x.fillStyle = col;
      x.fillRect(0, 0, W, H);
      for (let a = 0; a < 6; a++)
        for (let b = 0; b < 4; b++) {
          x.fillStyle = (a + b) % 2 ? '#fff' : '#15171d';
          x.fillRect(a * 28, b * 28, 28, 28);
          x.fillRect(W - 28 - a * 28, b * 28, 28, 28);
        }
      x.fillStyle = '#fff';
      x.textAlign = 'center';
      let fs = 104;
      do x.font = `italic 900 ${fs}px ${FONT}`;
      while (x.measureText(t).width > W - 370 && (fs -= 3) > 40);
      x.fillText(t, W / 2, 56 + fs * 0.34);
    });
    const m = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.7, emissive: '#fff', emissiveMap: tx, emissiveIntensity: L.night ? 0.5 : 0.06 }),
      st = new THREE.MeshStandardMaterial({ color: '#2a2d35', roughness: 0.5, metalness: 0.5 });
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.4, 0.45), st);
      p.position.set((s * w) / 2, 2.9, 0);
      g.add(p);
    }
    const bn = new THREE.Mesh(new THREE.BoxGeometry(w, 1.5, 0.3), [st, st, st, st, m, m]);
    bn.position.y = 6.1;
    g.add(bn);
    g.position.copy(S.at(i, 0));
    g.rotation.y = P.h[i];
    scene.add(g);
  };
  if (cfg.mode === 'laps') gate(P.line, tr('СТАРТ И ФИНАЛ'), '#3d0c1b');
  if (cfg.mode === 'drift') gate(P.line, tr('ЛУНАПАРК'), '#6a2a8c');
  if (cfg.mode === 'race') {
    gate(P.line, tr('СТАРТ'), '#b3261e');
    gate(P.end, tr('ФИНАЛ'), '#15171d');
  }
  if (cfg.mode !== 'traffic') {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      m = new THREE.MeshStandardMaterial({ color: '#c9c8c4', roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
      l = [];
    for (let k = 0; k < 8; k++) {
      const s = P.line * STEP - 5 - Math.floor(k / 2) * 9 - (k % 2) * 4.5 + 2.5,
        i = Math.floor(s / STEP),
        c = k % 2 ? -2.7 : 2.7,
        f = s / STEP - i;
      const pt = (dl, ds) => S.at(i, c + dl, 0.055).lerp(S.at(i + 1, c + dl, 0.055), f + ds / STEP);
      l.push({ p: pt(0, 0), q: yaw(P.h[i]), s: V(2.5, 1, 0.13) });
      for (const e of [-1, 1]) l.push({ p: pt(e * 1.19, -0.6), q: yaw(P.h[i]), s: V(0.12, 1, 1.2) });
    }
    inst(g, m, l, 30);
  }
  onStep(0.7);
  await breathe();

  // --- дървета, сгради, вода, хора
  const spot = (n, dmin, dmax, f, side = 0) => {
    // случайни места край пътя, на разстояние dmin..dmax
    const l = [];
    for (let k = 0, t = 0; k < n && t < n * 5; t++) {
      const i = Math.floor(R() * (P.n - 1)),
        sd = side || (R() < 0.5 ? -1 : 1),
        d = dmin + (dmax - dmin) * Math.pow(R(), 1.9);
      const x = P.x[i] + Math.cos(P.h[i]) * d * sd,
        zz = P.z[i] - Math.sin(P.h[i]) * d * sd,
        H = S.heightAt(x, zz);
      if (!H.n || H.n.d < dmin - 0.5) continue;
      const o = f(x, H.y, zz, H.n, i);
      if (o) {
        l.push(o);
        k++;
      }
    }
    return l.sort((p, r) => p.i - r.i);
  };
  dress({ S, U, scene, key, inst, spot, yaw, R, q, wl, h, L, P, id: cfg.look || id, cfg, floorY, near });
  onStep(0.9);
  await breathe();

  // --- далечен хоризонт: върви с камерата
  if (L.ring) {
    const t = makeTerrain(U, { ...L.ring, r0: 1700 });
    if (L.tint) paintRing(t.children[0].material, L.tint);
    t.position.y = ymin + (L.ringY ?? (L.rim === 'up' ? 0 : L.floor));
    for (const c of t.children) c.renderOrder = 8; // далечното е след близкото, за да не се рисува под него
    scene.add(t);
    S.follow.push(t);
    bakeRing(renderer, t);
    S.ring = t;
  }
  if (L.sea) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(7800, 64), seaMat(U, L));
    m.renderOrder = 9;
    m.rotation.x = -Math.PI / 2;
    m.position.y = floorY;
    m.frustumCulled = false;
    scene.add(m);
    S.follow.push(m);
    S.tick.push(t => {
      m.material.uniforms.tm.value = t;
    });
  }
  if (L.rain) {
    const n = 1100,
      p = new Float32Array(n * 6),
      e = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const a = [R(), R(), R()];
      p.set([...a, ...a], i * 6);
      e[i * 2 + 1] = 1;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('e', new THREE.BufferAttribute(e, 1));
    const u = { tm: { value: 0 }, vl: { value: V(0, 0, 0) } };
    const m = new THREE.LineSegments(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: u,
        vertexShader:
          'attribute float e; uniform float tm; uniform vec3 vl; varying float a; void main(){ vec3 b=vec3(26.0,15.0,26.0); vec3 w=position*b+vec3(1.5,-22.0,.8)*tm; vec3 c=cameraPosition; w=c+mod(w-c,b)-b*.5; vec3 d=vec3(1.5,-22.0,.8)-vl; w-=normalize(d)*e*(.28+length(d)*.011); a=.34*(1.0-e*.7); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0);}',
        fragmentShader: 'varying float a; void main(){ gl_FragColor=vec4(vec3(.80,.86,.93),a); }',
      }),
    );
    m.frustumCulled = false;
    scene.add(m);
    S.tick.push(t => {
      u.tm.value = t;
    });
    S.rain = u;
  }
  addThings(S, cfg, L);

  S.update = t => {
    for (const f of S.tick) f(t);
  };
  S.view = cam => {
    for (const f of S.eyes) f(cam);
    for (const f of S.follow) {
      f.position.x = cam.position.x;
      f.position.z = cam.position.z;
    }
  };
  S.dispose = () => {
    scene.traverse(o => {
      if (o.userData.keep) return;
      o.geometry?.dispose?.();
      if (o.material)
        for (const m of [].concat(o.material)) {
          m.map?.dispose?.();
          m.alphaMap?.dispose?.();
          m.dispose?.();
        }
      if (o.isInstancedMesh) o.dispose();
    });
    S.env.dispose();
    S.ring?.userData.rt.dispose();
    S.ring?.userData.mat.dispose();
    nTex.dispose();
  };
  onStep(1);
  return S;
}
