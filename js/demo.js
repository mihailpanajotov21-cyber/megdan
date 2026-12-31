// Урокът за „Полицейско преследване“: играта сама показва какво се прави, а отгоре пише защо. Нищо не се записва
import { t } from './lang.js';
import { LANES } from './track.js';
import { clamp } from './race.js';

const cop = (n, d, l, v, st, o) => ({ n, d, l, v, lv: 0, side: 1, st, time: 0, hp: 9, think: 0, yaw: 0, spin: 0, roll: 0, hit: 0, calm: 99, head: 0, wild: false, ...o });
// say: какво пише; time: най-много толкова секунди; go: подрежда сцената; run: кара и казва кога е готово
const SCENES = [
  {
    say: () => t('Полицията те гони! Дръж газта и не спирай.') + '\n' + t('Колкото по-дълго издържиш, толкова повече звезди и полицаи.'),
    time: 5.5,
    go: (Q, m) => {
      Q.star = 1;
      Q.list = [cop(0, -13, m.l + 3, m.sp, 'show', { a: 2.5, rl: 3.1 }), cop(1, -24, m.l - 3, m.sp, 'show', { a: -1, rl: -3.1 })];
    },
    run: (D, m) => D.drive(m, 1.5 * Math.sin(D.u * 1.1), 58),
  },
  {
    say: () => t('Блъсни полицая пред теб: 50 монети!') + '\n' + t('Един удар отстрани или два със засилка отзад и излиза от пътя.'),
    time: 13,
    go: (Q, m, D) => {
      Q.list = [cop(2, 34, m.l, m.sp, 'show', { a: 20, hp: 3 })];
      D.hits = 0;
      D.wait = 0;
    },
    run: (D, m, Q, dt) => {
      const c = Q.list.find(c => c.n === 2);
      if (!c || c.st === 'out') return D.drive(m, m.l, 55), (D.end = (D.end || 0) + dt) > 2.2;
      if (D.wait > 0) {
        // отдръпва се и пак набира
        D.wait -= dt;
        c.a = 17;
        D.drive(m, c.l, 44);
      } else {
        c.a = 3; // спира пред теб
        if (c.d < 13) c.v = Math.min(c.v, m.sp - 17);
        D.drive(m, c.l, 80, true);
        if ((c.rear || 0) > D.hits) {
          D.hits = c.rear;
          D.wait = 1.6;
        }
      }
    },
  },
  {
    say: () => t('Блокада! Мини през дупката.') + '\n' + t('Жълтият знак ти показва накъде да отидеш.'),
    time: 12,
    go: (Q, m) => {
      Q.star = 3;
      Q.list = [];
      // дупката да не е в твоята лента: така се вижда как се заобикаля
      let best = null;
      for (let i = 0; i < 12; i++) {
        Q.build();
        const q = Math.min(...Q.block.open.map(l => Math.abs(l - m.l)));
        if (!best || q > best.q) best = { q, B: Q.block };
      }
      Q.block = best.B;
      Q.block.d = 420;
    },
    run: (D, m, Q) => {
      const B = Q.block,
        l = B ? B.open.reduce((a, q) => (Math.abs(q - m.l) < Math.abs(a - m.l) ? q : a)) : m.l;
      D.drive(m, !B || B.d < 300 ? l : m.l, 56);
      return !B || B.d < -45;
    },
  },
  {
    say: () => t('Шипове! Заобиколи ги.') + '\n' + t('Минеш ли през тях, 5 секунди караш бавно.'),
    time: 10,
    go: (Q, m, D) => {
      Q.block = null;
      Q.list = [cop(3, 80, m.l, m.sp + 6, 'show', { a: 118 })];
      D.put = 0;
    },
    run: (D, m, Q) => {
      if (!D.put && D.u > 2.6) {
        const c = Q.list[0];
        D.put = 1;
        D.at = clamp(c.l, -5, 5);
        Q.spikes = [{ d: c.d - 3, l: D.at, hit: false }];
        D.tell({ k: 'spikes', l: D.at });
        c.a = 200;
      }
      const s = Q.spikes[0];
      D.drive(m, D.put && s && s.d > -4 ? (D.at > 0 ? D.at - 5.4 : D.at + 5.4) : m.l, 48);
      return D.put && (!s || s.d < -25);
    },
  },
  {
    say: () => t('Спреш ли, те обграждат.') + '\n' + t('Напълни ли се червената лента, си арестуван. Дай назад и ги заобиколи, докато има време.'),
    time: 16,
    go: (Q, m) => {
      Q.spikes = [];
      Q.star = 3;
      Q.list = [cop(0, -18, 2, m.sp, 'chase'), cop(1, -26, -2, m.sp, 'chase'), cop(2, -36, 1, m.sp, 'chase')];
    },
    run: (D, m, Q) => D.drive(m, 0, 0),
  },
];

export class Demo {
  constructor(play) {
    this.p = play;
    this.i = -1;
    this.u = 0;
    this.inp = { s: 0, g: 0, b: 0, n: 0, d: 0 };
  }
  get n() {
    return SCENES.length;
  }
  tell(e) {
    this.p.cop(e);
  }
  // към място l настрани и скорост v
  drive(m, l, v, burn) {
    const I = this.inp,
      side = m.vx * Math.cos(m.rh) - m.vz * Math.sin(m.rh);
    I.s = clamp((clamp((l - m.l) * 1.1, -6, 6) - side) * 0.3, -1, 1);
    if (Math.abs(I.s) < 0.06) I.s = 0;
    I.g = m.sp < v ? 1 : 0;
    I.b = m.sp > v + 6 || (!v && m.sp > 0.6) ? 1 : 0;
    I.n = burn && I.g ? 1 : 0;
    if (burn) m.boost = Math.max(m.boost, 0.5);
    return false;
  }
  step(dt) {
    const { p } = this,
      Q = p.police,
      m = p.me.r;
    // пътят е празен, за да се вижда само това, което се обяснява
    p.traffic.list.length = 0;
    p.traffic.next.fill(1e9);
    p.traffic.late = 9;
    Q.next = Q.spikeT = Q.blockT = 1e9;
    Q.t = 0;
    const S = SCENES[this.i];
    if (S) {
      this.u += dt;
      // „show“: полицаят си стои на мястото, което сцената му е дала
      for (const c of Q.list) if (c.st === 'show') c.v += clamp(m.sp + clamp((c.a - c.d) * 0.9, -14, 14) - c.v, -22 * dt, 16 * dt);
      const done = S.run(this, m, Q, dt);
      p.G.hud.taught(Math.min(1, this.u / S.time));
      if (!done && this.u < S.time) return;
    }
    this.i++;
    this.u = this.end = 0;
    Q.bust = 0;
    if (this.i >= SCENES.length) {
      this.done = true;
      p.ended = true;
      return;
    }
    SCENES[this.i].go(Q, m, this);
    p.G.hud.teach(SCENES[this.i].say(), this.i + 1, SCENES.length);
    p.G.hud.star();
  }
}
