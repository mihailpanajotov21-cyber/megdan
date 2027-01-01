// Едно състезание: решетка, стъпки на физиката, съперници, камера, частици, финал
import { pace } from './units.js';
import * as THREE from 'three';
import { Racer, DT, LEAST, clamp, wrapA, gapS, things, drafts } from './race.js';
import { drive, rubber } from './ai.js';
import { makeCar, carOf, CARS, rivalsFor, bossCar, tame } from './cars.js';
import { STEP } from './track.js';
import { AUTOS } from './autos.js';
import { shade, beam, lights, BLOCKS, glow, tag, goldTag, makeDust, makeSkid } from './fx.js';
import { Spirit, Tape } from './spirit.js';
import { Line } from './line.js';
import { Traffic } from './traffic.js';
import { Police } from './police.js';
import { Demo } from './demo.js';
import { Ghost, pack } from './net.js';
import { eyeOf, hoodOf } from './cabin.js';
import { Watch } from './goals.js';
import { Slide, TIMES } from './slide.js';
import { makeJet } from './jet.js';
import { makeRide, rideOf } from './rides.js';
import { Lesson } from './lesson.js';
import { t as tr } from './lang.js';
import { clock } from './hud.js';

export const VIEWS = ['Отзад близо', 'Отзад отдалече', 'От капака', 'От шофьорското място', 'От небето'];
const sum = L => L.reduce((a, b) => a + b, 0);
export const PRIZE = [500, 350, 250, 180, 130, 100, 80, 60];
// Сам: първото място носи толкова на съперник по трудности, плюс още три пъти по толкова; следващите места са част от него
export const PER_RIVAL = [30, 60, 120];
const SHARE = [1, 0.7, 0.5, 0.36, 0.26, 0.2, 0.16, 0.12];
export const soloPay = (lvl, rivals, place = 1) =>
  rivals < 1 ? ALONE : Math.round((PER_RIVAL[lvl] * (3 + rivals) * (SHARE[place - 1] || 0)) / 5) * 5;
// Срещу изтребителя: милята е три пъти по-кратка от друго трасе, затова и парите са толкова
export const jetPay = (lvl, place = 1) => [40, 80, 160][lvl] / (place > 1 ? 4 : 1);
export const ALONE = 60; // сам на пистата не печели от място
// Нулевият е най-бързият и винаги участва. Имената са еднакви на двата езика
export const NAMES = ['Grandpa Pencho', 'Big Mike', 'Crazy Carl', 'Tyler', 'Ashley', 'Madison', 'Brandon', 'Jessica'];
// Кои са съперниците: n-1 разбъркани и накрая Grandpa Pencho
export const crew = n => (n < 1 ? [] : [...shuffle(NAMES.map((_, i) => i).slice(1)).slice(0, n - 1), 0]);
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
  // o.view: изглед от VIEWS; за купа o.who кои са съперниците, o.cars с какви коли и o.pace колко е бърз всеки
  // o.trial: „Рекорди“, каране { name, time, car, tune, d }, което се гони
  // онлайн: o.net е връзката, o.grid решетката [{ id място в стаята или bot номер, car, tune, name, cls, me }], o.run състезанието в online.js, o.claim() поемам компютърните съперници, o.rule: eq равни или real истински
  constructor(G, S, o) {
    this.G = G;
    this.S = S;
    this.o = o;
    this.P = S.P;
    this.traffic = S.cfg.mode === 'traffic' ? new Traffic(S) : null;
    this.slide = S.cfg.mode === 'drift' ? new Slide(o.time ?? TIMES[0]) : null;
    this.learn = o.learn ? new Lesson(o.learn === 'keys') : null;
    this.laps = S.P.closed && !this.learn ? S.cfg.laps : 0;
    this.line = S.P.line * STEP;
    this.goal = this.traffic || this.slide || this.learn ? Infinity : S.P.closed ? this.line + this.laps * S.P.len : S.P.end * STEP;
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
    this.dust = makeDust(S.scene, 1 - 0.58 * (S.L.night || 0), S.L.snow);
    this.skid = makeSkid(S.scene, S.L.snow);
    this.lapT = [];
    this.lapS = []; // кога започва всяка обиколка
    this.lapAt = 0;
    this.fl = 9; // колко време е минало от присветването

    this.net = o.net || null;
    if (this.net) {
      // всички телефони редят колите еднакво: grid е решетката, която е раздал домакинът
      o.grid.forEach((q, i) => {
        const k = this.add(q.car, i, {
          name: q.name,
          me: q.me,
          tune: q.tune,
          up: q.me && o.rule === 'real' ? o.up : undefined,
          cls: q.cls,
          suit: SUITS[i],
          lod: !q.me && o.grid.length > 3,
        });
        k.ms = q.ms || 0; // значката му от Mastery
        k.rk = q.rk ?? -1; // рангът му в Ranked
        k.seat = q.id; // мястото на човека в стаята
        k.bot = q.bot; // поредният номер на компютърния съперник
        k.r.man = q.bot === undefined;
        k.r.boss = !!q.boss;
        if (q.me) this.me = k;
        else k.ghost = new Ghost(k.r);
        if (k.seat !== undefined && !q.me) {
          k.tag = q.days >= 365 ? goldTag(q.name, q.days) : tag(q.name, q.rk, q.ms && [q.car, q.ms]); // година поред: златна табелка
          S.scene.add(k.tag);
        }
      });
      this.host = false; // аз ли карам компютърните съперници: казва го lead()
      this.silent = 0; // от колко секунди няма вест за тях
      this.bots = this.cars.filter(k => k.bot !== undefined).sort((a, b) => a.bot - b.bot);
      this.racers = this.cars.map(k => k.r);
      if (this.me) G.snd.warm(this.me.r.c.id, new Set(this.cars.filter(k => !k.me).map(k => k.r.c.id)));
      this.voices = [];
      this.lineOn(!!o.line);
      this.t = -9;
      this.zero = 0; // моментът на „Давай!“ по моя часовник, идва от домакина
      return;
    }
    const n = this.traffic || this.slide || S.cfg.jet ? 0 : o.rivals,
      who = o.who || crew(n);
    (o.cars ? o.cars.map((id, i) => (who[i] ? carOf(id) : bossCar(o.cars.map(carOf)))) : rivalsFor(o.car, n, c => G.fleet.by[c.id])).forEach((c, i) => {
      this.add(c.id, i, { name: NAMES[who[i] % NAMES.length], suit: SUITS[i % SUITS.length], lod: true, cls: c.cls, ride: o.ride }).r.boss = !who[i];
    });
    if (o.pace)
      this.cars.forEach((k, i) => {
        k.r.pace = o.pace[i];
      });
    if (S.cfg.jet) this.fighter();
    this.me = this.add(o.car, n, { name: tr('Ти'), me: true, tune: o.tune, up: o.up, suit: '#c2281d' });
    if (S.cfg.jet) this.me.r.put(this.line - 13, -3.5, 0);
    this.me.r.man = true;
    if (this.traffic) {
      this.me.r.put(222, -2, LEAST); // малко след портала на 200 м
      this.me.r.boost = 0.3;
      this.me.c.root.add((this.glow = glow()));
      if (S.cfg.cop) this.police = new Police(S, G, this.me.r.c.v);
      if (o.demo) this.demo = new Demo(this); // урокът: играта кара сама и показва
    }
    this.racers = this.cars.map(k => k.r);
    G.snd.revOff?.();
    G.snd.warm(o.car, new Set(this.cars.filter(k => !k.me).map(k => k.r.c.id)));
    this.voices = [];
    this.lineOn(!!o.line);
    this.watch = new Watch(this); // мисии и задача за деня
    if (this.traffic || this.slide || this.learn) return;
    this.tape = new Tape(); // карането се записва: ако е рекорд, следващия път ще е призрак
    if (o.trial) {
      // сам, с начертаната линия и колата на рекордьора
      this.trial = o.trial;
      this.runs = []; // времената на обиколките със записите им
      this.lineOn(true);
      this.spirit = new Spirit(G.fleet, S, o.trial, o.car, this.laps ? this.line : 0);
      this.spirit.off = !!o.still; // „Призрак: Спрян“
      if (this.laps) {
        // моята кола като призрак е готова отрано: бия ли рекорда, следващата обиколка гоня нея
        this.fresh = new Spirit(G.fleet, S, { car: o.car, tune: o.tune, d: new Float32Array(8), time: 0 }, o.car, this.line);
        this.fresh.c.root.visible = false;
      }
      this.named();
      if (this.laps) this.tape = null; // тук се записва всяка обиколка поотделно
    } else if (o.ghost) this.spirit = new Spirit(G.fleet, S, o.ghost, o.car);
  }

  // Изтребителят е като всяка друга кола в подреждането, само че се кара сам
  fighter() {
    const J = makeJet(this.S, this.G.snd, this.o.lvl, this.G.fleet.by.tenekiata.dim, carOf('tenekiata')),
      { r, c } = J;
    this.S.scene.add(c.root);
    r.bit = 1;
    this.jet = { id: 'jet', jet: J, c, r, name: tr('Изтребителят'), me: false, roll: 0, pit: 0, pos: new V3(r.x, r.y, r.z), yaw: 0, px: r.x, py: r.y, pz: r.z, ph: 0, mark: [null, null] };
    this.cars.push(this.jet);
  }

  add(id, slot, o) {
    if (!this.G.fleet.by[id]) id = 'vihren'; // непозната или несвалена кола
    const { fleet, snd } = this.G,
      S = this.S,
      dark = S.L.rain || S.L.night;
    // ride: „Возилото на седмицата“, под него е пак Tin Can
    const D = fleet.by[id].dim,
      c = o.ride ? makeRide(o.ride, D, { light: this.G.low }) : makeCar(fleet, id, { suit: o.suit, helmet: o.suit, tune: o.tune, lod: o.lod, cabin: o.me, light: this.G.low }),
      q = tame(carOf(id), o.cls ?? carOf(id).cls),
      r = new Racer(o.ride ? { ...q, name: rideOf(o.ride).name } : q, c.dim || D, S, slot, o.up);
    c.root.rotation.order = 'YXZ';
    const sh = shade(fleet, c, id, dark ? 0.25 : 0.5);
    if (o.ride) for (const m of sh.children) m.scale.set((m.scale.x * c.dim.W) / 1.95 / c.root.scale.x, 1, (m.scale.z * c.dim.L) / 4.1 / c.root.scale.x);
    c.lamps(dark ? 1 : 0.15);
    const light = dark ? beam() : null;
    if (light) c.root.add(light);
    // между колите фаровете ти светят само по тъмно: денем пътят се вижда и без тях
    const lit = dark && (!S.cfg.loop || S.L.rain || S.L.night > 0.6);
    if (light) light.visible = lit;
    if (light && S.L.snow) light.material.color.setScalar(0.4); // по белия сняг светлината се вижда и без това
    S.scene.add(c.root);
    const k = {
      id,
      c,
      r,
      beam: light,
      lit,
      name: o.name,
      me: !!o.me,
      roll: 0,
      pit: 0,
      pos: new V3(),
      yaw: r.h,
      px: r.x,
      py: r.y,
      pz: r.z,
      ph: r.h,
      mark: [null, null],
    };
    if (o.tune?.smk !== undefined) {
      // цветен пушек при дрифт, наградата за 120 дни; 8 е дъга
      k.smoke = o.tune.smk < 8 ? o.tune.smk / 8 : 0;
      k.smokeV = o.tune.smk < 8 ? 0 : 0.3;
    }
    k.pos.set(r.x, r.y, r.z); // камерата гледа колата още от първия кадър
    r.bit = 1 << this.cars.length;
    if (o.me) k.eng = snd.engine(id);
    this.cars.push(k);
    return k;
  }

  // Човекът, който е най-близо до компютърния съперник: според него кара той
  closest(m) {
    let b = this.me.r,
      d = 1e9;
    for (const k of this.cars) {
      const q = Math.abs(k.r.S - m.S);
      if (k.bot === undefined && !k.r.out && !k.r.done && q < d) {
        b = k.r;
        d = q;
      }
    }
    return b;
  }

  // Подреждане: първо финиширалите по време, после по изминат път
  order() {
    return this.cars
      .filter(k => !k.r.out || k.r.done)
      .sort((a, b) => (a.r.done && b.r.done ? a.r.done - b.r.done : a.r.done ? -1 : b.r.done ? 1 : b.r.S - a.r.S));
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
    if (this.n++ % 4 === 0 && go)
      for (const k of this.cars) if (!k.me && !k.ghost && !k.jet) drive(k.r, this.racers, lvl, dt * 4, (k.who = this.net ? this.closest(k.r) : me));
    if (this.auto) {
      if (go && this.n % 4 === 1) drive(me, this.racers, 2, dt * 4);
    } else {
      if (this.demo && go && !this.crash) this.demo.step(dt);
      const i = this.demo ? this.demo.inp : input.out;
      if (this.demo) input.held = { l: i.s > 0.2, r: i.s < -0.2, g: !!i.g, b: !!i.b, n: !!i.n };
      me.inp.s = i.s;
      me.inp.g = i.g;
      me.inp.b = i.b;
      me.inp.n = i.n;
      me.inp.d = i.d;
    }

    if (go && this.tape && !me.done) this.tape.add(me);
    for (const k of this.cars) {
      const r = k.r;
      if (k.ghost) {
        if (go) k.ghost.step(dt, this.t - this.acc);
        continue;
      }
      r.rev = !go ? (k.me ? r.inp.g * 0.9 : 0.5 + 0.5 * Math.sin(this.t * 6 + r.bit)) : 0;
      r.step(dt, { go: go || !!this.traffic, hands: k.me, me: k.jet && me, rubber: k.me || k.jet || !go ? 0 : rubber(r, k.who || me, lvl) });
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
          this.thing(k);
          if (this.net) this.net.send('v', this.S.things.indexOf(e)); // по-старите версии чакат това съобщение
        }
      }
      drafts(this.racers, dt);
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
      for (const a of this.demo ? [] : this.watch.road(dt, me, this.traffic, ev, { flash: look && this.seen === 2 })) {
        hud.award(a);
        snd.coins();
      }
      if (this.police && !this.crash) for (const e of this.police.step(dt, me, this.traffic)) this.cop(e);
      const B = this.police?.block;
      if (B?.told && !this.crash) {
        // стрелката сочи дупката спрямо това къде си сега, и стои, докато стигнеш до нея
        const l = B.open.reduce((a, q) => (Math.abs(q - me.l) < Math.abs(a - me.l) ? q : a)) - me.l;
        hud.aim(Math.abs(l) < 0.9 ? 0 : l > 0 ? -90 : 90, B.d > 25);
      }
    } else if (this.traffic) {
      this.traffic.step(dt, me, true); // след удара другите карат нататък
      this.police?.step(dt, me, this.traffic, true);
    }

    if (this.watch && go && me.dr && me.sp > 11 && !me.done) this.watch.s.drift += dt;

    if (this.slide && go && !me.done) this.skate(dt, me);
    if (this.learn && go && !me.done) this.teach(dt, me);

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
          if (k.me) {
            // точно кога е минала линията, а не до кадър
            const now = (this.net ? this.t - this.acc : m.t) - (m.S - this.line - l * this.P.len) / Math.max(1, m.sp),
              q = now - this.lapAt;
            if (l > 0) this.lapT.push(q);
            if (l > 0) hud.lap(l, this.laps, q, Math.min(...this.lapT) === q && l > 1);
            this.lapAt = now;
            this.lapS[Math.max(0, l)] = now;
            if (this.trial) this.lapped(l, now, q);
          }
          k.lap = l;
        }
      }
      if (!m.done && m.S >= this.goal && !k.ghost) this.finish(k, this.net ? this.t - this.acc : m.t);
    }
  }

  // Какво направи полицията
  cop(e) {
    const { snd, hud, buzz } = this.G,
      m = this.me.r,
      T = this.traffic,
      gain = (n, text) => {
        T.score += n;
        T.extra += n;
        m.boost = Math.min(1, m.boost + 0.3);
        hud.bonus(n, text);
        snd.coins();
      };
    if (e.k === 'start') hud.say(tr('Полицията те гони!'), 2.2);
    else if (e.k === 'star') {
      hud.star();
      snd.beep(660, 0.12, 0.12);
    } else if (e.k === 'block') {
      hud.sign(tr('Блокада напред'), 0, 3);
      hud.way = true;
      snd.beep(880, 0.18, 0.14, 'square');
    } else if (e.k === 'pass') gain(e.pts, tr('Мина блокадата'));
    else if (e.k === 'lost') gain(e.pts, tr('Избяга им'));
    else if (e.k === 'smash') {
      const d = Math.abs(e.d);
      if (d < 60) snd.hit(clamp(1.1 - d / 60, 0.15, 0.9));
      if (d < 25) this.cam.shake = Math.max(this.cam.shake, 0.35);
      const p = this.at(e.d, e.l);
      for (let i = 0; i < 22; i++) this.dust.add(p.x + (rnd() - 0.5) * 2, p.y + 0.5, p.z + (rnd() - 0.5) * 2, m.vx * 0.6 + (rnd() - 0.5) * 8, 1 + rnd() * 4, m.vz * 0.6 + (rnd() - 0.5) * 8, i % 3 ? 0 : 1, 0, 1.2);
      T.prize = (T.prize || 0) + e.coins;
      T.score += e.pts;
      T.extra += e.pts;
      m.boost = Math.min(1, m.boost + 0.3);
      hud.bonus(e.coins, tr('Полицай се блъсна'), true);
      snd.coins();
    } else if (e.k === 'bump') {
      this.spark(m.x + Math.cos(m.rh) * e.sg * 0.95, m.y + 0.5, m.z - Math.sin(m.rh) * e.sg * 0.95, m, 9);
      this.cam.shake = Math.max(this.cam.shake, 0.3 + e.p * 0.5);
      buzz(35);
      snd.hit(e.p);
    } else if (e.k === 'slam') this.road(e);
    else if (e.k === 'spikes') {
      hud.sign(tr('Шипове напред'), null, 4);
      snd.beep(990, 0.1, 0.16, 'square');
      snd.beep(990, 0.1, 0.16, 'square', 0.16);
    } else if (e.k === 'flat') {
      hud.e.near.replaceChildren();
      hud.say(tr('Спукани гуми!'), 2.2);
      this.cam.shake = Math.max(this.cam.shake, 0.9);
      this.spark(m.x, m.y + 0.2, m.z, m, 26);
      buzz(120);
      snd.shatter();
      snd.hit(0.7);
    } else if (e.k === 'fixed') hud.say(tr('Гумите пак държат'), 1.4);
    else if (e.k === 'bust') {
      this.crash = this.busted = true;
      this.flh = false;
      m.done = m.t;
      m.wreck = true;
      m.sp *= 0.5;
      this.over = 2.6;
      hud.finish(0, tr('Арестуваха те!'));
      buzz(120);
    }
  }
  // място на пътя: d метра напред от мен, l наляво от средата
  at(d, l) {
    const f = (this.me.r.s + d) / STEP,
      i = Math.floor(f);
    return this.S.at(this.P.at(i), l, 0.02).lerp(this.S.at(this.P.at(i + 1), l, 0.02), f - i);
  }

  // Обучението: показва стъпката и чака да я направиш
  teach(dt, me) {
    const L = this.learn,
      { hud, snd } = this.G,
      e = L.step(dt, me);
    if (e === 'step') hud.teach(L.text(), L.i + 1, L.n, L.now.look);
    else if (e === 'ok') {
      hud.teach();
      hud.say(tr('Точно така!'), 0.9);
      snd.pick();
    } else if (e === 'end') {
      me.done = this.t;
      this.over = 1.4;
      hud.finish(0, tr('Готово!'));
      snd.coins();
    }
    if (L.now && !L.ok) hud.taught(L.part);
  }
  // Нивото за плъзгане: точките и времето
  skate(dt, me) {
    const L = this.slide,
      { hud, snd } = this.G,
      tell = q => {
        if (q?.e === 'up') {
          hud.say('×' + q.k, 0.7);
          snd.pick();
        } else if (q?.pts) {
          hud.bank(q.pts, q.e === 'lost');
          snd.coins();
        }
      };
    tell(L.step(dt, me, me.wall && me.wall.vn > 1.2));
    const left = Math.ceil(L.time - this.t);
    if (left <= 5 && left > 0 && left !== this.tock) {
      this.tock = left;
      snd.beep(420, 0.1, 0.12);
    }
    if (this.t < L.time) return;
    if (L.sum) tell(L.close('bank', 1));
    me.done = this.t;
    this.over = 2.4;
    hud.finish(0, tr('Времето изтече!'));
    snd.beep(700, 0.35, 0.14, 'triangle');
  }

  // Най-бързата линия на пътя: в „Рекорди“ винаги, другаде по избор
  lineOn(on) {
    if (this.traffic || this.slide || this.learn || (this.trial && !on)) return;
    if (on && !this.path) this.path = new Line(this.S, this.me.r);
    if (this.path) this.path.off = !on;
  }
  // Табелката над колата, която гоня: чия е и за колко време
  named() {
    if (this.label) {
      this.label.removeFromParent();
      this.label.material.map.dispose();
      this.label.material.dispose();
    }
    this.label = tag((this.trial.name || tr(this.o.vs ? 'Ти' : 'Твоят рекорд')) + ' ' + clock(this.trial.time, 2));
    this.S.scene.add(this.label);
  }
  // Нов рекорд: записва се веднага и от следващата обиколка гоня него
  record(time, tape) {
    const got = this.o.best(time, tape),
      d = Float32Array.from(tape.d);
    this.won = (this.won || 0) + got;
    this.trial = { time, car: this.o.car, tune: this.o.tune, d };
    if (this.fresh) {
      this.fresh.off = this.spirit.off;
      this.spirit.dispose();
      this.spirit = this.fresh;
      this.fresh = null;
    }
    if (this.laps) {
      this.spirit.load(d, time);
      this.named();
    } // от точка до точка карането свърши и победената кола си остава със своята табелка
    this.G.hud.topLap(time, got);
  }

  // „Рекорди“: мина стартовата линия в момента now, предишната обиколка е за q
  lapped(l, now, q) {
    if (l > 0) {
      this.runs.push({ time: q, tape: this.tape });
      if (q < this.trial.time) this.record(q, this.tape);
    }
    this.from = now;
    this.tape = l < this.laps ? new Tape(now, this.line + l * this.P.len) : null;
    this.spirit.j = 0;
  }
  // Време и изминато, с които се сравнява призракът: от началото на карането, а в „Рекорди“ от началото на обиколката
  mark() {
    const m = this.me.r,
      t = m.done || this.t < 0 ? this.t : m.t + this.acc;
    return this.trial && this.laps
      ? [this.from === undefined ? -9 : t - this.from, m.S - this.line - Math.max(0, this.me.lap || 0) * this.P.len]
      : [t, m.S];
  }

  finish(k, t) {
    const m = k.r;
    m.done = t || 0.01;
    m.park = this.count;
    k.place = ++this.count;
    if (this.net) this.net.send('f', k.me ? [t] : [t, k.bot, this.o.run.no, this.o.run.term]);
    if (!k.me) return;
    if (this.net) {
      // резултатът излиза веднага, а времената на другите се дописват, когато финишират
      this.G.hud.finish(0, tr('Финал!'));
      this.G.snd.beep(700, 0.35, 0.14, 'triangle');
      this.over = 1.8;
      return;
    }
    this.over = 2.6;
    if (this.trial && !this.laps) {
      this.runs.push({ time: m.done, tape: this.tape });
      if (m.done < this.trial.time) this.record(m.done, this.tape);
    }
    this.G.hud.finish(k.place);
    this.G.snd.beep(k.place === 1 ? 880 : 520, 0.35, 0.14, 'triangle');
    if (k.place === 1) this.G.snd.beep(1175, 0.5, 0.12, 'triangle', 0.22);
  }

  seat(id) {
    return this.cars.find(k => k.seat === id);
  }
  // Съобщение от друг телефон; from е мястото на човека в стаята
  hear(k, v, from) {
    if (k === 's') {
      if (v?.[0] < this.t + 3) this.seat(from)?.ghost?.take(v);
    } // по-напред от сега е закъсняло от миналото състезание
    else if (k === 'b') {
      this.silent = 0;
      v.forEach((p, i) => this.bots[i]?.ghost?.take(p));
    } else if (k === 'f') {
      const c = v[1] === undefined ? this.seat(from) : this.bots[v[1]];
      if (!c || c.r.done) return;
      c.r.done = v[0];
      c.r.park = this.count++;
      if (!this.me.r.done) this.G.hud.say(tr('{0} финишира', c.name), 2);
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
  // Някой го няма. why: какво е станало; cut: прекъсната връзка
  left(id, why, cut) {
    const k = this.seat(id);
    if (!k || k.r.out) return;
    this.hide(k);
    this.empty(why, cut);
  }
  hide(k) {
    // без съобщения стои на място, невидима и без удари
    k.r.out = true;
    k.r.sp = 0;
    k.ghost = new Ghost(k.r);
    k.c.root.visible = false;
    if (k.tag) k.tag.visible = false;
  }
  // Останал ли е изобщо някой, с когото да се карам
  empty(why, cut) {
    if (!this.me.r.done && why) this.G.hud.say(why.replace(/\.$/, ''), 2.5);
    if (this.gone || this.cars.some(k => !k.me && (!k.r.out || k.r.done))) return;
    this.gone = why;
    this.cut = cut;
    if (!this.me.r.done) this.over = 2.6;
  }
  // Моята връзка прекъсна: другите вече не се виждат
  alone(why) {
    for (const k of this.cars) if (!k.me && !k.r.done && !k.r.out) this.hide(k);
    this.empty(why, true);
  }
  // Поемам компютърните съперници оттам, където са, или ги предавам на друг телефон
  lead(on) {
    if (this.host === on) return;
    this.host = on;
    this.silent = 0;
    for (const k of this.bots) {
      if (k.r.done) continue;
      if (on && k.ghost?.p) k.r.sp = k.ghost.p[5]; // докато е мълчал предишният, са стояли на място
      k.ghost = on ? null : new Ghost(k.r);
      k.r.ai = undefined;
    }
  }
  // Който ги кара, мълчи: поема ги първият по място, а ако и той мълчи, след секунда следващият
  listen(dt) {
    if (this.host || !this.bots.some(k => !k.r.done)) return;
    const { boss } = this.o.run,
      before = this.cars.filter(k => k.seat < this.me.seat && k.seat !== boss && !k.r.out && k.ghost?.p && k.ghost.age < 1.5).length;
    if ((this.silent += Math.min(dt, 0.1)) > 2 + before) this.o.claim();
  }

  // Кои коли отпред спират светлината от фаровете: шестте най-близки
  block6(out) {
    const m = this.me.r,
      a = wrapA(m.h - m.rh),
      L = [];
    const add = (d, l, len, w) => {
      const z = d - len / 2 - 1.9;
      if (z > 0.4 && z < 92 && Math.abs(l - m.l) < 9) L.push([(l - m.l) * Math.cos(a) - d * Math.sin(a), z, w / 2]);
    };
    for (const c of this.traffic.list) if (!c.bye || c.bye > 1.3) add(c.d, c.l, AUTOS[c.t].L, AUTOS[c.t].w);
    if (this.police) for (const o of this.police.bodies()) add(o.d, o.l, o.L, o.w);
    L.sort((p, q) => p[1] - q[1]);
    for (let i = 0; i < BLOCKS; i++) L[i] ? out[i].set(...L[i]) : out[i].set(0, -1, 0);
  }

  // Взета вихрушка
  thing(k) {
    const m = k.r,
      d = this.dust;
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
      this.G.snd.pick();
      this.G.hud.got();
      if (this.watch) this.watch.s.pick++;
    }
  }

  // Случки между колите на магистралата
  road(e) {
    const { snd, hud } = this.G,
      m = this.me.r;
    if (e.k === 'gate') {
      if (e.pts) hud.near(e.pts, 0, false, true);
    } else if (e.k === 'by') snd.by(clamp(1.15 - e.gap / 4.6, 0.2, 1), e.sg);
    else if (e.k === 'near') {
      snd.pass();
      hud.near(e.pts, e.combo, e.hair);
    } else if (e.k === 'slow') {
      snd.pass();
      hud.slow();
    } else if (e.k === 'horn') snd.horn();
    else {
      this.spark(m.x + Math.cos(m.rh) * e.sg * 0.95, m.y + 0.5, m.z - Math.sin(m.rh) * e.sg * 0.95, m, e.k === 'crash' ? 34 : e.k === 'slam' ? 24 : 9);
      this.cam.shake = Math.max(this.cam.shake, e.k === 'crash' ? 1.6 : e.k === 'slam' ? 0.5 + e.p * 0.7 : 0.4);
      this.G.buzz(e.k === 'crash' ? 180 : e.k === 'slam' ? 110 : 30);
      snd.hit(e.k === 'crash' ? 1 : e.p);
      if (e.k === 'slam')
        for (let i = 0; i < 16; i++) this.dust.add(m.x + (rnd() - 0.5) * 2, m.y + 0.4, m.z + (rnd() - 0.5) * 2, m.vx * 0.6 + (rnd() - 0.5) * 7, 1 + rnd() * 3, m.vz * 0.6 + (rnd() - 0.5) * 7, 0, 0, 1.2);
      if (e.k === 'crash') {
        this.crash = true;
        this.flh = false;
        m.done = m.t;
        m.wreck = true;
        // колата не се върти: губи скоростта си, опира в другата и спира направо с блокирали гуми
        m.sp = Math.min(m.sp * 0.45, e.c.d > 0 ? Math.max(3, e.c.v * e.c.dir - 0.5) : 1e9);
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
        const at = Math.max(0, t - this.acc);
        this.sent = t;
        this.net.send('s', pack(this.me.r, at));
        if (this.host && this.bots.length && (this.odd = !this.odd))
          this.net.send('b', [this.o.run.no, this.o.run.term, ...this.bots.map(k => pack(k.r, at))]);
      }
      if (t > 0.2) this.listen(dt);
      this.acc = Math.min(this.acc + dt, 0.4);
      if (t > 4 && !this.gone && !this.me.r.done)
        for (const k of this.cars)
          if (k.seat !== undefined && k.ghost && !k.r.done && !k.r.out && (!k.ghost.p || k.ghost.age > 2)) {
            this.G.hud.say(tr('Връзката с {0} се губи', k.name), 0.4);
            break;
          }
    } else {
      this.t += dt;
      this.acc = Math.min(this.acc + dt, 0.1);
    }
    this.countdown();
    while (this.acc >= DT) {
      this.tick(DT);
      this.acc -= DT;
    }
    if (this.P.loop) this.wrap(this.P.loop);
    this.pose(dt, this.acc / DT);
    if (this.jet) this.cam.shake = Math.max(this.cam.shake, this.jet.jet.look(this.t, this.me.r, this.cam.yaw, this.over > 0 && this.over < 0.8));
    this.path?.step(this.me.r, this.view);
    this.spirit?.step(this.mark()[0], this.me.pos);
    if (this.label) {
      // името над колата на рекордьора
      const o = this.spirit.c.root,
        d = o.position.distanceTo(this.camera.position),
        h = clamp(d * 0.052, 0.42, 4.6);
      this.label.visible = o.visible && d > 5 && d < 260;
      this.label.scale.set(h * this.label.k, h, 1);
      this.label.position.set(o.position.x, o.position.y + 1.55 + h * 0.75, o.position.z);
    }
    this.S.update(this.t + 10);
    this.chase(dt, now);
    this.S.view(this.camera);
    if (this.S.rain) this.S.rain.vl.value.set(this.me.r.vx, 0, this.me.r.vz);
    if (this.over > 0 && (this.over -= dt) <= 0) this.ended = true;
  }

  // Пътят е без край
  wrap(T) {
    const m = this.me.r;
    if (m.s > T + 260) this.back(T);
    else if (m.sp < 0 && m.s < 120) this.back(-T); // на заден ход от самото начало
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
      // между колите каросерията се накланя навън от завоя, както в живота
      k.roll += ((m.wheels != null ? clamp(m.ay / 24, -1, 1) * 0.04 : -clamp(m.ay / 26, -1, 1) * 0.055) - k.roll) * Math.min(1, dt * (m.wheels != null ? 6 : 8));
      k.pit += (clamp(-m.ax * 0.003, -0.03, 0.03) - k.pit) * Math.min(1, dt * 7); // спира: носът кляка; ускорява: вдига се
      c.body.rotation.set(k.pit, 0, k.roll);
      c.body.position.y = m.off ? (rnd() - 0.5) * 0.025 * Math.min(1, v / 20) : 0;
      c.setSteer(m.wheels != null ? clamp(m.wheels * 1.3, -0.62, 0.62) : clamp((m.steer * 0.4) / (1 + v * 0.012) - clamp(m.b, -0.6, 0.6) * 0.95, -0.62, 0.62));
      c.spin(m.vf * dt);
      c.live?.();
      if (c.old?.g.visible) c.old.move(dt, { steer: m.steer, ax: m.ax, ay: m.ay, v });
      c.brake(m.brk > 0.2 ? 1 : 0);
      if (c.sunB) {
        const q = S.L.sun,
          a = Math.sin(-h),
          b = Math.cos(-h);
        c.sunB.position.x = (-q[0] * b - q[2] * a) * 0.75;
        c.sunB.position.z = (-q[2] * b + q[0] * a) * 0.75;
      }
      if (!k.me) {
        // минаваш ли през нея, или е между теб и камерата, прозира
        const dx = x - me.pos.x,
          dz = z - me.pos.z,
          sn = Math.sin(me.yaw),
          cs = Math.cos(me.yaw),
          s = dx * sn + dz * cs,
          l = Math.abs(dx * cs - dz * sn);
        const back = this.view < 2 && this.t > 0 && !me.r.done ? 9.5 : 4.6; // отзад до камерата, но само докато тя е там
        const clear =
            me.r.done || this.t < 0
              ? 1
              : Math.max(clamp((l - 1.75) / 0.4, 0, 1), s > 0 ? clamp((s - 4.6) / 2.4, 0, 1) : clamp((-s - back) / 2.5, 0, 1)),
          f = (k.fade ??= 1);
        k.fade = f + (0.26 + 0.74 * clear - f) * Math.min(1, dt * 12);
        c.fade(k.fade > 0.985 ? 1 : k.fade);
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
          for (let q = 0; q < (k.smoke != null && !m.off ? 3 : 1); q++)
            if (k.smoke != null && !m.off ? k.me || q < 1 : rnd() < dt * (k.me ? 46 : 18))
            this.dust.add(
              x + Sn * b + Cs * s - m.vx * dt * (q / 3),
              y + 0.15,
              z + Cs * b - Sn * s - m.vz * dt * (q / 3),
              m.vx * 0.25 + (rnd() - 0.5) * 1.5,
              0.5 + rnd(),
              m.vz * 0.25 + (rnd() - 0.5) * 1.5,
              0,
              m.off ? 1 : k.smoke != null ? 2 + ((k.smoke + (k.smokeV || 0) * this.t) % 1) : 0,
              m.off ? 1.3 : 1,
            );
      if ((S.L.rain || S.L.snow) && v > 16 && rnd() < dt * (k.me ? 60 : 22))
        this.dust.add(
          x + Sn * b * 1.4 + Cs * (rnd() - 0.5) * 1.6,
          y + 0.2,
          z + Cs * b * 1.4 - Sn * (rnd() - 0.5) * 1.6,
          m.vx * 0.5,
          0.6 + rnd() * 0.8,
          m.vz * 0.5,
          0,
          S.L.snow ? 1 : 0,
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
    for (const k of this.cars)
      if (k.tag?.parent && !k.r.out) {
        // името стои над колата и остава четливо отдалече
        const d = k.pos.distanceTo(this.camera.position),
          h = clamp(d * 0.052, 0.42, 4.6);
        k.tag.visible = d > 5 && d < 190;
        k.tag.scale.set(h * k.tag.k, h, 1);
        k.tag.position.set(k.pos.x, k.pos.y + 1.55 + h * 0.75, k.pos.z);
      }
    this.skid.flush();
    this.dust.tick(dt);
    if (this.traffic) {
      const f = this.flh || this.fl < 0.09 ? 1 : 0,
        k = (this.hi = (this.hi || 0) + (f - (this.hi || 0)) * Math.min(1, dt * 45));
      // присветва с дългите: тесни и далече напред, а обикновените остават каквито са; колите отпред хвърлят сянка
      if (!me.long) {
        me.c.root.add((me.long = lights()));
        me.beam.visible = false;
      }
      if ((me.long.visible = me.lit || k > 0.02)) {
        const U = me.long.material.uniforms;
        U.uB.value = me.lit ? (S.L.snow ? 0.5 : 1) : 0;
        U.uF.value = k * (S.L.night > 0.6 ? 0.45 : S.L.snow ? 0.5 : 0.62);
        this.block6(U.blk.value);
      }
      me.c.lamps((me.lit ? 1 : 0) + k * 2);
      this.glow.set(this.view === 2 || this.view === 3 ? k * 0.15 : k * 0.3);
      this.traffic.draw(me.r, this.t + 10, (me.lit ? 1 : 0) + k * 5, this.camera.position);
      this.police?.draw(me.r, this.t + 10, dt, this.camera.position);
    }

    const m = me.r;
    me.eng?.set(m.rpm, Math.max(m.thr, m.rev || 0), Math.abs(m.sp), m.slip + (m.spin > 0 ? 0.8 : 0), m.off && Math.abs(m.sp) > 2, 1, 0, m);
    // пазач: на слаб телефон звукът на двигателите понякога спира насред карането; щом колата върви, а нищо не се чува, те се правят наново
    if (me.eng && snd.on && !snd.hushed && !snd.mute && (snd.loud ?? 1) > 0.02 && snd.ctx.state === 'running' && Math.abs(m.sp) > 6) {
      if ((this.deaf = snd.heard() < 1e-4 ? (this.deaf || 0) + dt : 0) > 1.2 && (this.mends = (this.mends || 0) + 1) <= 5) {
        this.deaf = -2; // новите записи тръгват за миг
        me.eng.stop();
        for (const v of this.voices) v.e.stop();
        this.voices = [];
        snd.mend();
        me.eng = snd.engine(me.id);
      }
    } else this.deaf = 0;
    // чуват се и двете най-близки чужди коли
    if ((this.voiceT = (this.voiceT || 0) - dt) < 0 && snd.on && !this.still) {
      this.voiceT = 0.5;
      const near = this.cars
        .filter(k => !k.me && !k.jet)
        .sort((a, b) => Math.abs(gapS(a.r, m)) - Math.abs(gapS(b.r, m)))
        .slice(0, 2);
      this.voices = this.voices.filter(v => near.includes(v.k) || (v.e.stop(), false));
      for (const k of near)
        if (!this.voices.some(v => v.k === k)) {
          const e = snd.engine(k.r.c.id, true);
          if (e) this.voices.push({ k, e });
        }
    }
    for (const { k, e } of this.voices) {
      const r = k.r,
        d = Math.hypot(r.x - m.x, r.z - m.z),
        sd = (r.x - m.x) * Math.cos(this.cam.yaw) - (r.z - m.z) * Math.sin(this.cam.yaw);
      e.set(r.rpm, Math.max(r.thr, r.rev || 0), Math.abs(r.sp), r.slip, false, clamp(1.1 - d / 46, 0, 0.75), clamp(-sd / 12, -0.8, 0.8));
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
      sk = c.shake * (inn ? 0.03 : 0.07) + (m.off ? 0.01 * Math.min(1, Math.abs(m.sp) / 25) : 0) + (calm || this.traffic ? 0 : kv * kv * (inn ? 0.0012 : 0.003)),
      j = () => (rnd() - 0.5) * sk;
    c.fov += (f - c.fov) * Math.min(1, dt * 5);
    root.updateMatrixWorld();
    cam.position.copy(root.localToWorld(tmp.set(e[0] + c.x + j(), e[1] + j(), e[2] + c.z)));
    this.head.rotation.set(inn ? -0.052 : -0.07, Math.PI + c.look, 0);
    cam.quaternion.copy(root.quaternion).multiply(this.head.quaternion);
    cam.fov = c.fov;
  }

  // Изглед от небето: като дрон зад колата и високо над нея. Гледа накъдето отива пътят, а колкото по-бързо караш, толкова повече се вдига и изостава, за да се вижда напред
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
    // колата стои под средата на екрана, над скоростта: погледът е с .2 рад по-нагоре от нея
    const u = c.up,
      D = 12.5 + u * 6.5 + e * 4,
      H = 7.8 + u * 3.2 + e * 9,
      L = H / Math.tan(Math.atan2(H, D) - 0.2) - D,
      s = Math.sin(c.sky),
      q = Math.cos(c.sky),
      sk = c.shake * 0.25,
      j = () => (rnd() - 0.5) * sk;
    cam.position.set(k.pos.x - s * D + j(), k.pos.y + H + j(), k.pos.z - q * D + j());
    cam.lookAt(tmp.set(k.pos.x + s * L, k.pos.y, k.pos.z + q * L));
    cam.fov = 56;
  }

  // Между колите: ниско и близо зад колата, както в състезанията, но погледът е право по пътя, а не накъдето сочи носът.
  // Затова при смяна на лентата картината не се люлее, а колата се отмества малко по екрана
  above(dt, far, kv) {
    const k = this.me,
      m = k.r,
      c = this.cam,
      cam = this.camera,
      calm = this.G.calm,
      a = far ? 1 : this.police ? 0.4 : 0, // при преследване се вижда и колата отстрани
      l = m.l * 0.9,
      sk = calm ? 0 : c.shake * 0.05, // трепва само при удар: всяко друго трептене дразни
      j = () => (rnd() - 0.5) * sk,
      back = kv * 0.55 + (m.burn ? 0.5 : 0) + clamp(m.ax, -10, 10) * 0.035;
    c.back = c.back === undefined ? back : c.back + (back - c.back) * Math.min(1, dt * 2.5); // при газ се отдръпва плавно
    c.side = c.side === undefined ? l : c.side + (l - c.side) * Math.min(1, dt * 11);
    c.yaw = m.rh;
    const s = Math.sin(c.yaw),
      q = Math.cos(c.yaw),
      X = Math.cos(m.rh) * (c.side - m.l), // колко встрани от колата, напреки на пътя
      Z = -Math.sin(m.rh) * (c.side - m.l),
      D = 4.9 + c.back + a * 2.9,
      H = 1.72 + a * 1.25,
      L = 8 + a * 3;
    cam.position.set(k.pos.x - s * D + X + j(), k.pos.y + H + j(), k.pos.z - q * D + Z + j());
    cam.lookAt(tmp.set(k.pos.x + s * L + X, k.pos.y + 1.02 - a * 0.1, k.pos.z + q * L + Z));
    cam.fov = c.fov;
  }

  // Уредите и воланът отвътре
  dash() {
    const m = this.me.r,
      C = this.me.c.cabin,
      v = pace(Math.abs(m.sp) * 3.6);
    C.turn(m.wheels != null ? clamp(m.wheels * 11, -1.9, 1.9) : clamp((m.steer * 1.7) / (1 + Math.abs(m.sp) * 0.014) - clamp(m.b, -0.6, 0.6) * 2.4, -1.9, 1.9));
    C.show(v, m.sp < -0.5 ? 'R' : m.gear, m.rpm, m.boost, m.burn);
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
    if (this.traffic) return this.above(dt, this.view === 1, kv);
    const away = view === 1 ? 1 : 0;
    if (m.done) {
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
    const q = this.t < 0 ? clamp((-this.t - 0.5) / 3, 0, 1) : 0,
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

  // Монетите за това място; в трофеите и онлайн са по PRIZE
  prize(place) {
    if (this.o.pay) return this.o.pay[Math.min(place, 2) - 1]; // Ranked: според ранга
    if (this.jet) return jetPay(this.o.lvl, place);
    if (this.o.ride) return 0; // наградата е стикерът
    return this.net || this.o.cars ? PRIZE[place - 1] || 0 : soloPay(this.o.lvl, this.racers.length - 1, place);
  }
  // Колко монети ще се загубят, ако карането се започне отначало
  earned() {
    if (this.traffic) return this.traffic.coins().all;
    if (this.slide) return sum(this.slide.coins());
    return this.runs?.length ? 60 : 0;
  }
  // Какво се показва накрая
  result() {
    if (this.learn) return { learn: true, coins: 0 };
    if (this.slide) {
      const L = this.slide;
      if (L.sum) L.close('bank', 1);
      return {
        slide: true,
        of: L.of,
        score: L.score,
        top: L.top,
        long: L.long,
        total: L.total,
        pay: L.coins(),
        coins: sum(L.coins()),
      };
    }
    if (this.traffic) {
      const T = this.traffic,
        score = Math.round(T.score);
      const pay = T.coins();
      return {
        traffic: true,
        score,
        dist: T.dist,
        near: T.near,
        best: T.best,
        past: T.past,
        fast: T.hot,
        anti: T.anti,
        two: T.two,
        crash: !!this.crash,
        cop: this.police && { busted: !!this.busted, time: this.police.t, smashed: this.police.smashed, passed: this.police.passed, lost: this.police.lost, star: this.police.star + 1 },
        pay,
        coins: pay.all,
      };
    }
    if (this.net) {
      // първо финиширалите по време, после каращите по изминат път, накрая излезлите
      const end = k => (k.r.quit ? 0 : k.r.done),
        sort = k => end(k) || (k.r.out ? 3e6 : k.me && this.gone ? 9e5 : 2e6 - k.r.S);
      const rows = this.cars
          .map(k => ({ k, name: k.name, rk: k.rk, ms: k.ms, id: k.r.c.id, car: k.r.c.name, me: k.me, t: end(k), done: !!end(k), out: !!k.r.out }))
          .sort((a, b) => sort(a.k) - sort(b.k)),
        place = rows.findIndex(r => r.me) + 1;
      return {
        net: true,
        gone: this.gone,
        cut: !!this.cut && !end(this.me),
        place,
        rows,
        time: end(this.me),
        lap: this.lapT.length ? Math.min(...this.lapT) : 0,
        coins: this.o.rank || !end(this.me) ? 0 : PRIZE[place - 1], // в Ranked ги казва сървърът
        top: Math.round(this.me.r.maxV * 3.6),
      };
    }
    const rows = this.cars
        .map(k => {
          const r = k.r,
            t = r.done || this.t + (this.goal - r.S) / Math.max(24, (r.S - 40) / Math.max(1, this.t));
          return { k, name: k.name, car: k.jet ? '' : r.c.name, me: k.me, t, done: !!r.done };
        })
        .sort((a, b) => a.t - b.t),
      place = rows.findIndex(r => r.me) + 1;
    if (this.trial) {
      const runs = this.runs;
      return {
        trial: true,
        runs,
        won: this.won || 0,
        best: runs.reduce((a, b) => (b.time < a.time ? b : a), runs[0]),
        time: this.me.r.done,
        rows,
        place,
        top: Math.round(this.me.r.maxV * 3.6),
      };
    }
    return {
      place,
      rows,
      time: this.me.r.done,
      lap: this.lapT.length ? Math.min(...this.lapT) : 0,
      coins: this.prize(place),
      top: Math.round(this.me.r.maxV * 3.6),
    };
  }

  quiet() {
    this.still = true;
    this.police?.hush();
    for (const k of this.cars) k.eng?.stop();
    this.jet?.c.hush();
    for (const v of this.voices) v.e.stop();
    this.voices = [];
    this.me.eng = null;
  }

  dispose() {
    this.quiet();
    this.traffic?.dispose();
    this.police?.dispose();
    this.glow?.dispose();
    this.spirit?.dispose();
    this.fresh?.dispose();
    this.path?.dispose();
    if (this.label) {
      this.label.removeFromParent();
      this.label.material.map.dispose();
      this.label.material.dispose();
    }
    for (const k of this.cars) {
      k.tag?.material.map.dispose();
      k.tag?.material.dispose();
      k.c.dispose();
      k.beam?.geometry.dispose();
      k.beam?.material.dispose();
    }
    this.S.dispose();
  }
}
