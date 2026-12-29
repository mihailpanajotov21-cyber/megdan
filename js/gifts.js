// Подарък всеки ден: Grandpa Pencho идва с Tin Can, слиза и сочи багажника. Натискаш капака, той заяжда, изскача и вътре има монети.
// Един на ден, безплатен и еднакъв за всички: смята се от номера на деня, затова презареждането не го сменя
import * as THREE from 'three';
import { makeCar } from './cars.js';
import { shade } from './fx.js';
import { dayNo } from './goals.js';
import { t } from './lang.js';
import { pencho } from './pencho.js';
import { save, store, money } from './store.js';

// ---------------------------------------------------------------- какво има вътре
const mixed = n => {
  // число от 0 до 1 за всеки ден, без ред, който да личи
  let x = Math.imul(n ^ 0x5bd1e995, 0x27d4eb2d);
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d);
  x = Math.imul(x ^ (x >>> 12), 0x297a2d39);
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
};
// Обикновено от 200 до 500 монети, в един от седем дни 1000 и в един от двайсет и пет 3000: средно около 550 на ден,
// колкото е задачата за деня
export function giftOf(no) {
  const r = mixed(no);
  return r < 0.04 ? 3000 : r < 0.18 ? 1000 : 200 + 50 * Math.floor(mixed(no * 7 + 3) * 7);
}
// И един ден напред се брои за взет, както при задачата за деня (goals.js)
export const giftWaits = () => save.gift.no !== dayNo() && save.gift.no !== dayNo() + 1;

// По-голям подарък за изгледана реклама. Реклами още няма, затова on е false и играчът не вижда нищо.
// Когато дойдат: watch() показва рекламата и връща true, ако е изгледана докрай; label е надписът на бутона (с превод), times: колко пъти по-голям
const BIGGER = { on: false, label: '', times: 3, watch: async () => false };

const NOTES = [
  'Намерих ги под седалката.',
  'Не казвай на баба.',
  'Пак съм първи. Ето ти за утеха.',
  'Купи си нови гуми. Твоите ги чувам чак до нас.',
  'Носех ги към банката, ама ти беше по-близо.',
  'Капакът заяжда. Удари го, както правя аз.',
  'За бензин са. Не за сладолед.',
];

// ---------------------------------------------------------------- сцената
const ease = (a, b, x) => {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const HINGE = [0.23, -1.35]; // долният ръб на задния капак: височина и колко назад
const PLATE = z => z < -1.345;

// Маха триъгълниците на капака от обвивката и ги връща отделно. Мрежата в гаража остава цяла
function cut(mesh, isLid) {
  const g = mesh.geometry,
    p = g.attributes.position,
    I = g.index.array,
    A = [],
    B = [];
  for (let i = 0; i < I.length; i += 3) (isLid(p, I[i]) && isLid(p, I[i + 1]) && isLid(p, I[i + 2]) ? B : A).push(I[i], I[i + 1], I[i + 2]);
  const make = L => {
    const q = new THREE.BufferGeometry();
    for (const k in g.attributes) q.setAttribute(k, g.attributes[k]);
    q.setIndex(new THREE.BufferAttribute(new Uint32Array(L), 1));
    q.boundingSphere = g.boundingSphere;
    return q;
  };
  mesh.geometry = make(A);
  return make(B);
}

class Trunk {
  constructor(fleet, coins) {
    const K = (this.car = makeCar(fleet, 'tenekiata', { driver: false })),
      own = (this.own = []),
      keep = q => (own.push(q), q);
    this.root = new THREE.Group();
    this.root.rotation.y = 2.52; // задницата е към слънцето, планината е отзад
    this.root.add(K.root);
    this.man = pencho(); // Grandpa Pencho е зад волана
    K.root.add(this.man.g);
    const dark = shade(fleet, K, 'tenekiata', 0).children[0]; // сянката под колата
    own.push(dark.geometry, dark.material);
    const [shell, ...rest] = K.body.children.filter(m => m.isMesh),
      red = rest.find(m => m.material.isMeshBasicMaterial && m.geometry.boundingSphere.center.z < -0.5), // стоповете
      lid = (this.lid = new THREE.Group()),
      plate = keep(cut(shell, (p, i) => PLATE(p.getZ(i)) && Math.abs(p.getX(i)) < 0.3 && p.getY(i) < 0.6)),
      lamp = red && keep(cut(red, (p, i) => Math.abs(p.getX(i)) < 0.3 && p.getY(i) < 0.6)),
      inner = keep(new THREE.MeshStandardMaterial({ color: '#8a8f97', metalness: 0.7, roughness: 0.5, side: THREE.BackSide }));
    keep(shell.geometry);
    if (red) keep(red.geometry);
    lid.position.set(0, ...HINGE);
    for (const [g, m, z] of [
      [plate, shell.material, 0],
      [plate, inner, 0.008],
      [lamp, red?.material, -0.002],
    ])
      if (g) {
        const x = new THREE.Mesh(g, m);
        x.position.set(0, -HINGE[0], z - HINGE[1]);
        lid.add(x);
      }
    K.body.add(lid);
    // вътрешността на багажника
    const box = new THREE.Mesh(
      keep(new THREE.BoxGeometry(0.46, 0.29, 0.42)),
      keep(new THREE.MeshStandardMaterial({ color: '#3a2a22', roughness: 0.9, side: THREE.BackSide, envMapIntensity: 0.6 })),
    );
    box.position.set(0, 0.385, -1.135);
    K.body.add(box);
    // подаръкът е на пружина
    const big = coins >= 3000 ? ['#ffb21e', '#8a0f2c'] : coins >= 1000 ? ['#1f6fe0', '#ffd45c'] : ['#d8263a', '#fff1d8'],
      paper = keep(new THREE.MeshStandardMaterial({ color: big[0], roughness: 0.42 })),
      band = keep(new THREE.MeshStandardMaterial({ color: big[1], roughness: 0.5 })),
      steel = keep(new THREE.MeshStandardMaterial({ color: '#c9cfd6', metalness: 1, roughness: 0.3 })),
      pts = [];
    for (let i = 0; i <= 132; i++) {
      const a = (i / 132) * Math.PI * 2 * 6;
      pts.push(new THREE.Vector3(Math.cos(a) * 0.055, i / 132, Math.sin(a) * 0.055));
    }
    this.coil = new THREE.Mesh(keep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, 0.0085, 6)), steel);
    const S = 0.2,
      gift = (this.gift = new THREE.Group()),
      cube = (w, h, d, m, y) => {
        const q = new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, d)), m);
        q.position.y = y;
        return q;
      };
    gift.add(cube(S, S * 0.8, S, paper, S * 0.4), cube(S * 1.02, S * 0.8, S * 0.2, band, S * 0.4), cube(S * 0.2, S * 0.8, S * 1.02, band, S * 0.4), cube(S * 0.88, 0.004, S * 0.88, keep(new THREE.MeshBasicMaterial({ color: '#1a0509' })), S * 0.8 + 0.001));
    const top = (this.top = new THREE.Group());
    top.position.y = S * 0.8;
    top.add(cube(S * 1.12, S * 0.2, S * 1.12, paper, S * 0.1), cube(S * 1.14, S * 0.21, S * 0.2, band, S * 0.1), cube(S * 0.2, S * 0.21, S * 1.14, band, S * 0.1));
    const loop = keep(new THREE.TorusGeometry(S * 0.2, S * 0.055, 8, 18));
    for (const s of [-1, 1]) {
      const b = new THREE.Mesh(loop, band);
      b.position.set(s * S * 0.19, S * 0.33, 0);
      b.rotation.z = s * 0.5;
      b.scale.set(1, 0.7, 1.6);
      top.add(b);
    }
    gift.add(top);
    this.arm = new THREE.Group(); // накъде сочи пружината: назад и нагоре
    this.arm.position.set(0, 0.3, -1.05);
    this.arm.add(this.coil, gift);
    K.body.add(this.arm);
    // монетите
    const n = (this.n = coins >= 3000 ? 64 : coins >= 1000 ? 42 : 26);
    this.coins = new THREE.InstancedMesh(
      keep(new THREE.CylinderGeometry(0.042, 0.042, 0.011, 18)),
      keep(new THREE.MeshStandardMaterial({ color: '#ffc93c', metalness: 0.85, roughness: 0.28 })),
      n,
    );
    this.coins.frustumCulled = false;
    this.coins.count = 0;
    this.root.add(this.coins);
    this.bits = [];
    this.pose(0, 0, 0);
  }

  // open: 0 затворен, 1 увиснал; skew: колко се е изкривил; out: колко е изскочила пружината
  pose(open, skew, out) {
    this.lid.rotation.set(-open * 2.15, 0, 0);
    this.lid.position.x = skew * 0.05;
    this.lid.rotation.z = skew * 0.24;
    this.arm.visible = open > 0.02;
    const L = 0.06 + out * 0.62;
    this.coil.scale.set(1, L, 1);
    this.gift.position.y = L;
  }
  burst(at, R) {
    this.bits = Array.from({ length: this.n }, () => {
      const a = R() * 6.283,
        v = 0.5 + R() * 1.15;
      return { p: at.clone(), v: new THREE.Vector3(Math.cos(a) * v, 2.1 + R() * 1.7, Math.sin(a) * v * 0.8 - 0.35), a: [R() * 6, R() * 6, 0], w: 6 + R() * 14 };
    });
    this.coins.count = this.n;
  }
  fly(dt) {
    const m = new THREE.Matrix4(),
      e = new THREE.Euler(),
      q = new THREE.Quaternion(),
      one = new THREE.Vector3(1, 1, 1);
    let rings = 0;
    this.bits.forEach((b, i) => {
      if (!b.still) {
        b.v.y -= 7.2 * dt;
        b.p.addScaledVector(b.v, dt);
        b.a[0] += b.w * dt;
        if (b.p.y < 0.012 && b.v.y < 0) {
          b.p.y = 0.012;
          rings++;
          if (b.v.y > -0.9) {
            b.still = true;
            b.a[0] = 0;
          } else {
            b.v.y *= -0.34;
            b.v.x *= 0.5;
            b.v.z *= 0.5;
            b.w *= 0.5;
          }
        }
      }
      this.coins.setMatrixAt(i, m.compose(b.p, q.setFromEuler(e.set(b.a[0], b.a[1], 0)), one));
    });
    this.coins.instanceMatrix.needsUpdate = true;
    return rings;
  }
  // Дядото: k от 0 (зад волана) до 1 (стои до колата), по средата е скокът; s: какво прави
  old(now, k, s = {}) {
    const g = this.man.g,
      up = Math.sin(k * Math.PI);
    // в колата е едър като в клиповете, а прав е малко по-дребен, за да се събира до нея
    g.scale.setScalar(1.4 - 0.3 * k);
    g.position.set(1.27 * k, 1 + (this.man.foot * 1.1 - 1) * k + 0.75 * up + (s.lift ?? 0), -0.2 - 0.62 * k);
    g.rotation.y = 3.34 * ease(0.1, 0.9, k);
    // ръцете: point сочи към капака, wave маха, joy и двете са горе
    const point = s.point ?? 0,
      wave = s.wave ?? 0,
      joy = Math.max(s.joy ?? 0, up),
      w = Math.sin(now * 9),
      mix = (a, b, q) => a.map((x, i) => x + (b[i] - x) * q),
      R = mix(mix([0.2, -0.45, 0.07], [0.36, -0.13, 0.18], point), [0.26, 0.02 + 0.03 * w, 0.06], joy),
      L = mix(mix([-0.2, -0.45, 0.07], [-0.27 + 0.02 * w, 0.02, 0.1], wave), [-0.26, 0.02 - 0.03 * w, 0.06], joy);
    this.man.pose(now, {
      ...s,
      stand: k > 0.12,
      hands:
        k > 0.05
          ? [
              [R, [0.8, -0.5, -0.5], point > 0.5 && joy < 0.4 ? [0.25, 1.05, 0] : [-1.45 * joy, 0, -0.35 * joy], joy > 0.4 || point > 0.5 ? 'open' : 'fist'],
              [L, [-0.8, -0.5, -0.5], [-1.45 * Math.max(wave, joy), 0, 0.3 * joy + 0.5 * w * wave], Math.max(wave, joy) > 0.4 ? 'open' : 'fist'],
            ]
          : null,
    });
  }
  dispose() {
    this.man.dispose();
    this.car.dispose();
    this.coins.dispose();
    for (const q of this.own) q.dispose();
  }
}

// ---------------------------------------------------------------- екранът
const PIC =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 10.500h17v10h-17zM2.500 7h19v3.500h-19zM12 7v13.500M12 7C9 7 6.800 6 7 4.200 7.300 1.800 11 2.600 12 7zM12 7c3 0 5.200-1 5-2.800C16.700 1.800 13 2.600 12 7z"/></svg>';

// ctx: { $, el, btn, snd, go, home, purses, calm, plaza: () => сцената от менюто }
export function giftScreen({ $, el, btn, snd, go, home, purses, calm, plaza }) {
  const S = el('section'),
    head = el('header'),
    back = el('button', 'back'),
    name = el('h2'),
    lid = el('button'),
    sum = el('p'),
    note = el('div'),
    foot = el('footer'),
    cam = new THREE.PerspectiveCamera(30, 2, 0.05, 9500),
    see = el('button'); // бутонът на началния екран
  S.id = 'gift';
  lid.id = 'gi-lid';
  sum.id = 'gi-sum';
  note.id = 'gi-note';
  see.id = 'h-gift';
  see.innerHTML = PIC;
  head.append(back, name, el('div', 'purse'));
  S.append(head, lid, sum, note, foot);
  $('app').insertBefore(S, $('upd'));
  $('home').append(see);

  let T = null, // багажникът
    at = 0, // секунди от началото на сегашната част
    part = 'none', // come: идва, wait: чака натискане, open: отваря се, done: взет е
    coins = 0,
    gone = 0;
  const mark = () => {
    see.classList.toggle('waits', giftWaits());
    see.setAttribute('aria-label', giftWaits() ? t('Подарък: чака те') : t('Подарък'));
  };
  setInterval(() => {
    const m = document.body.dataset.mode;
    if (m === 'home') mark();
    if (T && m !== 'gift' && ++gone > 1) drop(); // излязъл е по друг път
  }, 1000);
  const drop = () => {
    T?.dispose();
    T = null;
    gone = 0;
  };

  const tell = (text, who) => note.replaceChildren(el('p', '', text), ...(who ? [el('small', '', 'Grandpa Pencho')] : []));
  const leave = () => {
    snd.tick();
    drop();
    home();
  };
  back.onclick = leave;
  see.onclick = () => {
    snd.tick();
    open();
  };

  function open() {
    drop();
    const no = dayNo(),
      waits = giftWaits();
    coins = giftOf(no);
    T = new Trunk(plaza().fleet, coins);
    name.textContent = t('Подарък');
    back.setAttribute('aria-label', t('Назад'));
    lid.setAttribute('aria-label', t('Отвори багажника'));
    sum.className = '';
    sum.replaceChildren();
    foot.replaceChildren();
    S.classList.remove('hit');
    purses();
    at = 0;
    if (waits) {
      part = calm ? 'wait' : 'come';
      tell(t('Grandpa Pencho ти носи нещо. Натисни капака.'));
      if (!calm) {
        snd.rev('tenekiata');
        snd.sweep(1500, 700, 5, 0.9, 0.1);
      }
    } else {
      part = 'done';
      at = 60;
      T.pose(1, 1, 0);
      T.arm.visible = false;
      tell(t('Днешният подарък вече е взет. Grandpa Pencho минава пак утре.'));
      foot.append(btn('go white', t('Добре'), leave));
    }
    S.dataset.part = part;
    go('gift');
    (waits ? lid : foot.lastChild).focus({ preventScroll: true });
  }

  lid.onclick = () => {
    if (part === 'come') {
      at = Math.max(at, 1.3); // нетърпелив е: направо спира
      return;
    }
    if (part !== 'wait' || !giftWaits()) return;
    // монетите са взети още тук: излезе ли по средата, пак са негови
    save.gift = { no: dayNo() };
    save.coins += coins;
    store();
    mark();
    part = S.dataset.part = 'open';
    at = 0;
    T.did = {};
  };

  const pop = f => {
    // пружина: къс звук, който подскача надолу
    if (!snd.on) return;
    const c = snd.ctx,
      o = c.createOscillator(),
      w = c.createOscillator(),
      d = c.createGain(),
      g = c.createGain(),
      n = c.currentTime;
    o.type = 'triangle';
    o.frequency.setValueAtTime(f * 1.9, n);
    o.frequency.exponentialRampToValueAtTime(f, n + 0.7);
    w.frequency.setValueAtTime(23, n);
    w.frequency.linearRampToValueAtTime(11, n + 0.8);
    d.gain.setValueAtTime(f * 0.5, n);
    d.gain.exponentialRampToValueAtTime(1, n + 0.8);
    g.gain.setValueAtTime(0.16, n);
    g.gain.exponentialRampToValueAtTime(0.001, n + 0.85);
    w.connect(d);
    d.connect(o.frequency);
    o.connect(g);
    g.connect(snd.fx);
    o.start(n);
    w.start(n);
    o.stop(n + 0.9);
    w.stop(n + 0.9);
  };
  const once = (k, when, f) => {
    if (at >= when && !T.did[k]) {
      T.did[k] = 1;
      f();
    }
  };
  // Отварянето по секунди: капакът заяжда два пъти, после изхвърча, увисва на едната панта, а подаръкът изскача на пружина
  const BANG = calm ? 0.05 : 1.05;
  function opening() {
    const B = T.car.body,
      a = at - BANG,
      knock = (x, w) => (x < 0 || x > w ? 0 : Math.sin((x / w) * Math.PI));
    if (a < 0) {
      const k = knock(at - 0.05, 0.16) * 0.06 + knock(at - 0.36, 0.2) * 0.1 + knock(at - 0.92, 0.13) * 0.05;
      once('a', 0.05, () => snd.hit(0.35));
      once('b', 0.36, () => {
        snd.hit(0.55);
        snd.beep(310, 0.12, 0.05, 'sawtooth');
      });
      T.pose(k, 0, 0);
      T.arm.visible = false;
      B.rotation.x = -k * 0.35;
      B.position.x = Math.sin(at * 58) * k * 0.05;
      return;
    }
    once('bang', BANG, () => {
      snd.hit(1);
      snd.sweep(2600, 900, 2, 0.35, 0.2);
      [523, 1187, 1910].forEach((f, i) => snd.beep(f, 0.5 - i * 0.1, 0.05, 'triangle', 0.02));
      pop(150);
      S.classList.add('hit');
    });
    const drops = Math.min(1, (a / 0.17) ** 2),
      bounce = a < 0.17 ? 0 : Math.abs(Math.sin((a - 0.17) * 13)) * 0.24 * Math.exp(-(a - 0.17) * 5.2),
      skew = a < 0.42 ? 0 : 1 + 0.75 * Math.exp(-(a - 0.42) * 2.6) * Math.cos((a - 0.42) * 12) * Math.min(1, (a - 0.42) * 14) - Math.exp(-(a - 0.42) * 16),
      out = a < 0.05 ? 0 : 1 - Math.exp(-(a - 0.05) * 4.2) * Math.cos((a - 0.05) * 17);
    once('hinge', BANG + 0.42, () => {
      snd.beep(1430, 0.16, 0.06, 'square');
      snd.beep(860, 0.22, 0.05, 'triangle', 0.09);
    });
    T.pose(drops - bounce, skew, out);
    T.arm.rotation.set(-0.98 + Math.exp(-a * 2.4) * Math.sin(a * 10) * 0.16, 0, Math.exp(-a * 2) * Math.sin(a * 13) * 0.18);
    const rock = Math.exp(-a * 3.1) * Math.sin(a * 15);
    B.position.set(0, Math.abs(rock) * 0.07, 0);
    B.rotation.x = rock * 0.055;
    B.rotation.z = Math.exp(-a * 3) * Math.sin(a * 11) * 0.03;
    // капачето на подаръка и монетите
    const b = a - 0.72;
    if (b > 0) {
      T.top.position.set(-0.25 * Math.min(1, b * 2.2), 0.16 + Math.max(-0.55, b * 2.1 - b * b * 3.4), 0);
      T.top.rotation.z = Math.min(2.4, b * 5);
    }
    once('coins', BANG + 0.72, () => {
      let s = 7;
      T.root.updateMatrixWorld(true);
      const p = T.root.worldToLocal(T.top.getWorldPosition(new THREE.Vector3()));
      T.burst(p, () => (s = (s * 16807) % 2147483647) / 2147483647);
      snd.pick();
      sum.replaceChildren(el('i', 'coin'), el('b', '', '+' + money(coins)));
      sum.className = 'on';
    });
    once('end', BANG + 1.75, () => {
      snd.coins();
      purses();
      part = S.dataset.part = 'done';
      tell(t(NOTES[dayNo() % NOTES.length]), true);
      if (BIGGER.on) {
        const b = btn('bt', BIGGER.label, async () => {
          b.remove();
          if (!(await BIGGER.watch())) return;
          save.coins += coins * (BIGGER.times - 1);
          store();
          purses();
          snd.coins();
        });
        foot.append(b);
      }
      foot.append(btn('go red', t('Благодаря!'), leave));
      foot.lastChild.focus({ preventScroll: true });
    });
  }

  // Какво прави дядото във всяка част. Мига на 3 секунди
  let now = 0;
  function gramps() {
    const blink = now % 3.1 < 0.11 ? 1 : 0,
      smile = { lid: Math.max(0.16, blink), low: 0.3, mouth: { w: 0.52, o: 0.12, s: 0.9, k: 0.2 }, brow: [0.3, 0.05] };
    if (part === 'come') {
      const k = Math.min(1, at / 1.3);
      return T.old(now, 0, { steer: -0.7 * (1 - ease(0.6, 1, k)), wind: 0.9 * (1 - k), face: { lid: 0.12, mouth: { w: 0.5, o: 0.2, s: 0.7, k: 0.3 }, brow: [0.15, -0.1] } });
    }
    if (part === 'wait') {
      // скача от колата, маха, после сочи капака
      const k = calm ? 1 : Math.min(1, Math.max(0, (at - 0.12) / 0.5)),
        m = at % 5.6,
        wave = ease(0.7, 0.9, m) * (1 - ease(2.3, 2.6, m)),
        point = ease(2.5, 2.8, m) * (1 - ease(4.9, 5.2, m));
      return T.old(now, k, {
        wave,
        point,
        yaw: 0.75 * point * (1 - 0.8 * ease(3.5, 3.7, m)),
        nod: 0.2 * point,
        tilt: 0.08 * Math.sin(now * 2.2),
        lift: k === 1 ? 0.012 * Math.abs(Math.sin(now * 4.4)) : 0,
        face: { ...smile, wide: 1 - k, brow: [0.3 + 0.4 * point, 0.05], mouth: { ...smile.mouth, o: 0.12 + 0.35 * wave * Math.abs(Math.sin(now * 8)) } },
      });
    }
    if (part === 'open') {
      const a = at - BANG;
      if (a < 0) {
        // при всеки удар свива очи
        const hit = Math.max(ease(0, 0.06, at) * (1 - ease(0.14, 0.24, at)), ease(0.3, 0.38, at) * (1 - ease(0.5, 0.62, at)), ease(0.86, 0.94, at));
        return T.old(now, 1, { yaw: 0.8, nod: 0.22 - 0.1 * hit, lean: -0.05 * hit, face: { lid: 0.1 + 0.75 * hit, low: 0.1 + 0.5 * hit, mouth: { w: 0.42, o: 0.05, s: 0.2 - 0.6 * hit, k: 0 }, brow: [0.3 - 0.4 * hit, 0.1] } });
      }
      const q = ease(0.5, 0.9, a); // уплахата става смях
      return T.old(now, 1, {
        lift: Math.sin(Math.min(1, a * 3.2) * Math.PI) * 0.14 + 0.03 * q * Math.abs(Math.sin(now * 7)),
        joy: ease(0, 0.12, a) * (1 - ease(2.6, 3, a)),
        yaw: 0.6 * (1 - q),
        tilt: 0.1 * q * Math.sin(now * 5),
        face: { lid: 0.3 * q, low: 0.1 + 0.4 * q, wide: 1 - q, mouth: { w: 0.55, o: (1 - q) * 0.8 + q * (0.35 + 0.3 * Math.abs(Math.sin(now * 11))), s: -0.2 + 1.2 * q, k: 0 }, brow: [1 - 0.6 * q, 0.15] },
      });
    }
    // взет е: усмихва се и от време на време маха
    const m = now % 6;
    T.old(now, 1, { wave: ease(0, 0.3, m) * (1 - ease(1.8, 2.1, m)), tilt: 0.06 * Math.sin(now * 1.7), face: smile });
  }

  // Вика се от цикъла на играта, докато екранът е отворен
  function frame(dt, W, H) {
    const P = plaza();
    if (!T) return false;
    gone = 0;
    at += dt;
    const K = T.car;
    if (part === 'come') {
      // идва отляво, завърта се и спира с гръб
      const k = Math.min(1, at / 1.3),
        e = 1 - (1 - k) ** 2.4,
        yaw = 1.5 * (1 - ease(0.35, 0.95, k)),
        was = K.root.position.x;
      K.root.position.set(-8 * (1 - e), 0, -0.6 * (1 - e));
      K.root.rotation.y = yaw + Math.sin(Math.min(1, k * 1.05) * Math.PI) * 0.12;
      K.spin(Math.abs(K.root.position.x - was));
      K.setSteer(-0.4 * (1 - ease(0.7, 1, k)));
      K.body.rotation.z = Math.sin(k * Math.PI) * 0.06;
      K.brake(k > 0.55 ? 1 : 0);
      if (k === 1) {
        part = S.dataset.part = 'wait';
        at = 0;
        snd.sweep(700, 300, 1.2, 0.3, 0.12);
      }
    } else if (part === 'wait') {
      const k = calm ? 0 : Math.exp(-at * 4) * Math.sin(at * 14);
      K.root.position.set(0, 0, 0);
      K.root.rotation.y = 0;
      K.body.rotation.set(k * 0.03, 0, 0);
      K.brake(0);
      // от време на време нещо вътре мърда
      const m = at % 2.6;
      if (!calm && at > 1 && m < 0.34) T.pose(Math.abs(Math.sin(m * 28)) * 0.035, 0, 0);
      else T.pose(0, 0, 0);
      T.arm.visible = false;
    } else if (part === 'open') opening();
    else if (T.did) {
      const a = at - BANG;
      T.arm.rotation.z = Math.sin(a * 2.2) * 0.02;
    }
    now += dt;
    gramps();
    if (T.bits.length && T.fly(Math.min(dt, 0.034)) > 3 && Math.random() < 0.3) snd.beep(2400 + Math.random() * 900, 0.05, 0.018, 'triangle');

    // камерата: докато идва, е по-далече; преди отварянето се доближава
    const near = part === 'come' ? 0 : part === 'wait' ? ease(0, 0.9, at) : 1,
      as = W / H,
      d = (4.9 - near * 1.45) * Math.max(1, 2.16 / as), // на по-тесен екран е по-далече, за да се вижда и дядото
      p = new THREE.Vector3(0.62, 0.98 - near * 0.06, -1.35 - d),
      q = new THREE.Vector3(0.02, 0.52 + 0.1 * (1 - near), -1.1);
    T.root.updateMatrixWorld(true);
    cam.fov = 30;
    cam.aspect = as;
    cam.position.copy(T.root.localToWorld(p));
    cam.lookAt(T.root.localToWorld(q));
    cam.setViewOffset(W, H, W * (0.17 - 0.045 * near), H * -0.04, W, H); // вляво до колата стои дядото
    cam.updateProjectionMatrix();
    const was = P.car?.root.visible;
    if (P.car) P.car.root.visible = false;
    P.scene.add(T.root);
    P.R.toneMappingExposure = 1.12;
    P.R.render(P.scene, cam);
    P.scene.remove(T.root);
    if (P.car) P.car.root.visible = was;
    return true;
  }
  mark();
  return { open, frame, mark };
}
