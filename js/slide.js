// „Плъзгане“: точки за дълго каране настрани. Колкото по-бързо и по-настрани, толкова повече; след всеки 4 секунди в една серия точките се умножават с още едно, а по ръба на пътя са с половината повече
export const TIMES = [60, 0]; // една минута или без край (0): тогава свършва от паузата
export const SLIDE_CAP = 2000; // най-много монети на ден от това ниво
const RATE = 7,
  STEP_T = 4,
  MAX = 5; // точки за метър в секунда и радиан; през колко секунди расте множителят; докъде
const EDGE = 2.6; // толкова метра до ръба на асфалта е „по ръба“ и точките са с половината повече
const KEEP = 1.3; // толкова секунди след плъзгане серията още чака следващото
export const PER = [20, 10]; // за толкова точки една монета: всички точки; най-добрата серия (плаща се отделно и отгоре)
export const slideCoins = (score, top) => [Math.floor(score / PER[0]), Math.floor(top / PER[1])];

export class Slide {
  constructor(time) {
    this.of = time;
    this.time = time || Infinity;
    this.score = 0; // прибраните точки
    this.sum = 0; // точките от сегашната серия
    this.k = 1; // множителят ѝ
    this.t = 0; // колко секунди плъзгане има в нея
    this.idle = 9;
    this.top = 0; // най-добрата серия
    this.long = 0; // най-дългата, сек
    this.total = 0; // общо плъзгане, сек
  }
  // Монетите дотук: [от точките, от най-добрата серия]; сегашната серия също се брои
  coins() {
    return slideCoins(this.score + Math.round(this.sum), Math.max(this.top, Math.round(this.sum)));
  }
  get left() {
    return this.sum ? Math.max(0, 1 - this.idle / KEEP) : 0;
  } // колко още чака серията
  // Връща какво е станало: up множителят порасна, bank серията е прибрана, lost стената взе цялата серия
  step(dt, m, hit) {
    const side = m.st.h - Math.abs(m.l),
      on = m.dr && m.sp > 11 && Math.abs(m.b) > 0.16 && !m.off;
    this.rim = on && side < EDGE; // по ръба
    if (hit && this.sum) return this.close('lost', 0);
    if (on) {
      const k = Math.min(MAX, 1 + Math.floor((this.t += dt) / STEP_T)),
        up = k > this.k;
      this.total += dt;
      this.idle = 0;
      this.k = k;
      this.sum += m.sp * Math.abs(m.b) * RATE * k * (this.rim ? 1.5 : 1) * dt;
      return up ? { e: 'up', k } : null;
    }
    this.idle += dt;
    return this.sum && this.idle > KEEP ? this.close('bank', 1) : null;
  }
  close(e, part) {
    const all = Math.round(this.sum),
      pts = Math.round(this.sum * part);
    this.score += pts;
    this.top = Math.max(this.top, pts);
    this.long = Math.max(this.long, this.t);
    this.sum = this.t = 0;
    this.k = 1;
    this.idle = 9;
    return { e, pts: part ? pts : all };
  }
}
