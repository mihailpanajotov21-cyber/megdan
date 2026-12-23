// Звук изцяло от осцилатори и шум: двигател според цилиндрите, гуми, вятър, удари
export class Sound {
  constructor() {
    this.on = false;
  }

  // Тръгва чак след докосване, иначе браузърът го спира
  start() {
    if (this.ctx) {
      this.ctx.resume?.();
      return;
    }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    const c = (this.ctx = new A()),
      m = (this.master = c.createGain()),
      k = c.createDynamicsCompressor();
    m.gain.value = this.mute ? 0 : 0.8;
    m.connect(k);
    k.connect(c.destination);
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

  // Двигател на една кола. set(...) се вика на всеки кадър, vol и pan са за чуждите коли.
  engine(sn) {
    if (!this.on) return null;
    const c = this.ctx,
      vol = c.createGain(),
      pan = c.createStereoPanner ? c.createStereoPanner() : null,
      out = c.createGain(),
      lp = c.createBiquadFilter(),
      sh = c.createWaveShaper(),
      pre = c.createGain();
    out.gain.value = 0;
    lp.type = 'lowpass';
    lp.Q.value = 0.8;
    const cv = new Float32Array(257),
      dr = 1.5 + sn.rasp * 5;
    for (let i = 0; i < 257; i++) cv[i] = Math.tanh((i / 128 - 1) * dr) * 0.8;
    sh.curve = cv;
    const mk = (t, g) => {
      const o = c.createOscillator(),
        a = c.createGain();
      o.type = t;
      a.gain.value = g;
      o.connect(a);
      a.connect(pre);
      o.start();
      return o;
    };
    const os = sn.ev
      ? [mk('sine', 0.5), mk('triangle', 0.22), mk('sine', 0.12)]
      : [mk('sawtooth', 0.34), mk('square', 0.16), mk('sawtooth', 0.22), mk('sine', 0.3)];
    pre.connect(sh);
    sh.connect(lp);
    lp.connect(out);
    out.connect(vol);
    if (pan) {
      vol.connect(pan);
      pan.connect(this.master);
    } else vol.connect(this.master);
    const ty = this.loop('bandpass', 1050, 3.2, vol),
      wi = this.loop('lowpass', 500, 0.4, vol),
      gv = this.loop('bandpass', 240, 0.7, vol);
    let dead = false;
    return {
      set: (rpm, thr, v, slip, off, vl = 1, pn = 0) => {
        if (dead) return;
        const t = c.currentTime,
          T = 0.035,
          to = (p, x, k = T) => p.setTargetAtTime(x, t, k);
        if (sn.ev) {
          const f = 90 + v * 17;
          to(os[0].frequency, f);
          to(os[1].frequency, f * 2.02);
          to(os[2].frequency, f * 5.05);
          to(lp.frequency, 700 + v * 50);
          to(out.gain, 0.05 + thr * 0.09, 0.06);
        } else {
          const f = ((900 + rpm * (sn.hi - 900)) / 60) * (sn.cyl / 2);
          to(os[0].frequency, f);
          to(os[1].frequency, f / 2);
          to(os[2].frequency, f * (sn.cyl === 8 && sn.tone < 0.3 ? 0.75 : 1.006));
          to(os[3].frequency, f / (sn.cyl > 6 ? 4 : 3));
          to(lp.frequency, 420 + sn.tone * 900 + rpm * (1500 + sn.tone * 2600) * (0.45 + thr * 0.55), 0.05);
          to(out.gain, 0.055 + thr * 0.085 + rpm * 0.03, 0.05);
        }
        to(ty.g.gain, Math.min(0.16, slip * 0.16), 0.05);
        to(ty.fl.frequency, 900 + v * 6, 0.1);
        to(wi.g.gain, Math.min(0.11, v * v * 0.0000165), 0.1);
        to(wi.fl.frequency, 300 + v * 11, 0.1);
        to(gv.g.gain, off ? Math.min(0.3, v * 0.012) : 0, 0.05);
        to(vol.gain, vl, 0.08);
        if (pan) to(pan.pan, pn, 0.08);
      },
      stop: () => {
        if (dead) return;
        dead = true;
        vol.gain.setTargetAtTime(0, c.currentTime, 0.08);
        setTimeout(() => {
          for (const o of os) o.stop();
          for (const n of [ty, wi, gv]) n.s.stop();
          vol.disconnect();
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
  // Твоят клаксон: свири, докато го държиш. Леката кола е с по-тънък глас.
  honk(on, car) {
    if (!this.on || !!this.hn === !!on) return;
    const c = this.ctx,
      t = c.currentTime;
    if (!on) {
      const { g, os, t0 } = this.hn,
        end = Math.max(t, t0 + 0.16);
      this.hn = null;
      g.gain.setTargetAtTime(0, end, 0.025);
      for (const o of os) o.stop(end + 0.25);
      return;
    }
    const g = c.createGain(),
      f = c.createBiquadFilter(),
      base = car.snd.ev ? 415 : 470 - 75 * car.w;
    f.type = 'lowpass';
    f.frequency.value = 2600;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(car.snd.ev ? 0.2 : 0.13, t + 0.018);
    f.connect(g);
    g.connect(this.master);
    const os = [1, 1.26].map(k => {
      const o = c.createOscillator();
      o.type = car.snd.ev ? 'triangle' : 'sawtooth';
      o.frequency.value = base * k;
      o.connect(f);
      o.start(t);
      return o;
    });
    this.hn = { g, os, t0: t };
  }

  horn() {
    for (const f of [392, 466]) this.beep(f, 0.42, 0.045, 'sawtooth');
  }

  // Шум през филтър, който се мести: свистене, пръскане
  sweep(f0, f1, q, d, g) {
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
    a.connect(this.master);
    s.start(t, Math.random());
    s.stop(t + d + 0.05);
  }
  splash() {
    this.sweep(2600, 500, 0.5, 0.55, 0.34);
  }
  whoosh() {
    this.sweep(320, 2600, 1.4, 0.7, 0.3);
  }
  pass() {
    this.sweep(1500, 420, 1.1, 0.34, 0.26);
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
    g.connect(this.master);
    o.start(t);
    o.stop(t + 0.22);
  }
}
