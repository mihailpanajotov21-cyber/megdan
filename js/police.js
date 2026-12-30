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
  GRAB = [5.5, 7, 8.5, 10, 11.5], // колко силно спира онзи, който ти е застанал отпред, м/с²
  STAY = [3.5, 4.5, 5.5, 7, 8], // толкова секунди се опитва да те спре, преди да се дръпне
  BLOCK = [38, 30, 24], // през колко секунди има блокада при 3, 4 и 5 звезди
  STILL = 2.8, // под тази скорост стоиш на място, м/с
  REACH = 2.2, // полицай е пред теб, ако от бронята до бронята има най-много толкова, м
  HOLD = 3.5, // толкова секунди без мърдане, докато те арестуват
  AWAY = 20, // на толкова метра от мястото, където те спряха, вече си свободен
  EDGE = 6.9,
  SIDE = 7.2, // по-настрани от това не излизат, м
  SMASH = 1000, // точки за полицай, който се е блъснал
  PASS = 500, // точки за мината блокада
  L = 4.7,
  W = 1.94,
  BL = 2.5, // колата в блокадата е напречно: толкова е дълга по пътя и толкова широка
  BW = 4.4,
  CLIP = 1.35, // закачиш ли колата в блокадата с по-малко от толкова, я избутваш и минаваш, м
  EASE = 0.12, // при допир колите се разделят най-много с толкова на стъпка, за да не подскачат, м
  COPS = 5; // места за гонещите; следващите 3 са за блокадата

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
    this.odo = 0; // изминато, м
    this.pin = 0; // къде те спряха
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
    this.pool = Array.from({ length: COPS + 3 }, () => {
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
  // Свободно ли е да стои на l, ако напред до ds метра няма друга кола; връща най-близката пречка. me: и играчът е пречка
  ahead(c, l, ds, T, me, v) {
    let best = null;
    const see = (g, dl, w, v) => {
      if (g > -4 && g < ds && Math.abs(dl) < (w + W) / 2 + 0.25 && (!best || g < best.g)) best = { g, v };
    };
    for (const o of T.list) if (!o.bye) see(o.d - c.d - (TYPES[o.t].L + L) / 2, o.l - l, TYPES[o.t].w, o.v * o.dir);
    for (const o of this.list) if (o.st === 'out') see(o.d - c.d - L, o.l - l, W, o.v);
    if (this.block) for (const q of this.block.cars) see(this.block.d + q.dd - c.d - (BL + L) / 2, q.l - l, BW, 0);
    if (me) see(-c.d - (me.dim.L + L) / 2, me.l - l, W, v);
    return best;
  }

  add(from) {
    const A = this.list,
      used = new Set(A.map(c => c.n));
    let n = 0;
    while (used.has(n)) n++;
    if (n >= COPS) return false; // всички коли са заети: чака някоя разбита да остане назад
    const side = A.some(c => c.side > 0) ? -1 : A.some(c => c.side < 0) ? 1 : Math.random() < 0.5 ? 1 : -1;
    // from: ahead кара бавно отпред и те чака, иначе идва отзад
    const front = from === 'ahead';
    A.push({ n, d: front ? 330 : -75, l: front ? LANES[2 + (n % 2)] : 2 * side, v: front ? 28 : null, lv: 0, side, st: front ? 'wait' : 'chase', time: 0, hp: 3, think: 0, yaw: 0, spin: 0, roll: 0, hit: 0, calm: 0.6 + Math.random() * 1.2, head: 0, wild: Math.random() < 0.3 });
    return true;
  }

  smash(c, ev) {
    if (c.st === 'out') return;
    c.st = 'out';
    c.time = 0;
    c.spin = (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 2.5);
    if (Math.abs(c.d) < 70) {
      this.smashed++;
      ev.push({ k: 'smash', pts: SMASH, d: c.d, l: c.l, c });
    }
  }

  // Блокада: кой ред е свободен
  build() {
    const two = this.star < 4, // при пет звезди дупката е една лента
      gap = two ? Math.floor(Math.random() * 3) : Math.floor(Math.random() * 4),
      open = two ? [gap, gap + 1] : [gap],
      cars = LANES.map((l, i) => ({ l, i })).filter(q => !open.includes(q.i));
    this.block = {
      d: 640,
      open: open.map(i => LANES[i]),
      mid: open.reduce((a, i) => a + LANES[i], 0) / open.length,
      // съседните са разминати по пътя, за да не влизат една в друга
      cars: cars.map((q, i) => ({ l: q.l, dd: i % 2 ? 3 : 0, dv: 0, yaw: Math.PI / 2 + (i % 2 ? 0.2 : -0.2) + (Math.random() - 0.5) * 0.2, hit: 0 })),
      told: false,
      done: false,
    };
  }

  // over: карането е свършило, само те обграждат
  step(dt, me, T, over = false) {
    const v = me.sp * Math.cos(me.vd - me.rh),
      ev = [];
    if (!over) {
      this.t += dt;
      while (this.star < 4 && this.t > STARS[this.star + 1]) {
        this.star++;
        ev.push({ k: 'star', n: this.star + 1 });
      }
      // нови полицаи
      const alive = this.list.filter(c => c.st !== 'out').length;
      if (alive < MANY[this.star] && (this.next -= dt) <= 0) {
        if (this.add(this.t > 20 && v > 25 && Math.random() < 0.4 && !this.block ? 'ahead' : 'back')) {
          if (this.t < 8) ev.push({ k: 'start' });
          this.next = 3 + Math.random() * 3.5;
        } else this.next = 0.5;
      }
    }
    this.wall(dt, me, v, T, ev, over);

    const act = this.list.filter(c => c.st !== 'out').sort((a, b) => b.d - a.d);
    for (const c of this.list) {
      if (c.v === null) c.v = Math.max(v, 20) + 14;
      c.time += dt;
      if (c.hit > 0) c.hit -= dt;
      if (c.st === 'out') {
        // ударил се е: завърта се, плъзга се и остава назад
        if (c.shove > 0) c.shove -= dt;
        c.v = Math.max(0, c.v - (c.shove > 0 ? 2.5 : 15) * dt); // буташ ли го, плъзга се пред теб
        c.lv *= 1 - Math.min(1, dt * 1.8);
        c.yaw += c.spin * dt;
        c.spin *= 1 - Math.min(1, dt * (c.v > 3 ? 1.1 : 6));
      } else this.mind(c, dt, me, v, T, act, ev, over);
      c.l += c.lv * dt;
      c.d += (c.v - v) * dt;
      c.roll += c.v * dt;
    }
    for (let i = 0; i < 2; i++) this.solid(me, T, ev, over);
    for (const c of this.list) {
      if (Math.abs(c.l) > SIDE) {
        c.l = clamp(c.l, -SIDE, SIDE);
        if (c.lv * c.l > 0) c.lv = 0;
      }
      if (c.st !== 'out') c.head += (Math.atan2(c.lv, Math.max(c.v, 7)) - c.head) * Math.min(1, dt * 10); // носът сочи накъдето кара
    }
    T.solid = this.bodies(); // чуждите коли спират пред тях, вместо да минават през тях
    this.list = this.list.filter(c => c.d > (c.st === 'out' ? -90 : -400) && c.d < 700);

    // арестуват те само ако пред теб е спрял полицай и не мърдаш
    const by = act.filter(c => c.st !== 'out' && c.st !== 'wait');
    this.near = by.length ? Math.min(...by.map(c => Math.abs(c.d))) : 999;
    this.held = this.facing(me);
    if (over) {
      this.bust = 0;
      return ev;
    }
    // мърдаш ли напред-назад на същото място, времето не се връща: пускат те чак когато се измъкнеш
    this.odo += v * dt;
    const off = v < -0.4; // дава назад: времето чака
    if (this.held && Math.abs(v) < STILL && !off) {
      if (!this.bust) this.pin = this.odo;
      this.bust = Math.min(1, this.bust + dt / HOLD);
    } else if (Math.abs(this.odo - this.pin) > AWAY || v > 14) this.bust = Math.max(0, this.bust - dt / 0.8);
    else if (!this.held && v > 4) this.bust = Math.max(0, this.bust - dt / 5);
    if (this.bust >= 1) ev.push({ k: 'bust' });
    else if (this.bust > 0.12 && !this.hinted) {
      this.hinted = 9;
      ev.push({ k: 'back' });
    }
    if (this.hinted > 0 && !this.bust) this.hinted -= dt;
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

  // Опрян е отпред почти на място: с газ и волан се измъква бавно встрани. Без волан върви към по-близкия край
  slip(dt, me, near, others) {
    if (me.sp > 9 || me.sp < -0.5 || !(me.inp.g > 0.3 || Math.abs(me.inp.s) > 0.3)) return;
    const s = Math.abs(me.inp.s) > 0.2 ? Math.sign(me.inp.s) : near,
      l = me.l + s * (Math.abs(me.inp.s) > 0.2 ? 2.6 : 1.3) * dt;
    if (Math.abs(l) > SIDE) return;
    const h = me.dim.L / 2;
    if ([...others, ...this.list.map(c => ({ d: c.d, l: c.l, w: W, L }))].some(o => Math.abs(o.d) < h + o.L / 2 - 0.3 && Math.abs(o.l - l) < (o.w + W) / 2 && Math.abs(o.l - l) < Math.abs(o.l - me.l))) return;
    me.x += Math.cos(me.rh) * (l - me.l);
    me.z -= Math.sin(me.rh) * (l - me.l);
    me.l = l;
  }

  // Има ли полицай точно пред теб, до самата броня
  facing(me) {
    const h = me.dim.L / 2;
    return (
      this.list.some(c => c.st !== 'out' && c.d > 0 && c.d - h - L / 2 < REACH && Math.abs(c.l - me.l) < W * 0.86) ||
      !!this.block?.cars.some(q => this.block.d + q.dd > 0 && this.block.d + q.dd - h - BL / 2 < REACH && Math.abs(q.l - me.l) < (BW + W) / 2 - 0.25)
    );
  }

  // Всичко твърдо, което колите по магистралата трябва да заобиколят
  bodies() {
    const R = this.list.map(c => ({ d: c.d, l: c.l, v: c.v, L, w: W }));
    if (this.block) for (const q of this.block.cars) R.push({ d: this.block.d + q.dd, l: q.l, v: q.dv, L: BL, w: BW });
    return R;
  }

  // Какво иска един полицай: да те бутне отстрани или да ти застане отпред и да спре
  mind(c, dt, me, v, T, act, ev, over) {
    const go = st => {
        c.st = st;
        c.time = 0;
      },
      star = this.star,
      rank = act.indexOf(c),
      slow = v < 9, // спрял си: обграждат те
      lead = act.find(o => o !== c && (o.st === 'front' || o.st === 'cut')),
      off = Math.abs(c.l - me.l),
      free = s => Math.abs(me.l + s * 3) < EDGE + 0.4; // има ли път от тази страна
    c.calm -= dt;
    if (c.st === 'wait' && c.d < 30) go(lead ? 'chase' : 'cut');
    if (c.st === 'chase' && c.d > -28 && !lead && (slow || (c.calm < 0 && act.every(o => o === c || o.st === 'chase' || o.st === 'away')))) {
      // спрял ли си, най-близкият излиза отпред; в движение ту бута, ту засича
      if (!free(c.side)) c.side = -c.side;
      go(slow || Math.random() < 0.5 + star * 0.04 ? 'cut' : 'side');
    } else if (c.st === 'chase' && c.d > -26 && !slow && lead && lead.st === 'front' && c.calm < 0 && star > 1) {
      // друг те държи отпред: този застава отстрани, за да не излезеш
      c.side = Math.sign(c.l - me.l) || c.side;
      if (!free(c.side)) c.side = -c.side;
      go('side');
    }
    if (c.st === 'side' && Math.abs(c.d - 0.4) < 2.6 && Math.abs(off - 2.7) < 1 && c.time > 0.9) {
      go('ram');
      ev.push({ k: 'lunge', sg: Math.sign(c.l - me.l) });
    }
    if (c.st === 'cut' && c.d > 5.4) go('front');
    if (c.st === 'front' && (c.d < 3.6 || c.d > 60)) {
      go('chase');
      c.calm = 1.6 - star * 0.2 + Math.random() * 1.2;
    }
    if (v > 20 && c.st === 'front' && c.time > STAY[star]) {
      go('away');
      c.side = me.l > c.l ? -1 : 1;
      if (Math.abs(c.l + c.side * 3) > EDGE) c.side = -c.side;
    }
    if ((c.st === 'side' && c.time > 6) || (c.st === 'cut' && c.time > 9) || (c.st === 'ram' && c.time > 0.75) || (c.st === 'away' && c.time > 1.3)) {
      const was = c.st;
      go(was === 'ram' ? 'away' : 'chase');
      c.calm = was === 'side' || was === 'cut' ? 0.8 : 2.2 - star * 0.35 + Math.random() * 1.4;
    }
    const gap = (me.dim.L + L) / 2; // толкова е от средата до средата, когато се опрат
    let td = -9 - rank * 8,
      tl = me.l + (rank ? c.side * 2.4 : c.side * 0.6),
      w = null;
    if (c.st === 'wait') {
      // кара спокойно в своята лента, а като те види в огледалото, набира
      tl = c.l;
      w = c.d < 170 ? Math.max(28, v * 0.9) : 28;
    } else if (slow && (c.st === 'chase' || c.st === 'side' || c.st === 'ram' || c.st === 'away')) {
      // отстрани и отзад, но оставят място да дадеш малко назад
      const beside = act.filter(o => o !== c && o.st !== 'front' && o.st !== 'cut').every(o => o.n > c.n) && star > 2;
      td = beside ? 0.6 : -gap - 5;
      tl = beside ? me.l + (Math.sign(c.l - me.l) || 1) * 2.7 : me.l + c.side * 0.8;
      if (beside && Math.abs(tl) > EDGE) td = -gap - 5;
    } else if (c.st === 'side') {
      td = 0.6;
      tl = me.l + c.side * 2.75;
    } else if (c.st === 'ram') {
      td = 0.6;
      tl = me.l - c.side * 0.6;
    } else if (c.st === 'away') {
      td = -3;
      tl = me.l + c.side * 3.9;
    } else if (c.st === 'cut') {
      // минава покрай теб и чак след носа ти влиза отпред
      td = gap + 4;
      tl = c.d > gap + 0.4 ? me.l : me.l + (Math.sign(c.l - me.l) || c.side) * 2.9;
      if (Math.abs(tl) > EDGE + 0.3) tl = me.l - Math.sign(tl) * 2.9;
    } else if (c.st === 'front') {
      tl = me.l;
      td = gap + 1.2;
      if (off < 1.7 && c.d < gap + 9) w = Math.max(0, c.v - GRAB[star]); // отпред е и спира
    }
    if (over) {
      const i = act.indexOf(c);
      td = c.d > gap - 0.6 ? gap + 1.2 : [-gap - 1.5, -gap - 7, -gap - 12][i] ?? -20;
      tl = me.l + (c.d > 0 ? 0 : [0.9, -1.4, 2.2][i % 3]);
      w = null;
    }
    // колите отпред: заобикаля ги, но мисли на всеки четвърт секунда, а при удар не гледа
    const see = 16 + Math.max(0, c.v - 26) ** 2 / (c.wild ? 60 : 25), // толкова, колкото му трябва, за да спре; дръзкият гледа по-близо
      duck = c.d < -gap && c.st !== 'chase' && c.st !== 'ram' ? me : null; // минава покрай теб, а не през теб
    if ((c.think -= dt) <= 0) {
      c.think = 0.2;
      c.pick = null;
      c.now = this.ahead(c, c.l, see, T, duck, v);
      const o = this.ahead(c, clamp(tl, -EDGE, EDGE), see, T, duck, v);
      c.way = o;
      if (o && c.st !== 'ram') {
        let best = 1e9;
        for (let l = -EDGE; l <= EDGE; l += 0.86) {
          const q = this.ahead(c, l, see, T, duck, v),
            cost = (q ? 60 - q.g * 0.4 : 0) + Math.abs(l - c.l) * 1.5 + Math.abs(l - tl) * 0.7 + (Math.abs(c.d) < 6 && Math.abs(l - me.l) < 2.2 ? 25 : 0);
          if (cost < best) {
            best = cost;
            c.pick = l;
            c.way = q;
          }
        }
      }
    }
    if (c.pick != null) tl = c.pick;
    // двама не карат един върху друг
    for (const o of act)
      if (o !== c && Math.abs(o.d - c.d) < 6 && Math.abs(o.l - c.l) < 2.5) {
        if (Math.abs(o.d - c.d) < 4.4) tl = c.l + (Math.sign(c.l - o.l) || c.side) * 1.5;
        if (c.d < o.d) td = Math.min(td, o.d - 6.4);
      }
    tl = clamp(tl, -EDGE, EDGE);
    const vmax = this.max() * (c.d < -30 ? 1.2 : c.st === 'cut' || c.st === 'side' ? 1.07 : 1), // изостане ли много, наваксва
      up = c.d < -30 ? 17 : 11;
    let want = w ?? clamp(v + clamp((td - c.d) * 0.85, -16, c.d < -30 ? 26 : 15), 0, vmax);
    // не намали ли навреме, ще се забие: намалява според това колко близо е пречката
    if (c.way && c.st !== 'ram') {
      want = Math.min(want, Math.sqrt(Math.max(0, c.way.v) ** 2 + 2 * 14 * Math.max(0, c.way.g - 1.5)));
    }
    // същото за колата пред него, ако няма време да се измести
    if (c.now && c.st !== 'ram' && c.now.g / Math.max(0.1, c.v - c.now.v) < Math.min(2.4, Math.abs(tl - c.l)) / 4 + (Math.abs(tl - c.l) < 0.6 ? 9 : 0.3)) want = Math.min(want, Math.sqrt(Math.max(0, c.now.v) ** 2 + 2 * 14 * Math.max(0, c.now.g - 1.5)));
    c.v += clamp(want - c.v, (c.st === 'front' && w != null && w < c.v && !(c.now && c.now.g < 25) ? -GRAB[star] : -19) * dt, up * dt);
    const m = Math.min(c.st === 'ram' ? 6.4 : 4.6, c.v * 0.42),
      a = (c.st === 'ram' ? 30 : 17) * dt;
    c.lv += clamp(clamp((tl - c.l) * 3.2, -m, m) - c.lv, -a, a);
  }

  // Удари и допир: нищо не минава през нищо
  solid(me, T, ev, over) {
    const v = me.sp * Math.cos(me.vd - me.rh),
      A = this.list;
    for (let i = 0; i < A.length; i++) {
      const c = A[i];
      if (c.d < -70 || c.d > 180) continue;
      // полицай с полицай
      for (let j = i + 1; j < A.length; j++) {
        const o = A[j],
          x = L - Math.abs(o.d - c.d),
          y = W - Math.abs(o.l - c.l);
        if (x <= 0 || y <= 0) continue;
        if (y < x) {
          const s = Math.sign(c.l - o.l) || 1,
            p = Math.min(y / 2, EASE);
          c.l += s * p;
          o.l -= s * p;
          const u = (c.lv + o.lv) / 2;
          c.lv = u + s * 0.4;
          o.lv = u - s * 0.4;
        } else {
          const [f, r] = c.d > o.d ? [c, o] : [o, c],
            rel = r.v - f.v;
          const p = Math.min(x / 2, EASE);
          f.d += p;
          r.d -= p;
          if (rel > 0) {
            f.v += rel * 0.55;
            r.v -= rel * 0.5;
            if (rel > 12 && f.st === 'out') this.smash(r, ev);
          }
        }
      }
      // с чужда кола
      for (const o of T.list) {
        if (o.bye && o.bye < 1.3) continue;
        const K = TYPES[o.t],
          x = (K.L + L) / 2 - Math.abs(o.d - c.d),
          y = (K.w + W) / 2 - Math.abs(o.l - c.l);
        if (x <= 0 || y <= 0) continue;
        const s = Math.sign(c.l - o.l) || 1;
        if (y < x && y < 1) {
          const p = Math.min(y, EASE);
          c.l += s * p * 0.6;
          o.l -= s * p * 0.4;
          if (c.lv * s < 0) c.lv *= -0.2;
          if (c.st === 'out') T.gone(o);
        } else if (c.d < o.d) {
          const rel = c.v - o.v * o.dir;
          c.d -= Math.min(x, EASE);
          if (rel > 0) {
            c.v -= rel * 0.7;
            o.v = Math.min(o.v + rel * 0.4, 40);
          }
          if (rel > 9) {
            T.gone(o);
            this.smash(c, ev);
          }
        } else {
          const rel = o.v * o.dir - c.v;
          o.d -= Math.min(x, EASE);
          if (rel > 0) {
            o.v = Math.max(0, c.v - 0.5);
            c.v += rel * 0.2;
          }
          if (rel > 6) T.gone(o);
        }
      }
      // с блокадата
      if (this.block)
        for (const q of this.block.cars) {
          const d = this.block.d + q.dd,
            x = (BL + L) / 2 - Math.abs(d - c.d),
            y = (BW + W) / 2 - Math.abs(q.l - c.l);
          if (x <= 0 || y <= 0) continue;
          if (y < x && y < 1.2) {
            c.l += (Math.sign(c.l - q.l) || 1) * Math.min(y, EASE);
            c.lv *= -0.2;
          } else if (c.d < d) {
            if (c.v - q.dv > 9) this.smash(c, ev);
            c.d -= Math.min(x, EASE);
            c.v = Math.min(c.v, q.dv);
          } else {
            c.d += Math.min(x, EASE);
            c.v = Math.max(c.v, q.dv);
          }
        }
      this.touch(c, me, v, ev, over);
    }
  }

  // Допир с играча
  touch(c, me, v, ev, over) {
    const dl = me.l - c.l,
      x = (me.dim.L + L) / 2 - 0.1 - Math.abs(c.d),
      y = W - Math.abs(dl);
    if (x <= 0 || y <= 0) return;
    const sg = Math.sign(dl) || 1,
      out = c.st === 'out',
      vl = me.vx * Math.cos(me.rh) - me.vz * Math.sin(me.rh),
      bump = (p, sd) => {
        if (c.hit > 0 || over) return false;
        ev.push({ k: 'bump', p: clamp(p, 0.2, 0.9), sg: sd });
        c.hit = 0.55;
        return true;
      };
    if (y < x || (c.d > 0 && v < 8 && y < 1.1)) {
      // отстрани: който е по-бърз настрани, той бута
      const edge = Math.abs(c.l) > SIDE - 0.05 && Math.sign(c.l) === -sg ? 1 : 0.5, // опрян е в мантинелата: мести се само играчът
        push = (c.lv - vl) * sg;
      const p = Math.min(y, y < x ? EASE : 0.03);
      me.x += Math.cos(me.rh) * sg * p * edge;
      me.z -= Math.sin(me.rh) * sg * p * edge;
      me.l += sg * p * edge;
      c.l -= sg * p * (1 - edge);
      if (push > 0) {
        const k = sg * clamp(push * 0.75 + 0.5, 0.5, 3.4) * (this.star ? 1 : 0.6) - vl * 0.4;
        me.setV(me.vx + Math.cos(me.rh) * k, me.vz - Math.sin(me.rh) * k);
        const mine = -vl * sg > Math.abs(c.lv) + 0.6; // ти си го блъснал
        if (bump(0.3 + push * 0.08, -sg) && mine && !out) {
          c.lv = -sg * 5;
          if (--c.hp <= 0) this.smash(c, ev);
        }
        if (c.lv * sg > 0) c.lv = -sg * (c.st === 'ram' ? 2.2 : 0.8);
      }
      if (c.st === 'ram') {
        c.st = 'away';
        c.time = 0;
      }
    } else if (c.d < 0) {
      // отзад: бутва те
      const rel = c.v - v;
      c.d -= Math.min(x, EASE);
      if (rel > 0) {
        me.sp += Math.min(2.4, rel * 0.35);
        me.vel();
        c.v = Math.max(0, v - 0.3);
        if (rel > 1.5) bump(0.25 + rel * 0.03, 0);
      }
    } else {
      // отпред: опираш в него и не минаваш
      const rel = v - c.v;
      c.d += Math.min(x, EASE);
      if (rel > 0) {
        const u = c.v + rel * (out ? 0.8 : 0.45);
        if (out) {
          c.shove = 0.25;
          c.lv -= sg * 1.2 * Math.min(1, rel); // и се отмества встрани
        }
        me.sp = u - 0.2;
        me.vel();
        c.v = u;
        if (!out) this.slip(1 / 120, me, sg, []);
        if (rel > 1.5 && bump(0.25 + rel * 0.03, 0) && rel > 13 && !out && --c.hp <= 0) this.smash(c, ev);
      }
    }
  }

  // Блокадата: идва отпред, колите се престрояват в дупката
  wall(dt, me, v, T, ev, over) {
    if (!this.block) {
      if (!over && this.star >= 2 && v > 25 && (this.blockT -= dt) <= 0) this.build();
      return;
    }
    const B = this.block;
    B.d -= v * dt;
    if (!B.told && !over && B.d < 430) {
      B.told = true;
      ev.push({ k: 'block', l: B.mid });
    }
    for (const c of T.list) {
      if (c.dir < 0 || c.bye) continue;
      const g = B.d - c.d;
      if (g < -4 || g > 230) continue;
      if (B.cars.some(q => Math.abs(q.l - LANES[c.to]) < 2)) {
        if (T.list.some(o => o !== c && !o.bye && Math.abs(o.d - c.d) < 7 && Math.abs(o.l - c.l) > 1 && Math.abs(o.l - c.l) < 6.5)) {
          if (g < 60) c.v = Math.max(0, c.v - 14 * dt); // няма място: изчаква
        } else {
        const to = LANES.indexOf(B.open.reduce((a, l) => (Math.abs(l - c.l) < Math.abs(a - c.l) ? l : a)));
        c.to = c.lane + Math.sign(to - c.lane);
        c.sig = Math.min(c.sig, 0.3);
        c.quick = true;
        c.wait = 6;
        }
      }
      if (g < 34 && B.cars.some(q => Math.abs(q.l - c.l) < 3.3)) {
        if (c.d > 150) c.d = 1e4; // далече е, никой не я вижда
        else c.v = Math.max(0, c.v - 30 * dt);
      }
    }
    // удариш ли се в нея, спираш на място; назад и покрай нея пак можеш
    for (const q of B.cars) {
      if (q.hit > 0) q.hit -= dt;
      if (q.clip > 0) q.clip -= dt;
      if (q.dv) {
        q.dd += q.dv * dt;
        q.dv = Math.max(0, q.dv - 16 * dt);
      }
      const d = B.d + q.dd,
        x = (me.dim.L + BL) / 2 - 0.1 - Math.abs(d),
        dl = me.l - q.l,
        y = (BW + W) / 2 - 0.12 - Math.abs(dl);
      if (x <= 0 || y <= 0) continue;
      const sg = Math.sign(dl) || 1;
      if (y < CLIP && (d > 0 || y < x)) {
        // закачил си я с ъгъла: отваря се встрани, а ти се плъзваш покрай нея
        const p = Math.min(y, Math.abs(v) < 8 ? 0.03 : EASE),
          mine = Math.abs(me.l + sg * 0.5) < SIDE - 0.2 ? 0.6 : 0;
        me.x += Math.cos(me.rh) * sg * p * mine;
        me.z -= Math.sin(me.rh) * sg * p * mine;
        me.l += sg * p * mine;
        q.l -= sg * p * (1 - mine);
        q.yaw += sg * p * 0.22;
        if (d > 0 && v > 6 && !(q.clip > 0)) {
          me.sp *= 1 - 0.38 * Math.min(1, y / CLIP);
          me.vel();
          if (!over) ev.push({ k: 'bump', p: clamp(v / 60, 0.35, 0.9), sg: -sg });
          q.hit = 0.6;
        }
        q.clip = 0.8;
        const vl = me.vx * Math.cos(me.rh) - me.vz * Math.sin(me.rh);
        if (vl * sg < 0) {
          me.setV(me.vx - Math.cos(me.rh) * vl * 1.2, me.vz + Math.sin(me.rh) * vl * 1.2);
          me.sp *= 0.9;
          me.vel();
          if (q.hit <= 0 && !over) ev.push({ k: 'bump', p: 0.5, sg: -sg });
          q.hit = 0.6;
        }
      } else if (d > 0) {
        q.dd += x;
        if (v > q.dv) {
          if (v > 5 && !over) {
            if (q.hit <= 0) ev.push({ k: v > 14 ? 'slam' : 'bump', p: clamp(v / 50, 0.35, 1), sg: 0 });
            if (v > 14) B.hit = true;
          }
          q.hit = 0.6;
          q.dv = Math.min(v * 0.3, 8);
          me.sp = Math.min(me.sp, q.dv);
          me.vel();
        }
        this.slip(dt, me, sg, B.cars.filter(o => o !== q).map(o => ({ d: B.d + o.dd, l: o.l, w: BW, L: BL })));
      } else if (me.sp < 0) {
        me.sp = 0;
        me.vel();
      }
    }
    if (!B.done && B.d < -4) {
      B.done = true;
      if (!B.hit && !over) {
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
        const D = put(q, c.d, c.l, c.st === 'out' ? c.yaw : c.head);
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
        const n = COPS + i;
        used.add(n);
        if (this.block.d > -60) {
          this.pool[n].c.fade(1);
          this.pool[n].bar.visible = true;
          put(this.pool[n], this.block.d + q.dd, q.l, q.yaw);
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
