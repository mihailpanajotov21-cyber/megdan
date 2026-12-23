// Управление: стрелки, волан или накланяне вляво, над тях фаровете („Между колите“); газ, спирачка и вихър вдясно; клавиатура и джойстик
import { clamp } from './race.js';

const KEYS = {
  ArrowLeft: 'l',
  KeyA: 'l',
  ArrowRight: 'r',
  KeyD: 'r',
  ArrowUp: 'g',
  KeyW: 'g',
  ArrowDown: 'b',
  KeyS: 'b',
  ShiftLeft: 'n',
  ShiftRight: 'n',
  Space: 'n',
  KeyH: 'h',
};

export class Input {
  // el: слоят, който хваща пръстите; map(x, y): от екран към координати на играта; opt: настройките
  constructor(el, map, opt) {
    this.el = el;
    this.map = map;
    this.opt = opt;
    this.ptr = new Map();
    this.key = {};
    this.pad = { s: 0, g: 0, b: 0, n: 0 };
    this.tilt = 0;
    this.tiltOn = false;
    this.out = { s: 0, g: 0, b: 0, n: 0, h: 0, d: 0 };
    this.road = false; // „Между колите“: има бутон за фаровете
    this.gasAt = 0; // кога е натисната газта, за точния старт
    this.q = { W: 800, H: 400, u: 1, sl: 0, sr: 0, sb: 0 };
    const pos = e => {
      const [x, y] = this.map(e.clientX, e.clientY);
      return { x, y };
    };
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      const p = pos(e),
        left = p.x < this.q.W * 0.46,
        z = this.zones().flash,
        m = 7 * this.q.u;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* стар браузър */
      }
      this.ptr.set(e.pointerId, {
        left,
        flash: this.road && p.x < z.x + z.w + m && p.y > z.y - m && p.y < z.y + z.h + m,
        x: p.x,
        y: p.y,
        x0: p.x,
        s0: 0,
      });
    });
    el.addEventListener('pointermove', e => {
      const o = this.ptr.get(e.pointerId);
      if (!o) return;
      const p = pos(e);
      o.x = p.x;
      o.y = p.y;
    });
    const up = e => this.ptr.delete(e.pointerId);
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, up);
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  }

  clear() {
    this.ptr.clear();
    this.key = {};
    this.out.s = this.out.g = this.out.b = this.out.n = this.out.h = 0;
  }

  onKey(e, v) {
    const k = KEYS[e.code];
    if (!k) return false;
    this.key[k] = v;
    return true;
  }

  // Къде са бутоните. Всичко се мери от долните ъгли, u е мащабът.
  zones() {
    const { W, H, u, sl, sr, sb } = this.q,
      R = W - sr - 14 * u,
      B = H - sb - 12 * u,
      st = this.opt.steer,
      tilt = st === 'tilt' && this.tiltOn;
    return {
      arrows: { x: sl + 14 * u, y: B - 128 * u, w: 236 * u, h: 128 * u },
      gas: { x: R - 124 * u, y: B - 148 * u, w: 124 * u, h: 148 * u },
      both: { x: R - 170 * u, y: B - 118 * u, w: 46 * u, h: 118 * u },
      brake: { x: R - 270 * u, y: B - 112 * u, w: 100 * u, h: 112 * u },
      boost: { x: R - 214 * u, y: B - 214 * u, w: 214 * u, h: 58 * u },
      wheel: { x: sl + 122 * u, y: B - 90 * u, r: 92 * u },
      flash: tilt
        ? { x: sl + 14 * u, y: B - 112 * u, w: 150 * u, h: 112 * u }
        : { x: sl + 14 * u, y: B - (st === 'wheel' ? 250 : 196) * u, w: 134 * u, h: 58 * u },
    };
  }

  async askTilt() {
    const E = window.DeviceOrientationEvent;
    if (!E) return false;
    try {
      if (E.requestPermission && (await E.requestPermission()) !== 'granted') return false;
    } catch {
      return false;
    }
    if (!this.listen) {
      this.listen = e => {
        if (e.beta == null || e.gamma == null) return;
        const b = (e.beta * Math.PI) / 180,
          g = (e.gamma * Math.PI) / 180,
          gx = Math.cos(b) * Math.sin(g),
          gy = -Math.sin(b);
        const flip = /secondary/.test(screen.orientation?.type || '') || window.orientation === -90 ? -1 : 1;
        // телефонът е легнал: горният му край сочи наляво
        this.tilt = Math.atan2(-gy * flip, Math.max(0.25, Math.abs(gx)));
        this.tiltOn = true;
      };
      addEventListener('deviceorientation', this.listen);
    }
    return new Promise(r => setTimeout(() => r(this.tiltOn), 900));
  }

  gamepad() {
    const p = this.pad;
    p.s = p.g = p.b = p.n = p.h = p.view = p.d = 0;
    for (const d of navigator.getGamepads?.() || []) {
      if (!d) continue;
      const x = d.axes[0] || 0,
        b = i => d.buttons[i]?.value || 0;
      p.s = b(14) ? 1 : b(15) ? -1 : Math.abs(x) > 0.12 ? -x : 0;
      p.d = b(14) || b(15) ? 1 : 0;
      p.g = Math.max(b(7), b(0));
      p.b = Math.max(b(6), b(1));
      p.n = b(2) || b(5) ? 1 : 0;
      p.h = b(3);
      p.view = b(8);
      p.start = b(9);
      break;
    }
  }

  // Събира всичко в едно: s завиване (+ наляво), g газ, b спирачка, n вихър, h присветване
  read(now) {
    this.gamepad();
    const o = this.out,
      z = this.zones(),
      k = this.key,
      sens = [0.8, 1, 1.3][this.opt.sens ?? 1];
    let d = k.l || k.r ? 1 : this.pad.d,
      s = (k.l ? 1 : 0) - (k.r ? 1 : 0) || this.pad.s,
      g = k.g ? 1 : this.pad.g,
      b = k.b ? 1 : this.pad.b,
      n = k.n ? 1 : this.pad.n,
      h = k.h ? 1 : this.pad.h;
    this.held = { l: false, r: false, g: false, b: false, both: false, n: false, h: false };
    for (const p of this.ptr.values()) {
      if (p.flash) {
        h = 1;
        this.held.h = true;
      } else if (p.left) {
        if (this.opt.steer === 'wheel') s = clamp(((p.x0 - p.x) / (72 * this.q.u)) * sens, -1, 1);
        else if (this.opt.steer !== 'tilt' || !this.tiltOn) {
          s = p.x < z.arrows.x + z.arrows.w / 2 ? 1 : -1;
          d = 1;
          this.held[s > 0 ? 'l' : 'r'] = true;
        }
      } else {
        const m = 10 * this.q.u;
        if (p.y < z.gas.y - m * 0.3) {
          n = 1;
          g = 1;
          this.held.n = this.held.g = true;
        } // палецът се плъзга нагоре от газта към вихъра
        else if (p.x > z.gas.x) {
          g = 1;
          this.held.g = true;
        } else if (p.x > z.both.x) {
          g = b = 1;
          this.held.g = this.held.b = this.held.both = true;
        } else {
          b = 1;
          this.held.b = true;
        }
      }
    }
    if (this.opt.steer === 'tilt' && this.tiltOn && !s) {
      const a = this.tilt * sens;
      s = Math.abs(a) < 0.03 ? 0 : clamp(-a / 0.42, -1, 1);
    }
    if (g > 0.3 && !(o.g > 0.3)) this.gasAt = now;
    o.s = s;
    o.d = d; // 1: завива се със стрелки, а не с волан или накланяне
    o.g = g;
    o.b = b;
    o.n = n;
    o.h = this.road ? h : 0;
    return o;
  }
}
