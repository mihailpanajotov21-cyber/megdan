// „Между колите“: чуждите коли по магистралата, разминавания на косъм, удари и присветване с фаровете
import * as THREE from 'three';
import { STEP } from './track.js';
import { clamp } from './race.js';
import { AUTOS as TYPES, makeAutos } from './autos.js';

const MAX = 96,
  AHEAD = 800,
  BEHIND = 46,
  NEAR = 85; // NEAR: дотук колите са подробни, м
const LANES = [6, 2, -2, -6]; // отляво надясно, м от средата
const SPEED = [35, 31, 27, 23]; // обичайна скорост на лентата, м/с
const WAY = 3.1; // по-близо от това встрани кола ти е на пътя, м
const REACH = [40, 90, 1.15]; // присветването се вижда най-малко от 40 и най-много от 90 м, иначе от 1,15 сек път

export class Traffic {
  constructor(S, seen = true) {
    // seen: false само за проверките без картина
    this.S = S;
    this.list = [];
    if (seen) this.look();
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

  // Мрежите: по една подробна и една за далеч на вид, рисуват се наведнъж
  look() {
    const S = this.S;
    const A = (this.autos = makeAutos());
    this.mesh = TYPES.map(t =>
      A.geo[t.n].map((g, far) => {
        const n = far ? MAX : 26,
          m = new THREE.InstancedMesh(g, A.mat, n);
        m.max = n;
        m.sg = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); // стоп, мигач, надпис, изминат път
        m.sg.setUsage(THREE.DynamicDrawUsage);
        m.geometry.setAttribute('sg', m.sg);
        m.setColorAt(0, new THREE.Color());
        m.count = 0;
        m.frustumCulled = false;
        S.scene.add(m);
        return m;
      }),
    );
    // мека сянка отдолу
    const c = document.createElement('canvas'),
      x = c.getContext('2d');
    c.width = 128;
    c.height = 256;
    x.fillStyle = '#000';
    x.fillRect(0, 0, 128, 256);
    x.filter = 'blur(11px)';
    x.fillStyle = '#fff';
    x.fillRect(24, 26, 80, 204);
    x.filter = 'none';
    this.shadow = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: '#000',
        alphaMap: new THREE.CanvasTexture(c),
        transparent: true,
        opacity: 0.74,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      }),
      MAX,
    );
    this.shadow.count = 0;
    this.shadow.frustumCulled = false;
    S.scene.add(this.shadow);
  }

  spawn(me, lane, ds) {
    let r = Math.random(),
      t = 0;
    while (t < TYPES.length - 1 && (r -= TYPES[t].p) > 0) t++;
    if (lane === 0 && TYPES[t].slow) t = 1; // камионите не карат най-вляво
    const col = TYPES[t].col;
    this.list.push({
      d: ds,
      lane,
      l: LANES[lane] + (Math.random() - 0.5) * 0.5,
      v: SPEED[lane] + (Math.random() - 0.5) * 5,
      v0: SPEED[lane] + (Math.random() - 0.5) * 5,
      t,
      c: new THREE.Color(col[Math.floor(Math.random() * col.length)]),
      vr: Math.floor(Math.random() * 12),
      roll: Math.random() * 9,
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

  // Колата, която ще види присветването: най-близката на пътя ти, ако вече си достатъчно зад нея
  aim(me) {
    let best = null;
    for (const c of this.list) {
      const gap = c.d - TYPES[c.t].L / 2 - me.dim.L / 2;
      if (gap < 0 || (best && c.d > best.d) || Math.min(Math.abs(c.l - me.l), Math.abs(LANES[c.to] - me.l)) > WAY) continue;
      if (gap < clamp((me.sp - c.v) * REACH[2], REACH[0], REACH[1])) best = c;
    }
    return best;
  }

  // Присветване: само тя търси къде да се дръпне, а съседните не влизат отпред. Връща дали има кой да го види.
  flash(me) {
    const c = this.aim(me);
    if (!c) return false;
    for (const o of this.list) if (Math.abs(o.d - c.d) < 60) o.wait = Math.max(o.wait, 2.5);
    if (c.flee <= 0) c.react = 0.08 + Math.random() * 0.2; // докато шофьорът погледне в огледалото
    c.flee = 2.4;
    return true;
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
          !(to === 0 && TYPES[c.t].slow) &&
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
        // плавно встрани, а при присветване рязко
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
      c.roll = (c.roll + c.v * dt) % 400;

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
          if (gap < 0.35 && Math.random() < 0.5) ev.push({ k: 'horn' }); // подплашеният свири
        }
      }
      if (c.hit) c.hit = Math.max(0, c.hit - dt);
    }
    this.list = this.list.filter(c => c.d > -BEHIND && c.d < AHEAD + 60);
    return ev;
  }

  // beam: колко силно светят фаровете на играча
  draw(me, now, beam = 1) {
    const S = this.S,
      P = S.P,
      M =
        this.M ||
        (this.M = {
          m: new THREE.Matrix4(),
          s: new THREE.Matrix4(),
          q: new THREE.Quaternion(),
          e: new THREE.Euler(0, 0, 0, 'YXZ'),
          one: new THREE.Vector3(1, 1, 1),
          z: new THREE.Vector3(),
        }),
      n = TYPES.map(() => [0, 0]);
    let sh = 0;
    for (const c of this.list) {
      const s = me.s + c.d,
        f = s / STEP,
        i0 = Math.floor(f),
        i = P.at(i0),
        j = P.at(i0 + 1),
        t = f - i0,
        p = S.at(i, c.l, 0.03).lerp(S.at(j, c.l, 0.03), t),
        T = TYPES[c.t],
        w = Math.abs(c.d) < NEAR && n[c.t][0] < 26 ? 0 : 1,
        m = this.mesh[c.t][w],
        k = n[c.t][w]++;
      M.e.set(-Math.atan((P.y[j] - P.y[i]) / STEP) + c.brake * 0.01, P.h[i] + clamp(c.lv * 0.034, -0.17, 0.17), -Math.atan(S.bank(i)) + c.lv * 0.011);
      M.m.compose(p, M.q.setFromEuler(M.e), M.one);
      m.setMatrixAt(k, M.m);
      m.setColorAt(k, c.c);
      m.sg.setXYZW(k, c.brake, c.lane !== c.to && (now * 2.2) % 1 < 0.55 ? (LANES[c.to] > c.l ? 1 : -1) : 0, c.vr, c.roll);
      this.shadow.setMatrixAt(
        sh++,
        M.s
          .copy(M.m)
          .scale(M.z.set((T.w + 0.1) / 0.625, 1, (T.L + 0.15) / 0.797))
          .setPosition(p.x, p.y + 0.005, p.z),
      );
    }
    this.mesh.forEach((q, i) =>
      q.forEach((m, w) => {
        m.count = n[i][w];
        m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.sg.needsUpdate = true;
      }),
    );
    this.shadow.count = sh;
    this.shadow.instanceMatrix.needsUpdate = true;
    const U = this.autos.U,
      h = me.h;
    U.hl.value.set(me.x + Math.sin(h) * 1.9, me.y + 0.62, me.z + Math.cos(h) * 1.9, beam * 1.5);
    U.hd.value.set(Math.sin(h), -0.012, Math.cos(h)).normalize();
  }

  dispose() {
    this.autos.dispose();
    for (const q of this.mesh) for (const m of q) m.dispose();
  }
}
