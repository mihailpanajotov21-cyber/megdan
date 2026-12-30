// „Между колите“: чуждите коли по магистралата, разминавания на косъм, удари и присветване с фаровете
import * as THREE from 'three';
import { STEP, LANES } from './track.js';
import { clamp, wrapA, LEAST } from './race.js';
import { AUTOS as TYPES, makeAutos } from './autos.js';
import { beam, twin } from './fx.js';

const MAX = 96,
  AHEAD = 800,
  BEHIND = 46,
  NEAR = 85; // NEAR: дотук колите са подробни, м
const SPEED = [35, 31, 27, 23]; // обичайна скорост на лентата, м/с
const TWO = [24, 30, 30, 24]; // при насрещно движение: двете леви ленти идват срещу играча
const WAY = 3.1; // по-близо от това встрани кола ти е на пътя, м
const REACH = [110, 230, 3]; // присветването се вижда най-малко от 110 и най-много от 230 м, иначе от 3 сек път: точно когато излиза триъгълникът

const TOP = 20; // дотук расте поредицата
const COMBO = 7; // толкова секунди чака следващото разминаване, преди поредицата да свърши
const HAIR = 1.25,
  NEAR_OK = 2; // разминаване: до 1,25 м между двете коли е на косъм, до 2 м пак се брои, но за по-малко точки

const SOFT = 12; // с газ: с толкова по-бързо от нея ударът още не е катастрофа, м/с. С пусната газ под 200 км/ч ударът отзад винаги е лек
const BYE = [2.4, 1.3]; // след лек удар: толкова секунди остават до изчезването и в последните от тях премигва
const LAMPS = 24;
const FAST = 200 / 3.6; // оттук нататък точките са двойни, м/с

export class Traffic {
  constructor(S, seen = true) {
    // seen: false само за проверките без картина
    this.S = S;
    this.two = !!S.cfg.two;
    this.speed = this.two ? TWO : SPEED;
    this.list = [];
    if (seen) this.look();
    this.combo = 0;
    this.comboT = 0;
    this.next = this.two ? [620, 480, 260, 130] : [430, 300, 210, 120]; // първата кола във всяка лента
    this.dist = 0;
    this.score = 0;
    this.run = this.close = 0; // точките без удвояване, от които се смятат монетите: за изминатото и за разминаванията
    this.past = 0; // подминати коли
    this.hot = 0; // колко секунди е карал над 200 км/ч
    this.near = 0;
    this.best = 0;
    this.time = 0;
    this.anti = 0; // колко е карал в насрещното, м
    this.k = 1; // колко пъти се умножават точките: насрещно и над 200 км/ч са двойни
    this.mine = 0; // точките от последното разминаване, ако до секунда минеш и покрай друга от другата страна
    this.rest = 0; // откога не е мръднал настрани (само насреща)
    this.side = 0; // от коя страна е минала последната кола
    this.sideT = 0;
    this.late = 4; // след колко време ще те изпревари някой, ако караш бавно
    LANES.forEach((_, i) => {
      while (this.next[i] < AHEAD) {
        if (this.fits(i, this.next[i])) this.spawn(i, this.next[i]);
        this.next[i] += this.room(i, 1);
      }
    });
  }

  dir(q) {
    return this.two && q < 2 ? -1 : 1;
  } // накъде върви лентата
  own(c, q) {
    return q >= 0 && q < 4 && this.dir(q) === c.dir;
  } // колите не минават в чуждото
  fast(q) {
    return this.two ? q === 1 || q === 2 : q === 0;
  } // бързи ленти, камионите не влизат там
  // Има ли място за нова кола: в редицата винаги остава свободна лента
  fits(i, d) {
    return (
      this.list.filter(c => c.dir === this.dir(i) && Math.abs(c.d - d) < 26).length < (this.two ? 1 : 3) &&
      this.list.every(c => c.lane !== i || Math.abs(c.d - d) > 20)
    );
  }
  // Път до следващата кола в лентата; k: 1 в началото, 0 след 9 км. Насрещните идват много по-бързо, затова са по-редки.
  // Отгоре в началото пътят е почти празен и се пълни постепенно.
  room(i, k) {
    const r = Math.random();
    return this.thin() * (!this.two ? 32 + 30 * k + r * (55 + 65 * k) : i < 2 ? 100 + 80 * k + r * (120 + 90 * k) : 50 + 34 * k + r * (72 + 70 * k));
  }
  // Колко пъти по-редки са колите: 4 на старта, 1 от третия километър нататък
  thin() {
    return 1 + (this.S.cfg.cop ? 1.2 : 3) * clamp(1 - this.dist / 3000, 0, 1) ** 1.3;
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
    this.autos.U.lift.value = S.L ? 0.16 + S.L.night * 0.3 : 0.2;
    // сияние около фаровете на насрещните и светлината им по пътя
    this.halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateY(Math.PI), twin(), MAX);
    const b = beam();
    this.pool = new THREE.InstancedMesh(b.geometry, b.material, MAX);
    for (const m of [this.halo, this.pool]) {
      m.setColorAt(0, new THREE.Color());
      m.count = 0;
      m.frustumCulled = false;
      m.renderOrder = 3;
      m.userData.keep = true;
      S.scene.add(m);
    }
    // мигащите аварийни на ударените: обикновено смесване, за да са оранжеви и върху бяла кола
    const lc = document.createElement('canvas'),
      lx = lc.getContext('2d');
    lc.width = lc.height = 64;
    const lg = lx.createRadialGradient(32, 32, 1, 32, 32, 31);
    lg.addColorStop(0, 'rgba(255,214,120,1)');
    lg.addColorStop(0.22, 'rgba(255,150,20,.95)');
    lg.addColorStop(0.5, 'rgba(255,120,0,.4)');
    lg.addColorStop(1, 'rgba(255,110,0,0)');
    lx.fillStyle = lg;
    lx.fillRect(0, 0, 64, 64);
    this.lamp = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateY(Math.PI),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(lc), transparent: true, depthWrite: false, fog: false, toneMapped: false }),
      LAMPS,
    );
    this.lamp.count = 0;
    this.lamp.frustumCulled = false;
    this.lamp.renderOrder = 4;
    this.lamp.userData.keep = true;
    S.scene.add(this.lamp);
    // знак над най-близката кола, която е на пътя ти и я настигаш: на екрана е еднакво голям, колкото и да е далече
    const mc = document.createElement('canvas'),
      y = mc.getContext('2d');
    mc.width = mc.height = 96;
    y.lineJoin = 'round';
    y.beginPath();
    y.moveTo(12, 20);
    y.lineTo(84, 20);
    y.lineTo(48, 82);
    y.closePath();
    y.lineWidth = 15;
    y.strokeStyle = '#141a28';
    y.stroke();
    y.fillStyle = '#fff';
    y.fill();
    this.mark = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1).rotateY(Math.PI),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(mc),
        transparent: true,
        depthTest: false,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    );
    this.mark.renderOrder = 8;
    this.mark.visible = false;
    S.scene.add(this.mark);
  }

  spawn(lane, ds) {
    let r = Math.random(),
      t = 0;
    while (t < TYPES.length - 1 && (r -= TYPES[t].p) > 0) t++;
    if (this.fast(lane) && TYPES[t].slow) t = 1;
    const col = TYPES[t].col,
      V = this.speed[lane];
    this.list.push({
      d: ds,
      dir: this.dir(lane),
      lane,
      l: LANES[lane] + (Math.random() - 0.5) * 0.5,
      v: V + (Math.random() - 0.5) * 5,
      v0: V + (Math.random() - 0.5) * 5,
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
      hi: 0,
    });
  }

  // Колата, която ще види присветването: най-близката на пътя ти, ако вече си достатъчно зад нея. Насрещните не се дръпват.
  aim(me) {
    let best = null;
    for (const c of this.list) {
      const gap = c.d - TYPES[c.t].L / 2 - me.dim.L / 2;
      if (c.dir < 0 || c.bye || gap < 0 || (best && c.d > best.d) || Math.min(Math.abs(c.l - me.l), Math.abs(LANES[c.to] - me.l)) > WAY) continue;
      if (gap < clamp((me.sp - c.v) * REACH[2], REACH[0], REACH[1])) best = c;
    }
    return best;
  }

  // Присветване: само тя търси къде да се дръпне, а съседните не влизат отпред. Връща 0, ако няма кой да го види, 2 за нова кола и 1, ако същата вече се дърпа.
  flash(me) {
    const c = this.aim(me);
    if (!c) return 0;
    const was = c.flee > 0;
    for (const o of this.list) if (Math.abs(o.d - c.d) < 60) o.wait = Math.max(o.wait, 2.5);
    if (!was) c.react = 0.08 + Math.random() * 0.2; // докато шофьорът погледне в огледалото
    c.flee = 2.4;
    if (!was) c.jam = 0;
    return was ? 1 : 2;
  }

  // Ударената леко: аварийни, премигване и изчезва
  gone(c) {
    if (c.bye) return;
    c.bye = BYE[0];
    c.to = c.lane;
    c.wait = 99;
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
  yield(c, me, dt) {
    const gap = q => Math.abs(LANES[q] - me.l),
      edge = Math.abs(LANES[c.lane]) > 4 ? Math.sign(LANES[c.lane]) : 0; // крайна лента: откъм коя страна е банкетът
    if (c.lane !== c.to) {
      if (gap(c.to) < gap(c.lane) && !this.blockers(c, c.lane).length) c.to = c.lane; // тъкмо влизаше пред теб: връща се
      c.sig = Math.min(c.sig, 0.05);
      c.quick = true;
      return;
    }
    if (gap(c.lane) > WAY) return;
    if (c.off && edge) {
      c.quick = true;
      c.push = 14;
      return;
    } // вече е на банкета: стои там, докато я подмина, вместо да пресече пред мен
    const side = [c.lane - 1, c.lane + 1]
      .filter(q => this.own(c, q) && gap(q) > gap(c.lane) + 1.5)
      .map(q => ({ q, b: this.blockers(c, q) }))
      .sort((a, b) => a.b.length - b.b.length || gap(b.q) - gap(a.q))[0];
    if (!side) {
      c.push = 14;
      c.off = Math.sign(LANES[c.lane]) * (TYPES[c.t].slow ? 1.2 : 1.5);
      c.quick = true;
      return;
    } // крайна лента: качва се на банкета
    if (side.b.length) {
      // мястото е заето: другите отварят дупка, а ако няма време, качва се на банкета
      c.push = 14;
      for (const o of side.b) o.push = o.d > c.d ? 16 : -12;
      if (edge && ((c.jam += dt) > 0.8 || c.d < (me.sp - c.v) * 1.6)) {
        c.off = edge * 2.2;
        c.quick = true;
      }
      return;
    }
    c.to = side.q;
    c.off = 0;
    c.sig = 0.1;
    c.quick = true;
    c.wait = 6 + Math.random() * 10;
  }

  // d: разстояние от играча по пътя. Връща какво се е случило: near на косъм, gate между две коли, by профучала насрещна, horn, hit, crash
  // over: след удара колите само си карат нататък, без случки и точки
  step(dt, me, over = false) {
    const v = me.sp * Math.cos(me.vd - me.rh),
      ev = []; // с колко напредвам по пътя, накъдето и да сочи носът
    this.time += dt;
    if (!over) {
      this.dist += Math.max(0, v) * dt;
      const wrong = this.two && me.l > 0.4,
        quick = me.sp >= FAST;
      this.k = (wrong ? 2 : 1) * (quick ? 2 : 1);
      if (wrong) this.anti += Math.max(0, v) * dt;
      this.wrong = wrong;
      const go = Math.max(0, v) * dt * (v > 28 ? v / 42 : 0.3);
      if (this.two && Math.abs(me.l - (this.seat ??= me.l)) <= 1) this.rest += dt;
      else {
        this.seat = me.l;
        this.rest = 0;
      }
      const lazy = (this.lazy = this.rest > 5) ? 0.3 : 1; // насреща който стои на едно място, печели по-малко
      if (quick && !this.lazy) this.hot += dt;
      this.score += go * this.k * lazy;
      this.run += go * lazy; // монетите не се удвояват с точките: на „Насрещно“ двойни са самите монети
    }
    if (this.sideT > 0) this.sideT -= dt;
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0;

    // нови коли: с пътя стават по-гъсти
    const gapK = clamp(1 - this.dist / 9000, 0, 1);
    for (let i = 0; i < 4; i++) {
      this.next[i] -= Math.max(0, v - this.speed[i] * this.dir(i)) * dt; // и да спреш, пътят отпред не се изпразва
      if (this.next[i] < AHEAD && this.list.length < MAX) {
        const d = Math.max(this.next[i], AHEAD - 30);
        if (this.fits(i, d)) this.spawn(i, d);
        this.next[i] = d + this.room(i, gapK);
      }
    }

    if (v < -0.3) this.late = 2.5; // докато играчът дава назад, никой не идва отзад
    // караш ли бавно, другите идват отзад и те изпреварват
    if (v < 20 && (this.late -= dt) <= 0) {
      this.late = (1 + Math.random() * 2.2) * this.thin();
      const i = this.two ? 2 + Math.floor(Math.random() * 2) : Math.floor(Math.random() * 4);
      if (this.list.length < MAX && this.list.every(c => (c.lane !== i && c.to !== i) || Math.abs(c.d + 42) > 26)) {
        this.spawn(i, -42);
        const c = this.list.at(-1);
        c.v = Math.min(c.v, 26);
      }
    }

    for (const c of this.list) {
      // следва колата отпред
      let front = 1e9,
        fv = 0;
      for (const o of this.list)
        if (o !== c && (o.lane === c.lane || o.to === c.lane || o.lane === c.to || o.to === c.to)) {
          const g = (o.d - c.d) * c.dir - (TYPES[o.t].L + TYPES[c.t].L) / 2;
          if (g > -2 && g < front) {
            front = g;
            fv = o.v;
          }
        }
      // полицаите и блокадата: спира пред тях
      if (this.solid)
        for (const o of this.solid) {
          const g = (o.d - c.d) * c.dir - (o.L + TYPES[c.t].L) / 2;
          if (g > -2 && g < front && Math.abs(o.l - c.l) < (o.w + TYPES[c.t].w) / 2 + 0.1) {
            front = g;
            fv = Math.max(0, o.v * c.dir);
          }
        }
      if (c.d * c.dir < 0 && (c.dir > 0 || over) && Math.abs(c.l - me.l) < 2.4 && !c.bye) {
        const g = Math.abs(c.d) - (me.dim.L + TYPES[c.t].L) / 2;
        if (g > -2 && g < front) {
          front = g;
          fv = Math.max(0, v * c.dir);
          if (v * c.dir < -0.3) front = Math.max(0, front - 30); // дава назад към него: спира отдалече
        }
      } // спрял си пред него
      const v0 = c.v0 + (c.push || 0),
        want = front < 14 + c.v * 0.5 ? Math.max(0, Math.min(v0, fv + (front - 9) * 0.4)) : v0,
        was = c.v;
      const hard = clamp((1.3 * (c.v * c.v - fv * fv)) / (2 * Math.max(1, front - 4)), 8, 17); // колко силно трябва да спре
      c.v += clamp(want - c.v, -hard * dt, (c.push > 0 ? 8 : 2.5) * dt);
      c.push = 0;
      c.brake += ((c.v < was - 0.01 && want < c.v - 0.5 ? 1 : 0) - c.brake) * Math.min(1, dt * 8);
      // смяна на лента, винаги с мигач
      c.wait -= dt;
      const stuck = c.dir > 0 && c.d < 0 && c.v < 14 && c.lane === c.to && Math.abs(c.l - me.l) < 2.4; // чака зад теб: заобикаля
      if (stuck) c.wait = Math.min(c.wait, 0.5);
      if (c.lane === c.to && c.wait < 0) {
        c.wait = 6 + Math.random() * 16;
        const to = c.lane + (Math.random() < 0.5 ? 1 : -1);
        if (
          this.own(c, to) &&
          !(this.fast(to) && TYPES[c.t].slow) &&
          (stuck || c.d > (c.dir > 0 ? 60 : 340)) &&
          this.list.every(o => o === c || (o.lane !== to && o.to !== to) || Math.abs(o.d - c.d) > 24)
        ) {
          c.to = to;
          c.sig = stuck ? 0.5 : 1.3;
        } else if (stuck) c.wait = 0.4;
      }
      if (c.flee > 0) {
        c.flee -= dt;
        if (c.react > 0) c.react -= dt;
        else this.yield(c, me, dt);
        if (c.d > 0 && Math.abs(LANES[c.to] - me.l) <= WAY) c.flee = Math.max(c.flee, 0.3);
      } else c.off = 0; // дърпа се, докато се махне или го подмина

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
      c.d += (c.v * c.dir - v) * dt;
      c.hi = c.dir < 0 && c.d > 0 && c.d < 330 && Math.abs(c.l - me.l) < WAY && (this.time * 4.2 + c.vr * 0.13) % 1 < 0.55 ? 1 : 0; // насрещната ти присветва, че си в нейната лента
      c.roll = (c.roll + c.v * dt) % 400;

      if (over) {
        if (c.hit) c.hit = Math.max(0, c.hit - dt);
        continue;
      }
      // удар или разминаване; ударената леко кара с аварийни, после премигва и изчезва, а през мигащата се минава
      if (c.bye && (c.bye -= dt) < BYE[1]) continue;
      const T = TYPES[c.t],
        dl = me.l - c.l,
        lim = (T.L + me.dim.L) / 2 - 0.15,
        side = (T.w + 1.9) / 2;
      if (Math.abs(c.d) < lim && Math.abs(dl) < side) {
        const close = v - c.v * c.dir,
          dp = side - Math.abs(dl),
          back = lim - Math.abs(c.d),
          sg = Math.sign(dl) || 1,
          soft = !(me.inp?.g > 0.1) && me.sp < FAST; // пуснал е газта и кара под 200
        const graze = dp < 0.55 && dp < back;
        if (graze) {
          // леко остъргване отстрани
          me.x += Math.cos(me.rh) * sg * dp;
          me.z -= Math.sin(me.rh) * sg * dp;
          const vl = me.vx * Math.cos(me.rh) - me.vz * Math.sin(me.rh);
          if (vl * sg < 0) {
            const k = -vl * 1.35;
            me.setV(me.vx + Math.cos(me.rh) * k, me.vz - Math.sin(me.rh) * k);
          }
          if (!c.hit) {
            me.sp *= c.dir < 0 ? 0.86 : 0.95;
            me.vel();
            ev.push({ k: 'hit', p: c.dir < 0 ? 0.7 : 0.35, sg: -sg });
          }
          if (soft) this.gone(c);
          c.hit = 0.5;
        } else if (!c.bye && Math.abs(close) > SOFT && !(soft && c.d > 0 && c.dir > 0)) {
          if (this.S.cfg.cop) {
            // при полицията ударът не е край: губиш скорост, а другата кола отхвърча и изчезва
            const u = clamp(Math.abs(close) / 45, 0.4, 1),
              vl = me.vx * Math.cos(me.rh) - me.vz * Math.sin(me.rh);
            if (c.d > 0) {
              me.sp = Math.max(0, c.v * c.dir + close * 0.34);
              c.v = Math.min(60, c.v + close * 0.6);
            } else {
              me.sp += 3;
              c.v = Math.max(0, v - 2);
            }
            me.vel();
            me.setV(me.vx + Math.cos(me.rh) * (sg * 1.6 * u - vl * 0.5), me.vz - Math.sin(me.rh) * (sg * 1.6 * u - vl * 0.5));
            c.d += Math.sign(c.d || 1) * back;
            c.lv -= sg * 3 * u;
            c.quick = true;
            this.gone(c);
            c.hit = 0.8;
            this.combo = 0;
            this.slams = (this.slams || 0) + 1;
            ev.push({ k: 'slam', p: u, sg: -sg });
            continue;
          }
          ev.push({ k: 'crash', p: 1, sg: -sg, c });
          if (close > 0) c.v = Math.max(-14, c.v + close * 0.35 * c.dir);
          c.v0 = c.push = 0;
          c.hit = 9;
        } else {
          // лек удар отзад или отпред
          if (c.d > 0) {
            me.sp = Math.max(this.S.cfg.cop ? 0 : LEAST, Math.min(me.sp, c.v * c.dir - 1.5));
            if (!c.bye) c.v = Math.max(0, c.v + 2 * c.dir);
          } else {
            me.sp += 2;
            c.v = Math.max(0, v - 2);
          }
          me.vel();
          c.d += Math.sign(c.d || 1) * back;
          if (!c.hit && !c.bye) ev.push({ k: 'hit', p: 0.5, sg: 0 });
          this.gone(c);
          c.hit = 0.6;
        }
        if (!graze) this.combo = 0; // остъргване отстрани не къса поредицата
      } else if (old > 0 && c.d <= 0 && !c.hit && !c.bye) {
        const gap = Math.abs(dl) - side,
          close = v - c.v * c.dir,
          sd = Math.sign(dl) || 1;
        if (close > 7 && v > 14 && !this.lazy) this.past++;
        let gate = false,
          got = 0;
        if (gap < 2.6 && close > 7) {
          // между две коли: другата е минала току-що от другата страна
          if (this.sideT > 0 && this.side === -sd) {
            gate = true;
            this.sideT = 0;
          } else {
            this.side = sd;
            this.sideT = 0.35;
          }
        }
        if (c.dir < 0 && gap < 4.6 && close > 40) ev.push({ k: 'by', gap, sg: -sd });
        if (gap < NEAR_OK && close > 7 && me.sp < FAST) ev.push({ k: 'slow' }); // под 200 км/ч разминаването не се брои и играта го казва
        else if (gap < NEAR_OK && close > 7) {
          // 100, 200, 300 и нататък до 2000: всяко следващо разминаване носи със 100 повече, в която и лента да си, но само над 200 км/ч
          this.combo = Math.min(TOP, this.combo + 1);
          this.comboT = COMBO;
          this.near++;
          this.best = Math.max(this.best, this.combo);
          const hair = gap < HAIR,
            pts = 100 * this.combo;
          got = pts;
          this.score += pts;
          this.close += pts;
          me.boost = Math.min(1, me.boost + (hair ? 0.13 : 0.08));
          ev.push({ k: 'near', hair, pts, combo: this.combo, sg: -sd, big: !!T.slow, anti: c.dir < 0 });
          if (gap < 0.35 && Math.random() < 0.5) ev.push({ k: 'horn' }); // подплашеният свири
        }
        if (gate) {
          // точките и от двете коли са двойни
          this.score += this.mine + got;
          ev.push({ k: 'gate', pts: (this.mine + got) * 2 });
          this.mine = 0;
        } else if (gap < 2.6 && close > 7) this.mine = got;
      }
      if (c.hit) c.hit = Math.max(0, c.hit - dt);
    }
    this.list = this.list.filter(c => c.d > -BEHIND && c.d < AHEAD + 60 && !(c.bye < 0));
    return ev;
  }

  // Монетите от карането, по пера. На „Насрещно“ всичко е двойно
  coins() {
    const k = this.two ? 2 : 1,
      q = { run: Math.round(this.run / 45) * k, past: this.past * 2 * k, close: Math.round(this.close / 45) * k, fast: Math.floor(this.hot) * k };
    return { ...q, all: q.run + q.past + q.close + q.fast };
  }
  get left() {
    return this.combo > 1 ? clamp(this.comboT / COMBO, 0, 1) : 0;
  } // каква част от времето за поредицата остава

  // Първата кола, в която ще се удариш, ако не направиш нищо: колата и след колко секунди
  ahead(me) {
    const v = me.sp * Math.cos(me.vd - me.rh);
    let best = null,
      T0 = 9;
    for (const c of this.list) {
      const T = TYPES[c.t],
        w = (T.w + 1.9) / 2 + 0.15,
        close = v - c.v * c.dir,
        gap = c.d - (T.L + me.dim.L) / 2;
      if (c.bye || gap < 0 || close < 9 || (Math.abs(c.l - me.l) > w && (c.lane === c.to || Math.abs(LANES[c.to] - me.l) > w))) continue;
      if (gap / close < T0) {
        T0 = gap / close;
        best = c;
      }
    }
    return best && { c: best, t: T0 };
  }

  // beam: колко силно светят фаровете на играча; eye: къде е камерата; warn: дали да се вижда знакът
  draw(me, now, beam = 1, eye = null, warn = false) {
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
          c: new THREE.Color(),
        }),
      n = TYPES.map(() => [0, 0]),
      F = eye && eye.z > me.z ? -1 : 1; // откъм коя страна се гледат колите
    let sh = 0,
      hn = 0,
      pn = 0,
      ln = 0;
    for (const c of this.list) {
      if (c.bye < BYE[1] && (c.bye * 4.2) % 1 > 0.45) continue; // премигва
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
      M.e.set(
        -Math.atan((P.y[j] - P.y[i]) / STEP) * c.dir + c.brake * 0.01,
        P.h[i] + (c.dir < 0 ? Math.PI : 0) + clamp(c.lv * 0.034, -0.17, 0.17) * c.dir,
        (c.lv * 0.011 - Math.atan(S.bank(i))) * c.dir,
      );
      M.m.compose(p, M.q.setFromEuler(M.e), M.one);
      m.setMatrixAt(k, M.m);
      m.setColorAt(k, c.c);
      m.sg.setXYZW(k, c.dir < 0 ? c.hi : c.brake, c.bye ? ((BYE[0] - c.bye) * 2.6) % 1 < 0.55 ? 2 : 0 : c.lane !== c.to && (now * 2.2) % 1 < 0.55 ? (LANES[c.to] > c.l ? 1 : -1) * c.dir : 0, c.vr, c.roll);
      this.shadow.setMatrixAt(
        sh++,
        M.s
          .copy(M.m)
          .scale(M.z.set((T.w + 0.1) / 0.625, 1, (T.L + 0.15) / 0.797))
          .setPosition(p.x, p.y + 0.005, p.z),
      );
      if (!this.halo || c.d * F < 0) continue;
      if (c.bye && ((BYE[0] - c.bye) * 2.6) % 1 < 0.55) {
        // аварийните: двете оранжеви светлини в ъглите отзад
        for (const u of ln < LAMPS - 1 ? [-1, 1] : []) {
          const o = u * T.w * 0.44;
          M.s.makeScale(1.15 * F, 1.15, F).setPosition(p.x + Math.cos(P.h[i]) * o, p.y + 0.8, p.z - Math.sin(P.h[i]) * o - F * (T.L / 2 + 0.3));
          this.lamp.setMatrixAt(ln++, M.s);
        }
        continue;
      }
      // колите напред се виждат самите те: светлинки имат само насрещните, малки, колкото фаровете, и пак само ако ти присветват, са силни
      if (c.dir * F > 0) continue;
      const q = M.z.set(p.x, p.y + (T.slow ? 0.8 : 0.6), p.z - F * (T.L / 2 + 0.1)),
        D = Math.max(1, c.d * F),
        W = T.w * (0.95 + c.hi * 0.8);
      M.s.makeScale(W * F, W * 0.62, F).setPosition(q.x, q.y, q.z);
      this.halo.setMatrixAt(hn, M.s);
      this.halo.setColorAt(hn++, M.c.setScalar((0.3 + c.hi * 1.5) * clamp((D - 9) / 34, 0, 1)));
      this.pool.setMatrixAt(pn, M.s.makeRotationY(F > 0 ? Math.PI : 0).setPosition(p.x, p.y, p.z - F * (T.L / 2 - 2.2)));
      this.pool.setColorAt(pn++, M.c.setScalar((0.55 + c.hi * 0.8) * clamp((160 - D) / 80, 0, 1)));
    }
    if (this.halo) {
      this.halo.count = hn;
      this.pool.count = pn;
      this.lamp.count = ln;
      this.lamp.instanceMatrix.needsUpdate = true;
      for (const m of [this.halo, this.pool]) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
    }
    this.mesh.forEach((q, i) =>
      q.forEach((m, w) => {
        m.count = n[i][w];
        m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.sg.needsUpdate = true;
      }),
    );
    this.shadow.count = sh;
    this.shadow.instanceMatrix.needsUpdate = true;
    const A = warn && this.ahead(me),
      k = A ? clamp((3 - A.t) / 0.35, 0, 1) : 0;
    if ((this.mark.visible = k > 0)) {
      const c = A.c,
        T = TYPES[c.t],
        f = (me.s + c.d - T.L / 2) / STEP,
        i = P.at(Math.floor(f)),
        p = S.at(i, c.l).lerp(S.at(P.at(i + 1), c.l), f - Math.floor(f)),
        z = 0.072 * p.distanceTo(eye),
        hot = clamp((2.1 - A.t) / 0.8, 0, 1);
      this.mark.position.set(p.x, p.y + (T.slow ? 3.7 : 1.75) + z * (0.62 + 0.12 * Math.sin(now * 9)), p.z);
      this.mark.scale.set(z, z, 1);
      this.mark.material.color.setRGB(1, 0.8 - 0.66 * hot, 0.18 - 0.06 * hot);
      this.mark.material.opacity = k;
    }
    const U = this.autos.U,
      h = me.h;
    U.hl.value.set(me.x + Math.sin(h) * 1.9, me.y + 0.62, me.z + Math.cos(h) * 1.9, beam * 1.5);
    U.hd.value.set(Math.sin(h), -0.012, Math.cos(h)).normalize();
  }

  dispose() {
    this.autos.dispose();
    for (const q of this.mesh) for (const m of q) m.dispose();
    if (this.halo)
      for (const m of [this.halo, this.pool, this.lamp]) {
        m.geometry.dispose();
        m.material.map?.dispose();
        m.material.dispose();
        m.dispose();
      }
    for (const m of [this.shadow, this.mark])
      if (m) {
        m.material.map?.dispose();
        m.material.alphaMap?.dispose();
      }
  }
}
