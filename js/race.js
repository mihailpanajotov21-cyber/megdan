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
const SWING = 3.7; // в нивото за плъзгане носът минава от едната на другата страна по-бавно, рад/с
const COAST = 0.8; // там след пуснати газ и „Плъзгане“ колата още толкова секунди се носи настрани
const UTURN = 4.2; // между колите при бавно каране завива по-остро, за да може да обърне на пътя, м
const LANEA = 0.775; // дотолкова под ъгъл спрямо пътя колата се мести между лентите, нататък завива свободно
// Между колите: стрелката мести колата настрани с постоянна скорост, а щом я пуснеш, спира почти веднага и продължава право.
// Две ленти и четвърт в секунда, както се усеща добре в този вид игри; [м/с, засилване, спиране м/с²]
const ACROSS = [9.2, 38, 46];
const NOSE = [4.5, 6.2]; // колко бързо носът се завърта в плъзгане и колко бързо се изправя, рад/с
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
    this.turnK = this.turnS = 0; // завива на пълен завой: 0 не, 1 да, 2 вече е обърнала и чака да пуснеш стрелката
    this.face = 1; // между колите: 1 е по посоката на пътя, -1 е обърнала и кара обратно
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

    // стрелка: кратко натискане мести малко, дълго завива докрай; soft е чувствителността от настройките, 1 е обичайната
    const soft = o.hands ? I.k || 1 : 1;
    if (this.dr) {
      this.hold = 9;
      this.hs = this.dr;
    } // след плъзгане продължава да завива докрай
    else if (I.d) {
      const g = Math.sign(s),
        k = clamp((v - 8) / 18, 0, 1),
        from = clamp(TAP[0] * soft, 0.08, 0.6),
        till = TAP[1] / (soft * soft); // при по-висока чувствителност тръгва по-силно и стига докрай по-бързо
      this.hold = g && g === this.hs ? this.hold + dt : 0;
      if (g && gas > 0.5 && brk > 0.5) this.hold = Math.max(this.hold, till * 0.65); // иска да плъзга: завива по-решително
      this.hs = g;
      s *= (1 - k * (1 - from) * (1 - ease(clamp(this.hold / till, 0, 1)))) * Math.min(1, 0.45 + 0.55 * soft);
    }
    // спирачката хваща постепенно
    this.bk = o.hands ? clamp(this.bk + clamp(brk - this.bk, -dt / PEDAL[1], dt / PEDAL[0]), 0, 1) : brk;

    // волан: веднага завива, още по-бързо се връща
    const back = s === 0 || s * this.steer < 0;
    const rate = (back ? 13 : 9 * clamp(soft, 0.7, 1.3)) * dt;
    this.steer += clamp(s - this.steer, -rate, rate);

    // --- плъзгане: газ и спирачка заедно в завой; после се държи само с газта
    const G = !!st.cfg.glide && o.hands; // нивото за плъзгане: тръгва и само със стрелка и газ, пуснатата стрелка не го прекъсва
    this.lean = G && gas > 0.5 && Math.abs(s) > 0.5 ? (this.lean || 0) + dt : 0;
    if (!this.dr && !this.done && o.hands && gas > 0.5 && (brk > 0.5 || this.lean > 0.3) && Math.abs(this.steer) > 0.45 && v > 14) {
      this.dr = Math.sign(this.steer);
      this.idle = this.anti = this.cut = 0;
    }
    if (this.dr) {
      this.idle = Math.abs(s) < 0.1 ? (this.idle || 0) + dt : 0;
      this.anti = s * this.dr < -0.5 ? (this.anti || 0) + dt : 0;
      this.cut = !gas && !brk ? (this.cut || 0) + dt : 0;
      // Плъзгането не свършва само, докато човек го държи. Другата стрелка първо само отваря завоя; ако пътят завива натам, колата бързо се прехвърля, иначе чак след дълго натискане
      const P = st.P,
        bend = ((P.k[P.at(this.i + Math.round((v * 0.5) / STEP))] + this.k) / 2) * this.dr,
        held = gas > 0.5 && brk > 0.5;
      if (v < 9 || this.cut > (G ? COAST : 0) || (!G && this.idle > (held ? (bend > 0.002 ? 9 : 0.7) : 0.3))) this.dr = 0;
      else if (this.anti > (G ? (bend < -0.002 ? 0.2 : bend < 0.002 ? 0.4 : 0.8) : held ? 0.3 : 0.06)) {
        this.dr = G ? -this.dr : 0;
        this.anti = 0;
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
    a -= Math.sign(this.sp) * (v * v * DRAG * (1 - 0.32 * this.draft) + (gas ? 0 : v > 0.2 ? 1.6 + v * 0.03 : 0));
    if (this.sp > top) a -= (this.sp - top) * 0.9;
    a -= Math.abs(this.steer) * 1.8 * Math.min(1, v / 30);
    if (this.dr && G) a -= 0.35 * Math.max(0, this.sp - 43); // не набира толкова, че да изяде завоя
    if (this.dr) a -= 1.2 + 3.2 * Math.max(Math.abs(this.b), 0.62 * this.drift) + SCRUB * clamp(this.need - 0.94, 0, 1.6); // гумите стържат още докато носът се завърта; колкото по-бързо е влязла за завоя, толкова повече скорост губи
    if (this.spin > 0) a -= 13 * Math.sign(this.sp);
    if (this.off) a -= Math.min(v, 1) * (2.2 + v * 0.13) * (1.25 - c.o);
    a -= G * this.grade * 0.5;
    if (press && this.sp > 0.4) a -= mu * BRAKE * this.stop * press * (o.hands ? 1.08 : 1) * (gas && !this.dr ? 0.55 : 1);
    if (brk && this.sp <= 0.4 && !this.done && !gas)
      a = this.sp > -9 ? -7 * brk : 0; // задна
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
    if (st.cfg.loop && o.hands && !gas && !brk && Math.abs(this.sp) < 0.25) this.sp = 0; // спира съвсем, а не пълзи с 1 км/ч
    if ((was > 0 && this.sp < 0 && (this.done || !(brk && !gas))) || (was < 0 && this.sp > 0 && this.done)) this.sp = 0;
    this.ax += (a - this.ax) * Math.min(1, dt * 7);
    this.wheel = Math.max(0, (this.wheel || 0) - dt);

    // --- завиване
    let aside = false;
    const V = Math.abs(this.sp),
      geo = V / TURN,
      lim = lat / Math.max(V, 8);
    // между колите: накъде по пътя кара и на какъв ъгъл е спрямо него
    const free = o.hands && !!st.cfg.loop;
    if (free && !this.wreck && !this.done) this.face = Math.cos(this.vd - this.rh) < 0 ? -1 : 1;
    const off = this.angle();
    if (free) this.uturn(s, gas, off, V, dt);
    if (this.done && !this.wreck) {
      // след финала кара по пътя
      const e = wrapA(this.rh - this.vd);
      this.steerRate(clamp(e * 2.6 + this.k * V - (this.l - [0, 3, -3][(this.park || 0) % 3]) * 0.06, -lim, lim), dt, 0); // всеки спира на свое място, по реда на финиширане
    } else if (this.spin > 0) {
      this.spin -= dt;
      this.h += this.spinD * 6.283 * dt * (this.wreck ? Math.min(1, V / 9) : 1); // катастрофиралата се върти, докато спре
      this.b = this.h - this.vd;
      if (this.wreck) this.b = wrapA(this.b);
      else if (this.spin <= 0) {
        this.b = 0;
        this.h = this.vd;
        this.steer = 0;
      }
    } else if (this.wreck)
      this.yaw = 0; // остава, както е спряла
    else if (this.dr) {
      const k = this.steer * this.dr,
        w = this.slide(k, V, lim),
        bt =
          this.dr *
          ((G ? 0.62 : 0.4) + (G && k < 0 ? 0.24 : 0.16) * k + 0.14 * (I.b ? 1 : 0) + 0.12 * clamp(this.need - 1, 0, 1)) *
          (G ? 1 - 0.45 * clamp((this.cut || 0) / COAST, 0, 1) : 1);
      this.steerRate(w, dt, bt, o.hands);
    } else if ((aside = free && this.sp > 4 && Math.abs(off) < LANEA && this.turnK !== 1)) {
      const raw = I.d ? Math.sign(I.s) : clamp(I.s, -1, 1),
        top = ACROSS[0] * clamp(0.7 + 0.28 * mu, 0.94, 1.08) * clamp(0.6 + 0.4 * soft, 0.7, 1.4) * clamp(V / 20, 0.2, 1),
        edge = st.wall - 1.1, // до мантинелата се плъзга успоредно, без да се удря
        l = this.l * this.face,
        now = Math.sin(off) * V,
        want = clamp(raw * top, -Math.max(0, edge + l) * 6, Math.max(0, edge - l) * 6),
        a = (want * now < 0 || Math.abs(want) < Math.abs(now) ? ACROSS[2] : ACROSS[1]) * dt,
        next = clamp(now + clamp((want - now) * Math.min(1, dt * 16), -a, a), -V * 0.7, V * 0.7),
        to = Math.asin(next / V),
        e = V > 14 ? to : off + clamp(to - off, -3 * dt, 3 * dt), // при бавно каране се изправя плавно, без да скача
        nose = clamp(e * 1.25, -0.17, 0.17); // при бавно каране не застава напреки на пътя
      this.vd += e - off;
      const db = (nose - e - this.b) * Math.min(1, dt * 14);
      this.b += V > 14 ? db : clamp(db, -2.5 * dt, 2.5 * dt);
      this.bv = 0;
      this.h = this.vd + this.b;
      this.yaw = 0;
      this.ay = (next - now) / dt;
    } else if (free) {
      // бавно без газ или напреки на пътя: завива свободно и може да обърне. Пуснеш ли стрелката, се изправя към по-близката посока
      const u = Math.sign(this.steer) || 1,
        a = this.vd - this.rh,
        out = Math.sin(a) * u >= 0 ? 1 : -1, // към коя страна на пътя го носи завоят
        room = st.wall - 2.4 - out * u * this.l,
        fit = clamp(room / Math.max(0.1, 1 + out * Math.cos(a)), 1.5, UTURN), // до мантинелата завива на място, за да се побере
        turn = Math.min(V / (this.sp < 0 ? TURN : fit), lim * 1.04);
      let w = this.turnK > 1 ? 0 : this.steer * turn * (this.sp < 0 ? -1 : 1);
      if ((Math.abs(s) < 0.08 || this.turnK > 1) && (V > 4 || gas || this.turnK > 1)) w += clamp(-off * 3.6, -turn * 0.8, turn * 0.8);
      this.steerRate(w, dt, this.steer * 0.05, true);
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
    this.slip = (aside ? 0 : clamp((Math.abs(this.b) - 0.1) * 2.4, 0, 1)) * (V > 6 ? 1 : 0) + (brk > 0.5 && V > 14 ? 0.25 : 0);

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
      const lost = (V < 2.5 && gas > 0 && !brk) || (!st.cfg.loop && Math.abs(wrapA(this.h - this.rh)) > 1.9); // между колите може да се кара и обратно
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
      e = this.angle() * d,
      l = this.l * this.face * d;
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
      most = clamp(room / (Math.max(V, 12) * (this.st.cfg.loop ? 1.1 : 0.55)), -0.12, 0.75);
    w = Math.min(w, Math.max(road, -lim) + (most - e) * 5);
    return d * clamp(w, -lim * 0.5, lim * 1.8);
  }

  // Между колите: кога задържаната стрелка значи „обърни“, а не „смени лентата“. Почва от място, при бавно каране без газ или ако колата
  // вече е напреки; продължава и с газ, докато държиш същата стрелка, и свършва, щом колата застане в другата посока
  uturn(s, gas, off, V, dt) {
    const k = Math.abs(s) < 0.5 ? 0 : Math.sign(s) * (this.sp < 0 ? -1 : 1);
    if (!k || k !== this.turnS) this.turnK = 0;
    this.turnS = k;
    if (!this.turnK && k && !this.dr && ((V < 11 && !gas) || V < 2 || (V < 14 && Math.abs(off) > 0.7 && k * off > 0))) {
      this.turnK = 1;
      this.turnF = Math.abs(off) > 0.5 && k * off < 0 ? 0 : this.face; // вече е почти в другата посока: само се доизправя
    }
    if (this.turnK !== 1) return;
    if (this.face !== this.turnF && Math.abs(off) < 0.5) this.turnK = 2;
    else if (this.sp > 8) this.sp -= (this.sp - 8) * Math.min(1, dt * 6); // в завоя не набира, за да се побере на пътя
  }

  // Ъгъл между посоката на движение и пътя, а ако е обърнала, спрямо обратната посока
  angle() {
    return wrapA(this.vd - this.rh - (this.face < 0 ? Math.PI : 0));
  }

  // Завърта посоката на движение с w рад/с и води ъгъла на плъзгане към bt
  steerRate(w, dt, bt, soft) {
    this.yaw += (w - this.yaw) * Math.min(1, dt * (soft ? 14 : 16));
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
    if (st.cfg.loop && this.man && !this.wreck && Math.abs(this.sp) < 12) {
      // между колите бавно в мантинелата: опира и се плъзга, без да подскача и да се завърта сама
      if (vn > 0) this.sp *= 1 - Math.min(1, (6 * dt * vn) / Math.max(1, Math.abs(this.sp)));
      this.vel();
    } else if (vn > 0) {
      const tx = Math.sin(this.rh),
        tz = Math.cos(this.rh);
      let vt = this.vx * tx + this.vz * tz;
      vt *= 1 - 0.003 - Math.min(0.57, 1 - Math.exp(-Math.max(0, vn - 0.5) / 18.5)); // колкото по-право в стената, толкова повече губи
      this.setV(tx * vt - nx * vn * 0.24, tz * vt - nz * vn * 0.24);
      const e = wrapA(this.rh + (this.face < 0 ? Math.PI : 0) - this.h),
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
  for (const t of st.things)
    if (!t.got && Math.abs(m.s - t.s) < 2.8 && Math.abs(m.l - t.l) < 2.1) {
      t.got = 8;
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
