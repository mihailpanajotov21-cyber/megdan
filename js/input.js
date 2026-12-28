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
    // Пръстите се следят по целия екран и през цялото време: който е сложил палец на газта още докато се зарежда, тръгва с газ
    addEventListener(
      'pointerdown',
      e => {
        if (e.target.closest?.('button, a, input, textarea, .sld')) return;
        const [x, y] = this.map(e.clientX, e.clientY);
        this.ptr.set(e.pointerId, { x, y });
      },
      true,
    );
    addEventListener(
      'pointermove',
      e => {
        const p = this.ptr.get(e.pointerId);
        if (!p) return;
        if (e.pointerType === 'mouse' && !e.buttons)
          this.ptr.delete(e.pointerId); // пусната е извън прозореца
        else [p.x, p.y] = this.map(e.clientX, e.clientY);
      },
      true,
    );
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => this.ptr.delete(e.pointerId), true);
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* стар браузър */
      }
    });
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  }

  // Пуска всичко. Пръстите, които още са на стъклото, остават, освен при gone: прозорецът вече не е отпред и няма да се разбере кога са вдигнати
  clear(gone) {
    if (gone) this.ptr.clear();
    this.key = {};
    this.out.s = this.out.g = this.out.b = this.out.n = this.out.h = 0;
  }

  onKey(e, v) {
    const k = KEYS[e.code];
    if (!k) return false;
    this.key[k] = v;
    return true;
  }

  get u() {
    return this.q.u * (this.opt.pad || 1);
  } // мащаб на бутоните: според екрана и според избора в настройките

  // Къде са бутоните. Всичко се мери от долните ъгли.
  zones() {
    const { W, H, sl, sr, sb } = this.q,
      u = this.u,
      R = W - sr - 14 * u,
      B = H - sb - 12 * u,
      st = this.opt.steer,
      tilt = st === 'tilt' && this.tiltOn;
    return {
      arrows: { x: sl + 14 * u, y: B - 128 * u, w: 280 * u, h: 128 * u }, // между двете има празно: 20% от ширината
      gas: { x: R - 118 * u, y: B - 148 * u, w: 118 * u, h: 148 * u },
      both: this.road ? { x: R - 118 * u, y: B, w: 0, h: 0 } : { x: R - 206 * u, y: B - 132 * u, w: 88 * u, h: 132 * u }, // двата педала наведнъж: плъзгане; между колите го няма
      brake: this.road ? { x: R - 254 * u, y: B - 126 * u, w: 136 * u, h: 126 * u } : { x: R - 302 * u, y: B - 112 * u, w: 96 * u, h: 112 * u },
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
      sens = this.opt.turn || 1;
    let d = k.l || k.r ? 1 : this.pad.d,
      s = (k.l ? 1 : 0) - (k.r ? 1 : 0) || this.pad.s,
      g = k.g ? 1 : this.pad.g,
      b = k.b ? 1 : this.pad.b,
      n = k.n ? 1 : this.pad.n,
      h = k.h ? 1 : this.pad.h;
    this.held = { l: false, r: false, g: false, b: false, both: false, n: false, h: false };
    const { W, H } = this.q,
      u = this.u,
      f = z.flash,
      wheel = this.opt.steer === 'wheel';
    for (const p of this.ptr.values()) {
      if (!p.on) {
        // стъпва върху педал или стрелка; горе и в средата няма нищо, там пръстът не пипа колата
        p.left = p.x < Math.max(W * 0.46, (z.arrows.x + z.arrows.w + z.brake.x) / 2); // при големи бутони на малък екран стрелките стигат зад средата
        if (
          p.left
            ? p.y < (this.road && p.x < f.x + f.w ? f.y - 34 * u : H * 0.28)
            : p.x < z.brake.x - 70 * u || p.y < (this.road || p.x < z.boost.x - 30 * u ? z.brake.y - 46 * u : z.boost.y - 26 * u)
        )
          continue;
        p.on = true;
      }
      if (p.left) {
        // фаровете или стрелките: според това къде е палецът сега; воланът, веднъж хванат, си остава волан
        if (this.road && !p.whl && p.x < f.x + f.w + 7 * u && p.y > f.y - 34 * u && p.y < f.y + f.h + 7 * u) {
          h = 1;
          this.held.h = true;
        } else if (wheel) {
          if (!p.whl) {
            p.whl = true;
            p.x0 = p.x;
          }
          s = clamp(((p.x0 - p.x) / (72 * u)) * sens, -1, 1);
        } else if (this.opt.steer !== 'tilt' || !this.tiltOn) {
          // в празното между стрелките остава последната посока, за да не се сменя без да искаш
          const a = z.arrows,
            q = (p.x - a.x) / a.w - 0.5;
          if (!p.dir || Math.abs(q) > 0.1) p.dir = q < 0 ? 1 : -1;
          s = p.dir;
          d = 1;
          this.held[s > 0 ? 'l' : 'r'] = true;
        }
      } else {
        const m = 10 * u;
        if (!this.road && p.y < z.gas.y - m * 0.3 && p.x > z.boost.x - 30 * u) {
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
    o.k = sens;
    o.d = d; // 1: завива се със стрелки, а не с волан или накланяне
    o.g = g;
    o.b = b;
    o.n = n;
    o.h = this.road ? h : 0;
    return o;
  }
}
