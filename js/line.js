// Най-бързата линия: откъде да минеш, за да е завоят най-широк, и къде трябва да спираш
import * as THREE from 'three';
import { STEP } from './track.js';
import { BRAKE, LAT, clamp } from './race.js';

// Отместването от средата във всяка точка от пътя. Търси пътя с най-малко завиване в границите на асфалта: първо едро, после все по-ситно
export function bestLine(P, h) {
  const n = P.closed ? P.n - 1 : P.n,
    lim = h - 1.7,
    at = i => (P.closed ? ((i % n) + n) % n : clamp(i, 0, n - 1)),
    nx = i => Math.cos(P.h[i]),
    nz = i => -Math.sin(P.h[i]);
  let L = new Float64Array(n);
  for (const s of [12, 6, 3, 2, 1]) {
    const X = i => P.x[i] + nx(i) * L[i],
      Z = i => P.z[i] + nz(i) * L[i],
      pts = [];
    for (let i = 0; i < n; i += s) if (!P.closed || i + s / 2 < n) pts.push(i);
    const m = pts.length,
      q = j => pts[P.closed ? ((j % m) + m) % m : clamp(j, 0, m - 1)];
    for (let r = 0; r < (s > 2 ? 260 : 120); r++)
      for (let j = 0; j < m; j++) {
        const i = pts[j],
          a = q(j - 1),
          b = q(j + 1),
          c = q(j - 2),
          d = q(j + 2);
        const x = (4 * (X(a) + X(b)) - X(c) - X(d)) / 6,
          z = (4 * (Z(a) + Z(b)) - Z(c) - Z(d)) / 6;
        L[i] = clamp((x - P.x[i]) * nx(i) + (z - P.z[i]) * nz(i), -lim, lim);
      }
    if (s > 1) {
      // между намерените точки отместването върви плавно
      const M = new Float64Array(n);
      for (let j = 0; j < (P.closed ? m : m - 1); j++) {
        const a = pts[j],
          b = q(j + 1),
          w = (b - a + n) % n || 1,
          p0 = L[q(j - 1)],
          p1 = L[a],
          p2 = L[b],
          p3 = L[q(j + 2)];
        for (let k = 0; k < w; k++) {
          const t = k / w;
          M[at(a + k)] = clamp(p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0))), -lim, lim);
        }
      }
      if (!P.closed) for (let i = pts[m - 1]; i < n; i++) M[i] = L[pts[m - 1]];
      L = M;
    }
  }
  return L;
}

// С каква скорост може да се мине през всяка точка, ако след нея се спира навреме за следващия завой; mu: сцеплението на колата, stop: спирачките ѝ
export function lineSpeed(P, L, mu, stop) {
  const n = L.length,
    at = i => (P.closed ? ((i % n) + n) % n : clamp(i, 0, n - 1)),
    X = i => P.x[i] + Math.cos(P.h[i]) * L[i],
    Z = i => P.z[i] - Math.sin(P.h[i]) * L[i],
    K = new Float64Array(n),
    V = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = at(i - 2),
      b = at(i + 2),
      ax = X(i) - X(a),
      az = Z(i) - Z(a),
      bx = X(b) - X(i),
      bz = Z(b) - Z(i),
      la = Math.hypot(ax, az),
      lb = Math.hypot(bx, bz);
    K[i] = la > 0.1 && lb > 0.1 ? Math.abs(Math.asin(clamp((ax * bz - az * bx) / (la * lb), -1, 1))) / ((la + lb) / 2) : 0;
  }
  for (let i = 0; i < n; i++) V[i] = Math.min(140, Math.sqrt((mu * LAT * 0.93) / Math.max(1e-4, (K[at(i - 1)] + 2 * K[i] + K[at(i + 1)]) / 4)));
  const b = 2 * mu * BRAKE * stop * 0.8 * STEP;
  for (let r = 0; r < (P.closed ? 2 : 1); r++)
    for (let i = n - 1; i >= 0; i--) {
      const j = at(i + 1);
      V[i] = Math.min(V[i], Math.sqrt(V[j] * V[j] + b));
    }
  return V;
}

// Лентата върху асфалта. Вижда се само пред колата: зелена е за газ, жълта за внимание, червена за спирачка според това колко бързо караш
export class Line {
  constructor(S, me) {
    const P = S.P,
      L = bestLine(P, S.h),
      V = lineSpeed(P, L, me.mu(), me.stop),
      n = L.length,
      N = P.closed ? n + 1 : n,
      W = 0.7;
    const pos = new Float32Array(N * 6),
      s = new Float32Array(N * 2),
      v = new Float32Array(N * 2),
      e = new Float32Array(N * 2),
      ix = [];
    for (let i = 0; i < N; i++) {
      const j = i % n,
        bank = S.bank(j);
      for (const k of [0, 1]) {
        const l = L[j] + (k ? W : -W),
          o = i * 6 + k * 3;
        pos[o] = P.x[j] + Math.cos(P.h[j]) * l;
        pos[o + 1] = P.y[j] - bank * l + 0.075;
        pos[o + 2] = P.z[j] - Math.sin(P.h[j]) * l;
        s[i * 2 + k] = i * STEP;
        v[i * 2 + k] = V[j];
        e[i * 2 + k] = k ? 1 : -1;
      }
      if (i) {
        const a = i * 2 - 2;
        ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('s', new THREE.BufferAttribute(s, 1));
    g.setAttribute('v', new THREE.BufferAttribute(v, 1));
    g.setAttribute('e', new THREE.BufferAttribute(e, 1));
    g.setIndex(ix);
    this.L = L;
    this.V = V;
    this.len = P.closed ? P.len : 0;
    this.U = { me: { value: 0 }, sp: { value: 0 }, len: { value: this.len } };
    const m = new THREE.ShaderMaterial({
      uniforms: { ...this.U, near: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -8,
      vertexShader:
        'attribute float s, v, e; varying float vs, vv, ve; void main() { vs = s; vv = v; ve = e; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      // пунктир от стрелки по посоката на движение
      fragmentShader: `uniform float me, sp, len, near; varying float vs, vv, ve;
        void main() {
          float d = vs - me; if (len > 0.) d = mod(d + len * .5, len) - len * .5;
          float a = smoothstep(2., 7., d) * (1. - smoothstep(110., 190., d)), q = fract((vs - abs(ve) * 1.5) / 5.), over = (sp - vv) / max(vv, 6.);
          a *= smoothstep(.0, .06, q) * (1. - smoothstep(.62, .68, q)) * (1. - smoothstep(.86, 1., abs(ve)));
          if (near > .5) a *= .8 * (1. - smoothstep(near * .75, near * 1.25, d));
          if (a < .01) discard;
          vec3 go = vec3(.16, .80, .34), mind = vec3(1., .72, .10), stop = vec3(1., .16, .10);
          gl_FragColor = vec4(over < .02 ? mix(go, mind, smoothstep(-.10, .02, over)) : mix(mind, stop, smoothstep(.02, .10, over)), a * .92);
        }`,
    });
    // същата лента, но само там, където я закрива колата: иначе на права не се вижда точно преди спирачката
    const u = m.clone();
    u.uniforms = { ...this.U, near: { value: S.cfg.id === 'karierata' ? 28 : 60 } }; // в „Кариерата“ стените са близо, там прозира само до самата кола
    u.depthFunc = THREE.GreaterDepth;
    this.mesh = new THREE.Group();
    for (const q of [m, u]) {
      const o = new THREE.Mesh(g, q);
      o.frustumCulled = false;
      o.renderOrder = 3;
      this.mesh.add(o);
    }
    S.scene.add(this.mesh);
  }
  step(m, view) {
    // view: отвътре и от капака колата не я закрива
    this.mesh.visible = !m.done && !this.off;
    this.mesh.children[1].visible = view < 2;
    this.U.me.value = m.s;
    this.U.sp.value = Math.max(0, m.sp);
  }
  dispose() {
    this.mesh.removeFromParent();
    for (const o of this.mesh.children) {
      o.geometry.dispose();
      o.material.dispose();
    }
  }
}
