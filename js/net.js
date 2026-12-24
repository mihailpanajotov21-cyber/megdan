// Връзка между телефоните в стаята през малък сървър, който само препраща
import { clamp, wrapA } from './race.js';
import { STEP } from './track.js';

export class Net {
  // on(събитие, данни): state, room, come, gone, none, busy, full, lost, msg [какво, данни, от кое място]
  // peer: мястото на домакина, по неговия часовник карат всички
  constructor(url, on) {
    this.url = url;
    this.on = on;
    this.off = 0; // разлика между двата часовника, мс
    this.best = 1e9; // най-бързото отиване и връщане
    this.open = false;
  }

  // Безплатният сървър заспива след 15 минути, затова пробва до минута и половина
  async connect() {
    const t0 = performance.now();
    this.dead = false;
    while (!this.dead && performance.now() - t0 < 100000) {
      try {
        await new Promise((ok, no) => {
          const ws = (this.ws = new WebSocket(this.url)),
            t = setTimeout(() => {
              ws.close();
              no();
            }, 25000);
          ws.onopen = () => {
            clearTimeout(t);
            ok();
          };
          ws.onerror = () => {
            clearTimeout(t);
            no();
          };
        });
        if (this.dead) {
          this.ws.close();
          return false;
        } // отказал се е точно докато се отваряше
        this.open = this.heard = true;
        this.ws.onmessage = e => {
          this.heard = true;
          this.got(e.data);
        };
        this.ws.onclose = () => this.drop();
        // телефонът не казва, когато мрежата изчезне: пита сървъра през 3 секунди, три пъти без отговор е прекъсната връзка
        this.beat = setInterval(() => {
          this.miss = this.heard ? 0 : this.miss + 1;
          this.heard = false;
          if (this.miss > 2) this.drop();
          else this.raw({ t: 'ping' });
        }, 3000);
        return true;
      } catch {
        if (this.dead) return false;
        this.on('state', Math.round((performance.now() - t0) / 1000));
        await new Promise(r => setTimeout(r, 1500));
      }
    }
    return false;
  }

  drop() {
    if (!this.open) return;
    this.open = false;
    clearInterval(this.beat);
    try {
      this.ws.close();
    } catch {
      /* вече е затворена */
    }
    if (!this.dead) this.on('lost', {});
  }
  close() {
    this.dead = true;
    clearInterval(this.beat);
    try {
      this.ws?.close();
    } catch {
      /* вече е затворена */
    }
    this.open = false;
  }
  raw(o) {
    if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(o));
  }
  send(k, v) {
    if (this.ws?.readyState === 1) this.ws.send('#' + JSON.stringify([k, v]));
  } // до всички в стаята
  to(id, k, v) {
    if (this.ws?.readyState === 1) this.ws.send('@' + id + JSON.stringify([k, v]));
  } // само до един

  got(s) {
    let m;
    try {
      m = JSON.parse(s[0] === '#' ? s.slice(2) : s);
    } catch {
      return;
    } // повредено съобщение: все едно не е идвало
    if (s[0] === '#') {
      if (!Array.isArray(m)) return;
      const from = +s[1],
        [k, v] = m;
      if (k === 'tq') return this.to(from, 'ta', [v, performance.now()]); // сверяване на часовниците
      if (k === 'ta') {
        if (from !== this.peer || !Number.isFinite(v?.[0]) || !Number.isFinite(v[1])) return;
        // по-бързият отговор е по-точен; а ако старата разлика вече е невъзможна, единият телефон е спал и часовникът му е стоял
        const now = performance.now(),
          rtt = now - v[0],
          off = v[1] - (v[0] + rtt / 2);
        if (rtt < this.best || Math.abs(off - this.off) > (rtt + this.best) / 2 + 5) {
          this.best = rtt;
          this.off = off;
        }
        return;
      }
      return this.on('msg', [k, v, from]);
    }
    if (!m?.t || m.t === 'pong') return;
    this.on(m.t, m);
  }

  // Чий е часовникът: домакинът се сменя, когато излезе
  follow(id, me) {
    if (this.peer === id) return;
    this.peer = id;
    this.best = id === me ? 0 : 1e9;
    if (id === me) this.off = 0;
  }
  // Няколко бързи въпроса „колко е часът при теб“, остава най-точният
  async sync(n = 9) {
    if (this.best === 0) return true;
    for (let i = 0; i < n; i++) {
      this.to(this.peer, 'tq', performance.now());
      await new Promise(r => setTimeout(r, 110));
    }
    await new Promise(r => setTimeout(r, 350));
    return this.best < 1e8;
  }
  toMine(t) {
    return t - this.off;
  } // техен момент към моя часовник
}

const r3 = v => Math.round(v * 1000) / 1000,
  r2 = v => Math.round(v * 100) / 100;
export const pack = (m, t) => [
  r3(t),
  r2(m.x),
  r2(m.z),
  r3(m.h),
  r3(m.vd),
  r2(m.sp),
  r2(m.steer),
  r2(m.S),
  r2(m.yaw || 0),
  r2(m.boost),
  r2(m.rpm),
  (m.dr ? 1 : 0) | (m.burn ? 2 : 0) | (m.brk > 0.3 ? 4 : 0) | (m.spin > 0 ? 8 : 0) | (m.thr > 0.3 ? 16 : 0) | (m.off ? 32 : 0),
];

// Чуждата кола: предвижда къде е сега по последното съобщение и плавно поправя грешката
export class Ghost {
  constructor(racer) {
    this.r = racer;
    this.ex = this.ez = this.eh = 0;
    this.age = 0;
  }
  take(p) {
    if (!Array.isArray(p) || p.length < 12 || !p.every(q => Number.isFinite(q) && Math.abs(q) < 1e5)) return; // повредено съобщение не мести колата
    if (this.p && p[0] < this.p[0]) return;
    const a = this.p && this.at(this.last ?? p[0]);
    this.p = p;
    if (a) {
      // разликата между старото и новото предвиждане се разтваря за две десети
      const b = this.at(this.last ?? p[0]);
      this.ex += a.x - b.x;
      this.ez += a.z - b.z;
      this.eh += wrapA(a.h - b.h);
      if (Math.hypot(this.ex, this.ez) > 25) this.ex = this.ez = this.eh = 0;
    }
  }
  at(t) {
    const [t0, x, z, h, vd, sp, , , yaw] = this.p,
      d = clamp(t - t0, 0, 0.6),
      y = clamp(yaw, -3, 3) * Math.min(d, 0.25),
      m = vd + y / 2;
    return { x: x + Math.sin(m) * sp * d, z: z + Math.cos(m) * sp * d, h: h + y, vd: vd + y, d };
  }
  step(dt, t) {
    const r = this.r,
      p = this.p,
      k = Math.exp(-dt * 7);
    this.last = t;
    if (!p) return;
    const a = this.at(t);
    this.age = t - p[0];
    this.ex *= k;
    this.ez *= k;
    this.eh *= k;
    r.x = a.x + this.ex;
    r.z = a.z + this.ez;
    r.h = a.h + this.eh;
    r.vd = a.vd;
    r.sp = this.age > 1.5 ? 0 : p[5];
    r.b = wrapA(r.h - r.vd);
    r.steer = p[6];
    r.yaw = p[8];
    r.ay = r.yaw * r.sp;
    r.boost = p[9];
    r.rpm = p[10];
    r.dr = p[11] & 1 ? Math.sign(r.steer) || 1 : 0;
    r.drift = r.dr ? 1 : 0;
    r.burn = p[11] & 2 ? 1 : 0;
    r.brk = p[11] & 4 ? 1 : 0;
    r.spin = p[11] & 8 ? 0.1 : 0;
    r.thr = p[11] & 16 ? 1 : 0.1;
    r.off = !!(p[11] & 32);
    r.slip = clamp((Math.abs(r.b) - 0.1) * 2.4, 0, 1);
    // къде е по пътя: от изминатото, за да не се обърка обиколката
    const P = r.st.P,
      S = p[7] + p[5] * a.d;
    if (P.closed) {
      r.lap = Math.floor(S / P.len);
      r.i = clamp(Math.floor((S - r.lap * P.len) / STEP), 0, P.n - 2);
    } else r.i = clamp(Math.floor(S / STEP), 0, P.n - 2);
    r.vel();
    r.locate();
  }
}
