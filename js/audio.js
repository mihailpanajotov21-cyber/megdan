// Звукът: двигатели (js/motors.js), гуми, вятър, удари и бутони
import { MOTORS, RHYTHM, unpack } from './motors.js';

const OWN = false, // пука ли всяка кола посвоему (bang в motors.js) и по-силно; изключено, докато не се изберат звуците
  POPS = OWN ? 1.28 : 0, // добавката към гърмежите от ауспуха: стават три пъти по-силни спрямо двигателя
  ALL = OWN ? 0.45 : 1; // и целият звук слиза толкова, за да се поберат, без да се изкривят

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
    // силно, но без пращене: притиска върховете, а последното ги заобля
    k.threshold.value = -15;
    k.knee.value = 12;
    k.ratio.value = 5;
    k.attack.value = 0.004;
    k.release.value = 0.14;
    const soft = c.createWaveShaper(),
      up = c.createGain(),
      curve = new Float32Array(1025);
    for (let i = 0; i < 1025; i++) curve[i] = Math.tanh(((i - 512) / 512) * 2) * 0.97;
    soft.curve = curve;
    up.gain.value = 0.62;
    m.connect(k);
    k.connect(up);
    up.connect(soft);
    // обикновеният звук минава оттук непроменен; заобля само върховете над 0.93, когато отгоре има и гърмеж
    const edge = c.createWaveShaper(),
      line = new Float32Array(2049);
    for (let i = 0; i < 2049; i++) {
      const x = ((i - 1024) / 1024) * 2,
        y = Math.abs(x);
      line[i] = Math.sign(x) * (y < 0.93 ? y : 0.93 + 0.065 * Math.tanh((y - 0.93) / 0.065));
    }
    edge.curve = line;
    const half = c.createGain();
    half.gain.value = 0.5 * ALL; // кривата покрива от -2 до 2
    this.fx = c.createGain(); // бутоните, монетите и ударите остават почти колкото бяха
    this.fx.gain.value = OWN ? 1.8 : 1;
    this.fx.connect(m);
    soft.connect(half);
    half.connect(edge);
    edge.connect(c.destination);
    this.boom = c.createGain();
    this.boom.gain.value = POPS;
    this.boomOut = c.createGain();
    const wait = c.createDelay(0.05); // притискането бави звука с 6 мс, добавката трябва да съвпада точно
    wait.delayTime.value = 288 / 48000;
    this.boom.connect(this.boomOut);
    this.boomOut.connect(wait);
    wait.connect(half);
    this.bus = c.createGain(); // двигателите, гумите и вятърът: в пауза млъкват, а бутоните пак щракат
    this.bus.gain.value = this.hushed ? 0 : 1;
    this.bus.connect(m);
    this.power = c.createGain(); // само двигателите: плъзгачът в „Настройки“
    this.power.gain.value = this.loud ?? 1;
    this.power.connect(this.bus);
    const n = c.sampleRate * 2,
      b = (this.noise = c.createBuffer(1, n, c.sampleRate)),
      d = b.getChannelData(0);
    let l = 0;
    for (let i = 0; i < n; i++) {
      l = l * 0.2 + (Math.random() * 2 - 1) * 0.8;
      d[i] = l;
    }
    this.on = true;
    this.even();
  }

  even() {
    this.boomOut?.gain.setTargetAtTime(this.mute || this.hushed ? 0 : (this.loud ?? 1), this.ctx.currentTime, 0.03);
  }

  setMute(v) {
    this.mute = v;
    this.even();
    if (this.master) this.master.gain.setTargetAtTime(v ? 0 : 0.8, this.ctx.currentTime, 0.05);
  }

  // Сила на двигателите, от 0 до 1
  setPower(v) {
    this.loud = v;
    this.even();
    this.power?.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  hush(v) {
    this.hushed = v;
    this.even();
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

  // Записите на един двигател: изтеглят се и се разопаковат веднъж
  motor(id) {
    return ((this.motors ||= {})[id] ||= this.file(id)
      .then(buf => {
        const h = unpack(buf),
          m = { lo: h.lo, hi: h.hi, k: h.k || 1 };
        for (const { tag, rpm, d } of h.loops) {
          const b = this.ctx.createBuffer(1, d.length, h.rate);
          b.getChannelData(0).set(d);
          (m[tag] ||= []).push({ b, rpm });
        }
        return m;
      })
      .catch(e => {
        delete this.motors[id]; // без връзка: пробва пак при следващото каране
        throw e;
      }));
  }
  async file(id) {
    const r = await fetch('data/snd/' + id + '.bin');
    if (!r.ok) throw new Error(r.status);
    return r.arrayBuffer();
  }
  // Преди старта, за да са готови, докато тече отброяването
  warm(me, others = []) {
    if (!this.on) return;
    for (const id of [me, 'common', ...others]) if (!MOTORS[id]?.ev) this.motor(id).catch(() => {});
  }
  // Ехото на улицата около моята кола
  street() {
    if (this.air) return this.air;
    const c = this.ctx,
      n = Math.floor(c.sampleRate * 0.7),
      b = c.createBuffer(2, n, c.sampleRate),
      v = (this.air = c.createConvolver()),
      g = c.createGain();
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      let l = 0;
      for (let i = Math.floor(c.sampleRate * 0.012); i < n; i++) {
        l += (Math.random() * 2 - 1 - l) * 0.5;
        d[i] = l * Math.exp(-i / (c.sampleRate * 0.15));
      }
    }
    v.buffer = b;
    g.gain.value = 0.3;
    v.connect(g);
    g.connect(this.power);
    const v2 = c.createConvolver(), // същото ехо и за добавката
      g2 = c.createGain();
    v2.buffer = b;
    g2.gain.value = 0.3;
    this.boom.connect(v2);
    v2.connect(g2);
    g2.connect(this.boomOut);
    return v;
  }

  // Електрически мотор: нисък акорд, вой на зъбните колела, който расте със скоростта, и въздух около него. Без предавки и ауспух
  volts(out, stops, far) {
    const c = this.ctx,
      mix = c.createGain(),
      shape = c.createWaveShaper(),
      rough = c.createGain(), // трептенето при тръгване
      cv = new Float32Array(513),
      wave = q => c.createPeriodicWave(new Float32Array(q.length), new Float32Array(q)),
      soft = wave([0, 1, 0.42, 0.3, 0.1, 0.16, 0.05, 0.07]),
      thin = wave([0, 1, 0.16, 0.22, 0.04, 0.07]);
    for (let i = 0; i < 513; i++) cv[i] = Math.tanh(((i - 256) / 256) * 2.2);
    shape.curve = cv;
    rough.connect(mix);
    mix.connect(shape);
    shape.connect(out);
    const osc = (w, cents = 0) => {
      const o = c.createOscillator(),
        g = c.createGain();
      typeof w === 'string' ? (o.type = w) : o.setPeriodicWave(w);
      o.detune.value = cents;
      o.frequency.value = 40;
      g.gain.value = 0;
      o.connect(g);
      g.connect(rough);
      o.start();
      stops.push(o);
      return { f: o.frequency, d: o.detune, g: g.gain };
    };
    const hum = [osc(soft, -5), osc(soft, 6), osc(soft, 3)],
      cry = [osc(thin, -4), osc(thin, 7), osc(soft, 2)],
      inv = far ? null : osc('sine'),
      air = this.loop('bandpass', 900, 2.2, mix),
      am = c.createOscillator(),
      ad = c.createGain(),
      vib = c.createOscillator(),
      vd = c.createGain();
    stops.push(air.s, am, vib);
    am.frequency.value = 34;
    ad.gain.value = 0;
    am.connect(ad);
    ad.connect(rough.gain);
    am.start();
    vib.frequency.value = 5.3;
    vd.gain.value = 5;
    vib.connect(vd);
    for (const q of cry) vd.connect(q.d);
    vib.start();
    // u: колко бързо се върти, от 0 до 1; load: газта; burn: турбото
    return (u, load, burn, to) => {
      const lo = 44 + 128 * u,
        hi = 150 + 1750 * Math.pow(u, 0.9),
        go = Math.min(1, u * 6),
        l = (0.3 + 0.7 * load) * (burn ? 1.35 : 1);
      [1, 1.5, 2.005].forEach((k, i) => (to(hum[i].f, lo * k, 0.03), to(hum[i].g, [0.34, 0.2, 0.13][i] * l, 0.05)));
      [1, 1.335, 0.5].forEach((k, i) => (to(cry[i].f, hi * k, 0.03), to(cry[i].g, [0.2, 0.1, 0.2][i] * go * l * (1 - 0.35 * u), 0.05)));
      if (inv) {
        to(inv.f, 6200 - 2600 * Math.min(1, u * 5), 0.05);
        to(inv.g, 0.014 * load * Math.max(0, 1 - u * 3), 0.05);
      }
      to(air.fl.frequency, Math.min(6500, hi * 1.35), 0.04);
      to(air.g.gain, (0.1 + 0.5 * load) * go * (0.5 + 0.5 * u) * (burn ? 1.6 : 1), 0.05);
      to(ad.gain, 0.32 * load * Math.max(0.12, 1 - u * 2.2), 0.05);
    };
  }

  // Двигател на една кола. set(...) се вика на всеки кадър, vol и pan са за чуждите коли, x: { burn: турбото е пуснато }
  engine(id, far = false) {
    if (!this.on) return null;
    const c = this.ctx,
      s = MOTORS[id],
      vol = c.createGain(),
      pan = c.createStereoPanner ? c.createStereoPanner() : null,
      out = c.createGain(),
      lp = c.createBiquadFilter(),
      stops = [];
    out.gain.value = 0;
    lp.type = 'lowpass';
    lp.Q.value = 0.4;
    lp.frequency.value = 6000;
    lp.connect(out);
    out.connect(vol);
    if (!far) out.connect(this.street());
    if (pan) {
      vol.connect(pan);
      pan.connect(this.power);
    } else vol.connect(this.power);
    const reel = (q, to = lp) => {
      const n = c.createBufferSource(),
        g = c.createGain();
      n.buffer = q.b;
      n.loop = true;
      g.gain.value = 0;
      n.connect(g);
      g.connect(to);
      n.start(0, Math.random() * q.b.duration);
      stops.push(n);
      return { r: n.playbackRate, g: g.gain, rpm: q.rpm };
    };
    const hiss = (type, f, q, to = vol) => {
      const n = this.loop(type, f, q, to);
      stops.push(n.s);
      return { f: n.fl.frequency, g: n.g.gain };
    };
    // вятърът и пътят не зависят от плъзгача за двигателя; при чуждите коли не се чуват
    const wi = far ? null : hiss('lowpass', 500, 0.4, this.bus),
      gv = far ? null : hiss('bandpass', 240, 0.7, this.bus),
      tu = s.turbo && !far ? hiss('bandpass', 4000, 1.4) : null,
      ar = far ? null : hiss('bandpass', 900, 0.5); // въздухът, който нахлува с „Турбо“
    let dead = false,
      M = null, // записите, щом се заредят
      X = null,
      on = [],
      off = [],
      je = null,
      ty = null; // гумите, от запис
    const ev = s.ev ? this.volts(lp, stops, far) : null;
    if (!ev) this.motor(id)
      .then(m => {
        if (dead) return;
        on = m.on.map(q => reel(q));
        off = far ? [] : m.off.map(q => reel(q));
        M = m;
      })
      .catch(() => {});
    if (!far)
      this.motor('common')
        .then(m => {
          if (dead) return;
          X = m;
          ty = reel(m.tire[0], this.bus);
          if (s.jet && m.jet) je = reel(m.jet[0], vol);
        })
        .catch(() => {});
    const thump = (t, g, rate) => {
      if (!X) return;
      const n = c.createBufferSource(),
        a = c.createGain();
      n.buffer = X.bang[Math.floor(Math.random() * X.bang.length)].b;
      n.playbackRate.value = rate;
      if (K) {
        n.playbackRate.value = K.r * (1 + (rate - 0.85) * 0.35);
        g *= K.g;
      }
      a.gain.value = g;
      if (K?.len) {
        a.gain.setValueAtTime(g, t + K.len);
        a.gain.setTargetAtTime(0, t + K.len, K.len * 0.45);
      }
      n.connect(a);
      a.connect(tone);
      n.start(t);
      if (K?.len) n.stop(t + K.len * 4);
    };
    const K = OWN ? s.bang : null,
      tone = K?.f ? c.createBiquadFilter() : c.createGain(); // как звучи ауспухът на тази кола
    if (K?.f) {
      tone.type = K.f[0];
      tone.frequency.value = K.f[1];
      tone.Q.value = K.f[2];
      tone.gain.value = K.f[3] || 0;
    }
    if (!far && !s.ev) {
      tone.connect(vol);
      tone.connect(this.street());
      tone.connect(this.boom); // същият гърмеж още веднъж, покрай притискането: по-силен е, но не се променя
    }
    // откосът при сваляне на предавка, в ритъма на колата; k: каква част от него
    const volley = (t, k) => {
      const n = Math.max(1, Math.round((K.n[0] + Math.random() * K.n[1]) * k));
      for (let i = 0; i < n; i++) {
        const [w, g] = RHYTHM[K.go](i, n, Math.random);
        thump(t, g * (0.85 + Math.random() * 0.15) * s.vol, 0.62 + Math.random() * 0.5);
        t += K.gap * w;
      }
      return t;
    };
    // излишният въздух от турбото: „пшш“
    const blow = (t, k) => {
      const n = c.createBufferSource(),
        f = c.createBiquadFilter(),
        a = c.createGain();
      n.buffer = this.noise;
      f.type = 'bandpass';
      f.Q.value = 0.9;
      f.frequency.setValueAtTime(4600, t);
      f.frequency.exponentialRampToValueAtTime(1500, t + 0.45);
      a.gain.setValueAtTime(0.0001, t);
      a.gain.linearRampToValueAtTime(0.24 * k, t + 0.025);
      a.gain.exponentialRampToValueAtTime(0.0005, t + 0.5);
      n.connect(f);
      f.connect(a);
      a.connect(vol);
      n.start(t, Math.random());
      n.stop(t + 0.55);
    };
    let last = 0,
      load = 0, // колко е натоварен двигателят, с малко закъснение
      spool = 0,
      idle = 1, // от колко време газта е пусната
      cut = false, // сменя ли предавка
      gear = 0,
      blip = 0, // още колко време форсира при сваляне на предавка
      busy = 0, // докога са насрочени гърмежите
      hot = 0, // колко силно се е въртял, преди да я пусне
      wob = 0;
    return {
      set: (rpm, thr, v, slip, off2, vl = 1, pn = 0, x = {}) => {
        if (dead) return;
        const t = c.currentTime,
          dt = Math.min(0.1, Math.max(0.001, t - last)),
          T = 0.03,
          to = (p, y, k = T) => p.setTargetAtTime(y, t, k);
        last = t;
        // сваляне на предавка: двигателят форсира и ауспухът гърми на откос
        if (!far && !ev && x.gear) {
          if (x.gear < gear && rpm > 0.3) {
            blip = 0.16;
            const n = (thr > 0.5 ? 2 : 4) + Math.floor(Math.random() * 3);
            let a = Math.max(t + 0.05, Math.min(busy, t + 0.25));
            if (K) a = volley(a, thr > 0.5 ? 0.6 : 1);
            else for (let i = 0; i < n; i++, a += 0.045 + Math.random() * 0.11) thump(a, (0.95 - 0.09 * i) * (0.65 + Math.random() * 0.35) * s.vol, 0.62 + Math.random() * 0.5);
            busy = a;
          }
          gear = x.gear;
        }
        blip = Math.max(0, blip - dt);
        if (blip) thr = Math.max(thr, 0.95);
        load += (thr - load) * Math.min(1, dt * (thr > load ? 20 : 12));
        wob += ((Math.random() - 0.5) * 0.05 - wob) * Math.min(1, dt * 7); // никой двигател не стои на съвсем равни обороти
        rpm = Math.max(0, Math.min(1.1, rpm));
        const spin = !ev ? rpm : x.rev === true ? rpm * 0.85 : Math.min(1.2, v / 84); // електрическата няма предавки: воят върви със скоростта
        if (ev) ev(spin, load, x.burn, to);
        if (M) {
          const now = (M.lo + rpm * (M.hi - M.lo)) * (1 + wob * (rpm < 0.2 ? 1 : 0.35));
          // между двата най-близки записа, по логаритъм
          const mix = (L, k) => {
            const e = L.map(q => Math.log(now / q.rpm));
            L.forEach((q, i) => {
              let w = 0;
              if (e[i] >= 0) w = i === L.length - 1 ? 1 : e[i + 1] < 0 ? Math.cos(((e[i] / (e[i] - e[i + 1])) * Math.PI) / 2) : 0;
              else w = i === 0 ? 1 : e[i - 1] >= 0 ? Math.sin(((e[i - 1] / (e[i - 1] - e[i])) * Math.PI) / 2) : 0;
              to(q.r, now / q.rpm, 0.02);
              to(q.g, w * k * M.k, 0.03);
            });
          };
          mix(on, far ? 0.5 + 0.5 * load : Math.sqrt(load));
          mix(off, Math.sqrt(1 - load) * 0.85);
        }
        // спряла кола без газ не се чува
        const awake = x.rev === true ? 1 : Math.min(1, Math.max(v / 3, thr * 4));
        to(out.gain, awake * (0.6 + 0.75 * spin) * (far ? 0.5 : 1) * (0.55 + 0.45 * load) * s.vol * (x.burn ? 1.3 : 1) * (x.shift > 0 && !ev ? 0.3 : 1) * (1 + wob * (ev ? 1 : 4)), x.shift > 0 && !ev ? 0.012 : awake < 1 ? 0.12 : 0.03);
        if (ar) {
          to(ar.g, x.burn ? 0.5 : 0, x.burn ? 0.12 : 0.05);
          to(ar.f, 700 + rpm * 1100, 0.06);
        }
        to(lp.frequency, far ? 4200 : 4500 + 7500 * load + 3000 * rpm, 0.05);

        if (!far && !ev) {
          // смяна на предавка: ревът прекъсва, изстрел и пак започва
          const now = x.shift > 0;
          if (now && !cut && rpm > 0.45) thump(t + 0.01, 0.5 * s.vol, 0.75 + Math.random() * 0.4);
          cut = now;
          if (thr > 0.4 && !blip) {
            idle = 0;
            hot = rpm;
          } else {
            const was = idle;
            idle += dt;
            // 0.17 сек: смяната на предавка е по-кратка, затова там не пука
            if (was < 0.17 && idle >= 0.17 && hot > 0.6) {
              if (tu && spool > 0.4) blow(t, spool * s.turbo);
              const n = 1 + Math.floor(Math.random() * 1.6 + (s.pop || 0.3) * 1.4);
              for (let i = 0, a = t + 0.04; i < n; i++, a += 0.13 + Math.random() * 0.3) thump(a, (0.45 + Math.random() * 0.35) * hot * s.vol, 0.6 + Math.random() * 0.3);
            }
          }
        }
        if (tu) {
          const goal = load * Math.min(1, 0.15 + rpm * 1.1);
          spool += (goal - spool) * Math.min(1, dt * (goal > spool ? 2.6 : 7));
          to(tu.f, 2200 + spool * 3600, 0.05);
          to(tu.g, spool * spool * 0.05 * s.turbo, 0.05);
        }
        if (je) {
          const k = Math.min(1, v / 139);
          to(je.r, 0.7 + 0.75 * k, 0.1);
          to(je.g, awake * (0.04 + 0.34 * k) * (0.5 + 0.5 * load) + (x.burn ? 0.22 : 0), 0.08);
        }
        if (ty) {
          const k = off2 ? 0 : Math.min(1, slip * 1.1);
          to(ty.g, k * k * 0.42 * Math.min(1, v / 8), 0.05);
          to(ty.r, 0.86 + Math.min(0.3, v * 0.0045) + wob, 0.08);
        }
        if (wi) {
          to(wi.g, Math.min(0.13, v * v * 0.0000185), 0.1);
          to(wi.f, 300 + v * 11, 0.1);
          to(gv.g, off2 ? Math.min(0.3, v * 0.012) : 0, 0.05);
        }
        to(vol.gain, vl, 0.08);
        if (pan) to(pan.pan, pn, 0.08);
      },
      stop: () => {
        if (dead) return;
        dead = true;
        vol.gain.setTargetAtTime(0, c.currentTime, 0.08);
        out.gain.setTargetAtTime(0, c.currentTime, 0.08);
        for (const n of [wi?.g, gv?.g, ty?.g]) n?.setTargetAtTime(0, c.currentTime, 0.05);
        setTimeout(() => {
          for (const n of stops) n.stop();
          vol.disconnect();
          tone.disconnect();
          out.disconnect();
          pan?.disconnect();
        }, 500);
      },
    };
  }

  // Едно форсиране: в гаража, като избереш кола
  // front: чува се и когато всичко друго е заглушено
  rev(id, front) {
    this.revOff?.();
    if (!this.on || !this.ctx) return;
    const power = this.power;
    if (front) {
      this.street();
      if (!this.front) (this.front = this.ctx.createGain()).connect(this.master);
      this.front.gain.value = Math.max(0.5, this.loud ?? 1);
      this.power = this.front;
    }
    const e = this.engine(id);
    this.power = power;
    const t0 = performance.now(),
      // [секунда, обороти, газ]
      path = [[0, 0.12, 0.2], [0.25, 0.14, 0.3], [0.32, 0.2, 1], [0.75, 0.88, 1], [0.95, 0.94, 1], [1, 0.9, 0], [1.75, 0.3, 0], [2.3, 0.13, 0.1]];
    const h = setInterval(() => {
      const t = (performance.now() - t0) / 1000,
        i = path.findIndex(q => q[0] > t);
      if (i < 1) return this.revOff?.();
      const a = path[i - 1],
        b = path[i],
        k = (t - a[0]) / (b[0] - a[0]);
      e.set(a[1] + (b[1] - a[1]) * k, a[2], 0, 0, false, 0.8, 0, { rev: true });
    }, 16);
    this.revOff = () => {
      clearInterval(h);
      e.stop();
      this.revOff = null;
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
    a.connect(this.fx);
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
      p.connect(this.fx);
    } else a.connect(this.fx);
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

  // Щитът: пукнатина, счупване и сглобяване
  crack(k) {
    this.sweep(3400, 1500, 0.8, 0.09, 0.5 * k);
    this.beep(1500 + 500 * k, 0.03, 0.05, 'square');
  }
  shatter() {
    this.hit(1);
    this.sweep(5200, 2400, 0.5, 0.7, 0.55);
    for (let i = 0; i < 16; i++) this.beep(1700 + Math.random() * 3600, 0.05 + Math.random() * 0.13, 0.035, 'triangle', 0.02 + Math.random() * 0.5);
  }
  forge() {
    this.hit(0.7);
    for (const f of [880, 1318, 1971, 2637]) this.beep(f, 0.55, 0.05, 'triangle');
  }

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
    g.connect(this.fx);
    o.start(t);
    o.stop(t + 0.22);
  }
}
