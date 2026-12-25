// Звукът: двигатели (js/motors.js), гуми, вятър, удари и бутони
import { MOTORS, AT, rpmOf, bake, bang } from './motors.js';

export class Sound {
  constructor() {
    this.on = false;
  }

  // Тръгва чак след докосване, иначе браузърът го спира
  start(ctx) {
    if (this.ctx) {
      if (!document.hidden) this.ctx.resume?.();
      return;
    }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A && !ctx) return;
    const c = (this.ctx = ctx || new A()),
      m = (this.master = c.createGain()),
      k = c.createDynamicsCompressor();
    m.gain.value = this.mute ? 0 : 0.8;
    m.connect(k);
    k.connect(c.destination);
    this.bus = c.createGain(); // двигателите, гумите и вятърът: в пауза млъкват, а бутоните пак щракат
    this.bus.gain.value = this.hushed ? 0 : 1;
    this.bus.connect(m);
    const n = c.sampleRate * 2,
      b = (this.noise = c.createBuffer(1, n, c.sampleRate)),
      d = b.getChannelData(0);
    let l = 0;
    for (let i = 0; i < n; i++) {
      l = l * 0.2 + (Math.random() * 2 - 1) * 0.8;
      d[i] = l;
    }
    this.on = true;
  }

  setMute(v) {
    this.mute = v;
    if (this.master) this.master.gain.setTargetAtTime(v ? 0 : 0.8, this.ctx.currentTime, 0.05);
  }

  hush(v) {
    this.hushed = v;
    this.bus?.gain.setTargetAtTime(v ? 0 : 1, this.ctx.currentTime, 0.03);
  }
  sleep(v) {
    v ? this.ctx?.suspend?.() : this.ctx?.resume?.();
  } // когато играта не се вижда

  loop(type, f, q, out) {
    const c = this.ctx,
      s = c.createBufferSource(),
      fl = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.noise;
    s.loop = true;
    fl.type = type;
    fl.frequency.value = f;
    fl.Q.value = q;
    g.gain.value = 0;
    s.connect(fl);
    fl.connect(g);
    g.connect(out);
    s.start(0, Math.random() * 1.8);
    return { s, fl, g };
  }

  // Записите на един двигател: смятат се веднъж. far: за чужда кола, само с газ
  motor(id, far) {
    const m = ((this.motors ||= {})[id] ||= { on: [], off: [], bang: [] }),
      s = MOTORS[id],
      c = this.ctx,
      put = (d, rate) => {
        const b = c.createBuffer(1, d.length, rate);
        b.getChannelData(0).set(d);
        return b;
      };
    for (const k of far ? ['on'] : ['on', 'off'])
      if (!m[k].length)
        for (const at of AT) {
          const q = bake(s, rpmOf(s, at), k === 'on');
          m[k].push({ b: put(q.data, q.rate), rpm: q.rpm });
        }
    if (!far && !m.bang.length) for (let i = 0; i < 4; i++) m.bang.push(put(bang(s, 11 + i * 97), 32000));
    return m;
  }
  // Преди старта, за да не засича по време на каране
  warm(me, others = []) {
    if (!this.on) return;
    this.motor(me);
    for (const id of others) this.motor(id, true);
  }

  // Двигател на една кола. set(...) се вика на всеки кадър, vol и pan са за чуждите коли, x: { burn: турбото е пуснато }
  engine(id, far = false) {
    if (!this.on) return null;
    const c = this.ctx,
      s = MOTORS[id],
      M = this.motor(id, far),
      vol = c.createGain(),
      pan = c.createStereoPanner ? c.createStereoPanner() : null,
      out = c.createGain(),
      lp = c.createBiquadFilter(),
      stops = [];
    out.gain.value = 0;
    lp.type = 'lowpass';
    lp.Q.value = 0.5;
    lp.frequency.value = 9000;
    lp.connect(out);
    out.connect(vol);
    if (pan) {
      vol.connect(pan);
      pan.connect(this.bus);
    } else vol.connect(this.bus);
    const reel = q => {
      const n = c.createBufferSource(),
        g = c.createGain();
      n.buffer = q.b;
      n.loop = true;
      g.gain.value = 0;
      n.connect(g);
      g.connect(lp);
      n.start(0, Math.random() * q.b.duration);
      stops.push(n);
      return { r: n.playbackRate, g: g.gain, rpm: q.rpm };
    };
    const on = M.on.map(reel),
      off = far ? [] : M.off.map(reel);
    const tone = (type, g = 0) => {
      const o = c.createOscillator(),
        a = c.createGain();
      o.type = type;
      a.gain.value = g;
      o.connect(a);
      a.connect(vol);
      o.start();
      stops.push(o);
      return { f: o.frequency, g: a.gain };
    };
    const hiss = (type, f, q) => {
      const n = this.loop(type, f, q, vol);
      stops.push(n.s);
      return { f: n.fl.frequency, g: n.g.gain };
    };
    const ty = hiss('bandpass', 1050, 3.2),
      wi = hiss('lowpass', 500, 0.4),
      gv = hiss('bandpass', 240, 0.7),
      tu = s.turbo && !far ? [tone('sine'), hiss('bandpass', 4000, 5)] : null,
      wh = s.whine && !far ? [tone('sawtooth'), tone('sine')] : null,
      je = s.jet ? [hiss('bandpass', 700, 0.8), hiss('lowpass', 260, 0.6), tone('sine'), tone('sine')] : null;
    // еднократен звук през фукането на тази кола
    const shot = (b, at, g, rate = 1) => {
      const n = c.createBufferSource(),
        a = c.createGain();
      n.buffer = b;
      n.playbackRate.value = rate;
      a.gain.value = g;
      n.connect(a);
      a.connect(vol);
      n.start(at);
    };
    // излишният въздух от турбото: „пшш“ или „сту-ту-ту“
    const blow = (t, k) => {
      const n = c.createBufferSource(),
        f = c.createBiquadFilter(),
        a = c.createGain(),
        d = s.flut ? 0.42 : 0.5;
      n.buffer = this.noise;
      f.type = 'bandpass';
      f.Q.value = 1.6;
      f.frequency.setValueAtTime(s.flut ? 2600 : 5200, t);
      f.frequency.exponentialRampToValueAtTime(s.flut ? 1100 : 1700, t + d);
      a.gain.setValueAtTime(0.0001, t);
      if (s.flut)
        for (let i = 0; i < 6; i++) {
          const q = t + 0.01 + i * (0.05 + i * 0.004);
          a.gain.linearRampToValueAtTime(0.5 * k * Math.pow(0.78, i), q + 0.012);
          a.gain.linearRampToValueAtTime(0.03 * k, q + 0.042);
        }
      else a.gain.linearRampToValueAtTime(0.42 * k, t + 0.02);
      a.gain.exponentialRampToValueAtTime(0.0005, t + d);
      n.connect(f);
      f.connect(a);
      a.connect(vol);
      n.start(t, Math.random());
      n.stop(t + d + 0.05);
    };
    let dead = false,
      last = 0,
      load = 0, // колко е натоварен двигателят, с малко закъснение
      spool = 0,
      was = 0, // газта и оборотите от предния кадър
      rev = 0,
      pops = 0,
      nextPop = 0,
      calm = 0,
      wob = 0;
    return {
      set: (rpm, thr, v, slip, off2, vl = 1, pn = 0, x = {}) => {
        if (dead) return;
        const t = c.currentTime,
          dt = Math.min(0.1, Math.max(0.001, t - last)),
          T = 0.03,
          to = (p, y, k = T) => p.setTargetAtTime(y, t, k);
        last = t;
        load += (thr - load) * Math.min(1, dt * (thr > load ? 22 : 16));
        wob += ((Math.random() - 0.5) * 0.02 - wob) * Math.min(1, dt * 9); // никой двигател не стои на съвсем равни обороти
        const now = rpmOf(s, Math.max(0, Math.min(1.08, rpm))) * (1 + wob * (rpm < 0.2 ? 1.6 : 0.5));
        // между двата най-близки записа, по логаритъм
        const w = on.map(() => 0),
          L = on.map(q => Math.log(now / q.rpm));
        if (L[1] < 0) {
          const k = Math.max(0, Math.min(1, -L[1] / (L[0] - L[1])));
          w[0] = Math.sin((k * Math.PI) / 2);
          w[1] = Math.cos((k * Math.PI) / 2);
        } else {
          const k = Math.max(0, Math.min(1, L[1] / (L[1] - L[2])));
          w[1] = Math.cos((k * Math.PI) / 2);
          w[2] = Math.sin((k * Math.PI) / 2);
        }
        on.forEach((q, i) => {
          to(q.r, now / q.rpm, 0.02);
          to(q.g, w[i] * (far ? 0.55 + 0.45 * load : Math.sqrt(load)), 0.03);
        });
        off.forEach((q, i) => {
          to(q.r, now / q.rpm, 0.02);
          to(q.g, w[i] * Math.sqrt(1 - load) * 0.8, 0.03);
        });
        const loud = (0.3 + 0.34 * rpm) * (0.5 + 0.5 * load) * s.vol * (x.burn ? 1.22 : 1);
        to(out.gain, loud, 0.04);
        to(lp.frequency, far ? 4200 : 2600 + 9000 * load + 3000 * rpm, 0.05);

        // пускане на газта и смяна на предавка
        if (!far) {
          const lift = was > 0.5 && thr < 0.2,
            up = rev - rpm > 0.012 && calm <= 0; // оборотите паднаха, докато газта е прекъсната: следваща предавка
          if (lift) {
            if (tu && spool > 0.45) blow(t, spool * Math.min(1, s.turbo) * 0.8);
            if (s.pop && rpm > 0.5) {
              pops = Math.round((2 + Math.random() * 5) * s.pop);
              nextPop = t + 0.16 + Math.random() * 0.08;
            }
          }
          if (thr < 0.2 && up && rpm > 0.4 && s.crack && calm <= 0) {
            calm = 0.3;
            shot(M.bang[Math.floor(Math.random() * M.bang.length)], t + 0.02, 0.42 * s.crack, 0.9 + Math.random() * 0.2);
          }
          if (thr > 0.4) pops = 0;
          if (pops > 0 && t >= nextPop) {
            shot(M.bang[Math.floor(Math.random() * M.bang.length)], t, (0.16 + Math.random() * 0.34) * Math.min(1.25, 0.5 + s.pop * 0.6), 0.8 + Math.random() * 0.55);
            pops--;
            nextPop = t + 0.03 + Math.random() * 0.13;
          }
          calm -= dt;
        }
        was = thr;
        rev = rpm;

        if (tu) {
          const goal = load * Math.min(1, 0.15 + rpm * 1.1);
          spool += (goal - spool) * Math.min(1, dt * (goal > spool ? 2.6 : 7));
          to(tu[0].f, 2600 + spool * 5600, 0.05);
          to(tu[0].g, spool * spool * 0.022 * s.turbo, 0.05);
          to(tu[1].f, 1800 + spool * 4600, 0.05);
          to(tu[1].g, spool * spool * 0.13 * s.turbo, 0.05);
        }
        if (wh) {
          const f = (now / 60) * 9.2;
          to(wh[0].f, f, 0.02);
          to(wh[1].f, f * 2.01, 0.02);
          to(wh[0].g, (0.012 + 0.05 * load) * (0.25 + rpm) * s.whine);
          to(wh[1].g, (0.01 + 0.045 * load) * (0.25 + rpm) * s.whine);
        }
        if (je) {
          const k = Math.min(1, v / 139),
            p = (0.25 + 0.75 * k) * (0.45 + 0.55 * load);
          to(je[0].f, 500 + 2300 * k, 0.1);
          to(je[0].g, 0.03 + 0.2 * p, 0.08);
          to(je[1].f, 160 + 380 * k, 0.1);
          to(je[1].g, 0.08 + 0.34 * p + (x.burn ? 0.35 : 0), 0.08);
          to(je[2].f, 780 + 3900 * Math.pow(k, 0.7), 0.12);
          to(je[3].f, (780 + 3900 * Math.pow(k, 0.7)) * 1.342, 0.12);
          to(je[2].g, 0.008 + 0.022 * k, 0.1);
          to(je[3].g, 0.004 + 0.011 * k, 0.1);
        }
        to(ty.g, Math.min(0.2, slip * 0.2), 0.05);
        to(ty.f, 900 + v * 6, 0.1);
        to(wi.g, Math.min(0.13, v * v * 0.0000185), 0.1);
        to(wi.f, 300 + v * 11, 0.1);
        to(gv.g, off2 ? Math.min(0.3, v * 0.012) : 0, 0.05);
        to(vol.gain, vl, 0.08);
        if (pan) to(pan.pan, pn, 0.08);
      },
      stop: () => {
        if (dead) return;
        dead = true;
        vol.gain.setTargetAtTime(0, c.currentTime, 0.08);
        setTimeout(() => {
          for (const n of stops) n.stop();
          vol.disconnect();
          pan?.disconnect();
        }, 500);
      },
    };
  }

  beep(f, d = 0.14, g = 0.2, type = 'square', at = 0) {
    if (!this.on) return;
    const c = this.ctx,
      o = c.createOscillator(),
      a = c.createGain(),
      t = c.currentTime + at;
    o.type = type;
    o.frequency.value = f;
    a.gain.setValueAtTime(0, t);
    a.gain.linearRampToValueAtTime(g, t + 0.008);
    a.gain.setValueAtTime(g, t + d * 0.7);
    a.gain.exponentialRampToValueAtTime(0.0008, t + d);
    o.connect(a);
    a.connect(this.master);
    o.start(t);
    o.stop(t + d + 0.02);
  }

  tick() {
    this.beep(540, 0.045, 0.05, 'triangle');
  }
  pick() {
    [523, 784, 1175].forEach((f, i) => this.beep(f, 0.2, 0.13, 'triangle', i * 0.055));
  }
  coins() {
    [988, 1319, 1568, 2093].forEach((f, i) => this.beep(f, 0.14, 0.09, 'triangle', i * 0.07));
  }
  no() {
    this.beep(196, 0.16, 0.12, 'square');
    this.beep(156, 0.2, 0.12, 'square', 0.13);
  }
  flash() {
    this.beep(1900, 0.018, 0.06, 'square');
  } // лостът на фаровете щраква при всяко натискане

  horn() {
    for (const f of [392, 466]) this.beep(f, 0.42, 0.045, 'sawtooth');
  }

  // Шум през филтър, който се мести: свистене, пръскане
  sweep(f0, f1, q, d, g, pan = 0) {
    if (!this.on) return;
    const c = this.ctx,
      t = c.currentTime,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      a = c.createGain();
    s.buffer = this.noise;
    f.type = 'bandpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + d * 0.65);
    a.gain.setValueAtTime(0.0001, t);
    a.gain.linearRampToValueAtTime(g, t + d * 0.16);
    a.gain.exponentialRampToValueAtTime(0.001, t + d);
    s.connect(f);
    f.connect(a);
    if (pan && c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = pan;
      a.connect(p);
      p.connect(this.master);
    } else a.connect(this.master);
    s.start(t, Math.random());
    s.stop(t + d + 0.05);
  }
  whoosh() {
    this.sweep(320, 2600, 1.4, 0.7, 0.3);
  }
  pass() {
    this.sweep(1500, 420, 1.1, 0.34, 0.26);
  }
  by(k, side) {
    this.sweep(980, 260, 0.9, 0.3, 0.2 * k, -side * 0.7);
  } // насрещна кола профучава; side: 1 е отляво

  hit(k = 1) {
    if (!this.on) return;
    const c = this.ctx,
      t = c.currentTime,
      o = c.createOscillator(),
      g = c.createGain();
    this.sweep(900 + Math.random() * 900, 600, 0.7, 0.22, 0.5 * k);
    o.frequency.setValueAtTime(130, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
    g.gain.setValueAtTime(0.55 * k, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + 0.22);
  }
}
