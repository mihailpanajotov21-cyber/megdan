// „Полицейско преследване“: колите зад теб, ударите отстрани, блокадите и сирената. Мястото им е спрямо играча: d метра напред, l метра наляво
import * as THREE from 'three';
import { STEP, LANES } from './track.js';
import { clamp, LEAST } from './race.js';
import { AUTOS as TYPES } from './autos.js';
import { makeCar } from './cars.js';
import { shade } from './fx.js';

export const CRUISER = 'sharkolia'; // тяхната кола
const TUNE = { paint: '#0b0c10', fin: 'gloss', rimC: '#c9ccd1', num: 0 },
  STARS = [0, 25, 50, 90, 140], // от коя секунда е всяка звезда
  MANY = [1, 2, 2, 3, 3], // колко коли те гонят
  FASTK = [1.02, 1.03, 1.05, 1.07, 1.09], // спрямо твоята най-висока скорост: без турбо не им бягаш, спират ги само колите и блокадите
  BLOCK = [38, 30, 24], // през колко секунди има блокада при 3, 4 и 5 звезди
  SLOW = 22, // под тази скорост полицай до теб те задържа, м/с
  HOLD = 2.6, // толкова секунди, докато те арестуват
  EDGE = 6.9,
  SMASH = 1000, // точки за полицай, който се е блъснал
  PASS = 500, // точки за мината блокада
  W = 1.94;

// Надписът по вратите и по покрива, веднъж за всички
let livery;
function sign() {
  if (livery) return livery;
  const c = document.createElement('canvas'),
    x = c.getContext('2d');
  c.width = 512;
  c.height = 256;
  x.fillStyle = '#f6f6f3';
  x.beginPath();
  x.roundRect(4, 72, 248, 112, 16);
  x.fill();
  x.fillStyle = '#10131c';
  x.font = '900 66px Tektur, "Arial Narrow", sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText('POLICE', 128, 131, 232);
  livery = new THREE.CanvasTexture(c);
  livery.colorSpace = THREE.SRGBColorSpace;
  livery.anisotropy = 8;
  return livery;
}
const soft = () => {
  const c = document.createElement('canvas'),
    x = c.getContext('2d');
  c.width = c.height = 128;
  const g = x.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.22, 'rgba(255,255,255,.5)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
};

export class Police {
  // G: { fleet, snd }, top: най-високата скорост на играча, м/с. S без сцена: само проверка на правилата
  constructor(S, G, top) {
    this.S = S;
    this.G = G;
    this.top = top;
    this.t = 0;
    this.star = 0;
    this.bust = 0; // 0 свободен, 1 арестуван
    this.smashed = 0; // блъснали се полицаи
    this.passed = 0; // минати блокади
    this.lost = 0; // колко пъти си им избягал
    this.free = 0; // откога никой не е наблизо
    this.list = []; // тези, които гонят
    this.next = 3.5; // след колко време идва следващата кола
    this.block = null;
    this.blockT = BLOCK[0] * 0.5;
    if (G) this.look();
  }

  look() {
    const S = this.S,
      own = (this.own = []),
      keep = q => (own.push(q), q);
    this.tex = keep(soft());
    const box = keep(new THREE.BoxGeometry(0.46, 0.13, 0.2)),
      base = keep(new THREE.BoxGeometry(1.05, 0.05, 0.26)),
      dark = keep(new THREE.MeshStandardMaterial({ color: '#15161a', roughness: 0.4 }));
    this.red = keep(new THREE.MeshBasicMaterial({ color: '#ff2020', toneMapped: false }));
    this.blue = keep(new THREE.MeshBasicMaterial({ color: '#2050ff', toneMapped: false }));
    const spot = (color, opacity) => keep(new THREE.SpriteMaterial({ map: this.tex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false, opacity }));
    this.gR = spot('#ff2a2a', 0.9);
    this.gB = spot('#3a62ff', 0.9);
    this.gW = spot('#fff3d6', 0.5);
    // цветната светлина по пътя около колата
    const floor = keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
      wash = color => keep(new THREE.MeshBasicMaterial({ map: this.tex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }));
    this.wR = wash('#ff2020');
    this.wB = wash('#2a50ff');
    this.pool = Array.from({ length: 6 }, () => {
      const c = makeCar(this.G.fleet, CRUISER, { lod: true, suit: '#28344e', helmet: '#28344e', tune: TUNE }),
        U = c.mat.userData.U;
      U.dec.value?.dispose();
      U.dec.value = sign();
      U.dA.value.z = 0.86; // надписът е широк колкото вратата
      c.root.rotation.order = 'YXZ';
      shade(this.G.fleet, c, CRUISER, 0.4);
      c.lamps(1);
      c.brake(0.3); // стоповете им светят, за да се виждат в тъмното
      const bar = new THREE.Group(),
        add = (g, m, x, y, z, s) => {
          const q = g ? new THREE.Mesh(g, m) : new THREE.Sprite(m);
          q.position.set(x, y, z);
          if (s) q.scale.set(s, s, 1);
          q.userData.keep = true;
          return q;
        };
      bar.position.set(0, 1.31, -0.35);
      bar.add(add(base, dark, 0, 0, 0), add(box, this.red, 0.27, 0.085, 0), add(box, this.blue, -0.27, 0.085, 0));
      const r = add(null, this.gR, 0.3, 0.1, 0),
        b = add(null, this.gB, -0.3, 0.1, 0);
      bar.add(r, b);
      c.body.add(bar);
      const lamps = [-0.62, 0.62].map(x => add(null, this.gW, x, 0.62, 2.3, 1.1));
      c.body.add(...lamps);
      const fr = add(floor, this.wR, 1.2, 0.06, 0),
        fb = add(floor, this.wB, -1.2, 0.06, 0);
      for (const q of [fr, fb]) {
        q.scale.set(9, 1, 11);
        q.renderOrder = 3;
        c.root.add(q);
      }
      c.root.visible = false;
      S.scene.add(c.root);
      return { c, r, b, fr, fb, lamps, bar };
    });
    // конусите пред блокадата
    const cone = keep(new THREE.ConeGeometry(0.19, 0.62, 10).translate(0, 0.33, 0)),
      foot = keep(new THREE.BoxGeometry(0.46, 0.05, 0.46));
    this.cones = [cone, foot].map((g, i) => {
      const m = new THREE.InstancedMesh(g, keep(new THREE.MeshStandardMaterial({ color: i ? '#20222a' : '#ff6a13', roughness: 0.7 })), 14);
      m.count = 0;
      m.frustumCulled = false;
      S.scene.add(m);
      return m;
    });
  }

  max() {
    return this.top * FASTK[this.star];
  }
  // Свободно ли е да стои на l, ако напред до ds метра няма друга кола; връща най-близката пречка
  ahead(c, l, ds, T) {
    let best = null;
    for (const o of T.list) {
      if (o.bye) continue;
      const g = o.d - c.d - (TYPES[o.t].L + 4.7) / 2;
      if (g > -4 && g < ds && Math.abs(o.l - l) < (TYPES[o.t].w + W) / 2 + 0.25 && (!best || g < best.g)) best = { g, v: o.v * o.dir };
    }
    const B = this.block;
    if (B)
      for (const q of B.cars) {
        const g = B.d - c.d - 3.4;
        if (g > -5 && g < ds && Math.abs(q.l - l) < 3.5 && (!best || g < best.g)) best = { g, v: 0 };
      }
    return best;
  }

  add(from) {
    const L = this.list,
      used = new Set(L.map(c => c.n));
    let n = 0;
    while (used.has(n)) n++;
    const side = L.some(c => c.side > 0) ? -1 : L.some(c => c.side < 0) ? 1 : Math.random() < 0.5 ? 1 : -1;
    // from: ahead чака на банкета отпред, иначе идва отзад
    const front = from === 'ahead';
    L.push({ n, d: front ? 330 : -75, l: front ? -EDGE : 2 * side, v: front ? 0 : null, lv: 0, side, st: front ? 'wait' : 'chase', time: 0, hp: 3, think: 0, tl: 0, yaw: 0, spin: 0, roll: 0, hit: 0, calm: 0.6 + Math.random() * 1.2, h: 0 });
  }

  smash(c, ev, me) {
    if (c.st === 'out') return;
    c.st = 'out';
    c.time = 0;
    c.spin = (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 3);
    const near = Math.abs(c.d) < 70;
    if (near) {
      this.smashed++;
      ev.push({ k: 'smash', pts: SMASH, d: c.d, l: c.l, c });
    }
    void me;
  }

  // Блокада: кой ред е свободен
  build(me) {
    const two = this.star < 4, // при пет звезди дупката е една лента
      gap = two ? Math.floor(Math.random() * 3) : Math.floor(Math.random() * 4),
      open = two ? [gap, gap + 1] : [gap],
      cars = LANES.map((l, i) => ({ l, i })).filter(q => !open.includes(q.i));
    this.block = {
      d: 640,
      open: open.map(i => LANES[i]),
      mid: open.reduce((a, i) => a + LANES[i], 0) / open.length,
      cars: cars.map((q, i) => ({ l: q.l, yaw: Math.PI / 2 + (i % 2 ? 0.35 : -0.3) + (Math.random() - 0.5) * 0.3 })),
      told: false,
      done: false,
    };
    void me;
  }

  // over: карането е свършило, само те обграждат
  step(dt, me, T, over = false) {
    const v = me.sp * Math.cos(me.vd - me.rh),
      ev = [];
    if (over) return this.stop(dt, v, me);
    this.t += dt;
    while (this.star < 4 && this.t > STARS[this.star + 1]) {
      this.star++;
      ev.push({ k: 'star', n: this.star + 1 });
    }

    // нови полицаи
    const want = MANY[this.star],
      alive = this.list.filter(c => c.st !== 'out').length;
    if (alive < want && (this.next -= dt) <= 0) {
      this.add(this.t > 20 && Math.random() < 0.4 && !this.block ? 'ahead' : 'back');
      if (this.t < 8) ev.push({ k: 'start' });
      this.next = 3 + Math.random() * 3.5;
    }

    this.wall(dt, me, v, T, ev);

    const act = this.list.filter(c => c.st !== 'out' && c.st !== 'wait').sort((a, b) => b.d - a.d);
    for (const c of this.list) {
      if (c.v === null) c.v = Math.max(v, 20) + 14;
      c.time += dt;
      if (c.hit > 0) c.hit -= dt;
      const vmax = this.max();
      if (c.st === 'out') {
        // ударил се е: върти се и остава назад
        c.v = Math.max(0, c.v - 17 * dt);
        c.lv *= 1 - Math.min(1, dt * 1.5);
        c.yaw += c.spin * dt;
        c.spin *= 1 - Math.min(1, dt * 0.9);
      } else if (c.st === 'wait') {
        // стои на банкета и тръгва, като те види
        if (c.d < 230) c.v = Math.min(vmax * 0.95, c.v + 13 * dt);
        if (c.d < 26) {
          c.st = 'chase';
          c.time = 0;
        }
      } else {
        const rank = act.indexOf(c),
          stuck = v < SLOW + 6; // спрял си: обграждат те
        c.calm -= dt;
        // кога минава отстрани и кога удря
        if (c.st === 'chase' && c.d > -26 && c.calm < 0 && act.every(o => o === c || o.st === 'chase')) {
          c.st = 'side';
          c.time = 0;
          c.side = me.l > 3.5 ? -1 : me.l < -3.5 ? 1 : c.side;
        }
        if (c.st === 'side' && Math.abs(c.d - 0.4) < 2.6 && Math.abs(Math.abs(c.l - me.l) - 2.7) < 1 && c.time > 0.9) {
          c.st = 'ram';
          c.time = 0;
          ev.push({ k: 'lunge', sg: Math.sign(c.l - me.l) });
        }
        if ((c.st === 'side' && c.time > 6) || (c.st === 'ram' && c.time > 0.75) || (c.st === 'away' && c.time > 1.1)) {
          const was = c.st;
          c.st = was === 'ram' ? 'away' : 'chase';
          c.time = 0;
          c.calm = was === 'side' ? 0.8 : 2.4 - this.star * 0.4 + Math.random() * 1.6;
        }
        let td = -9 - rank * 8,
          tl = me.l + (rank ? c.side * 2.4 : c.side * 0.6);
        if (stuck) {
          td = [6.5, 0, -7][rank] ?? -14;
          tl = rank === 1 ? me.l + c.side * 2.4 : me.l;
        } else if (c.st === 'side') {
          td = 0.6;
          tl = me.l + c.side * 2.75;
        } else if (c.st === 'ram') {
          td = 0.6;
          tl = me.l - c.side * 0.6;
        } else if (c.st === 'away') {
          td = -2;
          tl = me.l + c.side * 3.9;
        }
        // колите отпред: заобикаля ги, но мисли на всеки четвърт секунда, а при удар не гледа
        const see = 14 + Math.max(0, c.v - 22) * (0.95 + 0.1 * this.star);
        if ((c.think -= dt) <= 0) {
          c.think = 0.26;
          c.pick = null;
          const o = this.ahead(c, clamp(tl, -EDGE, EDGE), see, T);
          if (o && c.st !== 'ram') {
            let best = 1e9;
            for (let l = -EDGE; l <= EDGE; l += 0.86) {
              const q = this.ahead(c, l, see, T),
                cost = (q ? 60 - q.g * 0.4 : 0) + Math.abs(l - c.l) * 1.5 + Math.abs(l - tl) * 0.7 + (Math.abs(c.d) < 6 && Math.abs(l - me.l) < 2.2 ? 25 : 0);
              if (cost < best) {
                best = cost;
                c.pick = l;
              }
            }
          }
        }
        if (c.pick != null) tl = c.pick;
        // двама не карат един върху друг
        for (const o of act)
          if (o !== c && Math.abs(o.d - c.d) < 5.2 && Math.abs(o.l - c.l) < 2.3) {
            tl += Math.sign(c.l - o.l || c.side) * 2;
            if (c.d < o.d) td -= 5;
          }
        tl = clamp(tl, -EDGE, EDGE);
        const far = c.d < -30 ? 1.2 : 1, // изостане ли много, наваксва
          w = clamp(v + clamp((td - c.d) * 0.85, -16, c.d < -30 ? 26 : 15), 0, vmax * far),
          up = c.d < -30 ? 17 : 11;
        c.v += clamp(w - c.v, -19 * dt, up * dt);
        const m = c.st === 'ram' ? 6.4 : 4.6,
          a = (c.st === 'ram' ? 30 : 17) * dt;
        c.lv += clamp(clamp((tl - c.l) * 3.2, -m, m) * clamp(c.v / 14, 0, 1) - c.lv, -a, a);
      }
      c.l = clamp(c.l + c.lv * dt, -7.2, 7.2);
      c.d += (c.v - v) * dt;
      c.roll += c.v * dt;
      if (c.st === 'out') continue;

      // удря се в чужда кола или в блокадата
      const o = this.ahead(c, c.l, 0.4, T);
      if (o && c.v - o.v > 9) {
        for (const q of T.list)
          if (Math.abs(q.d - c.d) < 8 && Math.abs(q.l - c.l) < 2.4) {
            q.v = Math.min(q.v + 6, 34);
            q.hit = 0.6;
            T.gone(q);
          }
        this.smash(c, ev, me);
        continue;
      }
      if (o) c.v = Math.min(c.v, o.v);

      // допир с играча
      const dl = me.l - c.l,
        lim = (me.dim.L + 4.7) / 2 - 0.15,
        side = W;
      if (Math.abs(c.d) < lim && Math.abs(dl) < side) {
        const dp = side - Math.abs(dl),
          back = lim - Math.abs(c.d),
          sg = Math.sign(dl) || 1,
          vl = me.vx * Math.cos(me.rh) - me.vz * Math.sin(me.rh);
        if (dp < back || c.st === 'ram') {
          // отстрани: който е по-бърз настрани, той бута
          const push = (c.lv - vl) * sg;
          me.x += Math.cos(me.rh) * sg * dp * 0.5;
          me.z -= Math.sin(me.rh) * sg * dp * 0.5;
          c.l -= sg * dp * 0.5;
          if (push > 0) {
            const k = sg * clamp(push * 0.75 + 0.6, 0.6, 3.4) * (this.star ? 1 : 0.6) - vl * 0.4;
            me.setV(me.vx + Math.cos(me.rh) * k, me.vz - Math.sin(me.rh) * k);
          }
          if (c.hit <= 0) {
            const mine = -vl * sg > Math.abs(c.lv) + 0.6; // ти си го блъснал
            ev.push({ k: 'bump', p: clamp(0.3 + push * 0.08, 0.3, 0.8), sg: -sg });
            c.hit = 0.55;
            if (mine && --c.hp <= 0) this.smash(c, ev, me);
            else if (mine) c.lv = -sg * 5;
          }
          if (c.st === 'ram') {
            c.st = 'away';
            c.time = 0;
          }
          c.lv = Math.sign(c.lv) === sg ? -sg * 2.2 : c.lv;
        } else if (c.d < 0) {
          // отзад: бутва те
          if (c.hit <= 0) {
            me.sp += 1.6;
            me.vel();
            ev.push({ k: 'bump', p: 0.45, sg: 0 });
            c.hit = 0.8;
          }
          c.d -= back;
          c.v = Math.max(0, v - 3);
        } else {
          if (c.hit <= 0) {
            ev.push({ k: 'bump', p: 0.5, sg: 0 });
            c.hit = 0.8;
          }
          me.sp = Math.max(LEAST, Math.min(me.sp, c.v - 1));
          me.vel();
          c.d += back;
          c.v += 2;
        }
      }
    }
    this.list = this.list.filter(c => c.d > (c.st === 'out' ? -90 : -400) && c.d < 700);

    // арестуват те, ако до теб има полицай и си бавен
    const by = act.filter(c => c.st !== 'out'),
      close = by.some(c => Math.abs(c.d) < 15);
    this.near = by.length ? Math.min(...by.map(c => Math.abs(c.d))) : 999;
    this.bust = clamp(this.bust + (close && Math.abs(v) < SLOW ? dt / HOLD : -dt / 1.6), 0, 1);
    if (this.bust >= 1) ev.push({ k: 'bust' });
    // далече ли са всички, преследването е изгубено за малко
    if (by.length && by.every(c => c.d < -170)) {
      if ((this.free += dt) > 2.5) {
        this.lost++;
        this.free = 0;
        this.list = this.list.filter(c => c.st === 'out' || c.st === 'wait');
        this.next = 6 + Math.random() * 4;
        ev.push({ k: 'lost', pts: SMASH });
      }
    } else this.free = 0;
    return ev;
  }

  stop(dt, v, me) {
    if (this.block) this.block.d -= v * dt;
    const L = this.list.filter(c => c.st !== 'out');
    for (const c of this.list) {
      if (c.v === null) c.v = 0;
      if (c.st === 'out') {
        c.v = Math.max(0, c.v - 17 * dt);
        c.yaw += c.spin * dt;
        c.spin *= 1 - Math.min(1, dt * 0.9);
      } else {
        const i = L.indexOf(c),
          td = [-7.4, 6.8, -14][i] ?? -20,
          sd = Math.sign(c.l - me.l) || 1,
          tl = clamp(me.l + (Math.abs(c.d) < 5.6 ? sd * 2.7 : [0.9, -1.4, 2.4][i % 3]), -EDGE, EDGE), // не минава през теб
          g = td - c.d;
        c.v += clamp(clamp(v + g * 0.9, 0, 60) - c.v, -22 * dt, 12 * dt);
        c.lv += clamp(clamp((tl - c.l) * 2, -4, 4) * clamp(c.v / 12, 0, 1) - c.lv, -17 * dt, 17 * dt);
        c.l += c.lv * dt;
        if (Math.abs(c.d) < 4.6 && Math.abs(c.l - me.l) < 2.1) c.l = me.l + sd * 2.1;
      }
      c.d += (c.v - v) * dt;
      c.roll += c.v * dt;
    }
    this.bust = 0;
    return [];
  }

  // Блокадата: идва отпред, колите се престрояват в дупката
  wall(dt, me, v, T, ev) {
    if (!this.block) {
      if (this.star >= 2 && (this.blockT -= dt) <= 0) this.build(me);
      return;
    }
    const B = this.block;
    B.d -= v * dt;
    if (!B.told && B.d < 430) {
      B.told = true;
      ev.push({ k: 'block', l: B.mid });
    }
    for (const c of T.list) {
      if (c.dir < 0 || c.bye) continue;
      const g = B.d - c.d;
      if (g < -4 || g > 230) continue;
      if (B.cars.some(q => Math.abs(q.l - LANES[c.to]) < 2)) {
        const to = LANES.indexOf(B.open.reduce((a, l) => (Math.abs(l - c.l) < Math.abs(a - c.l) ? l : a)));
        c.to = c.lane + Math.sign(to - c.lane);
        c.sig = Math.min(c.sig, 0.3);
        c.quick = true;
        c.wait = 6;
      }
      if (g < 34 && B.cars.some(q => Math.abs(q.l - c.l) < 3.3)) {
        if (c.d > 150) c.d = 1e4; // далече е, никой не я вижда
        else c.v = Math.max(0, c.v - 30 * dt);
      }
    }
    if (!B.done && B.d < 2.2) {
      const hit = B.cars.find(q => Math.abs(q.l - me.l) < 3.15);
      if (hit && Math.abs(B.d) < 3.4) {
        B.done = true;
        ev.push({ k: 'crash', p: 1, sg: Math.sign(hit.l - me.l) || 1, c: { d: 1, v: 0, dir: 1 } });
      } else if (B.d < -2.5) {
        B.done = true;
        this.passed++;
        ev.push({ k: 'pass', pts: PASS });
      }
    }
    if (B.d < -120) {
      this.block = null;
      this.blockT = BLOCK[this.star - 2] * (0.8 + Math.random() * 0.4);
    }
  }

  // now: секунди; colour: колко силно светят
  draw(me, now, dt, cam) {
    const S = this.S,
      P = S.P,
      a = (now * 3.1) % 1,
      r = a < 0.5 ? ((a * 4) % 1 < 0.6 ? 1 : 0.25) : 0.05,
      b = a >= 0.5 ? (((a - 0.5) * 4) % 1 < 0.6 ? 1 : 0.25) : 0.05,
      nt = 0.55 + 0.45 * (S.L?.night || 0);
    this.fr = r;
    this.fb = b;
    this.red.color.setRGB(0.25 + 3 * r, 0.02 + 0.25 * r, 0.02 + 0.2 * r);
    this.blue.color.setRGB(0.02 + 0.2 * b, 0.04 + 0.4 * b, 0.3 + 3.4 * b);
    this.gR.opacity = 0.9 * r;
    this.gB.opacity = 0.9 * b;
    this.wR.opacity = 0.42 * r * nt;
    this.wB.opacity = 0.5 * b * nt;
    const put = (q, d, l, yaw, lift = 0) => {
      const f = (me.s + d) / STEP,
        i0 = Math.floor(f),
        i = P.at(i0),
        j = P.at(i0 + 1),
        p = S.at(i, l, 0.02).lerp(S.at(j, l, 0.02), f - i0),
        c = q.c;
      c.root.visible = f > 2 && f < P.n - 3;
      c.root.position.set(p.x, p.y + lift, p.z);
      c.root.rotation.set(-Math.atan((P.y[j] - P.y[i]) / STEP) * Math.cos(yaw), P.h[i] + yaw, -Math.atan(S.bank(i)) * Math.cos(yaw));
      const D = cam ? c.root.position.distanceTo(cam) : 20,
        k = clamp(D * 0.06, 2.4, 8);
      q.r.scale.setScalar(k * (0.4 + r));
      q.b.scale.setScalar(k * (0.4 + b));
      return D;
    };
    let near = null,
      nd = 1e9;
    const used = new Set();
    for (const c of this.list) {
      const q = this.pool[c.n];
      if (!q) continue;
      used.add(c.n);
      if (c.d < -60) {
        q.c.root.visible = false;
      } else {
        const D = put(q, c.d, c.l, c.yaw + clamp(c.lv * 0.05, -0.3, 0.3) * (c.st === 'out' ? 0 : 1));
        // мине ли през камерата зад теб, прозира и не заслепява
        const back = c.d < -2.5 && c.d > -15,
          clear = back ? clamp((Math.abs(c.l - me.l) - 1.5) / 1.2, 0, 1) : 1,
          soft = back ? clamp((D - 2.5) / 5, 0, 1) : 1;
        c.fade = (c.fade ?? 1) + (0.12 + 0.88 * clear - (c.fade ?? 1)) * Math.min(1, dt * 12);
        q.c.fade(c.fade > 0.985 ? 1 : c.fade);
        for (const x of [q.r, q.b]) x.scale.multiplyScalar(soft * clear);
        q.bar.visible = c.fade > 0.7;
        for (const x of q.lamps) x.visible = clear > 0.5 && soft > 0.6;
        q.c.body.rotation.z = clamp(-c.lv * 0.012, -0.06, 0.06);
        q.c.spin(c.st === 'out' ? 0 : c.v * dt);
        q.c.setSteer(clamp(c.lv * 0.07, -0.4, 0.4));
      }
      if (c.st !== 'out' && Math.abs(c.d) < nd) {
        nd = Math.abs(c.d);
        near = c;
      }
    }
    if (this.block)
      this.block.cars.forEach((q, i) => {
        const n = 3 + i;
        used.add(n);
        if (this.block.d > -60) {
          this.pool[n].c.fade(1);
          this.pool[n].bar.visible = true;
          put(this.pool[n], this.block.d, q.l, q.yaw);
        }
        else this.pool[n].c.root.visible = false;
      });
    this.pool.forEach((q, i) => {
      if (!used.has(i)) q.c.root.visible = false;
    });
    this.setCones(me);
    // сирената на най-близкия
    const snd = this.G.snd;
    if (near && !this.mute) this.wail ??= snd.siren?.();
    if (this.wail) {
      const d = near ? near.d : -200;
      this.wail.set(near && !this.mute ? clamp(1.08 - Math.abs(d) / 120, 0, 1) * 0.5 : 0, near ? clamp((me.l - near.l) / 7, -0.8, 0.8) : 0, near ? clamp((near.v - me.sp) / 340, -0.1, 0.1) * Math.sign(-d || 1) : 0, near && Math.abs(d) < 14);
    }
  }
  setCones(me) {
    const B = this.block,
      S = this.S,
      P = S.P;
    let n = 0;
    if (B && B.d > -40 && B.d < 420) {
      const m = (this.m4 ??= new THREE.Matrix4());
      // от крайните ленти към дупката
      for (const sd of [1, -1]) {
        const edge = B.mid + sd * (B.open.length * 2 + 0.4);
        if (Math.abs(edge) > 7) continue;
        for (let i = 0; i < 6; i++) {
          const f = (me.s + B.d - 6 - i * 5.5) / STEP,
            i0 = Math.floor(f),
            l = edge + sd * i * 0.75;
          if (Math.abs(l) > 7.6) continue;
          const p = S.at(P.at(i0), l, 0.02).lerp(S.at(P.at(i0 + 1), l, 0.02), f - i0);
          m.makeTranslation(p.x, p.y, p.z);
          for (const q of this.cones) q.setMatrixAt(n, m);
          n++;
        }
      }
    }
    for (const q of this.cones) {
      q.count = n;
      q.instanceMatrix.needsUpdate = true;
    }
  }

  hush() {
    this.mute = true;
    this.wail?.stop();
    this.wail = null;
  }
  dispose() {
    this.hush();
    for (const q of this.pool || []) {
      q.c.mat.userData.U.dec.value = null; // надписът е общ
      q.c.dispose();
      q.c.root.removeFromParent();
    }
    for (const m of this.cones || []) {
      m.dispose();
      m.removeFromParent();
    }
    for (const q of this.own || []) q.dispose();
  }
}
