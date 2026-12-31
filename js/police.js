// „Полицейско преследване“: колите зад теб, ударите отстрани, блокадите и сирената. Мястото им е спрямо играча: d метра напред, l метра наляво
import * as THREE from 'three';
import { STEP, LANES } from './track.js';
import { clamp, wrapA, LEAST } from './race.js';
import { AUTOS as TYPES } from './autos.js';
import { makeCar } from './cars.js';
import { shade } from './fx.js';

export const CRUISER = 'sharkolia'; // тяхната кола
const TUNE = { paint: '#0b0c10', fin: 'gloss', rimC: '#c9ccd1', num: 0 }, // тези в блокадата
  WHITE = { paint: '#f3f5f8', fin: 'gloss', rimC: '#1b1d24', num: 0 }, // които те гонят: бели, за да се виждат и да не ги бъркаш с блокадата
  STARS = [0, 25, 50, 90, 140], // от коя секунда е всяка звезда
  MANY = [1, 2, 2, 3, 3], // колко коли те гонят
  FASTK = [1.02, 1.03, 1.05, 1.07, 1.09], // спрямо твоята най-висока скорост: без турбо не им бягаш, спират ги само колите и блокадите
  CLOSE = [7, 10, 14, 18, 22], // изостанат ли, догонват поне с толкова по-бързо от теб, каквато и кола да караш, м/с
  BLIND = -22, // зад теб по-далече от това другите коли не им пречат: никой не ги вижда
  GRAB = [5.5, 7, 8.5, 10, 11.5], // колко силно спира онзи, който ти е застанал отпред, м/с²
  BLOCK = [38, 30, 24], // през колко секунди има блокада при 3, 4 и 5 звезди
  TURN = 0.6, // най-много толкова завива носът на полицейската кола, рад
  STILL = 2.8, // под тази скорост стоиш на място, м/с
  GONE = 4.5, // толкова секунди разбитият полицай още се вижда
  REACH = 2.2, // полицай е пред теб, ако от бронята до бронята има най-много толкова, м
  HOLD = 4.5, // толкова секунди без мърдане, докато те арестуват
  SQUEEZE = 0.06, // колко от времето тече, докато маневрираш между тях, за всяка звезда над втората
  AWAY = 20, // на толкова метра от мястото, където те спряха, вече си свободен
  EDGE = 6.9,
  SIDE = 7.2, // по-настрани от това не излизат, м
  SMASH = 1000, // точки за полицай, който се е блъснал
  COIN = 50, // и монети за всеки по-силен удар на полицай
  REAR = 5.5, // м/с (20 км/ч) по-бърз от него: истински удар със засилка отзад, а не опиране
  RAM = 350 / 3.6, // над 350 км/ч и отзад стига един удар
  MOVE = 18, // под тази скорост, м/с, не вадиш никого: спреш ли, те държат
  PASS = 500, // точки за мината блокада
  L = 4.7,
  W = 1.94,
  BL = 2.5, // колата в блокадата е напречно: толкова е дълга по пътя и толкова широка
  BW = 4.8,
  CLIP = 0.45, // закачиш ли колата в блокадата с по-малко от толкова, само я одраскваш и минаваш, м
  EASE = 0.12, // при допир колите се разделят най-много с толкова на стъпка, за да не подскачат, м
  SPIKE = [15, 11], // през колко секунди идва кола с шипове при 4 и 5 звезди
  SPW = 5.2, // толкова широки са шиповете, м
  TACKS = true,
  FLAT = 5, // толкова секунди караш със спукани гуми
  LIMP = 33, // и не по-бързо от толкова, м/с
  BACK = [-2.33, 0.86, 0.1], // табелата отзад: къде е по дължина и височина и колко е наклонена
  COPS = 5; // места за гонещите; следващите 3 са за блокадата

// Надписът по вратите и по покрива, веднъж за всички
const livery = [];
function sign(k) {
  if (livery[k]) return livery[k];
  const c = document.createElement('canvas'),
    x = c.getContext('2d');
  c.width = 512;
  c.height = 256;
  x.fillStyle = k ? '#10131c' : '#f6f6f3';
  x.beginPath();
  x.roundRect(4, 72, 248, 112, 16);
  x.fill();
  x.fillStyle = k ? '#f6f6f3' : '#10131c';
  x.font = '900 66px Tektur, "Arial Narrow", sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText('POLICE', 128, 131, 232);
  const t = (livery[k] = new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
// Червено-жълтата табела отзад
const board = () => {
  const c = document.createElement('canvas'),
    x = c.getContext('2d');
  c.width = 256;
  c.height = 72;
  x.fillStyle = '#ffe32e';
  x.fillRect(0, 0, 256, 72);
  x.fillStyle = '#ff2a1f';
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const a = 128 + s * (i * 44 + 6);
      x.beginPath();
      x.moveTo(a, 0);
      x.lineTo(a + s * 22, 0);
      x.lineTo(a + s * 58, 72);
      x.lineTo(a + s * 36, 72);
      x.fill();
    }
  x.fillStyle = '#0d1220';
  x.fillRect(34, 15, 188, 42);
  x.fillStyle = '#fff';
  x.font = '900 40px Tektur, "Arial Narrow", sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText('POLICE', 128, 37, 176);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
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

// Колко място заема кола по дължина и по ширина на пътя; разбитият може да е застанал и напречно
const size = c => {
  if (c.st !== 'out') return [L, W];
  const s = Math.abs(Math.sin(c.yaw)),
    k = Math.abs(Math.cos(c.yaw));
  return [k * L + s * W, k * W + s * L];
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
    this.spikes = []; // хвърлените шипове: { d, l, hit }
    this.spikeT = 3;
    this.flat = 0; // още толкова секунди гумите са спукани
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
    // лента с шипове: черно-жълта основа и три реда остриета
    const pos = [],
      col = [],
      quad = (x0, x1, z0, z1, y, c) => {
        pos.push(x0, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z1, x1, y, z0);
        for (let i = 0; i < 6; i++) col.push(...c);
      };
    for (let i = 0; i < 13; i++) quad(-SPW / 2 + (i * SPW) / 13, -SPW / 2 + ((i + 1) * SPW) / 13, -0.55, 0.55, 0.02, i % 2 ? [0.02, 0.02, 0.025] : [1, 0.62, 0.02]);
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 20; i++) {
        const x = -SPW / 2 + ((i + 0.3 + (r % 2) * 0.4) * SPW) / 20,
          z = (r - 1) * 0.34,
          e = 0.075;
        for (const [a, b] of [[[-e, -e], [e, -e]], [[e, -e], [e, e]], [[e, e], [-e, e]], [[-e, e], [-e, -e]]]) {
          pos.push(x + a[0], 0.02, z + a[1], x, 0.34, z, x + b[0], 0.02, z + b[1]);
          for (let k = 0; k < 3; k++) col.push(...(k === 1 ? [1, 1, 1] : [0.35, 0.37, 0.42]));
        }
      }
    const sg = keep(new THREE.BufferGeometry());
    sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    sg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const sm = keep(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
      fl = keep(new THREE.SpriteMaterial({ map: this.tex, color: '#ff3a1a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, fog: false }));
    this.strips = [0, 1].map(() => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(sg, sm));
      for (const sd of [-1, 1]) {
        const s = new THREE.Sprite(fl);
        s.position.set((sd * SPW) / 2, 0.35, 0);
        g.add(s);
      }
      g.visible = false;
      S.scene.add(g);
      return g;
    });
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
    const bt = keep(board()),
      bg = keep(new THREE.PlaneGeometry(1.5, 0.42).rotateY(Math.PI)),
      bm = keep(new THREE.MeshBasicMaterial({ map: bt, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    this.gT = spot('#ff1a10', 0.95);
    this.pool = Array.from({ length: COPS + 3 }, (_, n) => {
      const goes = n < COPS; // гони те; останалите са в блокадата
      const c = makeCar(this.G.fleet, CRUISER, { lod: true, suit: '#28344e', helmet: '#28344e', tune: goes ? WHITE : TUNE }),
        U = c.mat.userData.U;
      U.dec.value?.dispose();
      U.dec.value = sign(goes ? 1 : 0);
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
      let tail = null;
      if (goes) {
        const p = add(bg, bm, 0, BACK[1], BACK[0]);
        p.rotation.x = BACK[2];
        tail = [-0.7, 0.7].map(x => add(null, this.gT, x, 0.78, BACK[0] - 0.12));
        c.body.add(p, ...tail);
      }
      c.root.visible = false;
      S.scene.add(c.root);
      return { c, r, b, fr, fb, lamps, bar, tail };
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
    for (const o of T.list) if (!o.bye && o.d > BLIND) see(o.d - c.d - (TYPES[o.t].L + L) / 2, o.l - l, TYPES[o.t].w, o.v * o.dir);
    for (const o of this.list)
      if (o.st === 'out') {
        const [a, b] = size(o);
        see(o.d - c.d - (a + L) / 2, o.l - l, b, o.v);
      }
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
    A.push({ n, d: front ? 330 : -75, l: front ? LANES[2 + (n % 2)] : 2 * side, v: front ? 28 : null, lv: 0, side, st: front ? 'wait' : 'chase', time: 0, hp: 3, think: 0, yaw: 0, spin: 0, roll: 0, hit: 0, calm: 0.2 + Math.random() * 0.6, head: 0, wild: Math.random() < 0.3 });
    return true;
  }

  crew() {
    return this.list.filter(c => c.st !== 'out').length; // всички на пътя, без разбитите
  }

  // Шиповете: от 4 звезди нататък кола отпред ги хвърля на пътя. Който мине през тях, остава без гуми
  tacks(dt, me, v, T, ev, over) {
    if (this.flat > 0) {
      this.flat -= dt;
      if (me.sp > LIMP) {
        me.sp = Math.max(LIMP, me.sp - 34 * dt);
        me.vel();
      }
      me.boost = Math.min(me.boost, 0.2);
      if (this.flat <= 0 && !over) ev.push({ k: 'fixed' });
    }
    if (TACKS && !over && this.star >= 3 && v > 30 && this.flat <= 0 && !(this.block && this.block.d > -60 && this.block.d < 520) && !this.list.some(c => c.st === 'lay') && (this.spikeT -= dt) <= 0) {
      // тази кола е една от трите: мястото ѝ освобождава най-далечният зад теб, където не го виждаш
      if (this.crew() >= MANY[this.star]) {
        const q = this.list.filter(c => c.st === 'chase' && c.d < -14).sort((a, b) => a.d - b.d)[0];
        if (q) this.list = this.list.filter(c => c !== q);
      }
      const used = new Set(this.list.map(c => c.n));
      let n = 0;
      while (used.has(n)) n++;
      if (n < COPS && this.crew() < MANY[this.star]) {
        this.list.push({ n, d: 240, l: LANES[Math.floor(Math.random() * 4)], v: Math.max(30, v * 0.8), lv: 0, side: 1, st: 'lay', time: 0, hp: 3, think: 0, yaw: 0, spin: 0, roll: 0, hit: 0, calm: 1, head: 0, wild: false });
        this.spikeT = SPIKE[this.star - 3] * (0.8 + Math.random() * 0.5);
      } else this.spikeT = 1;
    }
    for (const s of this.spikes) {
      const was = s.d;
      s.d -= v * dt;
      const over1 = (d0, d1, l) => d0 > -1.4 && d1 <= 1.4 && d1 > -3 && Math.abs(l - s.l) < SPW / 2 + 0.7;
      if (!s.hit && !over && over1(was, s.d, me.l)) {
        s.hit = true;
        this.flat = FLAT;
        this.pricked = (this.pricked || 0) + 1;
        ev.push({ k: 'flat' });
      }
      for (const c of this.list)
        if (c.st !== 'out' && c.st !== 'lay' && c.st !== 'flee' && Math.abs(s.d - c.d) < 1.5 && Math.abs(c.l - s.l) < SPW / 2 + 0.6) c.lv += (Math.sign(c.l - s.l) || c.side) * 1.5; // знае за тях и ги заобикаля: сам не се разбива
      if (s.d < 90) for (const c of T.list) if (!c.bye && Math.abs(s.d - c.d) < 1.6 && Math.abs(c.l - s.l) < SPW / 2 + 0.5) T.gone(c);
    }
    this.spikes = this.spikes.filter(s => s.d > -40);
  }

  smash(c, ev) {
    if (c.st === 'out') return;
    c.st = 'out';
    c.time = 0;
    c.spin = (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 2.5);
    if (Math.abs(c.d) < 70) {
      this.smashed++;
      ev.push({ k: 'smash', pts: SMASH, coins: COIN, d: c.d, l: c.l, c });
    }
  }

  // Избутан от пътя: завърта се и излита към по-свободната страна, а ти минаваш. to: накъде, ако си го ударил отстрани
  knock(c, me, v, ev, to) {
    const dl = c.l - me.l,
      room = s => SIDE - s * me.l > 2.6,
      own = Math.sign(dl) || (me.l > 0 ? -1 : 1),
      s = to || (room(own) && (Math.abs(dl) > 0.4 || !room(-own) || own * me.l < 0) ? own : room(-own) ? -own : own);
    this.smash(c, ev);
    c.v = v + 2.5;
    c.lv = s * 8.5;
    c.spin = s * (3 + Math.random() * 1.6);
    c.shove = 0.35;
    c.fly = 0.8;
    c.hit = 0.5;
    if (to) return;
    me.sp = Math.max(me.sp - 2, 0);
    me.vel();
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
      // наредени са косо: колкото по-близо до дупката, толкова по-напред по пътя, за да може да се мине покрай тях
      cars: cars.map(q => {
        const g = open.reduce((a, i) => (Math.abs(i - q.i) < Math.abs(a - q.i) ? i : a)),
          sd = Math.sign(g - q.i);
        return { l: q.l - sd * 0.4, dd: (4 - Math.abs(g - q.i)) * 2.7 - 2.7 * (4 - Math.max(...cars.map(o => Math.min(...open.map(i => Math.abs(i - o.i)))))), dv: 0, yaw: Math.PI / 2 + sd * (0.17 + Math.random() * 0.08), hit: 0 };
      }),
      told: false,
      done: false,
    };
  }

  // over: карането е свършило, само те обграждат
  step(dt, me, T, over = false) {
    this.dt = dt;
    const v = me.sp * Math.cos(me.vd - me.rh),
      ev = [];
    if (!over) {
      this.t += dt;
      while (this.star < 4 && this.t > STARS[this.star + 1]) {
        this.star++;
        ev.push({ k: 'star', n: this.star + 1 });
      }
      // нови полицаи
      if (this.crew() < MANY[this.star] && (this.next -= v < 9 ? dt * 3 : dt) <= 0) {
        if (this.add(this.t > 20 && v > 25 && Math.random() < 0.4 && !this.block ? 'ahead' : 'back')) {
          if (this.t < 8) ev.push({ k: 'start' });
          this.next = 3 + Math.random() * 3.5;
        } else this.next = 0.5;
      }
    }
    this.wall(dt, me, v, T, ev, over);
    this.tacks(dt, me, v, T, ev, over);

    const act = this.list.filter(c => c.st !== 'out').sort((a, b) => b.d - a.d);
    this.ring(me, v, act, T, over);
    for (const c of this.list) {
      if (c.v === null) c.v = Math.max(v, 20) + 14;
      c.time += dt;
      if (c.hit > 0) c.hit -= dt;
      if (c.paid > 0) c.paid -= dt;
      if (c.wag > 0) c.wag -= dt;
      if (c.st === 'out') {
        // ударил се е: завърта се, плъзга се и остава назад
        if (c.time > GONE && (c.gone || c.d < -5)) c.gone = (c.gone || 0) + dt;
        if (c.shove > 0) c.shove -= dt;
        c.v = Math.max(0, c.v - (c.shove > 0 ? 2.5 : 15) * dt); // буташ ли го, плъзга се пред теб
        c.lv *= 1 - Math.min(1, dt * 1.8);
        c.yaw += c.spin * dt;
        c.spin *= 1 - Math.min(1, dt * (c.v > 3 ? 1.1 : 6));
      } else {
        this.mind(c, dt, me, v, T, act, ev, over);
        if (!over) this.thread(c, dt, me, v, act);
        this.brake(c, dt, T);
        this.steer(c, dt);
      }
      c.l += c.lv * dt;
      c.d += (c.v - v) * dt;
      c.roll += c.v * dt;
    }
    for (let i = 0; i < 2; i++) this.solid(me, T, ev, over, !i);
    this.slowT = v < 9 ? (this.slowT || 0) + dt : 0; // откога си почти спрял
    this.lag = v < -0.4 ? 1.1 : Math.max(0, (this.lag || 0) - dt); // току-що даде назад
    if (this.grace > 0) this.grace -= dt;
    for (const c of this.list) {
      if (Math.abs(c.l) > SIDE) {
        c.l = clamp(c.l, -SIDE, SIDE);
        if (c.lv * c.l > 0) c.lv = 0;
      }
    }
    // до полицай или блокада бавната кола завива докрай, за да се измъкне; на празен път завива нормално
    const hard = q => Math.abs(q.d) < 13 && Math.abs(q.l - me.l) < 5.5;
    this.tightT = this.list.some(hard) || this.block?.cars.some(q => Math.abs(this.block.d + q.dd) < 13) ? 1.2 : Math.max(0, (this.tightT || 0) - dt);
    me.tight = Math.min(1, this.tightT * 2);
    T.solid = this.bodies(); // чуждите коли спират пред тях, вместо да минават през тях
    this.list = this.list.filter(c => c.d > (c.st === 'out' ? -90 : -400) && c.d < 700 && !(c.st === 'out' && c.gone > 0.7)); // разбитият зад теб избледнява, за да не пречи; пред теб си остава

    // арестуват те само ако пред теб е спрял полицай и не мърдаш
    const by = act.filter(c => !['out', 'wait', 'lay', 'flee'].includes(c.st));
    this.near = by.length ? Math.min(...by.map(c => Math.abs(c.d))) : 999;
    this.still = Math.abs(v) < STILL ? (this.still || 0) + dt : 0; // стоиш ли на място дълго, стига и полицай до теб, дори да не може да излезе отпред
    this.held = this.facing(me, by.some(c => Math.abs(c.d) < 9)) || (this.boxed > 1 && v < 9) || (this.still > 0.7 && this.near < 9) || (this.still > 5 && this.near < 12 + Math.max(0, this.still - 8) * 6); // самата блокада те държи само ако и някой от тях вече е дошъл
    if (over) {
      this.bust = 0;
      return ev;
    }
    // мърдаш ли напред-назад на същото място, времето не се връща: пускат те чак когато се измъкнеш
    this.odo += v * dt;
    if (v < 0 && this.near < 25) this.pin = this.odo; // назад не е бягство, докато са около теб
    const off = v < -0.4; // дава назад: времето чака
    if (this.held && Math.abs(v) < STILL && !off) {
      if (!this.bust) this.pin = this.odo;
      this.bust = Math.min(1, this.bust + dt / HOLD);
    } else if (this.star > 1 && (this.held || this.lag > 0) && Math.abs(v) < 9.5 && by.filter(c => Math.abs(c.d) < 15).length > 1) {
      // обграден си от двама или трима: и докато маневрираш, времето върви, само че по-бавно
      if (!this.bust) this.pin = this.odo;
      this.bust = Math.min(1, this.bust + (dt / HOLD) * (this.boxed > 1 ? 0.6 : (this.star - 1) * SQUEEZE));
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

  // Връща играча x метра назад по пътя, а всичко друго си остава на мястото
  back(me, x, T) {
    me.x -= Math.sin(me.rh) * x;
    me.z -= Math.cos(me.rh) * x;
    me.locate();
    this.odo -= x;
    for (const A of [this.list, this.spikes, T.list]) for (const o of A) o.d += x;
    if (this.block) this.block.d += x;
  }

  // Бавно: твърди коли. Опреш ли се, спираш на място; нито се плъзгаш, нито буташ. Измъкваш се като наистина: назад и после с волана
  // o: { d, l, yaw, hl, hw, q }; c: ако е полицай, който може да се отмести
  rigid(me, o, dt, T, v, ev, c) {
    const a = wrapA(me.h - me.rh),
      ml = me.dim.L / 2 - 0.06,
      mw = W / 2 - 0.04,
      D = o.d,
      Y = o.l - me.l;
    if (Math.abs(D) > 5.6 || Math.abs(Y) > 5) return;
    // най-малкото застъпване по четирите оси на двете коли
    let pen = 1e9,
      nx = 0,
      ny = 0;
    for (const [q, k] of [[a, 0], [a, 1], [o.yaw, 0], [o.yaw, 1]]) {
      const x = k ? -Math.sin(q) : Math.cos(q),
        y = k ? Math.cos(q) : Math.sin(q),
        w = (h, u, z) => u * Math.abs(Math.cos(h) * x + Math.sin(h) * y) + z * Math.abs(-Math.sin(h) * x + Math.cos(h) * y),
        t = D * x + Y * y,
        p = w(a, ml, mw) + w(o.yaw, o.hl, o.hw) - Math.abs(t);
      if (p <= 0) return;
      if (p < pen) {
        pen = p;
        nx = x * (Math.sign(t) || 1);
        ny = y * (Math.sign(t) || 1);
      }
    }
    const b = wrapA(me.vd - me.rh),
      into = me.sp * (Math.cos(b) * nx + Math.sin(b) * ny),
      cv = c ? c.v * nx + c.lv * ny : 0;
    if (into > Math.max(0, cv) + 0.01) {
      // тръгнал си към нея: връща те където беше и спираш
      if (into > 3 && !(o.q.hit > 0) && ev) {
        ev.push({ k: 'bump', p: clamp(into / 14, 0.25, 0.7), sg: 0 });
        o.q.hit = 0.6;
      }
      const f = Math.cos(b) * me.sp * dt,
        g = Math.sin(b) * me.sp * dt;
      me.x -= Math.cos(me.rh) * g;
      me.z += Math.sin(me.rh) * g;
      me.h -= me.yaw * dt;
      me.vd = me.h;
      me.yaw = 0;
      this.back(me, f, T);
      me.sp = c && c.v > 0.3 && nx > 0.6 ? Math.min(me.sp, c.v) : 0;
      me.vel();
      // влязъл си накриво в дупката: с газта колата се изправя по пътя и минава, вместо да се заклещи
      const B = this.block,
        I = me.inp;
      if (B && !c && I.g > 0.3 && !(I.b > 0.3) && Math.abs(a) > 0.05 && !(I.s * a > 0.2) && B.open.some(l => Math.abs(l - me.l) < 2.3)) {
        const m = B.open.reduce((x, l) => (Math.abs(l - me.l) < Math.abs(x - me.l) ? l : x)) - me.l,
          s = clamp(m, -1, 1) * 0.9 * dt;
        me.h -= Math.sign(a) * Math.min(Math.abs(a), 1.5 * dt);
        me.vd = me.h;
        me.x += Math.cos(me.rh) * s;
        me.z -= Math.sin(me.rh) * s;
        me.l += s;
      }
    } else if (c && c.st !== 'out' && cv - into < -0.01) {
      // полицаят е тръгнал към теб: спира той
      if (Math.abs(c.v - v) > 3 && !(c.hit > 0) && ev) {
        ev.push({ k: 'bump', p: clamp(Math.abs(c.v - v) / 14, 0.25, 0.7), sg: 0 });
        c.hit = 0.55;
      }
      c.d -= (c.v - v) * dt;
      c.l -= c.lv * dt;
      c.v = clamp(c.v, Math.min(0, v), Math.max(0, v));
      c.lv = 0;
    }
    // останало застъпване след удар: раздалечават се полека
    const p = Math.min(pen - 0.04, 0.03);
    if (p <= 0) return;
    if (c && c.st !== 'out') {
      c.d += nx * p;
      c.l = clamp(c.l + ny * p, -SIDE, SIDE);
    } else {
      this.back(me, nx * p, T);
      me.x -= Math.cos(me.rh) * ny * p;
      me.z += Math.sin(me.rh) * ny * p;
      me.l -= ny * p;
    }
  }

  // Има ли полицай точно пред теб, до самата броня
  facing(me, near = true) {
    const h = me.dim.L / 2;
    return (
      this.list.some(c => {
        if (c.st === 'out' && !near) return false; // разбитият те държи само ако и друг полицай е до теб
        const [a, b] = size(c);
        return c.d > 0 && c.d - h - a / 2 < REACH && Math.abs(c.l - me.l) < W * 0.86 + (b - W) / 2;
      }) ||
      (near && !!this.block?.cars.some(q => this.block.d + q.dd > 0 && this.block.d + q.dd - h - BL / 2 < REACH && Math.abs(q.l - me.l) < (BW + W) / 2 - 0.25))
    );
  }

  // Всичко твърдо, което колите по магистралата трябва да заобиколят
  bodies() {
    const R = this.list.map(c => {
      const [a, b] = size(c);
      return { d: c.d, l: c.l, v: c.v, L: a, w: b };
    });
    if (this.block) for (const q of this.block.cars) R.push({ d: this.block.d + q.dd, l: q.l, v: q.dv, L: BL, w: BW - 1.5 }); // по-тясна: и камионът минава през дупката, без да спира
    return R;
  }

  // Спреш ли: един застава плътно отпред, двама плътно отстрани и стоят така, докато те арестуват
  ring(me, v, act, T, over) {
    const on = !over && v < 9 && (this.slowT > 0.06 || act.some(c => c.st === 'box')),
      gap = (me.dim.L + L) / 2;
    T.clear = on;
    for (const c of act) {
      if (on && c.st !== 'box' && !['lay', 'flee', 'plug'].includes(c.st) && c.d > -90 && c.d < 130) {
        c.st = 'box';
        c.time = 0;
        c.slot = null;
      } else if (!on && c.st === 'box') {
        c.st = c.slot === 'F' || c.d > gap ? 'front' : 'chase';
        c.time = 0;
        c.calm = 0.3;
        c.slot = null;
      }
    }
    if (!on) this.trap = false;
    if (!on) return;
    const A = act.filter(c => c.st === 'box'),
      wall = this.block?.cars.some(q => this.block.d + q.dd > 0 && this.block.d + q.dd - gap < 6 && Math.abs(q.l - me.l) < (BW + W) / 2 - 0.2), // отпред вече е блокадата
      room = s => Math.abs(me.l + s * 2.3) < SIDE + 0.1 && !this.block?.cars.some(q => Math.abs(this.block.d + q.dd) < 3.4 && Math.abs(q.l - me.l - s * 2.3) < 3.2);
    let F = A.find(c => c.slot === 'F');
    if (F && (wall || (F.time > 5 && !this.set(F, me)))) {
      F.slot = null;
      F.time = 0;
      F = null;
    }
    if (!F && !wall && A.length) {
      const keep = A.length > 1 ? A.find(c => c.slot === 'K') : null,
        U = keep ? A.filter(c => c !== keep) : A,
        front = U.filter(c => c.d > gap - 0.6);
      F = front.length ? front.reduce((a, c) => (c.d + Math.abs(c.l - me.l) * 2 < a.d + Math.abs(a.l - me.l) * 2 ? c : a)) : U.reduce((a, c) => (c.d + Math.abs(c.l - me.l) > a.d + Math.abs(a.l - me.l) ? c : a));
      F.slot = 'F';
      F.time = 0;
      F.pass = 0;
    }
    const used = new Set();
    for (const c of A)
      if (c.slot === 1 || c.slot === -1) {
        if (!room(c.slot) || used.has(c.slot)) c.slot = null;
        else used.add(c.slot);
      }
    // забил ли си се в блокадата, един застава плътно зад теб, за да не се измъкнеш на заден
    if (wall) this.trap = true;
    const need = this.trap && A.length > (F ? 1 : 0);
    const late = c => Math.abs(c.d + gap) + Math.abs(c.l - me.l) + (c.d > 0 ? 14 : 0); // който те е подминал, е последен за това място
    let K = need && A.find(c => c.slot === 'K');
    if (K && K.d > 3 && A.some(c => c !== K && c !== F && late(c) + 6 < late(K))) K = null; // друг е по-близо
    for (const c of A) if (c.slot === 'K' && c !== K) c.slot = null;
    if (need && !K) {
      const q = A.filter(c => c !== F);
      K = q.reduce((a, c) => (late(c) < late(a) ? c : a));
      if (K.slot) used.delete(K.slot);
      K.slot = 'K';
    }
    let n = 0;
    for (const c of A.filter(c => c !== F && c !== K && c.slot !== 1 && c.slot !== -1).sort((a, b) => Math.abs(a.d) - Math.abs(b.d))) {
      const s = [Math.sign(c.l - me.l) || 1, -(Math.sign(c.l - me.l) || 1)].find(s => room(s) && !used.has(s));
      c.slot = s || 'B';
      if (s) used.add(s);
      else c.nth = n++;
    }
    this.boxed = A.filter(c => c.slot !== 'B' && this.set(c, me)).length + (wall ? 1 : 0);
  }
  // На мястото си ли е този около теб
  set(c, me) {
    const gap = (me.dim.L + L) / 2;
    if (c.slot === 'K') return c.d < 0.5 - gap && c.d > -gap - 2.5 && Math.abs(c.l - me.l) < 1.3;
    return c.slot === 'F' ? c.d > gap - 0.5 && c.d < gap + 2 && Math.abs(c.l - me.l) < 1.3 : Math.abs(c.d) < 2 && Math.abs(Math.abs(c.l - me.l) - 2.3) < 0.9;
  }
  box(c, dt, me, v, act) {
    const gap = (me.dim.L + L) / 2,
      a = Math.abs(wrapA(me.h - me.rh)),
      wide = Math.max(2.12, (Math.cos(a) * W + Math.sin(a) * me.dim.L) / 2 + W / 2 + 0.12), // накривиш ли се, правят ти само толкова място, колкото заемаш
      lim = q => clamp(q, -SIDE, SIDE),
      dl = c.l - me.l,
      swing = y => -gap - 0.5 - clamp(1.9 - y, 0, 4) * 2; // колко назад да е, за да му стигне мястото да излезе встрани и да те заобиколи
    let td, tl;
    if (c.slot === 'F') {
      if (c.d < gap + 0.1) {
        // още е зад теб или до теб: излиза отстрани и те подминава
        const free = s => SIDE - s * me.l - 2.3;
        c.pass ||= Math.abs(dl) > 1.2 && free(Math.sign(dl)) > -0.1 ? Math.sign(dl) : free(1) > free(-1) ? 1 : -1;
        tl = lim(me.l + c.pass * (wide + 0.1));
        td = dl * c.pass > 1.9 ? gap + 2.4 : c.d < 0.5 - gap ? swing(dl * c.pass) : c.d;
      } else {
        c.pass = 0;
        tl = me.l;
        td = gap + (Math.abs(dl) < 0.5 ? 0.3 : 1.3 + Math.abs(dl) * 0.8);
      }
    } else if (c.slot === 'K') {
      // зад теб: ако е отпред или до теб, първо се връща отстрани
      const side = Math.sign(dl) || 1;
      if (c.d < 0.2 - gap) {
        tl = me.l;
        td = -gap - (Math.abs(dl) < 0.6 ? 0.25 : 0.9 + Math.abs(dl) * (v < -1 ? 2 : 1.1));
      } else {
        tl = Math.abs(me.l + side * (wide + 0.1)) < SIDE + 0.1 ? me.l + side * (wide + 0.1) : me.l - side * (wide + 0.1);
        td = Math.abs(dl) > 1.9 ? -gap - 0.9 : c.d;
      }
    } else if (c.slot === 'B') {
      tl = me.l;
      td = Math.min(-gap - 1 - c.nth * 6, ...act.filter(o => o !== c && o.st === 'box' && o.d < 0 && o.d > c.d).map(o => o.d - 6.5)); // оставя място на другите да маневрират
    } else {
      tl = lim(me.l + c.slot * wide);
      const by = dl * c.slot > 1.95,
        F = act.find(o => o.st === 'box' && o.slot === 'F');
      td = by ? 0 : c.d > 0 ? gap + 0.8 + (1.95 - dl * c.slot) * 1.4 : swing(dl * c.slot);
      if (F && F !== c && F.d < gap && F.d > c.d - 1 && F.pass === c.slot) td = Math.min(td, F.d - 6); // първо минава онзи, който отива отпред
    }
    // подминал те е и е от другата страна на блокадата: връща се през дупката ѝ
    const B = this.block;
    if (B && B.d > 1 && c.d > B.d - 4.5 && c.slot !== 'F') {
      tl = B.open.reduce((a, l) => (Math.abs(l - c.l) < Math.abs(a - c.l) ? l : a));
      if (Math.abs(tl - c.l) > 0.7 && c.d > B.d + 3) td = Math.max(td, B.d + 5);
    }
    // спира точно до теб, а не те подминава
    const left = td - c.d,
      cap = v + Math.sign(left) * Math.sqrt(52 * Math.abs(left)) + 0.6;
    const stand = c.slot === 'K' && c.d < 0.4 - gap && v < 0.5 && Math.abs(dl) < 1.5; // стои зад теб като стена, не се отдръпва
    if (!stand && (left > 0.2 || (left > -1 && c.v > v + 4)) && c.v > cap) c.v = Math.max(cap, c.v - 75 * dt);
    const far = c.d < -40 ? 22 : c.d < -14 ? 12 : 0,
      want = v + clamp(left * 2.2, -11, 9 + far);
    let w = want;
    // трябва да се премести встрани, а стои: тръгва бавно и завива
    if (Math.abs(tl - c.l) > 0.4 && Math.abs(left) < 2.5 && !(c.slot === 'K' && v < -1)) {
      const back = c.d < 0; // напред, докато има място, после назад и пак напред, както се излиза от паркинг
      if (!c.way) c.way = back ? 1 : -1;
      if (back ? c.d > -gap - 0.4 : c.d > gap + 4.5) c.way = -1;
      else if (back ? c.d < -gap - 4.2 : c.d < gap + 0.4) c.way = 1;
      w = v + c.way * 3;
    } else c.way = 0;
    if (c.now && c.now.g < 6 && w > c.now.v) w = Math.min(w, Math.max(0, c.now.v) + Math.max(0, c.now.g - 0.8) * 1.5);
    if (stand) w = c.d > -gap - 4 ? Math.max(0, Math.min(w, 3)) : Math.max(w, 0);
    if (stand && c.v < 0) c.v = Math.min(0, c.v + 60 * dt);
    c.v += clamp(w - c.v, (c.v > v + 3 && c.v > 3 ? -45 : -20) * dt, 15 * dt);
    const m = Math.max(1.9, Math.abs(c.v) * 0.6);
    c.lv += clamp(clamp((tl - c.l) * 3.4, -m, m) - c.lv, -16 * dt, 16 * dt);
  }

  // Приближи ли своята блокада, минава през дупката ѝ; не успее ли да се престрои навреме, намалява и изчаква
  thread(c, dt, me, v, act) {
    const B = this.block;
    if (!B || c.st === 'plug' || c.st === 'show') return;
    const g = B.d + Math.min(...B.cars.map(q => q.dd)) - c.d - (BL + L) / 2, // до първата ѝ кола
      end = B.d + Math.max(...B.cars.map(q => q.dd)) - c.d + (BL + L) / 2;
    if (end < 0 || g > 30 + c.v * 2.8 || (c.v < 10 && v < 9)) return;
    const lo = Math.min(...B.open),
      hi = Math.max(...B.open),
      taken = l => act.some(o => o !== c && Math.abs(o.d - c.d) < 7 && Math.abs(o.l - l) < 2) || (Math.abs(c.d) < 7 && Math.abs(me.l - l) < 2),
      free = B.open.filter(l => !taken(l)),
      to = (free.length ? free : B.open).reduce((a, l) => (Math.abs(l - c.l) < Math.abs(a - c.l) ? l : a)),
      inside = c.l > lo - 0.75 && c.l < hi + 0.75 && !taken(c.l),
      tl = inside ? clamp(c.l + c.lv * 0.25, lo - 0.1, hi + 0.1) : to,
      need = Math.abs(tl - c.l);
    c.lv += clamp(clamp((tl - c.l) * 3.6, -7.5, 7.5) - c.lv, -34 * dt, 34 * dt);
    // колко време му трябва, за да се премести, и дали преди него в дупката не влиза друг
    const t = need > 0.6 ? need / 6 + 0.35 : 0;
    let w = t && g > -1 ? Math.max(0, g - 1) / t : 99;
    if (!free.length && !inside) w = Math.min(w, Math.max(4, Math.max(0, g - 3) * 1.2, v - 9));
    for (const o of act) if (o !== c && o.d > c.d && o.d - c.d < 9 && Math.abs(o.l - tl) < 2) w = Math.min(w, Math.max(0, o.v - 2));
    if (Math.abs(me.l - tl) < 2 && c.d < 0 && c.d > -10) w = Math.min(w, Math.max(0, v - 2));
    if (c.v > w) c.v = Math.max(w, c.v - 40 * dt);
  }

  // Кара като истинска кола: движи се само накъдето сочи носът ѝ, напред или назад, и завива с волана. Не се плъзга встрани
  steer(c, dt) {
    const to = c.lv;
    if (c.st !== 'box' && Math.abs(to) > 0.35 && Math.abs(c.v) < 2.2) c.v += clamp((c.d > 0 ? 3 : -3) - c.v, -14 * dt, 14 * dt); // на място не може да завие: дръпва малко напред или назад
    const a = Math.abs(c.v) < 0.15 ? c.head : clamp(Math.atan(to / c.v), -TURN, TURN),
      k = Math.min(5, 0.6 + Math.abs(c.v) * 0.42) * dt;
    c.head += clamp(a - c.head, -k, k);
    c.lv = c.v * Math.tan(c.head);
  }

  // Спирачките: гледа на всеки кадър колата пред себе си и спира навреме, а до друга кола не завива в нея. Сам не се блъска
  brake(c, dt, T) {
    let need = 0,
      to = 0,
      hold = 0;
    const look = (g, side, w, u) => {
      // g: разстояние до нея, side: къде е встрани, w: ширината ѝ, u: колко бързо кара
      const rel = c.v - u,
        t = clamp(g / Math.max(1, rel), 0, 0.7),
        half = (w + W) / 2 + 0.12;
      if (g < -1 || rel <= 0 || g > rel * 3.2 + 4) return;
      // в съседната лента е и няма да успее да спре зад нея: не минава там, докато не я подмине
      if (Math.abs(side) >= half) {
        if (Math.abs(side) < half + 0.5 + Math.abs(c.lv) * 0.22 && c.lv * side > 0 && g < (rel * rel) / 40 + 3) hold = side;
        if (Math.abs(side - c.lv * t) >= half || hold) return; // разминава се с нея
      } else if (g < (rel * rel) / 60 + 0.5 && Math.abs(side) > half * 0.45) hold = side; // късно е за спирачки: измъква се встрани
      const a = (rel * rel) / (2 * Math.max(0.25, g - 1.4));
      if (a > need) {
        need = a;
        to = u;
      }
    };
    const beside = (side, w, x) => {
      const y = Math.abs(side) - (w + W) / 2;
      if (x < 0.8 && y > -0.4 && y < 0.15 + Math.abs(c.lv) * 0.12 && c.lv * side > 0) c.lv *= Math.max(0, 1 - dt * 14);
    };
    for (const o of T.list) {
      if (o.d < BLIND || o.bye) continue;
      const K = TYPES[o.t];
      if (o.d > c.d) look(o.d - c.d - (K.L + L) / 2, o.l - c.l, K.w, o.v * o.dir);
      beside(o.l - c.l, K.w, Math.abs(o.d - c.d) - (K.L + L) / 2);
    }
    if (this.block)
      for (const q of this.block.cars) {
        const d = this.block.d + q.dd;
        if (d > c.d) look(d - c.d - (BL + L) / 2, q.l - c.l, BW - 0.9, q.dv);
      }
    if (hold) c.lv += clamp(-Math.sign(hold) * 1.4 - c.lv, -110 * dt, 110 * dt);
    if (need > 9) c.v = Math.max(to, c.v - Math.min(need * 1.25, 34) * dt);
    c.stop = need > 9 ? 0.25 : Math.max(0, (c.stop || 0) - dt); // светят му стоповете
  }

  // Какво иска един полицай: да те бутне отстрани или да ти застане отпред и да спре
  mind(c, dt, me, v, T, act, ev, over) {
    const go = st => {
        c.st = st;
        c.time = 0;
      },
      star = this.star,
      rank = act.filter(o => o.st !== 'lay' && o.st !== 'flee').indexOf(c),
      slow = v < 9, // спрял си: обграждат те
      lead = act.find(o => o !== c && (o.st === 'front' || o.st === 'cut')),
      off = Math.abs(c.l - me.l),
      free = s => Math.abs(me.l + s * 3) < EDGE + 0.4; // има ли път от тази страна
    c.calm -= dt;
    if (c.st === 'show') {
      // в урока: скоростта му я дава сцената, а онзи отпред стои в твоята лента
      const q = (c.rl ? me.l + c.rl : c.d > 0 ? me.l : (c.at ??= c.l)) - c.l;
      c.lv += clamp(clamp(q * 1.6, -3.5, 3.5) - c.lv, -14 * dt, 14 * dt);
      return;
    }
    if (c.st === 'box') {
      if ((c.think -= dt) <= 0) {
        c.think = 0.15;
        c.now = this.ahead(c, c.l, 9, T, null, v);
      }
      const B = this.block;
      if (!(B && this.slowT > 3 && c.slot !== 'F' && c.slot !== 'K' && B.d > 4 && B.d < 130 && !act.some(o => o.st === 'plug') && act.filter(o => o.st === 'box').length > 1)) return this.box(c, dt, me, v, act);
    }
    if (c.st === 'wait' && c.d < 30) go(lead ? 'chase' : 'cut');
    if (c.st === 'chase' && c.d > -28 && !lead && !(slow && this.grace > 0) && (slow || (c.calm < 0 && act.every(o => o === c || o.st === 'chase' || o.st === 'away')))) {
      // спрял ли си, най-близкият излиза отпред; в движение ту бута, ту засича
      if (!free(c.side)) c.side = -c.side;
      go(slow || Math.random() < 0.8 ? 'cut' : 'side');
    } else if (c.st === 'chase' && c.d > -26 && !slow && lead && lead.st === 'front' && c.calm < 0 && star > 1) {
      // друг те държи отпред: този застава отстрани, за да не излезеш
      c.side = Math.sign(c.l - me.l) || c.side;
      if (!free(c.side)) c.side = -c.side;
      go('side');
    }
    if (c.st === 'side' && Math.abs(c.d - 0.4) < 2.6 && Math.abs(off - 2.7) < 1 && c.time > 0.9 && v > 18) {
      go('ram');
      ev.push({ k: 'lunge', sg: Math.sign(c.l - me.l) });
    }
    // мине ли те, веднага влиза пред теб и набива спирачки
    if (c.d > 1.4 && (c.wd ?? c.d) <= 1.4 && v > 9 && ['chase', 'side', 'away', 'cut'].includes(c.st)) {
      go('cut');
      c.rush = 3;
    }
    c.wd = c.d;
    if (c.rush > 0) c.rush -= dt;
    // спреш ли, никой не чака: който е близо отпред, се връща на заден, а далечните ги сменят нови отзад
    if (slow && c.st === 'wait') {
      if (c.d < 70) go('front');
      else if (c.d > 260) c.d = 1e4;
    }
    if (slow && !(this.grace > 0) && c.d > 0.3 && c.d <= 5.4 && ['chase', 'side', 'ram', 'away'].includes(c.st)) go('cut'); // вече е до теб: излиза отпред
    // който е пред теб, остава пред теб и само спира: не се дърпа и не те бута отстрани
    if (c.d > 5.4 && ['cut', 'chase', 'side', 'ram', 'away'].includes(c.st)) go('front');
    if (c.st === 'front' && c.d < 3.6) {
      if (slow) this.grace = 3.5 - star * 0.6; // мина го на бавно: имаш време да набереш
      go('chase');
      c.calm = 1.6 - star * 0.2 + Math.random() * 1.2;
    }
    if ((c.st === 'side' && c.time > 6) || (c.st === 'cut' && c.time > 9) || (c.st === 'ram' && c.time > 0.75) || (c.st === 'away' && c.time > 1.3)) {
      const was = c.st;
      go(was === 'ram' ? 'away' : 'chase');
      c.calm = was === 'side' || was === 'cut' ? 0.4 : 1.4 - star * 0.25 + Math.random() * 0.9;
    }
    // останал си зад блокадата: някои отиват в дупката и я затварят, другите идват при теб
    const B = this.block;
    if (c.st === 'plug' && (!B || B.d < -1 || B.d > 220)) go('chase');
    if (B && !over && this.slowT > 3 && B.d > 4 && B.d < 130 && ['chase', 'side', 'cut', 'front', 'away', 'wait', 'box'].includes(c.st) && !(c.st === 'front' && c.d < 9)) {
      const taken = act.filter(o => o.st === 'plug'),
        free = B.open.filter(l => !taken.some(o => o.goal === l)),
        others = act.filter(o => !['plug', 'lay', 'flee'].includes(o.st));
      // първи отива най-близкият до нея, а щом един е там, поне един остава за теб
      if (free.length && others.length > 1 && c.slot !== 'K' && Math.abs(v) < STILL && others.every(o => o === c || Math.abs(o.d - B.d) >= Math.abs(c.d - B.d))) {
        go('plug');
        c.goal = free.reduce((a, l) => (Math.abs(l - c.l) < Math.abs(a - c.l) ? l : a));
      }
    }
    const gap = (me.dim.L + L) / 2; // толкова е от средата до средата, когато се опрат
    let td = -9 - rank * 8,
      tl = me.l + (rank ? c.side * 2.4 : c.side * 0.6),
      w = null;
    if (c.st === 'lay') {
      // кара далече пред теб в твоята лента и чака да хвърли шиповете
      td = clamp(v * 2.3, 90, 190); // далече пред теб, за да имаш време
      tl = me.l;
      if (c.d < td + 14 && c.d > td * 0.75 && !c.told) {
        c.told = true;
        ev.push({ k: 'spikes', l: c.l });
      }
      if (c.d < td + 14 && c.d > td * 0.75 && (c.aim = (c.aim || 0) + dt) > 1 && Math.abs(c.lv) < 1.5) {
        this.spikes.push({ d: c.d - 3.2, l: clamp(c.l, -EDGE + 1.4, EDGE - 1.4), hit: false });
        if (!c.told) ev.push({ k: 'spikes', l: c.l });
        go('flee');
      }
      if (c.time > 16) go('flee');
    } else if (c.st === 'flee') {
      tl = c.l;
      w = Math.min(this.max() * 1.15, Math.max(v + 22, 40));
      if (c.d > 300) c.d = 1e4;
      else if (c.time > 12) go('chase'); // вижда се: не изчезва, а се връща към теб
    } else if (c.st === 'wait') {
      // кара спокойно в своята лента, а като те види в огледалото, набира
      tl = c.l;
      w = c.d < 170 ? Math.max(28, v * 0.9) : 28;
    } else if (slow && (c.st === 'chase' || c.st === 'side' || c.st === 'ram' || c.st === 'away')) {
      // отстрани и отзад, но оставят място да дадеш малко назад
      const beside = act.filter(o => o !== c && o.st !== 'front' && o.st !== 'cut').every(o => o.n > c.n) && star > 2;
      td = beside ? 0.6 : -gap - 5;
      tl = beside ? me.l + (Math.sign(c.l - me.l) || 1) * 2.7 : me.l + c.side * 0.8;
      if (beside && Math.abs(tl) > EDGE) td = -gap - 5;
    } else if (c.st === 'plug') {
      td = B.d + 1;
      tl = c.goal;
      if (Math.abs(td - c.d) < 1.2 && Math.abs(tl - c.l) < 0.5) w = 0;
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
      // вторият отпред застава до първия, откъм страната, на която е
      const first = act.filter(o => o.st === 'front').sort((a, b) => Math.abs(a.l - me.l) - Math.abs(b.l - me.l) || a.n - b.n)[0];
      if (first && first !== c) {
        let s = Math.sign(c.l - first.l) || c.side;
        if (Math.abs(first.l + s * 2.5) > EDGE + 0.3) s = -s;
        tl = first.l + s * 2.4;
      }
      td = gap + 1.2;
      if (Math.abs(c.l - tl) < 1.7 && c.d < gap + (slow ? 1.6 : 9)) w = Math.max(0, c.v - GRAB[star]);
      if (slow && !over && c.d < gap + 9 && (this.lag > 0 || me.sp > 1.5)) {
        // докато маневрираш, стои на място
        w = 0;
        tl = c.l;
      } else if (slow && !over && Math.abs(c.l - tl) > (c.turn ? 0.35 : 0.9) && c.d < gap + 14) {
        // стои накриво пред теб: излиза малко напред и се връща на заден точно пред носа ти
        c.turn ||= 1;
        if (c.turn > 0 && c.d > gap + 5.5) c.turn = -1;
        else if (c.turn < 0 && c.d < gap + 1.5) c.turn = 1;
        w = c.turn * 8;
      } else {
        c.turn = 0;
        if (slow && !over && c.d > gap + 1.6 && c.d < gap + 14) w = -5;
      } // отпред е и спира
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
    const far = clamp((-10 - c.d) / 14, 0, 1), // колкото по-назад е, толкова по-бързо догонва
      vmax = Math.max(this.max() * (c.d < -30 ? 1.2 : c.st === 'cut' || c.st === 'side' ? 1.07 : 1), v + (c.d < 0 ? 5 + star : c.rush > 0 && c.st === 'cut' ? 8 + star : 3) + CLOSE[star] * far),
      up = 11 + 13 * far;
    const rev = c.st === 'front' && slow && c.d > gap + 1.4 ? -15 : c.d < 0 && v < -0.4 ? v - 5 : 0; // връща се до теб на заден; а даваш ли назад, задните ти правят място
    let want = w ?? clamp(v + clamp((td - c.d) * 0.85, -16, c.d < -30 ? 30 : 15 + star), rev, vmax);
    // не намали ли навреме, ще се забие: намалява според това колко близо е пречката
    // колкото повече звезди, толкова по-късно спират: при удар само се забавят
    const late = 1.9 - star * 0.22,
      hits = o => o.g / Math.max(0.1, c.v - o.v) < late;
    if (c.way && c.st !== 'ram' && hits(c.way)) {
      want = Math.min(want, Math.sqrt(Math.max(0, c.way.v) ** 2 + 2 * 14 * Math.max(0, c.way.g - 1.5)));
    }
    // същото за колата пред него, ако няма време да се измести
    if (c.now && c.st !== 'ram' && hits(c.now) && c.now.g / Math.max(0.1, c.v - c.now.v) < Math.min(2.4, Math.abs(tl - c.l)) / 4 + (Math.abs(tl - c.l) < 0.6 ? 9 : 0.3)) want = Math.min(want, Math.sqrt(Math.max(0, c.now.v) ** 2 + 2 * 14 * Math.max(0, c.now.g - 1.5)));
    c.v += clamp(want - c.v, (c.st === 'front' && w != null && w < c.v && !(c.now && c.now.g < 25) ? -GRAB[star] : -19) * dt, up * dt);
    const m = Math.min(c.st === 'ram' ? 6.4 : 4.6 + star * 0.4, Math.max(Math.abs(c.v) * (slow ? 0.6 : 0.42), slow && (c.st === 'cut' || c.st === 'plug') ? 2.2 : 0)),
      a = (c.st === 'ram' ? 30 : 17) * dt;
    c.lv += clamp(clamp((tl - c.l) * 3.2, -m, m) - c.lv, -a, a);
  }

  // Удари и допир: нищо не минава през нищо
  solid(me, T, ev, over, first) {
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
          }
        }
      }
      // с чужда кола
      for (const o of T.list) {
        if (o.d < BLIND) continue;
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
            if (c.st === 'out') {
              // разбитият блъска и колата пред себе си
              c.v -= rel * 0.6;
              o.v = Math.min(o.v + rel * 0.6, 60);
              if (rel > 9) T.gone(o);
            } else c.v -= rel; // спрял е точно зад нея: нито той, нито тя се разбива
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
          if ((y < x && y < 1.2) || y < CLIP) {
            c.l += (Math.sign(c.l - q.l) || 1) * Math.min(y, EASE);
            c.lv *= -0.2;
          } else if (c.d < d) {
            c.d -= Math.min(x, EASE);
            c.v = Math.min(c.v, q.dv);
          } else {
            c.d += Math.min(x, EASE);
            c.v = Math.max(c.v, q.dv);
          }
        }
      if (first || Math.abs(me.sp) >= 9.3) this.touch(c, me, v, ev, over, T);
    }
  }

  // Допир с играча
  touch(c, me, v, ev, over, T) {
    if (Math.abs(me.sp) < 9.3 && Math.abs(v) < 9.3) return this.rigid(me, { d: c.d, l: c.l, yaw: c.st === 'out' ? c.yaw : c.head, hl: L / 2 - 0.05, hw: W / 2 - 0.04, q: c }, this.dt, T, v, over ? null : ev, c);
    const dl = me.l - c.l,
      [cl, cw] = size(c),
      x = (me.dim.L + cl) / 2 - 0.1 - Math.abs(c.d),
      y = (cw + W) / 2 - Math.abs(dl);
    if (x <= 0 || y <= 0) return;
    if (c.st === 'out' && c.fly > c.time) {
      // току-що си го изхвърлил: само се плъзга край теб и не те спира
      const w = Math.sign(c.lv) || -Math.sign(dl) || 1;
      c.l = clamp(c.l + w * Math.min(y, EASE), -SIDE, SIDE);
      return;
    }
    const sg = Math.sign(dl) || 1,
      out = c.st === 'out',
      vl = me.vx * Math.cos(me.rh) - me.vz * Math.sin(me.rh),
      bump = (p, sd) => {
        if (c.hit > 0 || over) return false;
        ev.push({ k: 'bump', p: clamp(p, 0.2, 0.9), sg: sd });
        c.hit = 0.55;
        return true;
      };
    if (y < x || (c.d > 0 && v < 8 && y < 0.35)) {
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
          if (v > MOVE) return this.knock(c, me, v, ev, -sg);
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
      if (v < -0.3) c.v = Math.min(c.v, v - 0.5); // даваш назад: отмества се и не те спира
      else if (rel > 0) {
        me.sp += Math.min(2.4, rel * 0.35);
        me.vel();
        c.v = Math.max(0, v - 0.3);
        if (rel > 1.5) bump(0.25 + rel * 0.03, 0);
      }
    } else {
      // отпред: опираш в него и не минаваш
      const rel = v - c.v;
      if (out) {
        // и разбитият е твърд: удряш се в него
        c.d += Math.min(x, 0.4);
        if (rel > 0) {
          me.sp = Math.max(0, c.v + rel * 0.3);
          me.vel();
          c.v = Math.min(45, c.v + rel * 0.75);
          c.shove = 0.2;
          c.lv -= sg * Math.min(3, rel * 0.08);
          c.spin += sg * Math.min(2.5, rel * 0.05);
          if (rel > 3 && !(c.hit > 0) && !over) {
            ev.push({ k: rel > 14 ? 'slam' : 'bump', p: clamp(rel / 45, 0.35, 1), sg: 0 });
            c.hit = 0.5;
          }
        }
        return;
      }
      c.d += Math.min(x, EASE);
      const hard = !over && v > MOVE && rel > REAR && !(c.hit > 0);
      if (hard && (c.rear || v > RAM)) {
        ev.push({ k: 'bump', p: clamp(0.35 + rel * 0.03, 0.35, 0.9), sg: 0 });
        return this.knock(c, me, v, ev);
      }
      if (rel > 0) {
        const u = c.v + rel * 0.45;
        me.sp = u - 0.2;
        me.vel();
        c.v = u;
        if (hard || rel > 1.5) bump(0.25 + rel * 0.03, 0);
        if (hard) {
          // първият удар: заднището му поднася, вторият го вади
          c.rear = 1;
          c.hit = 0.55;
          c.wag = 0.9;
          c.paid = Math.max(c.paid || 0, 1.2); // надписът и монетите са чак при втория
        }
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
    T.only = B.d > 0 && !over ? B : null; // до блокадата нови коли идват само в свободните ленти, за да не се задръсти дупката
    for (const c of T.list) {
      if (c.dir < 0 || c.bye) continue;
      const g = B.d - c.d;
      if (c.d > 260 && g > 0 && !B.open.includes(LANES[c.to])) {
        c.d = 1e4; // далече е и щеше да се бута в дупката точно пред теб
        continue;
      }
      // заседне ли автобус или кола до блокадата, премигва и изчезва, за да не ти запушва дупката
      c.still = g > -14 && g < 45 && c.v < 3 && c.d > -12 ? (c.still || 0) + dt : 0;
      if (c.still > 2) {
        c.bye = 1.3; // BYE[1] в traffic.js
        continue;
      }
      if (g < -4 || g > 420) continue;
      if (B.cars.some(q => Math.abs(q.l - LANES[c.to]) < 2)) {
        if (T.list.some(o => o !== c && !o.bye && Math.abs(o.d - c.d) < 7 && Math.abs(o.l - c.l) > 1 && Math.abs(o.l - c.l) < 6.5)) {
          if (g < 60) c.v = Math.max(0, c.v - 14 * dt); // няма място: изчаква
        } else {
        const to = LANES.indexOf(B.open.reduce((a, l) => (Math.abs(l - c.l) < Math.abs(a - c.l) ? l : a)));
        if (c.to === c.lane) c.sig = g > 160 ? 1.2 : 0.5; // първо мигач, после завива
        c.to = c.lane + Math.sign(to - c.lane);
        c.quick = g < 220;
        c.wait = 6;
        }
      }
      if (g < 34 && B.cars.some(q => Math.abs(q.l - c.l) < 3.3)) {
        if (c.d > 150) c.d = 1e4; // далече е, никой не я вижда
        else c.v = Math.max(0, c.v - 30 * dt);
      }
    }
    // колите ѝ не мърдат. Удариш ли се в нея, спираш; даваш назад и я заобикаляш
    for (const q of B.cars) {
      if (q.hit > 0) q.hit -= dt;
      if (q.clip > 0) q.clip -= dt;
      if (Math.abs(me.sp) < 9.3 && Math.abs(v) < 9.3) {
        this.rigid(me, { d: B.d + q.dd, l: q.l, yaw: q.yaw, hl: 2.25, hw: 0.92, q }, dt, T, v, over ? null : ev);
        continue;
      }
      const d = B.d + q.dd,
        x = (me.dim.L + BL) / 2 - 0.1 - Math.abs(d),
        dl = me.l - q.l,
        y = (BW + W) / 2 - 0.12 - Math.abs(dl);
      if (x <= 0 || y <= 0) continue;
      const sg = Math.sign(dl) || 1;
      if (y < CLIP && (d > 0 || y < x)) {
        // закачил си я с ъгъла: плъзгаш се покрай нея
        const p = Math.min(y, clamp(Math.abs(v) * 0.002, 0.02, EASE));
        me.x += Math.cos(me.rh) * sg * p;
        me.z -= Math.sin(me.rh) * sg * p;
        me.l += sg * p;
        if (d > 0 && v > 8 && !(q.clip > 0)) {
          me.sp *= 1 - 0.38 * Math.min(1, y / CLIP);
          me.vel();
          if (!over) ev.push({ k: 'bump', p: clamp(v / 60, 0.35, 0.9), sg: -sg });
          q.hit = 0.6;
        }
        q.clip = 0.8;
        const vl = me.vx * Math.cos(me.rh) - me.vz * Math.sin(me.rh);
        if (vl * sg < 0) {
          // въртиш към нея: само не те пуска настрани, а напред караш свободно
          me.setV(me.vx - Math.cos(me.rh) * vl, me.vz + Math.sin(me.rh) * vl);
          me.h = me.vd;
          me.yaw = 0;
          if (q.hit <= 0) me.sp *= 0.94;
          me.vel();
          if (q.hit <= 0 && !over) ev.push({ k: 'bump', p: 0.5, sg: -sg });
          q.hit = 0.6;
        }
      } else if (d > 0) {
        this.back(me, x, T);
        if (v > 8) {
          if (!over) {
            if (q.hit <= 0) ev.push({ k: v > 14 ? 'slam' : 'bump', p: clamp(v / 50, 0.35, 1), sg: 0 });
            if (v > 14) B.hit = true;
          }
          q.hit = 0.6;
          me.sp = 0;
          me.h = me.vd = me.rh;
          me.vel();
        } else {
          me.sp = Math.min(me.sp, 0);
          me.vel();
        }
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
      this.block = T.only = null;
      // колкото повече точки имаш, толкова по-често: до 40% по-кратко чакане при 60 000
      this.blockT = BLOCK[this.star - 2] * (0.8 + Math.random() * 0.4) * (1 - 0.4 * clamp(T.score / 6e4, 0, 1));
    }
  }

  // now: секунди; colour: колко силно светят
  draw(me, now, dt, cam) {
    const S = this.S,
      P = S.P,
      a = (now * 0.8) % 1, // под един път в секунда: по-бързото мигане дразни очите
      r = 0.06 + 0.94 * clamp(Math.sin(a * Math.PI * 2) * 2.2, 0, 1),
      b = 0.06 + 0.94 * clamp(-Math.sin(a * Math.PI * 2) * 2.2, 0, 1),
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
        const D = put(q, c.d, c.l, c.st === 'out' ? c.yaw : c.head + (c.wag > 0 ? Math.sin(c.wag * 11) * 0.28 * c.wag : 0));
        // мине ли през камерата зад теб, прозира и не заслепява
        const back = c.d < -2.5 && c.d > -15,
          clear = back ? clamp((Math.abs(c.l - me.l) - 1.5) / 1.2, 0, 1) : 1,
          soft = back ? clamp((D - 2.5) / 5, 0, 1) : 1;
        c.fade = (c.fade ?? 1) + ((c.gone ? 0 : 0.12 + 0.88 * clear) - (c.fade ?? 1)) * Math.min(1, dt * 12);
        q.c.fade(c.fade > 0.985 ? 1 : c.fade);
        for (const x of [q.r, q.b]) x.scale.multiplyScalar(soft * clear);
        q.bar.visible = c.fade > 0.7;
        for (const x of q.lamps) x.visible = clear > 0.5 && soft > 0.6;
        q.c.body.rotation.z = clamp(-c.lv * 0.012, -0.06, 0.06);
        q.c.spin(c.st === 'out' ? 0 : c.v * dt);
        q.c.setSteer(clamp(c.lv * 0.07, -0.4, 0.4));
        // отзад: стоповете се виждат отдалече, а спре ли, светват силно
        const brk = c.st !== 'out' && c.v < (c.was ?? c.v) - 0.5 * dt;
        c.was = c.v;
        c.lit = (c.lit || 0) + ((brk ? 1 : 0) - (c.lit || 0)) * Math.min(1, dt * 10);
        q.c.brake(c.stop > 0 ? 1.4 : 0.3 + 0.4 * c.lit);
        for (const x of q.tail) {
          x.visible = c.fade > 0.7 && c.d > -4;
          x.scale.setScalar(clamp(D * 0.028, 0.5, 3.2) * (0.75 + 1.1 * c.lit));
        }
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
    // шиповете по пътя: лентата се вижда отдалече заради двете червени светлини
    this.strips.forEach((g, i) => {
      const s = this.spikes[i];
      g.visible = !!s && s.d > -30;
      if (!g.visible) return;
      const f = (me.s + s.d) / STEP,
        i0 = Math.floor(f),
        a = P.at(i0),
        p = S.at(a, s.l, 0.03).lerp(S.at(P.at(i0 + 1), s.l, 0.03), f - i0);
      g.position.copy(p);
      g.rotation.set(-Math.atan((P.y[P.at(i0 + 1)] - P.y[a]) / STEP), P.h[a], -Math.atan(S.bank(a)));
      const k = clamp((cam ? p.distanceTo(cam) : 20) * 0.045, 1.1, 5) * (0.8 + 0.2 * Math.sin(now * 5));
      g.children[1].scale.setScalar(k);
      g.children[2].scale.setScalar(k);
    });
    this.setCones(me);
    // сирената на най-близкия
    const snd = this.G.snd;
    if (near && !this.mute && !this.still) this.wail ??= snd.siren?.();
    if (this.wail) {
      const d = near ? near.d : -200;
      this.wail.set(near && !this.mute && !this.still ? clamp(1.08 - Math.abs(d) / 120, 0, 1) * 0.5 : 0, near ? clamp((me.l - near.l) / 7, -0.8, 0.8) : 0, near ? clamp((near.v - me.sp) / 340, -0.1, 0.1) * Math.sign(-d || 1) : 0, near && Math.abs(d) < 14);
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

  // пауза: сирената млъква, а като продължиш, пак се чува
  rest(on) {
    this.still = on;
    if (on) this.wail?.set(0, 0, 0, false);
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
