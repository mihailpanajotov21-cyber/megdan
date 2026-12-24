// Призракът: прозрачна кола, която повтаря най-доброто ти каране на трасето
import * as THREE from 'three';
import { STEP } from './track.js';
import { Racer, clamp, wrapA } from './race.js';
import { makeCar, carOf } from './cars.js';

const KEY = 'megdan2.ghost.',
  HZ = 10; // толкова пъти в секунда се записва къде е колата

// Запис на сегашното каране: място, посока и изминато. t0 и s0: откога и откъде започва (за една обиколка)
export class Tape {
  constructor(t0 = 0, s0 = 0) {
    this.d = [];
    this.t0 = t0;
    this.s0 = s0;
  }
  add(m) {
    if (this.d.length < 24000 && (m.t - this.t0) * HZ >= this.d.length / 4) this.d.push(m.x, m.z, m.h, m.S - this.s0);
  }
}
export function pack64(d) {
  const b = new Uint8Array(new Float32Array(d).buffer);
  let s = '';
  for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.subarray(i, i + 4096));
  return btoa(s);
}
export function open64(s) {
  try {
    const d = new Float32Array(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
    return d.length >= 40 && d.length % 4 === 0 && d.every(Number.isFinite) ? d : null;
  } catch {
    return null;
  }
}

// road: колко точки има трасето. Ако някой ден то се смени, старият призрак не важи
export function keepGhost(id, road, time, car, tune, tape) {
  try {
    localStorage.setItem(KEY + id, JSON.stringify({ road, time, car, tune, d: pack64(tape.d) }));
  } catch {
    /* браузърът не дава място: остава предишният */
  }
}
export function readGhost(id, road) {
  try {
    const q = JSON.parse(localStorage.getItem(KEY + id) || 'null');
    if (!q || q.road !== road || !(q.time > 0) || !carOf(q.car)) return null;
    const d = open64(q.d);
    return d ? { ...q, d } : null;
  } catch {
    return null;
  }
}

const look = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthFunc: THREE.LessEqualDepth,
    uniforms: { a: { value: 0 }, c: { value: new THREE.Color('#ffe2a6') } },
    vertexShader:
      'varying float r; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); r = 1. - abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float a; uniform vec3 c; varying float r; void main() { gl_FragColor = vec4(c, a * (.34 + .66 * r * r)); }',
  });

export class Spirit {
  // mine: колата на играча, ако тази на призрака още не е свалена; base: откъде по пътя започва записът, ако е на една обиколка
  constructor(fleet, S, g, mine, base = 0) {
    this.base = base;
    const id = fleet.by[g.car] ? g.car : mine;
    this.load(g.d, g.time);
    this.off = false; // спрян по време на пауза
    this.c = makeCar(fleet, id, { tune: g.car === id ? g.tune : {}, driver: false, lod: true });
    this.m = look();
    this.z = new THREE.MeshBasicMaterial({ colorWrite: false }); // първо само дълбочината, за да не прозира колата през самата себе си
    const all = [];
    this.c.root.traverse(o => {
      if (o.isMesh) all.push(o);
    });
    for (const o of all) {
      o.material = this.m;
      o.renderOrder = 7;
      const u = new THREE.Mesh(o.geometry, this.z);
      u.userData.keep = true;
      u.renderOrder = 6;
      o.add(u);
    }
    this.r = new Racer(carOf(id), fleet.by[id].dim, S, 0);
    this.S = S;
    S.scene.add(this.c.root);
  }
  // Нов запис за същата кола
  load(d, time) {
    this.d = d;
    this.n = d.length / 4;
    this.time = time;
    this.last = Math.min(time, (this.n - 1) / HZ); // много дългото каране е записано само до 10 минути
    this.j = 0;
  }
  // Къде е призракът в момента t; me: моята кола, до нея той избледнява
  step(t, me) {
    const q = clamp(t * HZ, 0, this.n - 1.001),
      i = Math.floor(q),
      f = q - i,
      d = this.d,
      a = i * 4,
      b = a + 4,
      r = this.r,
      o = this.c.root,
      mix = k => d[a + k] + (d[b + k] - d[a + k]) * f;
    r.x = mix(0);
    r.z = mix(1);
    r.h = d[a + 2] + wrapA(d[b + 2] - d[a + 2]) * f;
    const P = r.st.P,
      s = mix(3) + this.base;
    r.i = P.closed ? clamp(Math.floor((((s % P.len) + P.len) % P.len) / STEP), 0, P.n - 2) : clamp(Math.floor(s / STEP), 0, P.n - 2);
    r.locate();
    const e = wrapA(r.h - r.rh),
      sf = r.grade * Math.cos(e) - r.bank * Math.sin(e),
      sl = -r.grade * Math.sin(e) - r.bank * Math.cos(e);
    o.position.set(r.x, r.y, r.z);
    o.rotation.set(-Math.atan(sf), r.h, Math.atan(sl));
    this.c.spin((d[b + 3] - d[a + 3]) * HZ * (this.t === undefined ? 0 : clamp(t - this.t, 0, 0.1)));
    this.t = t;
    const near = Math.hypot(r.x - me.x, r.z - me.z),
      end = clamp((this.last + 0.6 - t) / 0.6, 0, 1);
    this.m.uniforms.a.value = clamp((near - 1.5) / 7, 0.1, 1) * end;
    o.visible = !this.off && t > -4 && end > 0;
  }
  // С колко секунди съм след него (минус: преди него) на това място от пътя
  gap(t, S) {
    const d = this.d;
    while (this.j < this.n - 2 && d[this.j * 4 + 7] < S) this.j++;
    const a = d[this.j * 4 + 3],
      b = d[this.j * 4 + 7];
    return S < d[3] || S > d[(this.n - 1) * 4 + 3] ? null : t - (this.j + (b > a ? clamp((S - a) / (b - a), 0, 1) : 0)) / HZ;
  }
  dispose() {
    this.c.root.removeFromParent();
    this.c.dispose();
    this.m.dispose();
    this.z.dispose();
  }
}
