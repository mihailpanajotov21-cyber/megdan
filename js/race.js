// Физика на колата: остра аркада.
// Скоростта е число (sp) и посока на движение (vd). Носът (h) може да сочи встрани от нея с ъгъл b: това е плъзгането.
import { STEP } from './track.js';

export const DT = 1 / 120;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const wrapA = a => {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
};

const G = 9.81;
export const LAT = 29.5; // странично ускорение при сцепление 1, м/с²
export const BRAKE = 19; // спиране при сцепление 1, м/с²
const TURN = 5.6; // най-малък радиус на завиване при бавно каране, м
const DRAG = 0.0002; // съпротивление на въздуха
// Как усеща човекът (съперниците карат без тези смекчавания)
const TAP = [0.24, 0.32]; // стрелката тръгва от толкова завиване и стига докрай за толкова секунди
const SCRUB = 24; // колко скорост губи в плъзгане, ако е влязла твърде бързо в завоя, м/с²
const PEDAL = [0.3, 0.12]; // за колко секунди спирачката хваща и пуска
const SWING = 3.6; // в нивото за плъзгане носът се завърта малко по-бавно, рад/с
const COAST = 0.5; // там след пуснати газ и „Плъзгане“ колата още толкова секунди се носи настрани
const LOOSE = 1.15; // пусната стрелка, само газ: за секунда носът се прибира с толкова от ъгъла си и колата тръгва пак направо
const FLIP = 1.9; // за секунда носът прелива толкова от пълния си ъгъл: от едната на другата страна минава плавно, а не наведнъж
export const LEAST = 50 / 3.6; // между колите тръгва с толкова и не пада под толкова, каквото и да натиснеш, м/с
// Между колите колата завива с предните колела, както е наистина: отива само натам, накъдето сочи носът, и го върти толкова бързо,
// колкото позволяват скоростта и гумите. Стрелката я води под ъгъл спрямо пътя, пуснеш ли я, сама се изправя. Не обръща и не дрифти.
const REAR = 1.3; // от средата до задната ос, м
const ROAD = {
  aside: 7.8, // най-много толкова бързо се мести настрани, м/с
  most: [0.19, 0.12], // и най-много под такъв ъгъл спрямо пътя, рад; второто се добавя при съвсем бавно каране
  grip: 13.5, // странично ускорение при сцепление 1, м/с²
  tight: 6.5, // най-малък радиус на завиване, м
  hand: 0.15, // за колко секунди се завърта воланът
  brake: [9.2, 0.0014], // спиране при сцепление 1, м/с²: от гумите и от притискането на въздуха при висока скорост (по v²)
};
const NOSE = [3.6, 5.2]; // колко бързо носът се завърта в плъзгане и колко бързо се изправя, рад/с
const ease = x => x * x * (3 - 2 * x);
// Колко пада банкетът на d метра извън асфалта; sh е ширината му до стената. Същата форма има и пътят в stage.js.
export const skirt = (d, sh) => (d <= 0 ? 0 : d < 1.2 ? d * 0.0417 : 0.05 + ((d - 1.2) * 0.95) / (sh + 1.4));

// За колко метра спира човек от скорост v, м/с; g: сцепление на колата, u: подобрения
export const stopFrom = (v, g, u) =>
  v * PEDAL[0] * 0.5 + (v * v) / (2 * (g * (1 + 0.02 * (u.t || 0)) * BRAKE * (1 + 0.12 * (u.b || 0)) * 1.08 + 0.8 + v * v * DRAG * 0.5));

export class Racer {
  // up: подобрения { e: двигател, t: гуми, b: спирачки }, всяко от 0 до 3
  constructor(car, dim, stage, slot = 0, up = {}) {
    this.c = car;
    this.dim = dim;
    this.st = stage;
    this.acc = car.a * (1 + 0.02 * (up.e || 0));
    const v = car.v * (1 + 0.01 * (up.e || 0));
    this.top = v / Math.pow(1 - (v * v * DRAG) / this.acc, 1 / 1.9); // над обявената, за да я стигне въпреки въздуха
    this.grip = car.g * (1 + 0.02 * (up.t || 0));
    this.stop = 1 + 0.12 * (up.b || 0);
    this.turn = 1 + 0.07 * (up.h || 0); // управляемост: воланът отговаря по-бързо и завива повече
    this.inp = { s: 0, g: 0, b: 0, n: 0 }; // завиване (+ е наляво), газ, спирачка, вихър
    this.lap = 0;
    this.boost = 0.15;
    this.skill = 1; // само за съперниците: колко по-добре държат пътя от обявеното
    this.gain = 0; // и колко бързо пълнят вихъра в завоите
    this.kick = 1; // колко по-рязко тръгват от старта, пак само за тях
    this.done = 0;
    this.t = 0;
    this.maxV = 0;
    this.near = 0;
    const row = Math.floor(slot / 2),
      s = stage.P.line * STEP - 5 - row * 9 - (slot % 2) * 4.5;
    this.put(s, slot % 2 ? -2.7 : 2.7, 0);
  }

  // Поставя колата на s метра по пътя, l метра наляво от средата
  put(s, l, sp) {
    const P = this.st.P,
      i = clamp(Math.floor(s / STEP), 0, P.n - 2);
    this.i = i;
    const t = s / STEP - i,
      x = P.x[i] + (P.x[i + 1] - P.x[i]) * t,
      z = P.z[i] + (P.z[i + 1] - P.z[i]) * t;
    this.h = this.vd = P.h[i];
    this.x = x + Math.cos(this.h) * l;
    this.z = z - Math.sin(this.h) * l;
    this.sp = sp;
    this.b = 0;
    this.steer = 0;
    this.dr = 0; // посока на плъзгане: 0, 1, -1
    this.drift = 0;
    this.spin = 0;
    this.need = 0; // колко от сцеплението иска завоят, докато се плъзга; над 1 е влязла твърде бързо
    this.off = false;
    this.draft = 0;
    this.burn = 0;
    this.gear = 1;
    this.rpm = 0.1;
    this.shift = 0;
    this.hitK = 0;
    this.ax = 0;
    this.ay = 0;
    this.slip = 0;
    this.stuck = 0;
    this.thr = 0;
    this.brk = 0;
    this.hold = 0; // откога се държи стрелката
    this.hs = 0;
    this.bk = 0; // колко е хванала спирачката
    this.bv = 0; // с каква скорост се върти носът спрямо посоката
    this.yaw = 0;
    this.rear = 0; // между колите: с колко посоката на средата на колата изпреварва носа, рад
    this.wheels = null; // между колите: накъде сочат предните колела, рад
    this.vel();
    this.locate();
  }

  vel() {
    this.vx = Math.sin(this.vd) * this.sp;
    this.vz = Math.cos(this.vd) * this.sp;
    this.vf = Math.cos(this.b) * this.sp;
  }

  // Задава скоростта като вектор (след удар), носът остава където е
  setV(vx, vz) {
    const sgn = Math.sin(this.h) * vx + Math.cos(this.h) * vz < 0 && Math.abs(this.b) < 1.6 ? -1 : 1;
    this.sp = Math.hypot(vx, vz) * sgn;
    if (Math.abs(this.sp) > 0.5) this.vd = Math.atan2(vx * sgn, vz * sgn);
    this.b = wrapA(this.h - this.vd);
    this.vel();
  }

  // Къде по пътя е колата: индекс, странично отместване, наклони
  locate() {
    const P = this.st.P;
    let t = 0;
    for (let k = 0; k < 10; k++) {
      const i = this.i,
        H = P.h[i];
      t = ((this.x - P.x[i]) * Math.sin(H) + (this.z - P.z[i]) * Math.cos(H)) / STEP;
      if (t > 1) {
        if (i < P.n - 2) this.i++;
        else if (P.closed) {
          this.i = 0;
          this.lap++;
        } else break;
      } else if (t < 0) {
        if (i > 0) this.i--;
        else if (P.closed) {
          this.i = P.n - 2;
          this.lap--;
        } else break;
      } else break;
    }
    t = clamp(t, 0, 1);
    const i = this.i,
      H = P.h[i] + (P.h[i + 1] - P.h[i]) * t,
      st = this.st;
    this.rh = H;
    const px = P.x[i] + (P.x[i + 1] - P.x[i]) * t,
      pz = P.z[i] + (P.z[i + 1] - P.z[i]) * t;
    this.l = (this.x - px) * Math.cos(H) - (this.z - pz) * Math.sin(H);
    this.s = (i + t) * STEP;
    this.S = this.s + (P.closed ? this.lap * P.len : 0); // изминато от началото, расте и през обиколките
    this.k = P.k[i] + (P.k[i + 1] - P.k[i]) * t;
    this.bank = st.bank(i) + (st.bank(i + 1) - st.bank(i)) * t;
    this.grade = ((P.y[i + 1] - P.y[P.at(i - 1)]) * (1 - t) + (P.y[P.at(i + 2)] - P.y[i]) * t) / (2 * STEP); // плавен, за да не подскача изгледът отвътре
    this.y = P.y[i] + (P.y[i + 1] - P.y[i]) * t - this.bank * this.l + 0.035 - skirt(Math.abs(this.l) - st.h, st.wall - st.h);
  }

  mu() {
    const c = this.c,
      s = this.st.cfg;
    let g = this.grip;
    if (c.aero) g *= 0.965 + 0.07 * clamp(this.sp / 70, 0, 1.1); // притисната от въздуха
    if (s.wet > 0.5) g = g * 0.79 + c.o * 0.17;
    if (this.off) g *= 0.62 + 0.38 * c.o;
    return g * s.grip * this.skill;
  }

  lat() {
    return this.mu() * LAT;
  }

  // Най-високата скорост, с която завоите напред се минават; k: каква част от сцеплението се ползва
  safe(look, k) {
    const P = this.st.P,
      n = Math.ceil(look / STEP),
      mu = this.mu(),
      b = mu * BRAKE * 0.8;
    let v = 200;
    for (let j = 0; j < n; j++) {
      const q = Math.abs(P.k[P.at(this.i + j)]);
      if (q < 0.0012) continue;
      const vs2 = (mu * LAT * k) / q,
        a = Math.sqrt(vs2 + 2 * b * Math.max(0, j * STEP - this.sp * 0.08));
      if (a < v) v = a;
    }
    return v;
  }

  // o: { go: дали е дадено началото, rubber: колко да помогне на изоставащия, hands: кара човек }
  step(dt, o) {
    const I = this.inp,
      c = this.c,
      st = this.st;
    this.locate();
    const h = st.h,
      v = Math.abs(this.sp);
    this.off = Math.abs(this.l) > h + 0.9;
    const mu = this.mu(),
      lat = mu * LAT;
    let gas = o.go && !this.done ? clamp(I.g, 0, 1) : 0,
      brk = o.go ? clamp(I.b, 0, 1) : 0,
      s = this.spin > 0 ? 0 : clamp(I.s, -1, 1);

    const rest = this.done && !this.wreck && !st.P.closed; // след финала сама отива на мястото си
    if (rest) gas = brk = 0;
    if (this.done && st.P.closed) {
      gas = v < 24 ? 0.5 : 0;
      brk = v > 30 ? 0.5 : 0;
    }
    if (this.wreck) {
      gas = 0;
      brk = v > 1 ? 0.8 : 0;
    }
    if (o.hands && gas && brk && !this.dr && this.sp < 14) brk = 0; // „Плъзгане“ на място: тръгва като от газ

    // стрелка: кратко натискане мести малко, дълго завива докрай
    if (this.dr) {
      this.hold = 9;
      this.hs = this.dr;
    } // след плъзгане продължава да завива докрай
    else if (I.d) {
      const g = Math.sign(s),
        k = clamp((v - 8) / 18, 0, 1),
        [from, till] = TAP;
      this.hold = g && g === this.hs ? this.hold + dt : 0;
      if (g && gas > 0.5 && brk > 0.5) this.hold = Math.max(this.hold, till * 0.65); // иска да плъзга: завива по-решително
      this.hs = g;
      s *= 1 - k * (1 - from) * (1 - ease(clamp(this.hold / till, 0, 1)));
    }
    // спирачката хваща постепенно
    this.bk = o.hands ? clamp(this.bk + clamp(brk - this.bk, -dt / PEDAL[1], dt / PEDAL[0]), 0, 1) : brk;

    // волан: веднага завива, още по-бързо се връща
    const back = s === 0 || s * this.steer < 0;
    const rate = (back ? 13 : 9) * this.turn * dt;
    this.steer += clamp(s - this.steer, -rate, rate);

    // --- плъзгане: газ и спирачка заедно в завой; после се държи само с газта
    const free = o.hands && !!st.cfg.loop; // между колите: само се мести между лентите
    const G = !!st.cfg.glide && o.hands; // нивото за плъзгане: тръгва и само със стрелка и газ; пусната стрелка изправя колата плавно
    this.lean = G && gas > 0.5 && Math.abs(s) > 0.5 ? (this.lean || 0) + dt : 0;
    if (!this.dr && !this.done && o.hands && !free && gas > 0.5 && (brk > 0.5 || this.lean > 0.3) && Math.abs(this.steer) > 0.45 && v > 14) {
      this.dr = Math.sign(this.steer);
      this.idle = this.anti = this.cut = this.wide = 0;
    }
    if (this.dr) {
      // другата стрелка веднага започва да прибира носа към средата; премине ли, на другата страна се отваря също толкова плавно
      const rest = Math.abs(s) < 0.1;
      this.idle = rest ? (this.idle || 0) + dt : 0;
      this.wide = clamp((this.wide || 0) + (s * this.dr < -0.5 ? -FLIP * 1.5 : G && rest ? -LOOSE * (brk > 0.5 ? 0.5 : 1) : FLIP) * dt, 0, 1);
      this.anti = s * this.dr < -0.5 ? (this.anti || 0) + dt : 0;
      this.cut = !gas && !brk ? (this.cut || 0) + dt : 0;
      // Плъзгането не свършва само, докато човек го държи. Другата стрелка първо само отваря завоя; ако пътят завива натам, колата бързо се прехвърля, иначе чак след дълго натискане
      const P = st.P,
        bend = ((P.k[P.at(this.i + Math.round((v * 0.5) / STEP))] + this.k) / 2) * this.dr,
        held = gas > 0.5 && brk > 0.5;
      if (v < 9 || this.cut > (G ? COAST : 0) || (G ? this.idle && !this.wide : this.idle > (held ? (bend > 0.002 ? 9 : 0.7) : 0.3))) this.dr = 0; // в нивото за плъзгане само газ стига дотам плавно
      else if (this.anti > (G ? (bend < -0.002 ? 0.12 : bend < 0.002 ? 0.22 : 0.4) : held ? 0.2 : 0.06)) {
        this.dr = G || held ? -this.dr : 0;
        this.anti = 0;
        this.wide = 0;
      }
    }
    if (!this.dr) this.need = 0;
    this.drift += ((this.dr ? 1 : 0) - this.drift) * Math.min(1, dt * (this.dr ? 7 : 5));

    // --- надлъжно
    const top = this.top * (1 + this.draft * 0.06 + (this.burn ? 0.13 : 0) + (o.rubber || 0));
    const pull = this.acc * Math.max(0, 1 - Math.pow(clamp(this.sp / top, 0, 1.3), 1.9));
    let a = 0;
    const press = ease(this.bk) * (this.dr ? 0.22 + 0.4 * clamp(this.need - 1, 0, 1) : 1); // в плъзгане спирачката само върти колата, а ако е влязла твърде бързо, и спира
    if (gas && this.spin <= 0) a += gas * Math.min(pull, mu * 14 * (c.hook || 1)) * this.kick * (this.shift > 0 ? 0.3 : 1) * (this.wheel > 0 ? 0.45 : 1);
    if (this.burn) a += 9 * clamp(1.3 - this.sp / (top * 1.02), 0, 1);
    a -= Math.sign(this.sp) * (v * v * DRAG * (1 - 0.32 * this.draft) + (gas ? 0 : v > 0.2 ? (free ? 0.5 + v * 0.012 : 1.6 + v * 0.03) : 0)); // между колите без газ дълго се носи
    if (this.sp > top) a -= (this.sp - top) * 0.9;
    if (!free) a -= Math.abs(this.steer) * 1.8 * Math.min(1, v / 30);
    if (this.dr && G) a -= 0.35 * Math.max(0, this.sp - 43); // не набира толкова, че да изяде завоя
    if (this.dr) a -= 1.2 + 3.2 * Math.max(Math.abs(this.b), 0.62 * this.drift) + SCRUB * clamp(this.need - 0.94, 0, 1.6); // гумите стържат още докато носът се завърта; колкото по-бързо е влязла за завоя, толкова повече скорост губи
    if (this.spin > 0) a -= 13 * Math.sign(this.sp);
    if (this.off) a -= Math.min(v, 1) * (2.2 + v * 0.13) * (1.25 - c.o);
    a -= G * this.grade * 0.5;
    if (press && this.sp > 0.4)
      a -= mu * (free ? ROAD.brake[0] + ROAD.brake[1] * v * v : BRAKE * (o.hands ? 1.08 : 1)) * this.stop * press * (gas && !this.dr ? 0.55 : 1);
    if (brk && this.sp <= 0.4 && !this.done && !gas)
      a = this.sp > -9.2 ? -7 * brk : 0; // задна, до 33 км/ч
    else if (this.sp < -0.1 && !brk) a += 6;
    else if (this.sp < -0.1 && this.done) a += mu * BRAKE; // обърнала се е след удар: спира и назад
    if (rest) {
      // всяка има свое място, по реда на финиширане: спира плавно точно там, а бавната си докарва дотам
      const D = (st.P.n - 6) * STEP - Math.floor((this.park || 0) / 3) * 8.5 - this.s,
        q = Math.sqrt(18 * Math.max(0, D));
      a = clamp(((this.sp > 24 ? q : Math.min(q, 24)) - this.sp) * 5, -30, 9);
    }
    if (!o.go) {
      a = 0;
      this.sp = 0;
    }
    const was = this.sp;
    this.sp += a * dt;
    if (free && !st.cfg.cop && !this.wreck && !this.done && this.sp < LEAST) {
      this.sp = LEAST; // при полицията може да те спрат и да дадеш назад
      a = Math.max(a, 0);
    }
    if (st.cfg.loop && o.hands && !gas && !brk && Math.abs(this.sp) < 0.25) this.sp = 0; // спира съвсем, а не пълзи с 1 км/ч
    if ((was > 0 && this.sp < 0 && (this.done || !(brk && !gas))) || (was < 0 && this.sp > 0 && this.done)) this.sp = 0;
    this.ax += (a - this.ax) * Math.min(1, dt * 7);
    this.wheel = Math.max(0, (this.wheel || 0) - dt);

    // --- завиване
    let aside = false;
    const V = Math.abs(this.sp),
      geo = (V / TURN) * this.turn,
      lim = lat / Math.max(V, 8);
    if (this.done && !this.wreck) {
      // след финала кара по пътя
      const e = wrapA(this.rh - this.vd);
      this.steerRate(clamp(e * 2.6 + this.k * V - (this.l - [0, 3, -3][(this.park || 0) % 3]) * 0.06, -lim, lim), dt, 0); // всеки спира на свое място, по реда на финиширане
    } else if (this.spin > 0) {
      this.spin -= dt;
      this.h += this.spinD * 6.283 * dt;
      this.b = this.h - this.vd;
      if (this.spin <= 0) {
        this.b = 0;
        this.h = this.vd;
        this.steer = 0;
      }
    } else if (this.wreck) {
      this.yaw = 0; // след удар плъзга направо, без да се върти
      this.b = wrapA(this.h - this.vd);
    }
    else if (this.dr) {
      const k = this.steer * this.dr,
        u = G ? 1 - ease(clamp(this.idle * LOOSE, 0, 1)) : 1, // пусната стрелка: все по-малко се носи и все повече се води по пътя
        e = wrapA(this.vd - this.rh),
        w = this.slide(k, V, lim) * u + (1 - u) * clamp(-e * 2.2 + this.k * V, -lim, lim),
        bt =
          this.dr *
          ((G ? 0.62 : 0.4) + (G && k < 0 ? 0.24 : 0.16) * k + 0.14 * (I.b ? 1 : 0) + 0.12 * clamp(this.need - 1, 0, 1)) *
          (G ? 1 - 0.45 * clamp((this.cut || 0) / COAST, 0, 1) : 1) *
          (o.hands ? ease(this.wide || 0) * (0.74 + 0.26 * clamp((v - 20) / 25, 0, 1)) : 1); // бавно не се обръща напреки на пътя
      this.steerRate(w, dt, bt, o.hands);
    } else if ((aside = free)) {
      const raw = I.d ? Math.sign(I.s) : clamp(I.s, -1, 1),
        knock = wrapA(this.h - this.vd + this.rear), // само след удар: накъде я е избутал
        off = wrapA(this.h - this.rh),
        home = Math.abs(raw) < 0.1 || raw * off * this.sp < 0, // изправя се или тръгва наобратно: малко по-бързо, за да спре там, където искаш
        A = ROAD.grip * this.turn * mu * (home ? 1.25 : 1),
        far = st.wall - 1.15, // до мантинелата се изправя навреме, без да я удря
        near = q => (q > 0 ? Math.min(Math.sqrt(A * q), q * 5) : q * 5), // колко бързо може още да отива натам
        slow = st.cfg.cop ? clamp((11 - V) / 5, 0, 1) * (this.tight ?? 0) : 0, // при полицията бавно се завива докрай, за да се заобиколи блокада
        most = ROAD.most[0] + ROAD.most[1] * clamp((7 - V) / 5, 0, 1) + (this.sp < 0 ? 0.12 : 0.5) * slow, // на заден само леко се извърта, за да не застане напреки
        want = clamp(raw * Math.min(ROAD.aside * this.turn, V * Math.sin(most)), -near(far + this.l), near(far - this.l)),
        e = (V > 0.3 ? Math.asin(clamp(want / this.sp, -0.6 - 0.18 * slow, 0.6 + 0.18 * slow)) : off) - off, // на заден ход носът сочи обратно
        lim = Math.min(V / (ROAD.tight - 3 * slow), A / Math.max(V, 1)),
        j = (lim * this.turn) / (home ? 0.11 : ROAD.hand),
        w = Math.sign(e) * Math.min(lim, Math.abs(e) * 6, Math.sqrt(1.3 * j * Math.abs(e)));
      this.yaw += clamp(w - this.yaw, -j * dt, j * dt);
      this.yaw = clamp(this.yaw, -lim, lim);
      this.h += this.yaw * dt;
      // задните колела не завиват: задницата върви право след предницата, а средата на колата тръгва малко преди носа
      this.rear = V > 0.3 ? Math.atan((REAR * this.yaw) / this.sp) * clamp((42 - V) / 14, 0, 1) : 0;
      this.vd = this.h + this.rear - knock * (1 - Math.min(1, dt * 7));
      this.b = wrapA(this.h - this.vd);
      this.bv = 0;
      this.ay = this.yaw * this.sp;
      this.wheels = V > 0.3 ? Math.atan((2.7 * this.yaw) / this.sp) : 0; // накъде сочат предните колела
    } else {
      let w = this.steer * Math.min(geo, lim * 1.04) * (this.sp < 0 ? -1 : 1);
      if (o.hands && V > 8) {
        const e = wrapA(this.vd - this.rh);
        if (Math.abs(s) < 0.08) {
          // пуснеш ли бутона, колата се изправя по пътя
          if (Math.abs(e) < 0.8) w += clamp(-e * 3.6 + this.k * V * 0.5, -lim * 0.55, lim * 0.55);
        } else if (e * s > 0) w *= 1 - clamp((Math.abs(e) - clamp(26 / V, 0.38, 1.2)) / 0.3, 0, 0.85); // не я пуска напреки на пътя
      }
      const hard = o.hands ? 0 : clamp(((Math.abs(this.k) * V * V) / lat - 0.5) / 0.3, 0, 1); // съперниците дрифтят в острите завои: задницата излиза и гумите пушат
      this.steerRate(w, dt, this.steer * (0.05 + 0.27 * hard) + Math.sign(this.k) * 0.2 * hard * (V > 14 ? 1 : 0), o.hands);
    }
    this.vel();
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    this.slip = this.wreck ? clamp((V - 2) / 8, 0, 1) : (aside ? 0 : clamp((Math.abs(this.b) - 0.1) * 2.4, 0, 1)) * (V > 6 ? 1 : 0) + (brk > 0.5 && V > 14 ? 0.25 : 0);

    this.locate();
    if (!st.P.closed && this.i < 3) {
      // назад пътят свършва
      const P = st.P,
        S = Math.sin(P.h[0]),
        C = Math.cos(P.h[0]),
        q = (this.x - P.x[0]) * S + (this.z - P.z[0]) * C - 6;
      if (q < 0) {
        this.x -= S * q;
        this.z -= C * q;
        if (this.vx * S + this.vz * C < 0) {
          this.sp = 0;
          this.vel();
        }
        this.locate();
      }
    }
    this.walls(dt);

    // --- вихър
    if (o.go && !this.done) {
      this.t += dt;
      this.boost = clamp(
        this.boost +
          dt *
            (0.02 +
              0.22 * this.draft +
              (this.dr && Math.abs(this.b) > 0.1 && !this.burn ? 0.4 : 0) +
              (this.gain && Math.abs(this.k) * V * V > lat * 0.5 ? this.gain : 0)),
        0,
        1,
      );
      if (this.st.cfg?.loop) this.boost = 0; // между колите няма вихър
      const want = I.n && this.boost > (this.burn ? 0.004 : 0.14) && this.spin <= 0;
      if (want && !this.burn) this.fire = true;
      this.burn = want ? 1 : 0;
      if (this.burn) this.boost = Math.max(0, this.boost - dt * 0.34);
      // заседнала или обърната назад: след 3 секунди се връща на пътя
      const lost = (V < 2.5 && gas > 0 && !brk) || (!st.cfg.loop && Math.abs(wrapA(this.h - this.rh)) > 1.9);
      this.stuck = lost && this.spin <= 0 ? this.stuck + dt : 0;
      if (this.stuck > 3) this.rescue();
    } else this.burn = 0;
    this.gears(dt, o.go, gas);
    this.maxV = Math.max(this.maxV, this.sp);
    this.thr = gas && this.shift <= 0 ? gas : 0.12;
    this.brk = brk;
  }

  // Колко завива, докато се плъзга, рад/с. k: накъде е стрелката, 1 е навътре в завоя.
  // Пътят води колата по завоя, стрелката я прибира навътре. Влезе ли твърде бързо, гумите я прибират пак, но губи скорост.
  slide(k, V, lim) {
    const P = this.st.P,
      d = this.dr,
      q = Math.round((V * 0.22) / STEP),
      road = (d * V * (P.k[P.at(this.i + q)] + this.k)) / 2,
      e = wrapA(this.vd - this.rh) * d,
      l = this.l * d;
    const out = clamp(-e * 1.6 + clamp((-l - this.st.h * 0.35) / 6, 0, 0.5), 0, 0.7); // отива към външната стена
    if (this.st.cfg.glide) {
      // нивото за плъзгане: без стрелка колата излиза навън, със стрелка се прибира. Помага само отчасти: закъснееш ли, стига до стената
      const T = Math.max(V, 12) * 0.9,
        W = this.st.wall - 1.6,
        far = clamp((W - l) / T, -0.12, 0.8),
        out = clamp((W + l) / T, -0.12, 0.8);
      this.need = Math.max(0, road / lim);
      let w = road * 0.7 + lim * (k > 0 ? 0.5 : 0.55) * k;
      w = Math.max(w, road - (out + 0.09 + e) * 2.7); // навън пази малко
      return d * clamp(Math.min(w, Math.max(road, -lim) + (far - e) * 5), -lim * 0.6, lim * 1.7);
    }
    let w = Math.max(lim * (0.62 + 0.52 * k), road + lim * (0.34 * k + out));
    this.need = Math.max(0, road / lim + out * 0.8);
    // навътре: колкото по-близо е вътрешният ръб, толкова по-успоредно на пътя върви, за да не се забие в него
    const room = this.st.h - 1.2 - l,
      most = clamp(room / (Math.max(V, 12) * 0.55), -0.12, 0.75);
    w = Math.min(w, Math.max(road, -lim) + (most - e) * 5);
    return d * clamp(w, -lim * 0.5, lim * 1.8);
  }

  // Завърта посоката на движение с w рад/с и води ъгъла на плъзгане към bt
  steerRate(w, dt, bt, soft) {
    this.yaw += (w - this.yaw) * Math.min(1, dt * (soft ? (this.dr ? 5 : 14) * this.turn : 16)); // и пътят на колата се извива плавно
    this.vd += this.yaw * dt;
    if (soft) {
      // носът тръгва и спира меко, като на пружина
      const f = this.st.cfg.glide ? SWING : NOSE[this.dr ? 0 : 1];
      this.bv += (f * f * (bt - this.b) - 2 * f * this.bv) * dt;
      this.b += this.bv * dt;
    } else {
      const d = bt - this.b,
        r = (this.dr ? 2.6 : 4.2) * dt;
      this.b += clamp(d, -r, r);
      this.bv = 0;
    }
    this.h = this.vd + this.b;
    this.ay = this.yaw * this.sp;
  }

  walls(dt) {
    const st = this.st,
      lim = st.wall - 0.98;
    if (Math.abs(this.l) <= lim) return;
    const sg = Math.sign(this.l),
      nx = Math.cos(this.rh) * sg,
      nz = -Math.sin(this.rh) * sg,
      vn = this.vx * nx + this.vz * nz,
      ov = Math.abs(this.l) - lim;
    this.x -= nx * ov;
    this.z -= nz * ov;
    if (st.cfg.loop && this.man && !this.wreck && Math.abs(this.sp) < LEAST + 2) {
      // между колите бавно в мантинелата: опира и се плъзга, без да подскача и да се завърта сама
      if (vn > 0) this.sp *= 1 - Math.min(1, (6 * dt * vn) / Math.max(1, Math.abs(this.sp)));
      this.vel();
    } else if (vn > 0) {
      const tx = Math.sin(this.rh),
        tz = Math.cos(this.rh);
      let vt = this.vx * tx + this.vz * tz;
      vt *= 1 - 0.003 - Math.min(0.57, 1 - Math.exp(-Math.max(0, vn - 0.5) / 18.5)); // колкото по-право в стената, толкова повече губи
      this.setV(tx * vt - nx * vn * 0.24, tz * vt - nz * vn * 0.24);
      const e = wrapA(this.rh - this.h),
        q = Math.abs(e) < 1.6 ? clamp(vn * 0.05, 0.02, 0.6) : 0;
      this.h += e * q;
      this.b = wrapA(this.h - this.vd);
      this.yaw *= 0.3;
      this.dr = 0;
      this.bv = 0;
      this.hold = 0;
      if (vn > 1.4) {
        this.hitK = Math.max(this.hitK, clamp(vn / 14, 0.15, 1));
        this.wall = { sg, vn };
      }
    }
    this.locate();
  }

  rescue() {
    const lap = this.lap,
      S = this.S,
      b = this.boost;
    this.put(this.s, clamp(this.l, -2, 2), 9);
    this.lap = lap;
    this.S = S;
    this.boost = b;
    this.saved = true;
  }

  gears(dt, go, gas) {
    const N = 6,
      r = clamp(this.sp / (this.c.v * 1.06), 0, 1.1),
      at = k => Math.pow(k / N, 0.82);
    let g = Math.min(this.gear, N);
    while (g < N && r > at(g)) g++;
    while (g > 1 && r < at(g - 1) - 0.05) g--; // надолу малко по-късно, иначе се лута между две предавки
    if (g !== this.gear) {
      if (g > this.gear && go) this.shift = 0.12;
      this.gear = g;
    }
    this.shift = Math.max(0, this.shift - dt);
    const a0 = g > 1 ? at(g - 1) : 0,
      b0 = at(g);
    const rt = clamp(0.42 + (0.58 * (r - a0)) / (b0 - a0), g === 1 ? 0.1 : 0.4, 1);
    this.rpm += ((go ? Math.max(rt, this.spin > 0 ? 0.8 : 0) : 0.12 + 0.85 * (this.rev || 0)) - this.rpm) * Math.min(1, dt * 14);
  }
}

// Разлика по пътя между две коли: a пред b е плюс. На затворена писта брои най-късия път.
export const gapS = (a, b) => {
  const P = a.st.P;
  let d = a.s - b.s;
  if (P.closed) {
    if (d > P.len / 2) d -= P.len;
    else if (d < -P.len / 2) d += P.len;
  }
  return d;
};

// Вихрушките: връща тази, която колата току-що е взела
export function things(m, st, dt) {
  if (m.done || !st.things) return null;
  // вихрушката не изчезва: всеки може да я вземе, а същата кола пак чак след 8 секунди
  const had = (m.had ||= new Map());
  for (const t of st.things)
    if (Math.abs(m.s - t.s) < 2.8 && Math.abs(m.l - t.l) < 2.1 && !(m.t - had.get(t) < 8)) {
      had.set(t, m.t);
      m.boost = Math.min(1, m.boost + 0.32);
      return t;
    }
  return null;
}

// Въздушна струя: взима най-добрата кола отпред
export function drafts(cars, dt) {
  for (const m of cars) {
    let k = 0;
    for (const r of cars) {
      if (r === m) continue;
      const ds = gapS(r, m),
        dl = Math.abs(r.l - m.l);
      if (ds > 3 && ds < 36 && dl < 2.4 && m.sp > 22 && r.sp > 18) k = Math.max(k, (1 - dl / 2.4) * clamp((40 - ds) / 22, 0, 1));
    }
    m.draft += ((k > 0.05 ? 0.35 + 0.65 * k : 0) - m.draft) * Math.min(1, dt * 4);
  }
}
