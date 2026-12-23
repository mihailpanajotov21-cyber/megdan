// „Между колите“: чуждите коли по магистралата, разминавания на косъм и удари
import * as THREE from 'three';
import { STEP } from './track.js';
import { clamp } from './race.js';
import { merge } from './dress.js';

const MAX = 44,
  AHEAD = 430,
  BEHIND = 46;
const LANES = [6, 2, -2, -6]; // отляво надясно, м от средата
const SPEED = [35, 31, 27, 23]; // обичайна скорост на лентата, м/с
const HEAR = 150; // докъде се чува клаксонът, м
const WAY = 3.1; // по-близо от това встрани кола ти е на пътя, м

// Пресечена пирамида с правоъгълна основа: купе с наклонени стъкла
function frustum(w0, l0, w1, l1, h, dz = 0) {
  const b = [
      [-w0, 0, -l0],
      [w0, 0, -l0],
      [w0, 0, l0],
      [-w0, 0, l0],
    ].map(v => [v[0] / 2, 0, v[2] / 2]),
    t = [
      [-w1, h, -l1],
      [w1, h, -l1],
      [w1, h, l1],
      [-w1, h, l1],
    ].map(v => [v[0] / 2, h, v[2] / 2 + dz]);
  const p = [],
    q = (a, c, d, e) => p.push(...a, ...c, ...d, ...a, ...d, ...e);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    q(b[i], t[i], t[j], b[j]);
  }
  q(t[0], t[3], t[2], t[1]);
  q(b[0], b[1], b[2], b[3]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const wheels = (tr, z, r) =>
  z.flatMap(a => [-1, 1].map(s => [new THREE.CylinderGeometry(r, r, 0.24, 12).rotateZ(Math.PI / 2), '#0d0d0f', [s * tr, r, a]]));
const G = '#11161d',
  W = '#ffffff',
  K = '#1a1b1f';

// Пет вида обикновени коли; бялото взима цвета на колата
const TYPES = [
  {
    n: 'hatch',
    L: 3.9,
    w: 1.72,
    p: 0.3,
    parts: [
      [frustum(1.72, 3.8, 1.66, 3.7, 0.5), W, [0, 0.34, 0]],
      [frustum(1.6, 2.5, 1.22, 1.55, 0.55, -0.14), G, [0, 0.84, -0.32]],
      [box(1.24, 0.05, 1.55), W, [0, 1.41, -0.46]],
      [box(1.74, 0.2, 0.12), K, [0, 0.46, -1.9]],
      [box(0.5, 0.12, 0.04), '#dfe2e6', [0, 0.62, -1.93]],
      ...wheels(0.78, [1.2, -1.2], 0.31),
    ],
  },
  {
    n: 'sedan',
    L: 4.6,
    w: 1.8,
    p: 0.28,
    parts: [
      [frustum(1.8, 4.5, 1.72, 4.4, 0.5), W, [0, 0.36, 0]],
      [frustum(1.66, 2.6, 1.24, 1.35, 0.52, -0.05), G, [0, 0.86, -0.12]],
      [box(1.26, 0.05, 1.36), W, [0, 1.4, -0.17]],
      [box(1.8, 0.2, 0.12), K, [0, 0.46, -2.26]],
      [box(0.5, 0.12, 0.04), '#dfe2e6', [0, 0.66, -2.28]],
      ...wheels(0.82, [1.42, -1.38], 0.33),
    ],
  },
  {
    n: 'van',
    L: 5.4,
    w: 1.96,
    p: 0.16,
    parts: [
      [frustum(1.96, 5.2, 1.9, 5.0, 1.0), W, [0, 0.42, 0]],
      [frustum(1.9, 4.5, 1.7, 3.9, 0.86, -0.2), W, [0, 1.42, -0.2]],
      [frustum(1.8, 0.9, 1.62, 0.35, 0.72, -0.3), G, [0, 1.44, 1.98]],
      [box(1.5, 0.56, 0.05), G, [0, 1.8, -2.36]],
      [box(1.98, 0.24, 0.12), K, [0, 0.52, -2.62]],
      [box(0.5, 0.12, 0.04), '#dfe2e6', [0, 0.86, -2.62]],
      ...wheels(0.88, [1.65, -1.65], 0.35),
    ],
  },
  {
    n: 'truck',
    L: 9.4,
    w: 2.4,
    p: 0.15,
    parts: [
      [box(2.36, 1.9, 2.0), W, [0, 1.75, 3.5]],
      [box(2.1, 0.72, 0.06), G, [0, 2.15, 4.52]],
      [box(2.4, 2.7, 6.6), '#e9e6df', [0, 2.35, -1.3]],
      [box(2.42, 0.3, 6.62), W, [0, 1.35, -1.3]],
      [box(2.2, 0.4, 9.0), K, [0, 0.82, -0.1]],
      [box(0.06, 2.5, 0.05), '#9b978f', [0, 2.35, -4.62]],
      [box(2.4, 0.22, 0.1), K, [0, 0.62, -4.62]],
      ...wheels(1.05, [3.3, -2.6, -3.7], 0.5),
    ],
  },
  {
    n: 'bus',
    L: 11.0,
    w: 2.46,
    p: 0.11,
    parts: [
      [box(2.46, 1.15, 10.8), W, [0, 1.05, 0]],
      [box(2.4, 0.95, 10.6), G, [0, 2.08, 0]],
      [box(2.44, 0.36, 10.7), W, [0, 2.72, 0]],
      [box(0.9, 0.9, 0.06), W, [0.72, 2.1, -5.33]],
      [box(2.48, 0.22, 0.1), K, [0, 0.52, -5.42]],
      [box(0.5, 0.12, 0.04), '#dfe2e6', [0, 0.85, -5.43]],
      ...wheels(1.08, [3.6, -3.3], 0.48),
    ],
  },
];
const LIGHT = {
  hatch: [0.66, 0.74, 1.91, 1.88],
  sedan: [0.7, 0.74, 2.26, 2.24],
  van: [0.8, 1.0, 2.63, 2.6],
  truck: [1.0, 0.8, 4.66, 4.52],
  bus: [1.02, 0.95, 5.45, 5.42],
};
const COLORS = ['#c8ccd0', '#8d9299', '#2c2f36', '#e8e6e1', '#7d1f22', '#234b7a', '#3b5a46', '#a98d62', '#5b6672', '#b5542c', '#1d2027', '#cfd3d6'];

// Срещу залеза задниците им са в сянка, затова малко светят сами
const paintMat = () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.15 });
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.13;',
    );
  };
  return m;
};

export class Traffic {
  constructor(S) {
    this.S = S;
    this.list = [];
    this.mesh = TYPES.map(t => {
      const m = new THREE.InstancedMesh(merge(t.parts), paintMat(), MAX);
      const [x, y, zb, zf] = LIGHT[t.n],
        quad = (px, py, z, w, h, c) => [box(w, h, 0.05), c, [px, py, z]];
      const l = new THREE.InstancedMesh(
        merge([
          quad(-x, y, -zb, 0.34, 0.17, '#ff2010'),
          quad(x, y, -zb, 0.34, 0.17, '#ff2010'),
          quad(-x, y - 0.02, zf, 0.34, 0.15, '#fff4dc'),
          quad(x, y - 0.02, zf, 0.34, 0.15, '#fff4dc'),
        ]),
        new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true }),
        MAX,
      );
      for (const q of [m, l]) {
        q.count = 0;
        q.frustumCulled = false;
        S.scene.add(q);
      }
      return { m, l };
    });
    // жълти мигачи и сянка отдолу
    this.blink = new THREE.InstancedMesh(
      box(0.18, 0.18, 0.07),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff9a1c').multiplyScalar(2.4) }),
      MAX,
    );
    this.shadow = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: '#000',
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      }),
      MAX,
    );
    for (const q of [this.blink, this.shadow]) {
      q.count = 0;
      q.frustumCulled = false;
      S.scene.add(q);
    }
    this.combo = 0;
    this.comboT = 0;
    this.next = LANES.map((_, i) => 95 + i * 37);
    this.dist = 0;
    this.score = 0;
    this.near = 0;
    this.best = 0;
    this.time = 0;
    LANES.forEach((_, i) => {
      while (this.next[i] < AHEAD) {
        if (this.list.filter(c => Math.abs(c.d - this.next[i]) < 26).length < 3) this.spawn(null, i, this.next[i]);
        this.next[i] += 62 + Math.random() * 80;
      }
    });
  }

  spawn(me, lane, ds) {
    let r = Math.random(),
      t = 0;
    while (t < TYPES.length - 1 && (r -= TYPES[t].p) > 0) t++;
    if (lane === 0 && t > 2) t = 1; // камионите не карат най-вляво
    this.list.push({
      d: ds,
      lane,
      l: LANES[lane] + (Math.random() - 0.5) * 0.5,
      v: SPEED[lane] + (Math.random() - 0.5) * 5,
      v0: SPEED[lane] + (Math.random() - 0.5) * 5,
      t,
      c: new THREE.Color(COLORS[Math.floor(Math.random() * COLORS.length)]),
      to: lane,
      lv: 0,
      wait: 3 + Math.random() * 14,
      sig: 0,
      brake: 0,
      hit: 0,
      flee: 0,
      react: 0,
      quick: false,
      off: 0,
    });
  }

  // Клаксон: колите на пътя ти търсят къде да се дръпнат, а съседните не влизат отпред
  honk(me) {
    const far = Math.max(HEAR, (me.sp - 25) * 2.3); // над 340 км/ч се чува по-отдалече, за да стигне времето
    for (const c of this.list) {
      if (c.d < 0 || c.d > far) continue;
      c.wait = Math.max(c.wait, 2.5);
      if (Math.min(Math.abs(LANES[c.lane] - me.l), Math.abs(LANES[c.to] - me.l), Math.abs(c.l - me.l)) > WAY) continue;
      if (c.flee <= 0) c.react = 0.08 + Math.random() * 0.22; // докато шофьорът реагира
      c.flee = 2.4;
    }
  }

  // Кои коли пречат на c да мине в лента to
  blockers(c, to) {
    return this.list.filter(
      o =>
        o !== c &&
        (o.lane === to || o.to === to || Math.abs(o.l - LANES[to]) < 2.6) &&
        Math.abs(o.d - c.d) < (TYPES[o.t].L + TYPES[c.t].L) / 2 + 2.5 + Math.abs(o.v - c.v) * 0.5,
    );
  }

  // Дръпва се от пътя: сменя лентата с мигач. Ако няма място, ускорява, а съседните отварят дупка.
  yield(c, me) {
    const gap = q => Math.abs(LANES[q] - me.l);
    if (c.lane !== c.to) {
      if (gap(c.to) < gap(c.lane) && !this.blockers(c, c.lane).length) c.to = c.lane; // тъкмо влизаше пред теб: връща се
      c.sig = Math.min(c.sig, 0.05);
      c.quick = true;
      return;
    }
    if (gap(c.lane) > WAY) return;
    const side = [c.lane - 1, c.lane + 1]
      .filter(q => q >= 0 && q < 4 && gap(q) > gap(c.lane) + 1.5)
      .map(q => ({ q, b: this.blockers(c, q) }))
      .sort((a, b) => a.b.length - b.b.length || gap(b.q) - gap(a.q))[0];
    if (!side) {
      c.push = 14;
      c.off = Math.sign(LANES[c.lane]) * 1.5;
      c.quick = true;
      return;
    } // крайна лента: качва се на банкета
    if (side.b.length) {
      c.push = 14;
      for (const o of side.b) o.push = o.d > c.d ? 16 : -12;
      return;
    }
    c.to = side.q;
    c.off = 0;
    c.sig = 0.1;
    c.quick = true;
    c.wait = 6 + Math.random() * 10;
  }

  // d: разстояние от играча по пътя. Връща какво се е случило: { near, hit, crash }
  step(dt, me) {
    const v = me.vf * Math.cos(me.vd - me.rh),
      ev = [];
    this.time += dt;
    this.dist += Math.max(0, v) * dt;
    this.score += Math.max(0, v) * dt * (v > 28 ? v / 42 : 0.3);
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0;

    // нови коли: с пътя стават по-гъсти
    const gapK = clamp(1 - this.dist / 9000, 0, 1);
    for (let i = 0; i < 4; i++) {
      this.next[i] -= (v - SPEED[i]) * dt;
      if (this.next[i] < AHEAD && this.list.length < MAX) {
        const d = Math.max(this.next[i], AHEAD - 30),
          row = this.list.filter(c => Math.abs(c.d - d) < 26).length;
        if (row < 3 && this.list.every(c => c.lane !== i || Math.abs(c.d - d) > 20)) this.spawn(me, i, d);
        this.next[i] = d + 32 + 30 * gapK + Math.random() * (55 + 65 * gapK);
      }
    }

    for (const c of this.list) {
      // следва колата отпред
      let front = 1e9,
        fv = 0;
      for (const o of this.list)
        if (o !== c && (o.lane === c.lane || o.to === c.lane || o.lane === c.to)) {
          const g = o.d - c.d - (TYPES[o.t].L + TYPES[c.t].L) / 2;
          if (g > -2 && g < front) {
            front = g;
            fv = o.v;
          }
        }
      const v0 = c.v0 + (c.push || 0),
        want = front < 14 + c.v * 0.5 ? Math.min(v0, fv + (front - 9) * 0.4) : v0,
        was = c.v;
      c.v += clamp(want - c.v, -8 * dt, (c.push > 0 ? 8 : 2.5) * dt);
      c.push = 0;
      c.brake += ((c.v < was - 0.01 && want < c.v - 0.5 ? 1 : 0) - c.brake) * Math.min(1, dt * 8);
      // смяна на лента, винаги с мигач
      c.wait -= dt;
      if (c.lane === c.to && c.wait < 0) {
        c.wait = 6 + Math.random() * 16;
        const to = c.lane + (Math.random() < 0.5 ? 1 : -1);
        if (
          to >= 0 &&
          to < 4 &&
          !(to === 0 && c.t > 2) &&
          c.d > 60 &&
          this.list.every(o => o === c || (o.lane !== to && o.to !== to) || Math.abs(o.d - c.d) > 24)
        ) {
          c.to = to;
          c.sig = 1.3;
        }
      }
      if (c.flee > 0) {
        c.flee -= dt;
        if (c.react > 0) c.react -= dt;
        else this.yield(c, me);
      } else c.off = 0;
      if (c.lane !== c.to && c.sig > 0) c.sig -= dt;
      else if (c.lane !== c.to || c.lv || c.off || Math.abs(c.l - LANES[c.lane]) > 0.5) {
        // плавно встрани, а при клаксон рязко
        const q = LANES[c.to] + c.off - c.l,
          m = c.quick ? 6.8 : 1.8,
          a = (c.quick ? 20 : 2.6) * dt;
        c.lv += clamp(clamp(q * (c.quick ? 3.4 : 1.1), -m, m) - c.lv, -a, a);
        c.l += c.lv * dt;
        if (Math.abs(q) < 0.12 && Math.abs(c.lv) < 0.5) {
          c.lane = c.to;
          c.lv = 0;
          c.quick = false;
        }
      }
      const old = c.d;
      c.d += (c.v - v) * dt;

      // удар или разминаване
      const T = TYPES[c.t],
        dl = me.l - c.l,
        lim = (T.L + me.dim.L) / 2 - 0.15,
        side = (T.w + 1.9) / 2;
      if (Math.abs(c.d) < lim && Math.abs(dl) < side) {
        const close = v - c.v,
          dp = side - Math.abs(dl),
          back = lim - Math.abs(c.d),
          sg = Math.sign(dl) || 1;
        if (dp < 0.55 && dp < back) {
          // леко остъргване отстрани
          me.x += Math.cos(me.rh) * sg * dp;
          me.z -= Math.sin(me.rh) * sg * dp;
          const vl = me.vx * Math.cos(me.rh) - me.vz * Math.sin(me.rh);
          if (vl * sg < 0) {
            const k = -vl * 1.35;
            me.setV(me.vx + Math.cos(me.rh) * k, me.vz - Math.sin(me.rh) * k);
          }
          if (!c.hit) {
            me.sp *= 0.95;
            me.vel();
            ev.push({ k: 'hit', p: 0.35, sg: -sg });
          }
          c.hit = 0.5;
        } else if (Math.abs(close) > 12) {
          ev.push({ k: 'crash', p: 1, c });
          c.v = close > 0 ? c.v + close * 0.35 : c.v;
          c.hit = 9;
        } else {
          // лек удар отзад или отпред
          if (c.d > 0) {
            me.sp = Math.max(0, c.v - 1.5);
            c.v += 2;
          } else {
            me.sp += 2;
            c.v = Math.max(0, v - 2);
          }
          me.vel();
          c.d += Math.sign(c.d || 1) * back;
          if (!c.hit) ev.push({ k: 'hit', p: 0.5, sg: 0 });
          c.hit = 0.6;
        }
        this.combo = 0;
      } else if (old > 0 && c.d <= 0 && !c.hit) {
        const gap = Math.abs(dl) - side,
          close = v - c.v;
        if (gap < 1.05 && close > 7) {
          this.combo = Math.min(9, this.combo + 1);
          this.comboT = 4;
          this.near++;
          this.best = Math.max(this.best, this.combo);
          const pts = Math.round((60 + 90 * clamp(1 - gap, 0, 1)) / 10) * 10 * this.combo;
          this.score += pts;
          me.boost = Math.min(1, me.boost + 0.13);
          ev.push({ k: 'near', pts, combo: this.combo, sg: -Math.sign(dl) });
          if (gap < 0.35 && Math.random() < 0.5) ev.push({ k: 'horn' });
        }
      }
      if (c.hit) c.hit = Math.max(0, c.hit - dt);
    }
    this.list = this.list.filter(c => c.d > -BEHIND && c.d < AHEAD + 60);
    return ev;
  }

  draw(me, now) {
    const S = this.S,
      P = S.P,
      M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      E = new THREE.Euler(0, 0, 0, 'YXZ'),
      one = new THREE.Vector3(1, 1, 1),
      n = TYPES.map(() => 0),
      lc = new THREE.Color(),
      sz = new THREE.Vector3(),
      bp = new THREE.Vector3();
    let b = 0,
      sh = 0;
    for (const c of this.list) {
      const s = me.s + c.d,
        f = s / STEP,
        i0 = Math.floor(f),
        i = P.at(i0),
        j = P.at(i0 + 1),
        t = f - i0,
        a = S.at(i, c.l, 0.03),
        p = a.lerp(S.at(j, c.l, 0.03), t),
        T = TYPES[c.t],
        k = n[c.t]++;
      E.set(-Math.atan((P.y[j] - P.y[i]) / STEP), P.h[i] + clamp(c.lv * 0.034, -0.17, 0.17), -Math.atan(S.bank(i)) + c.lv * 0.011);
      M.compose(p, Q.setFromEuler(E), one);
      const m = this.mesh[c.t];
      m.m.setMatrixAt(k, M);
      m.m.setColorAt(k, c.c);
      m.l.setMatrixAt(k, M);
      m.l.setColorAt(k, lc.setScalar(1 + c.brake * 2.2));
      this.shadow.setMatrixAt(
        sh++,
        M.clone()
          .scale(sz.set(T.w + 0.5, 1, T.L + 0.5))
          .setPosition(p.x, p.y + 0.005, p.z),
      );
      if (c.lane !== c.to && (now * 2.2) % 1 < 0.55) {
        const [x, y, zb] = LIGHT[T.n],
          sd = LANES[c.to] > c.l ? 1 : -1;
        bp.set(sd * (x + 0.12), y, -zb - 0.02).applyMatrix4(M);
        this.blink.setMatrixAt(b++, M.clone().setPosition(bp));
      }
    }
    this.mesh.forEach((m, i) => {
      for (const q of [m.m, m.l]) {
        q.count = n[i];
        q.instanceMatrix.needsUpdate = true;
        if (q.instanceColor) q.instanceColor.needsUpdate = true;
      }
    });
    this.blink.count = b;
    this.blink.instanceMatrix.needsUpdate = true;
    this.shadow.count = sh;
    this.shadow.instanceMatrix.needsUpdate = true;
  }
}
