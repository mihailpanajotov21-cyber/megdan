// Краткото обучение: пет стъпки на празно трасе, всяка чака да я направиш
import { t } from './lang.js';
import { save } from './store.js';
import { stepKeys } from './keys.js';

export const LEARN_COINS = 300; // само първия път
// look: кои бутони светят; keys: с какво става от клавиатура; go: започва стъпката; part: колко от нея е готово, от 0 до 1
const STEPS = [
  { say: () => t('Дръж газта.'), keys: 'g', look: ['gas'], part: m => m.sp / 26 },
  {
    say: () => t('Завий малко наляво, после надясно.'),
    keys: 'lr',
    look: ['arr', 'whl'],
    part: (m, q, dt) => {
      const s = m.inp.s;
      if (s > 0.4) q.l = Math.min(0.35, (q.l || 0) + dt);
      if (s < -0.4) q.r = Math.min(0.35, (q.r || 0) + dt);
      return ((q.l || 0) + (q.r || 0)) / 0.7;
    },
  },
  {
    say: () => t('Сега спри със спирачката.'),
    keys: 'b',
    look: ['brk'],
    part: (m, q) => {
      q.v = Math.max(q.v || 14, m.sp);
      return m.inp.b > 0.5 && m.sp < Math.max(12, q.v - 16) ? 1 : 0;
    },
  },
  {
    say: () => t('В завоя дръж „Плъзгане“ и завий навътре.'),
    keys: 'x+l',
    look: ['both', 'arr', 'whl'],
    part: (m, q, dt) => {
      if (m.dr && m.sp > 11) q.t = (q.t || 0) + dt;
      return (q.t || 0) / 1.6;
    },
  },
  {
    say: () => t('Плъзгането пълни турбото. Пусни го!'),
    keys: 'n',
    look: ['boost'],
    go: m => {
      m.boost = 1;
    },
    part: (m, q, dt) => {
      if (m.burn) q.t = (q.t || 0) + dt;
      return (q.t || 0) / 0.9;
    },
  },
];

export class Lesson {
  constructor(keys) {
    this.keys = keys;
    this.i = -1;
    this.rest = 0;
  }
  get n() {
    return STEPS.length;
  }
  get now() {
    return STEPS[this.i];
  }
  text() {
    return this.now.say() + (this.keys ? ' ' + t('Клавиши: {0}', stepKeys(save.opt, this.now.keys)) : '');
  }
  // Връща step, когато започва нова стъпка, и end, когато всичко е направено
  step(dt, m) {
    if (this.end) return null;
    if (this.i < 0 || this.ok) {
      // между стъпките има малка почивка, за да се види, че е станало
      if ((this.rest -= dt) > 0) return null;
      this.ok = false;
      this.i++;
      if (this.i >= STEPS.length) {
        this.end = true;
        return 'end';
      }
      this.q = {};
      this.part = 0;
      this.now.go?.(m);
      return 'step';
    }
    this.part = Math.max(this.part, Math.min(1, this.now.part(m, this.q, dt)));
    if (this.part < 1) return null;
    this.ok = true;
    this.rest = 1;
    return 'ok';
  }
}
