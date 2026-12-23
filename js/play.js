// Едно състезание: решетка, стъпки на физиката, съперници, камера, частици, финал
import * as THREE from 'three';
import { Racer, DT, clamp, wrapA, gapS, things, drafts, collide } from './race.js';
import { drive, rubber } from './ai.js';
import { makeCar, carOf, CARS, rivalsFor, at } from './cars.js';
import { STEP } from './track.js';
import { shade, beam, glow, makeDust, makeSkid } from './fx.js';
import { Traffic } from './traffic.js';
import { Ghost, pack } from './net.js';
import { eyeOf, hoodOf } from './cabin.js';
import { Watch } from './goals.js';
import { t as tr } from './lang.js';

export const VIEWS = ['Отзад близо', 'Отзад отдалече', 'От капака', 'От шофьорското място', 'От небето'];
export const PRIZE = [500, 350, 250, 180, 130, 100, 80, 60];
export const NAMES = [
  'Бате Сашо',
  'Кольо Гумата',
  'Леля Мара',
  'Жоро Таксито',
  'Дядо Пенчо',
  'Ваня Ракетата',
  'Киро Бетона',
  'Мишо Скелето',
  'Тошо Дупката',
  'Стрина Гинка',
  'Румен Дизела',
  'Баба Яна',
];
const SUITS = ['#2467d6', '#e0a92e', '#3f8f57', '#7a4a9c', '#e06a3a', '#fbf5f1', '#2b3550', '#c2578f'];
const shuffle = a => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const V3 = THREE.Vector3,
  tmp = new V3(),
  rnd = Math.random;

export class Play {
  // G: { fleet, snd, input, hud, calm, buzz }; o: { car, tune, up, rivals, lvl }
  // o.view: изглед от VIEWS; за купа o.who кои са съперниците и o.pace колко е бърз всеки
  // онлайн: o.net е връзката, o.rival { car, tune } е другият играч, o.slot е мястото ми на решетката, o.rule: eq равни или real истински
  constructor(G, S, o) {
    this.G = G;
    this.S = S;
    this.o = o;
    this.P = S.P;
    this.traffic = S.cfg.mode === 'traffic' ? new Traffic(S) : null;
    this.laps = S.P.closed ? S.cfg.laps : 0;
    this.line = S.P.line * STEP;
    this.goal = this.traffic ? Infinity : S.P.closed ? this.line + this.laps * S.P.len : S.P.end * STEP;
    this.t = this.traffic ? -1.4 : -3.7;
    this.acc = 0;
    this.n = 0;
    this.said = 9;
    this.cars = [];
    this.count = 0;
    this.over = 0;
    this.jolt = 0;
    this.view = o.view || 0;
    this.cam = { yaw: S.P.h[S.P.line], shake: 0, fov: 58, y: null, x: 0, z: 0, look: 0 };
    this.head = new THREE.Object3D();
    this.head.rotation.order = 'YXZ';
    this.camera = new THREE.PerspectiveCamera(58, 2, 0.12, 9500);
    this.dust = makeDust(S.scene, 1 - 0.58 * (S.L.night || 0));
    this.skid = makeSkid(S.scene);
    this.lapT = [];
    this.lapAt = 0;
    this.fl = 9; // колко време е минало от присветването

    this.net = o.net || null;
    if (this.net) {
      // равни: двете коли са с класа на по-бързата и без купени части; истински: всяка със своето
      const seat = [o.slot, 1 - o.slot],
        cls = o.rule === 'real' ? undefined : Math.max(carOf(o.car).cls, (carOf(o.rival.car) || CARS[0]).cls);
      this.foe = this.add(o.rival.car, seat[1], { name: tr('Другият'), tune: o.rival.tune, suit: '#2467d6', cls });
      this.foe.ghost = new Ghost(this.foe.r);
      this.me = this.add(o.car, seat[0], { name: tr('Ти'), me: true, tune: o.tune, suit: '#d3261c', cls, up: o.rule === 'real' ? o.up : undefined });
      this.racers = this.cars.map(k => k.r);
      this.voices = [];
      this.t = -9;
      this.zero = 0; // моментът на „Давай!“ по моя часовник, идва от хоста
      return;
    }
    const n = this.traffic ? 0 : o.rivals,
      names = o.who ? o.who.map(i => NAMES[i]) : shuffle([...NAMES]);
    rivalsFor(o.car, n, c => G.fleet.by[c.id]).forEach((c, i) =>
      this.add(c.id, i, { name: tr(names[i]), suit: SUITS[i % SUITS.length], lod: true, cls: c.cls }),
    );
    if (o.pace)
      this.cars.forEach((k, i) => {
        k.r.pace = o.pace[i];
      });
    this.me = this.add(o.car, n, { name: tr('Ти'), me: true, tune: o.tune, up: o.up, suit: '#c2281d' });
    if (this.traffic) {
      this.me.r.put(200, -2, 27);
      this.me.r.boost = 0.3;
      this.me.c.root.add((this.glow = glow()));
    }
    this.racers = this.cars.map(k => k.r);
    this.voices = [];
    this.watch = new Watch(this); // мисии и задача за деня
  }

  add(id, slot, o) {
    if (!this.G.fleet.by[id]) id = 'vihren'; // непозната или несвалена кола
    const { fleet, snd } = this.G,
      S = this.S,
      dark = S.L.rain || S.L.night;
    const c = makeCar(fleet, id, { suit: o.suit, helmet: o.suit, tune: o.tune, lod: o.lod, cabin: o.me }),
      r = new Racer(at(carOf(id), o.cls ?? carOf(id).cls), fleet.by[id].dim, S, slot, o.up);
    c.root.rotation.order = 'YXZ';
    shade(fleet, c, id, dark ? 0.25 : 0.5);
    c.lamps(dark ? 1 : 0.15);
    const light = dark ? beam() : null;
    if (light) c.root.add(light);
    S.scene.add(c.root);
    const k = {
      id,
      c,
      r,
      beam: light,
      name: o.name,
      me: !!o.me,
      roll: 0,
      pit: 0,
      jolt: 0,
      pos: new V3(),
      yaw: r.h,
      px: r.x,
      py: r.y,
      pz: r.z,
      ph: r.h,
      mark: [null, null],
    };
    k.pos.set(r.x, r.y, r.z); // камерата гледа колата още от първия кадър
    r.bit = 1 << this.cars.length;
    if (o.me) k.eng = snd.engine(carOf(id).snd);
    this.cars.push(k);
    return k;
  }

  // Подреждане: първо финиширалите по време, после по изминат път
  order() {
    return [...this.cars].sort((a, b) => (a.r.done && b.r.done ? a.r.done - b.r.done : a.r.done ? -1 : b.r.done ? 1 : b.r.S - a.r.S));
  }

  spark(x, y, z, m, n) {
    for (let i = 0; i < n; i++) this.dust.add(x, y, z, m.vx * 0.65 + (rnd() - 0.5) * 7, 1 + rnd() * 4, m.vz * 0.65 + (rnd() - 0.5) * 7, 1, 0);
  }

  tick(dt) {
    const { snd, input, hud } = this.G,
      go = this.t >= 0,
      me = this.me.r,
      lvl = this.o.lvl;
    for (const k of this.cars) {
      k.px = k.r.x;
      k.py = k.r.y;
      k.pz = k.r.z;
      k.ph = k.r.h;
    }
    if (this.n++ % 4 === 0 && go) for (const k of this.cars) if (!k.me && !k.ghost) drive(k.r, this.racers, lvl, dt * 4, me);
    if (this.auto) {
      if (go && this.n % 4 === 1) drive(me, this.racers, 2, dt * 4);
    } else {
      const i = input.out;
      me.inp.s = i.s;
      me.inp.g = i.g;
      me.inp.b = i.b;
      me.inp.n = i.n;
      me.inp.d = i.d;
      me.inp.k = i.k;
    }

    for (const k of this.cars) {
      const r = k.r;
      if (k.ghost) {
        if (go) k.ghost.step(dt, this.t - this.acc);
        continue;
      }
      r.rev = !go ? (k.me ? r.inp.g * 0.9 : 0.5 + 0.5 * Math.sin(this.t * 6 + r.bit)) : 0;
      r.step(dt, { go: go || !!this.traffic, hands: k.me, rubber: k.me || !go ? 0 : rubber(r, me, lvl) });
      if (k.me && k.r.spun) {
        r.spun = false;
        hud.say(tr('Завъртя се!'), 1);
      }
      if (k.me && r.saved) {
        r.saved = false;
        hud.say(tr('Обратно на пътя'), 1.1);
      }
    }
    if (go && !this.traffic) {
      for (const k of this.cars) {
        if (k.ghost) continue;
        const e = things(k.r, this.S, dt);
        if (e) {
          this.thing(k, e);
          if (this.net && e.k === 'v') this.net.send('v', this.S.things.indexOf(e));
        }
      }
      for (const t of this.S.things)
        if (t.got > 0 && (t.got -= dt) <= 0) {
          t.got = 0;
          if (t.o) t.o.visible = true;
        }
      drafts(this.racers, dt);
      for (let i = 0; i < this.cars.length; i++)
        for (let j = i + 1; j < this.cars.length; j++) {
          const a = this.racers[i],
            b = this.racers[j],
            v = collide(a, b);
          if (v < 0.8) continue;
          const mine = a === me || b === me;
          this.spark((a.x + b.x) / 2, a.y + 0.5, (a.z + b.z) / 2, a, mine ? 8 : 4);
          if (mine) {
            this.G.buzz(clamp(v * 5, 12, 50));
            snd.hit(clamp(v / 9, 0.15, 0.9));
            this.cam.shake = Math.max(this.cam.shake, clamp(v / 14, 0.1, 0.6));
          }
        }
    }
    if (this.traffic && !this.crash) {
      // фаровете светят точно докато държиш бутона: кратко натискане е едно примигване. Колата отпред ги вижда само отблизо
      this.fl += dt;
      if (input.out.h && !this.flh) {
        this.fl = 0;
        this.seen = false;
        snd.flash();
      }
      this.flh = input.out.h;
      const look = (this.flh || this.fl < 0.4) && !this.seen && this.n % 6 === 0;
      if (look) this.seen = this.traffic.flash(me);
      const ev = this.traffic.step(dt, me);
      for (const e of ev) this.road(e);
      for (const a of this.watch.road(dt, me, this.traffic, ev, { flash: look && this.seen === 2, boost: me.fire })) {
        hud.award(a);
        snd.coins();
      }
    } else if (this.traffic) this.traffic.step(dt, me, true); // след удара другите карат нататък

    if (this.watch && go && me.dr && me.sp > 11 && !me.done) this.watch.s.drift += dt;

    for (const k of this.cars) {
      const m = k.r;
      if (m.wall) {
        const w = m.wall;
        m.wall = null;
        this.spark(m.x + Math.cos(m.rh) * w.sg * 0.95, m.y + 0.45, m.z - Math.sin(m.rh) * w.sg * 0.95, m, k.me ? 9 : 4);
        if (k.me && w.vn > 1.2) {
          if (this.watch) this.watch.s.wall++;
          this.G.buzz(clamp(w.vn * 6, 12, 70));
          snd.hit(clamp(w.vn / 11, 0.12, 1));
          this.cam.shake = Math.max(this.cam.shake, clamp(w.vn / 14, 0.12, 0.9));
        }
      }
      if (m.fire) {
        m.fire = false;
        if (k.me) {
          snd.whoosh();
          hud.boosted();
        }
      }
      if (this.laps && !m.done && !k.ghost) {
        const l = Math.floor((m.S - this.line) / this.P.len);
        if (l > (k.lap ?? -1)) {
          if (k.me && l > 0) {
            const q = this.t - this.lapAt;
            this.lapT.push(q);
            hud.lap(l, this.laps, q, Math.min(...this.lapT) === q && l > 1);
          }
          if (k.me) this.lapAt = this.t;
          k.lap = l;
        }
      }
      if (!m.done && m.S >= this.goal && !k.ghost) this.finish(k, this.net ? this.t - this.acc : m.t);
    }
  }

  finish(k, t) {
    const m = k.r;
    m.done = t;
    m.ghost = 1e9;
    m.park = this.count;
    k.place = ++this.count;
    if (!k.me) return;
    if (this.net) {
      // резултатът излиза веднага; ако другият още кара, времето му се дописва, когато финишира
      this.net.send('f', t);
      this.G.hud.finish(0, tr('Финал!'));
      this.G.snd.beep(700, 0.35, 0.14, 'triangle');
      this.over = 1.8;
      return;
    }
    this.over = 2.6;
    this.G.hud.finish(k.place);
    this.G.snd.beep(k.place === 1 ? 880 : 520, 0.35, 0.14, 'triangle');
    if (k.place === 1) this.G.snd.beep(1175, 0.5, 0.12, 'triangle', 0.22);
  }

  // Съобщение от другия телефон
  hear(k, v) {
    if (k === 's') this.foe.ghost.take(v);
    else if (k === 'v') {
      const t = this.S.things[v];
      if (t?.o) {
        t.got = 8;
        t.o.visible = false;
      }
    } else if (k === 'f') {
      this.foe.r.done = v;
      this.foe.r.ghost = 1e9;
      if (!this.me.r.done) this.G.hud.say(tr('Другият финишира'), 2);
    }
  }
  // Край без финал: колата си кара сама зад резултата, но няма време
  halt() {
    const m = this.me.r;
    if (!m.done) {
      m.done = Math.max(0.01, this.t);
      m.quit = true;
    }
  }
  // Другия го няма. why: какво е станало; cut: прекъсната връзка, тогава няма победител
  left(why, cut) {
    if (this.gone) return;
    this.gone = why;
    this.cut = cut;
    if (this.me.r.done) return;
    this.G.hud.say(why.replace(/\.$/, ''), 2.5);
    if (!this.foe.r.done) this.over = 2.6; // ако той вече е финиширал, ти си караш докрай
  }

  // Вихрушка, дупка, локва или порив
  thing(k, e) {
    const m = k.r,
      { snd, hud } = this.G,
      S = Math.sin(m.rh),
      C = Math.cos(m.rh),
      d = this.dust;
    if (e.k === 'v') {
      e.o.visible = false;
      for (let i = 0; i < 10; i++)
        d.add(
          m.x + (rnd() - 0.5) * 2.4,
          m.y + rnd() * 2,
          m.z + (rnd() - 0.5) * 2.4,
          m.vx * 0.8 + (rnd() - 0.5) * 8,
          1 + rnd() * 4,
          m.vz * 0.8 + (rnd() - 0.5) * 8,
          0,
          0,
          1.1,
        );
      if (k.me) {
        snd.pick();
        hud.got();
        if (this.watch) this.watch.s.pick++;
      }
    } else if (e.k === 'd') {
      this.S.knock?.(e, m.vx, m.vz);
      k.jolt = 1;
      for (let i = 0; i < 8; i++)
        d.add(
          m.x + (rnd() - 0.5) * 1.6,
          m.y + 0.2,
          m.z + (rnd() - 0.5) * 1.6,
          m.vx * 0.5 + (rnd() - 0.5) * 5,
          1 + rnd() * 3,
          m.vz * 0.5 + (rnd() - 0.5) * 5,
          0,
          1,
          1,
        );
      if (k.me) {
        snd.hit(0.45);
        this.cam.shake = Math.max(this.cam.shake, 0.55);
        hud.say(tr('Дупка!'), 0.7);
      }
    } else if (e.k === 'l') {
      for (let i = 0; i < 22; i++) {
        const s = i % 2 ? 1 : -1;
        d.add(
          m.x + C * s * 0.8,
          m.y + 0.15,
          m.z - S * s * 0.8,
          m.vx * 0.55 + C * s * (3 + rnd() * 6),
          2 + rnd() * 4,
          m.vz * 0.55 - S * s * (3 + rnd() * 6),
          0,
          0,
          1.5,
        );
      }
      if (k.me) {
        snd.splash();
        hud.say(tr('Локва'), 0.6);
      }
    } else if (k.me) hud.say(e.dir > 0 ? tr('Порив отдясно') : tr('Порив отляво'), 1.3);
  }

  // Случки между колите на магистралата
  road(e) {
    const { snd, hud } = this.G,
      m = this.me.r;
    if (e.k === 'gate') return;
    if (e.k === 'by') snd.by(clamp(1.15 - e.gap / 4.6, 0.2, 1), e.sg);
    else if (e.k === 'near') {
      snd.pass();
      hud.near(e.pts, e.combo, e.hair);
    } else if (e.k === 'horn') snd.horn();
    else {
      this.spark(m.x + Math.cos(m.rh) * e.sg * 0.95, m.y + 0.5, m.z - Math.sin(m.rh) * e.sg * 0.95, m, e.k === 'crash' ? 34 : 9);
      this.cam.shake = Math.max(this.cam.shake, e.k === 'crash' ? 1.6 : 0.4);
      this.G.buzz(e.k === 'crash' ? 180 : 30);
      snd.hit(e.k === 'crash' ? 1 : e.p);
      if (e.k === 'crash') {
        this.crash = true;
        this.flh = false;
        m.done = m.t;
        m.wreck = true;
        m.spin = 1.5;
        m.spinD = rnd() < 0.5 ? 1 : -1;
        m.sp *= 0.45;
        this.over = 2.1;
        for (let i = 0; i < 26; i++)
          this.dust.add(
            m.x + (rnd() - 0.5) * 2,
            m.y + 0.4,
            m.z + (rnd() - 0.5) * 2,
            m.vx * 0.4 + (rnd() - 0.5) * 6,
            1 + rnd() * 3,
            m.vz * 0.4 + (rnd() - 0.5) * 6,
            0,
            0,
            1.4,
          );
        hud.finish(0);
      }
    }
  }

  countdown() {
    const { snd, hud } = this.G,
      c = Math.ceil(-this.t),
      m = this.me.r;
    if (this.t < 0 && c !== this.said && c <= 3 && !this.traffic) {
      this.said = c;
      hud.big(String(c));
      snd.beep(420, 0.16, 0.16);
    }
    if (this.t >= 0 && this.said !== 0) {
      this.said = 0;
      hud.big(tr('Давай!'));
      snd.beep(840, 0.5, 0.18);
      this.goAt = performance.now();
    }
    // точен старт: газта натисната точно на „Давай!“
    if (this.goAt && !this.traffic && !this.clean) {
      const now = performance.now(),
        d = this.G.input.gasAt - this.goAt;
      if (this.G.input.out.g > 0.3 && Math.abs(d) < 230) {
        this.clean = true;
        m.sp = Math.max(m.sp, 8);
        m.boost = Math.min(1, m.boost + 0.3);
        m.vel();
        hud.say(tr('Точен старт'), 1.3);
        snd.pick();
      }
      if (now - this.goAt > 400) this.clean = true;
    }
  }

  // Един кадър
  frame(dt, now) {
    if (this.frozen) dt = 0; // спряно от паузата, гледа се само резултатът
    if (this.net) {
      // онлайн времето върви по общия часовник, не по кадрите
      const t = this.zero ? (performance.now() - this.zero) / 1000 : -9;
      dt = clamp(t - this.t, 0, 0.4);
      this.t = t;
      if (t > -0.5 && t - (this.sent ?? -9) > 0.05) {
        this.sent = t;
        this.net.send('s', pack(this.me.r, Math.max(0, t - this.acc)));
      }
      this.acc = Math.min(this.acc + dt, 0.4);
      const G = this.foe.ghost;
      if (t > 4 && !this.gone && !this.foe.r.done && !this.me.r.done && (!G.p || G.age > 2)) this.G.hud.say(tr('Връзката с другия се губи'), 0.4);
    } else {
      this.t += dt;
      this.acc = Math.min(this.acc + dt, 0.1);
    }
    this.countdown();
    while (this.acc >= DT) {
      this.tick(DT);
      this.acc -= DT;
    }
    if (this.P.loop && this.me.r.s > this.P.loop + 260) this.back(this.P.loop);
    this.pose(dt, this.acc / DT);
    this.S.update(this.t + 10);
    this.chase(dt, now);
    this.S.view(this.camera);
    if (this.S.rain) this.S.rain.vl.value.set(this.me.r.vx, 0, this.me.r.vz);
    if (this.over > 0 && (this.over -= dt) <= 0) this.ended = true;
  }

  // Правата е без край: след T метра всичко се връща с T назад, а околността там е същата
  back(T) {
    for (const k of this.cars) {
      k.r.z -= T;
      k.pz -= T;
      k.r.i -= T / STEP;
      k.r.locate();
      for (const q of k.mark) if (q) q.z -= T;
    }
    this.dust.shift(T);
    this.skid.shift(T);
    this.S.km((this.km = (this.km || 0) + T / 1000));
  }

  pose(dt, al) {
    const { snd } = this.G,
      S = this.S,
      me = this.me;
    for (const k of this.cars) {
      const m = k.r,
        c = k.c,
        x = k.px + (m.x - k.px) * al,
        z = k.pz + (m.z - k.pz) * al,
        y = k.py + (m.y - k.py) * al,
        h = k.ph + wrapA(m.h - k.ph) * al,
        v = Math.abs(m.sp);
      k.pos.set(x, y, z);
      k.yaw = h;
      c.root.position.set(x, y, z);
      const de = wrapA(h - m.rh),
        sf = m.grade * Math.cos(de) - m.bank * Math.sin(de),
        sl = -m.grade * Math.sin(de) - m.bank * Math.cos(de);
      c.root.rotation.set(-Math.atan(sf), h, Math.atan(sl));
      k.roll += (-clamp(m.ay / 26, -1, 1) * 0.055 - k.roll) * Math.min(1, dt * 8);
      k.pit += (clamp(-m.ax * 0.003, -0.034, 0.05) - k.pit) * Math.min(1, dt * 7);
      k.jolt = Math.max(0, k.jolt - dt * 3.4);
      c.body.rotation.set(-k.pit, 0, k.roll);
      c.body.position.y = Math.sin(k.jolt * 9.4) * k.jolt * 0.09 + (m.off ? (rnd() - 0.5) * 0.025 * Math.min(1, v / 20) : 0);
      c.setSteer(clamp((m.steer * 0.4) / (1 + v * 0.012) - clamp(m.b, -0.6, 0.6) * 0.95, -0.62, 0.62));
      c.spin(m.vf * dt);
      c.brake(m.brk > 0.2 ? 1 : 0);
      if (c.sunB) {
        const q = S.L.sun,
          a = Math.sin(-h),
          b = Math.cos(-h);
        c.sunB.position.x = (-q[0] * b - q[2] * a) * 0.75;
        c.sunB.position.z = (-q[2] * b + q[0] * a) * 0.75;
      }
      const far = k.me ? 0 : Math.abs(gapS(m, me.r));
      if (this.t < 0 || far > 130) {
        k.mark[0] = k.mark[1] = null;
        continue;
      }

      // прах, дим и следи от гуми
      const Sn = Math.sin(h),
        Cs = Math.cos(h),
        b = -m.dim.wb / 2,
        smoke = m.slip > 0.35 || m.spin > 0 || (m.dr && v > 11);
      if ((m.off && v > 6) || smoke)
        for (const s of [-0.8, 0.8])
          if (rnd() < dt * (k.me ? 46 : 18))
            this.dust.add(
              x + Sn * b + Cs * s,
              y + 0.15,
              z + Cs * b - Sn * s,
              m.vx * 0.25 + (rnd() - 0.5) * 1.5,
              0.5 + rnd(),
              m.vz * 0.25 + (rnd() - 0.5) * 1.5,
              0,
              m.off ? 1 : 0,
              m.off ? 1.3 : 1,
            );
      if (S.L.rain && v > 16 && rnd() < dt * (k.me ? 60 : 22))
        this.dust.add(
          x + Sn * b * 1.4 + Cs * (rnd() - 0.5) * 1.6,
          y + 0.2,
          z + Cs * b * 1.4 - Sn * (rnd() - 0.5) * 1.6,
          m.vx * 0.5,
          0.6 + rnd() * 0.8,
          m.vz * 0.5,
          0,
          0,
          0.42,
        );
      if (m.burn)
        for (let i = 0; i < (k.me ? 2 : 1); i++)
          this.dust.add(
            x + Sn * (b - 1) + Cs * (rnd() - 0.5),
            y + 0.35,
            z + Cs * (b - 1) - Sn * (rnd() - 0.5),
            m.vx * 0.55,
            rnd() * 1.5,
            m.vz * 0.55,
            1,
            0,
          );
      const mark = !m.off && v > 6 && (smoke || (m.brk > 0.5 && v > 16) || m.wheel > 0) ? clamp(0.25 + m.slip * 0.4, 0, 0.62) : 0;
      [-0.78, 0.78].forEach((s, i) => {
        if (!mark && !k.mark[i]) return;
        const dx = Sn * b + Cs * s,
          dz = Cs * b - Sn * s,
          dl = dx * Math.cos(m.rh) - dz * Math.sin(m.rh),
          ds = dx * Math.sin(m.rh) + dz * Math.cos(m.rh);
        const p = { x: x + dx, y: y - m.bank * dl + m.grade * ds - 0.012, z: z + dz, nx: Math.cos(m.vd), nz: -Math.sin(m.vd), a: mark },
          q = k.mark[i];
        if (!q) {
          k.mark[i] = { ...p, a: 0 };
          return;
        }
        if (Math.hypot(p.x - q.x, p.z - q.z) < 0.7) return;
        this.skid.seg(q, p, 0.13, mark);
        k.mark[i] = mark ? p : null;
      });
    }
    this.skid.flush();
    this.dust.tick(dt);
    if (this.traffic) {
      const f = this.flh || this.fl < 0.09 ? 1 : 0,
        k = (this.hi = (this.hi || 0) + (f - (this.hi || 0)) * Math.min(1, dt * 45));
      me.beam.material.color.setScalar(1 + k * 3.2);
      me.beam.scale.set(1 + k * 0.25, 1, 1 + k * 0.75);
      me.c.lamps(1 + k * 2);
      this.glow.set(this.view === 2 || this.view === 3 ? k * 0.35 : k);
      this.traffic.draw(me.r, this.t + 10, 1 + k * 5, this.camera.position, !me.r.done && this.view !== 4);
    }

    const m = me.r;
    me.eng?.set(m.rpm, m.thr, Math.abs(m.sp), m.slip + (m.spin > 0 ? 0.8 : 0), m.off && Math.abs(m.sp) > 2);
    // чуват се и двете най-близки чужди коли
    if ((this.voiceT = (this.voiceT || 0) - dt) < 0 && snd.on && !this.still) {
      this.voiceT = 0.5;
      const near = this.cars
        .filter(k => !k.me)
        .sort((a, b) => Math.abs(gapS(a.r, m)) - Math.abs(gapS(b.r, m)))
        .slice(0, 2);
      this.voices = this.voices.filter(v => near.includes(v.k) || (v.e.stop(), false));
      for (const k of near)
        if (!this.voices.some(v => v.k === k)) {
          const e = snd.engine(k.r.c.snd);
          if (e) this.voices.push({ k, e });
        }
    }
    for (const { k, e } of this.voices) {
      const r = k.r,
        d = Math.hypot(r.x - m.x, r.z - m.z),
        sd = (r.x - m.x) * Math.cos(this.cam.yaw) - (r.z - m.z) * Math.sin(this.cam.yaw);
      e.set(r.rpm, r.thr, Math.abs(r.sp), r.slip, false, clamp(1.1 - d / 46, 0, 0.75), clamp(-sd / 12, -0.8, 0.8));
    }
  }

  setView(v) {
    this.view = v;
    this.cam.y = null;
    this.cam.sky = this.cam.up = undefined;
  }

  // Изглед от капака или от шофьорското място: камерата е закачена за колата, главата леко залита
  ride(dt, view, kv) {
    const k = this.me,
      m = k.r,
      c = this.cam,
      cam = this.camera,
      root = k.c.root,
      inn = view === 3,
      e = inn ? eyeOf(k.id) : hoodOf(k.id),
      calm = this.G.calm,
      t = Math.min(1, dt * 7);
    c.x += ((calm ? 0 : clamp(m.ay / 30, -1, 1) * (inn ? -0.03 : -0.012)) - c.x) * t;
    c.z += ((calm ? 0 : clamp(-m.ax / 15, -1, 1) * (inn ? 0.026 : 0.01)) - c.z) * t;
    c.look += (clamp((m.yaw || 0) * 0.11, -0.17, 0.17) - (m.spin > 0 ? 0 : clamp(m.b, -0.6, 0.6) * 0.55) - c.look) * t; // поглежда към завоя, а при плъзгане натам, накъдето отива
    const f = (inn ? 57 : 60) + kv * (inn ? 7 : 13) + (m.burn ? 6 : 0),
      sk = c.shake * (inn ? 0.03 : 0.07) + (m.off ? 0.01 * Math.min(1, Math.abs(m.sp) / 25) : 0) + (calm ? 0 : kv * kv * (inn ? 0.0012 : 0.003)),
      j = () => (rnd() - 0.5) * sk;
    c.fov += (f - c.fov) * Math.min(1, dt * 5);
    root.updateMatrixWorld();
    cam.position.copy(root.localToWorld(tmp.set(e[0] + c.x + j(), e[1] + j(), e[2] + c.z)));
    this.head.rotation.set(inn ? -0.052 : -0.07, Math.PI + c.look, 0);
    cam.quaternion.copy(root.quaternion).multiply(this.head.quaternion);
    cam.fov = c.fov;
  }

  // Изглед от небето: като дрон над колата. Гледа накъдето отива пътят, а колкото по-бързо караш, толкова повече се вдига и изостава, за да се вижда напред
  sky(dt, kv) {
    const k = this.me,
      m = k.r,
      c = this.cam,
      cam = this.camera,
      P = this.P,
      S = v => v * v * (3 - 2 * v),
      e = this.t < 0 && !this.traffic ? S(clamp((-this.t - 0.5) / 3, 0, 1)) : 0;
    const to = P.h[P.at(m.i + Math.round((8 + Math.max(0, m.sp) * 0.42) / STEP))];
    c.sky = c.sky === undefined ? to : c.sky + wrapA(to - c.sky) * Math.min(1, dt * 3);
    c.up = c.up === undefined ? kv : c.up + (kv - c.up) * Math.min(1, dt * 1.6);
    // наклонът е такъв, че колата да стои под средата на екрана, над скоростта
    const u = c.up,
      H = 17 + u * 12 + e * 14,
      tilt = 0.98 - u * 0.35 + e * 0.25,
      D = H / Math.tan(tilt + 0.22),
      L = H / Math.tan(tilt) - D,
      s = Math.sin(c.sky),
      q = Math.cos(c.sky),
      sk = c.shake * 0.25,
      j = () => (rnd() - 0.5) * sk;
    cam.position.set(k.pos.x - s * D + j(), k.pos.y + H + j(), k.pos.z - q * D + j());
    cam.lookAt(tmp.set(k.pos.x + s * L, k.pos.y, k.pos.z + q * L));
    cam.fov = 56;
  }

  // Уредите и воланът отвътре
  dash() {
    const m = this.me.r,
      C = this.me.c.cabin,
      v = Math.round(Math.abs(m.sp) * 3.6);
    C.turn(clamp((m.steer * 1.7) / (1 + Math.abs(m.sp) * 0.014) - clamp(m.b, -0.6, 0.6) * 2.4, -1.9, 1.9));
    C.show(v, m.sp < -0.5 ? 'R' : m.c.snd.ev ? 'D' : m.gear, m.rpm, m.boost, m.burn);
  }

  // Камерата: отзад, близо и ниско, или по избрания изглед
  chase(dt, now) {
    const k = this.me,
      m = k.r,
      c = this.cam,
      cam = this.camera,
      v = Math.max(0, m.sp),
      kv = clamp(v / 88, 0, 1.15),
      calm = this.G.calm;
    const aim = m.spin > 0 || m.done ? m.vd : v > 3 ? k.yaw + wrapA(m.vd - k.yaw) * 0.72 : k.yaw;
    c.yaw += wrapA(aim - c.yaw) * Math.min(1, dt * (this.t < 0 ? 4 : 8.5));
    const f = 55 + kv * 15 + (m.burn ? 8 : 0);
    c.fov += (f - c.fov) * Math.min(1, dt * 4);
    c.shake *= Math.exp(-dt * 5.5);
    cam.up.set(0, 1, 0);
    const view = m.done || m.wreck ? 0 : this.view; // след финала и при удар колата се гледа отвън
    k.c.inside(view === 3);
    if (view === 3) this.dash();
    if (view === 4) return this.sky(dt, kv);
    if (view > 1) return this.ride(dt, view, kv);
    const away = view === 1 ? 1 : this.traffic ? 0.6 : 0; // между колите се гледа малко по-отвисоко, за да се вижда пътят пред теб
    if (m.done && !this.traffic) {
      // след финала обикаля колата
      this.orbit = (this.orbit ?? 0) + dt;
      const a = c.yaw + Math.PI + 2.5 * Math.min(1, this.orbit / 1.6) + (calm ? 0 : Math.sin(now * 0.00018) * 0.5),
        d = 6.4;
      let dx = Math.sin(a) * d,
        dz = Math.cos(a) * d;
      const C = Math.cos(m.rh),
        N = -Math.sin(m.rh),
        l = m.l + dx * C + dz * N,
        lim = this.S.wall - 0.8,
        o = l - clamp(l, -lim, lim); // да не влиза в стената
      dx -= C * o;
      dz -= N * o;
      cam.position.set(k.pos.x + dx, k.pos.y + 1.5, k.pos.z + dz);
      cam.lookAt(tmp.set(k.pos.x, k.pos.y + 0.55, k.pos.z));
      cam.fov = 44;
      return;
    }
    const q = this.t < 0 && !this.traffic ? clamp((-this.t - 0.5) / 3, 0, 1) : 0,
      e = q * q * (3 - 2 * q); // в началото слиза зад колата
    const D = 4.9 + kv * 0.55 + (m.burn ? 0.5 : 0) + clamp(m.ax, -10, 10) * 0.035 + e * 2.6 + away * 2.9,
      H = 1.62 + e * 0.7 + away * 1.25,
      yw = c.yaw + e * (calm ? 0.4 : 2.0);
    const sk = c.shake * 0.16 + (m.off ? 0.02 * Math.min(1, v / 25) : 0) + (calm ? 0 : kv * kv * 0.006 + (m.burn ? 0.01 : 0)),
      j = () => (rnd() - 0.5) * sk;
    const hy = k.pos.y + H;
    c.y = c.y === null ? hy : c.y + (hy - c.y) * Math.min(1, dt * 16);
    cam.position.set(k.pos.x - Math.sin(yw) * D + j(), c.y + j(), k.pos.z - Math.cos(yw) * D + j());
    const L = (8 + away * 3) * (1 - e);
    cam.lookAt(tmp.set(k.pos.x + Math.sin(yw) * L, k.pos.y + 1.02 - away * 0.1 - e * 0.4 + m.grade * L * 0.8, k.pos.z + Math.cos(yw) * L));
    cam.rotateZ(calm ? 0 : clamp(m.ay / 60, -0.5, 0.5) * -0.045);
    cam.fov = c.fov;
  }

  // Какво се показва накрая
  result() {
    if (this.traffic) {
      const T = this.traffic,
        score = Math.round(T.score);
      return {
        traffic: true,
        score,
        dist: T.dist,
        near: T.near,
        best: T.best,
        time: T.time,
        anti: T.anti,
        two: T.two,
        crash: !!this.crash,
        coins: Math.round(score / 45) * (T.two ? 2 : 1),
      };
    }
    if (this.net) {
      const end = k => (k.r.quit ? 0 : k.r.done),
        T = k => end(k) || (k.me ? 9e5 : 1e6),
        rows = this.cars
          .map(k => ({ k, name: k.name, car: k.r.c.name, me: k.me, t: T(k), done: !!end(k) }))
          .sort((a, b) => a.t - b.t || (this.o.slot ? 1 : -1)),
        place = rows.findIndex(r => r.me) + 1;
      return {
        net: true,
        gone: this.gone,
        cut: !!this.cut && !end(this.me),
        place,
        rows,
        time: end(this.me),
        lap: this.lapT.length ? Math.min(...this.lapT) : 0,
        coins: end(this.me) ? PRIZE[place - 1] : 0,
        top: Math.round(this.me.r.maxV * 3.6),
      };
    }
    const rows = this.cars
        .map(k => {
          const r = k.r,
            t = r.done || this.t + (this.goal - r.S) / Math.max(24, (r.S - 40) / Math.max(1, this.t));
          return { k, name: k.name, car: r.c.name, me: k.me, t, done: !!r.done };
        })
        .sort((a, b) => a.t - b.t),
      place = rows.findIndex(r => r.me) + 1;
    return {
      place,
      rows,
      time: this.me.r.done,
      lap: this.lapT.length ? Math.min(...this.lapT) : 0,
      coins: PRIZE[place - 1] || 0,
      top: Math.round(this.me.r.maxV * 3.6),
    };
  }

  quiet() {
    this.still = true;
    for (const k of this.cars) k.eng?.stop();
    for (const v of this.voices) v.e.stop();
    this.voices = [];
    this.me.eng = null;
  }

  dispose() {
    this.quiet();
    this.traffic?.dispose();
    this.glow?.dispose();
    for (const k of this.cars) {
      k.c.dispose();
      k.beam?.geometry.dispose();
      k.beam?.material.dispose();
    }
    this.S.dispose();
  }
}
