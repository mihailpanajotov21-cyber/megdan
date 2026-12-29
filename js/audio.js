// Звукът: двигатели (js/motors.js), гуми, вятър, удари и бутони
import { MOTORS, unpack } from './motors.js';

const ALL = 0.6, // сила на бутоните и ударите накрая
  FX = 1.08, // и преди притискането
  CAR = 1.1; // сила на двигателите, гумите и вятъра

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
      squeeze = (th, knee, ratio, at, rel) => {
        const k = c.createDynamicsCompressor();
        k.threshold.value = th;
        k.knee.value = knee;
        k.ratio.value = ratio;
        k.attack.value = at;
        k.release.value = rel;
        return k;
      },
      shaper = f => {
        const w = c.createWaveShaper(),
          v = new Float32Array(2049);
        for (let i = 0; i < 2049; i++) v[i] = f((i - 1024) / 1024);
        w.curve = v;
        return w;
      },
      gain = g => {
        const n = c.createGain();
        n.gain.value = g;
        return n;
      };
    // Два пътя, които се събират чак накрая: бутоните и ударите се притискат силно, както винаги,
    // а двигателите почти не се пипат, за да останат плътни и меки
    this.master = gain(this.mute ? 0 : 1);
    this.fx = gain(FX); // бутоните, монетите и ударите
    const k = squeeze(-15, 12, 5, 0.004, 0.14),
      up = gain(0.62),
      soft = shaper(x => Math.tanh(x * 2) * 0.97),
      half = gain(ALL);
    this.fx.connect(k);
    k.connect(up);
    up.connect(soft);
    soft.connect(half);
    half.connect(this.master);
    this.car = gain(1); // двигателите, гумите и вятърът
    const kc = squeeze(-14, 16, 2.2, 0.012, 0.28),
      gc = gain(CAR);
    this.car.connect(kc);
    kc.connect(gc);
    gc.connect(this.master);
    // последно: до 0.7 не променя нищо, нагоре заобля върховете, за да не режат никога
    const end = shaper(x => {
        const a = Math.abs(x) * 2;
        return Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.26 * Math.tanh((a - 0.7) / 0.26));
      }),
      pre = gain(0.5);
    this.master.connect(pre);
    pre.connect(end);
    end.connect(c.destination);
    this.bus = c.createGain(); // двигателите, гумите и вятърът: в пауза млъкват, а бутоните пак щракат
    this.bus.gain.value = this.hushed ? 0 : 1;
    this.bus.connect(this.car);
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
  }

  setMute(v) {
    this.mute = v;
    if (this.master) this.master.gain.setTargetAtTime(v ? 0 : 1, this.ctx.currentTime, 0.05);
  }

  // Сила на двигателите, от 0 до 1
  setPower(v) {
    this.loud = v;
    this.power?.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  // Чуват ли се двигателите в момента: силата на това, което излиза от тях
  heard() {
    if (!this.on) return 1;
    if (!this.ear) {
      this.ear = this.ctx.createAnalyser();
      this.ear.fftSize = 512;
      this.earBuf = new Float32Array(512);
      this.power.connect(this.ear);
    }
    this.ear.getFloatTimeDomainData(this.earBuf);
    let s = 0;
    for (const v of this.earBuf) s += v * v;
    return Math.sqrt(s / 512);
  }
  // Нови възли за двигателите и ехото, ако старите са замлъкнали
  mend() {
    const c = this.ctx;
    this.power.disconnect();
    this.bus.disconnect();
    this.air = this.ear = null;
    this.bus = c.createGain();
    this.bus.gain.value = this.hushed ? 0 : 1;
    this.bus.connect(this.master);
    this.power = c.createGain();
    this.power.gain.value = this.loud ?? 1;
    this.power.connect(this.bus);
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

  // Записите на един двигател: изтеглят се и се разопаковат веднъж
  motor(id) {
    return ((this.motors ||= {})[id] ||= this.file(id)
      .then(async buf => {
        const h = unpack(buf),
          m = { lo: h.lo, hi: h.hi, k: h.k || 1 };
        for (const { tag, rpm, read } of h.loops) {
          await new Promise(r => setTimeout(r)); // по малко наведнъж, за да не насича отброяването
          const d = read(),
            b = this.ctx.createBuffer(1, d.length, h.rate);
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
    return v;
  }

  // Електрически мотор: плътно ниско бучене, което се вдига със скоростта, мек вой на зъбните колела и въздух около него.
  // Без предавки, без форсиране и без ауспух
  volts(out, stops, far) {
    const c = this.ctx,
      mix = c.createGain(),
      dark = c.createBiquadFilter(), // нищо остро: воят остава под 2 кХц
      osc = (w, cents, to) => {
        const o = c.createOscillator(),
          g = c.createGain();
        w ? o.setPeriodicWave(c.createPeriodicWave(new Float32Array(w.length), new Float32Array(w))) : (o.type = 'sine');
        o.detune.value = cents;
        o.frequency.value = 40;
        g.gain.value = 0;
        o.connect(g);
        g.connect(to);
        o.start();
        stops.push(o);
        return { f: o.frequency, d: o.detune, g: g.gain };
      },
      full = [0, 1, 0.62, 0.5, 0.28, 0.24, 0.13, 0.1, 0.06, 0.05],
      hum = [osc(full, -7, mix), osc(full, 6, mix), osc([0, 1, 0.5, 0.2], 1, mix)],
      cry = far ? [] : [osc(0, -4, mix), osc(0, 5, mix)],
      air = this.loop('lowpass', 400, 0.3, mix),
      vib = c.createOscillator(),
      vd = c.createGain();
    dark.type = 'lowpass';
    dark.Q.value = 0.5;
    dark.frequency.value = 1200;
    mix.connect(dark);
    dark.connect(out);
    // съвсем леко люлеене, за да не е като орган
    vib.frequency.value = 0.7;
    vd.gain.value = 6;
    vib.connect(vd);
    vd.connect(hum[1].d);
    for (const q of cry) vd.connect(q.d);
    vib.start();
    stops.push(air.s, vib);
    const [H, W, A] = [0.14, 0.07, 0.75]; // бученето, воят и въздухът
    // u: колко бързо се върти, от 0 до 1; load: газта; burn: турбото
    return (u, load, burn, to) => {
      const lo = 58 + 150 * Math.pow(u, 0.85),
        hi = 210 + 980 * Math.pow(u, 0.9),
        go = Math.min(1, u * 6),
        l = (0.7 + 0.3 * load) * (burn ? 1.15 : 1);
      [1, 1.004, 2].forEach((k, i) => (to(hum[i].f, lo * k, 0.04), to(hum[i].g, [H, H * 0.85, H * 0.45][i] * l * (1 - 0.25 * u), 0.06)));
      cry.forEach((q, i) => (to(q.f, hi * [1, 1.37][i], 0.04), to(q.g, [W, W * 0.6][i] * go * (0.55 + 0.45 * load) * (1 - 0.5 * u), 0.06)));
      to(air.fl.frequency, 240 + 520 * u, 0.05);
      to(air.g.gain, A * (0.6 + 0.4 * load) * go * (0.35 + 0.65 * u) * (burn ? 1.4 : 1), 0.06);
      to(dark.frequency, 550 + 600 * load + 750 * u, 0.05);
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
    lp.Q.value = 0.5;
    lp.frequency.value = 2000;
    lp.connect(out);
    out.connect(vol);
    if (!far) out.connect(this.street());
    if (pan) {
      vol.connect(pan);
      pan.connect(this.power);
    } else vol.connect(this.power);
    // at, r0: кръговете на двигателя тръгват заедно и вървят в крак (началото на всеки е един и същ миг от работата му),
    // затова преливат един в друг без биене
    const reel = (q, to = lp, at, r0) => {
      const n = c.createBufferSource(),
        g = c.createGain();
      n.buffer = q.b;
      n.loop = true;
      g.gain.value = 0;
      n.connect(g);
      g.connect(to);
      if (r0) n.playbackRate.value = r0 / q.rpm;
      at ? n.start(at, 0) : n.start(0, Math.random() * q.b.duration);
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
      tu = s.turbo && !far ? hiss('bandpass', 1500, 1.1) : null,
      ar = far ? null : hiss('bandpass', 900, 0.5); // въздухът, който нахлува с „Турбо“
    let dead = false,
      M = null, // записите, щом се заредят
      X = null,
      on = [],
      je = null,
      ty = null; // гумите, от запис
    const ev = s.ev ? this.volts(lp, stops, far) : null;
    if (!ev) this.motor(id)
      .then(m => {
        if (dead) return;
        const at = c.currentTime + 0.02;
        on = m.on.map(q => reel(q, lp, at, m.lo));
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
    // излишният въздух от турбото: „пшш“
    const blow = (t, k) => {
      const n = c.createBufferSource(),
        f = c.createBiquadFilter(),
        a = c.createGain();
      n.buffer = this.noise;
      f.type = 'bandpass';
      f.Q.value = 0.7;
      f.frequency.setValueAtTime(2300, t);
      f.frequency.exponentialRampToValueAtTime(700, t + 0.45);
      a.gain.setValueAtTime(0.0001, t);
      a.gain.linearRampToValueAtTime(0.13 * k, t + 0.05);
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
      gear = 0,
      blip = 0, // още колко време форсира при сваляне на предавка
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
        // сваляне на предавка: двигателят форсира
        if (!far && !ev && x.gear) {
          if (x.gear < gear && rpm > 0.3) blip = 0.16;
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
          const now = (M.lo + rpm * (M.hi - M.lo)) * (1 + wob * (rpm < 0.2 ? 0.8 : 0.3));
          // между двата най-близки кръга, по логаритъм; тонът им е в крак, затова се събират почти право
          const e = on.map(q => Math.log(now / q.rpm));
          on.forEach((q, i) => {
            let w = 0;
            if (e[i] >= 0) w = i === on.length - 1 ? 1 : e[i + 1] < 0 ? 1 - e[i] / (e[i] - e[i + 1]) : 0;
            else w = i === 0 ? 1 : e[i - 1] >= 0 ? e[i - 1] / (e[i - 1] - e[i]) : 0;
            to(q.r, now / q.rpm, 0.02);
            to(q.g, Math.pow(w, 0.8) * M.k, 0.02);
          });
        }
        // спряла кола без газ не се чува
        const awake = x.rev === true ? 1 : Math.min(1, Math.max(v / 3, thr * 4));
        // при смяна на предавка за миг отпуска: по-тихо и по-глухо, без рязко прекъсване
        const cut = x.shift > 0 && !ev,
          pull = cut ? load * 0.45 : load;
        to(out.gain, awake * (0.62 + 0.7 * spin) * (far ? 0.5 : 1) * (0.42 + 0.58 * pull) * s.vol * (x.burn ? 1.12 : 1) * (1 + wob * (ev ? 1 : 2)), cut ? 0.02 : awake < 1 ? 0.12 : 0.04);
        if (ar) {
          to(ar.g, x.burn ? 0.26 : 0, x.burn ? 0.12 : 0.05);
          to(ar.f, 700 + rpm * 1100, 0.06);
        }
        // газта отваря звука плавно, пусната го прави по-глух, но това е същият двигател
        to(lp.frequency, ev ? 5200 : (far ? 700 : 900) * Math.pow(far ? 5 : 9, Math.pow(pull, 0.7)) * (0.8 + 0.5 * rpm), cut ? 0.02 : 0.05);

        if (!far && !ev) {
          if (thr > 0.4 && !blip) {
            idle = 0;
            hot = rpm;
          } else {
            const was = idle;
            idle += dt;
            // 0.17 сек: смяната на предавка е по-кратка, затова там не съска
            if (was < 0.17 && idle >= 0.17 && hot > 0.6 && tu && spool > 0.4) blow(t, spool * s.turbo);
          }
        }
        if (tu) {
          const goal = load * Math.min(1, 0.15 + rpm * 1.1);
          spool += (goal - spool) * Math.min(1, dt * (goal > spool ? 2.6 : 7));
          to(tu.f, 900 + spool * 1500, 0.05);
          to(tu.g, spool * spool * 0.045 * s.turbo, 0.05);
        }
        if (je) {
          const k = Math.min(1, v / 139);
          to(je.r, 0.7 + 0.75 * k, 0.1);
          to(je.g, awake * (0.04 + 0.34 * k) * (0.5 + 0.5 * load) + (x.burn ? 0.22 : 0), 0.08);
        }
        if (ty) {
          const k = off2 ? 0 : Math.min(1, slip * 1.1);
          to(ty.g, k * k * 0.32 * Math.min(1, v / 8), 0.05);
          to(ty.r, 0.86 + Math.min(0.3, v * 0.0045) + wob, 0.08);
        }
        if (wi) {
          to(wi.g, Math.min(0.1, v * v * 0.000014), 0.1);
          to(wi.f, 300 + v * 11, 0.1);
          to(gv.g, off2 ? Math.min(0.23, v * 0.009) : 0, 0.05);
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
      if (!this.front) (this.front = this.ctx.createGain()).connect(this.car);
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
  // Нов бадж: медалът каца, метален звън и кратка фанфара
  medal() {
    this.hit(0.75);
    for (const [f, g] of [[1244, 0.07], [1865, 0.05], [2793, 0.035]]) this.beep(f, 0.9, g, 'triangle');
    [523, 659, 784, 1047].forEach((f, i) => this.beep(f, i === 3 ? 0.55 : 0.13, 0.11, 'triangle', 0.28 + i * 0.12));
    [262, 392].forEach(f => this.beep(f, 0.6, 0.07, 'sawtooth', 0.64));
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

  // Реактивен мотор: ниско бучене, рев и пукане от форсажа. set(сила, форсаж, ляво-дясно, приближава или се отдалечава)
  jet() {
    if (!this.on) return null;
    const c = this.ctx,
      out = c.createGain(),
      pan = c.createStereoPanner?.(),
      S = [];
    out.gain.value = 0;
    const lay = (type, f, q, g, rate, at) => {
      const s = c.createBufferSource(),
        b = c.createBiquadFilter(),
        a = c.createGain();
      s.buffer = this.noise;
      s.loop = true;
      s.playbackRate.value = rate;
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      a.gain.value = g;
      s.connect(b);
      b.connect(a);
      a.connect(out);
      s.start(0, at);
      S.push({ s, a, g, rate });
    };
    lay('lowpass', 150, 0.6, 1.5, 0.5, 0);
    lay('bandpass', 420, 0.5, 0.75, 0.8, 0.3);
    lay('bandpass', 1900, 0.7, 0.2, 1, 0.6);
    if (pan) (out.connect(pan), pan.connect(this.car));
    else out.connect(this.car);
    return {
      set(v, k, side, dop) {
        const n = c.currentTime;
        out.gain.setTargetAtTime(v, n, 0.12);
        pan?.pan.setTargetAtTime(side, n, 0.1);
        S.forEach(q => q.s.playbackRate.setTargetAtTime(q.rate * (0.8 + 0.2 * k) * (1 + dop), n, 0.1));
      },
      stop() {
        out.gain.setTargetAtTime(0, c.currentTime, 0.08);
        setTimeout(() => (S.forEach(q => q.s.stop()), out.disconnect()), 500);
      },
    };
  }
  // Полицейска сирена: бавно виене отдалече, бързо отблизо
  siren() {
    if (!this.on) return null;
    const c = this.ctx,
      o = c.createOscillator(),
      w = c.createOscillator(),
      dep = c.createGain(),
      f = c.createBiquadFilter(),
      out = c.createGain(),
      pan = c.createStereoPanner?.();
    o.type = 'sawtooth';
    o.frequency.value = 960;
    w.type = 'triangle';
    w.frequency.value = 0.28;
    dep.gain.value = 340;
    f.type = 'bandpass';
    f.frequency.value = 1250;
    f.Q.value = 0.9;
    out.gain.value = 0;
    w.connect(dep);
    dep.connect(o.frequency);
    o.connect(f);
    f.connect(out);
    if (pan) (out.connect(pan), pan.connect(this.car));
    else out.connect(this.car);
    o.start();
    w.start();
    return {
      set(v, side, dop, yelp) {
        const n = c.currentTime;
        out.gain.setTargetAtTime(v * 0.34, n, 0.15);
        pan?.pan.setTargetAtTime(side, n, 0.1);
        o.detune.setTargetAtTime(dop * 1700, n, 0.15);
        w.frequency.setTargetAtTime(yelp ? 3.1 : 0.28, n, 0.05);
      },
      stop() {
        out.gain.setTargetAtTime(0, c.currentTime, 0.08);
        setTimeout(() => (o.stop(), w.stop(), out.disconnect()), 500);
      },
    };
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
