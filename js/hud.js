// Екранът по време на каране: място, обиколка, скорост, турбо, карта, бутони
import { clamp } from './race.js';
import { money } from './store.js';
import { pace } from './units.js';
import { jobs, jobText, jobPart, jobPay, nearJob } from './goals.js';
import { t as tr, dec } from './lang.js';

const $ = i => document.getElementById(i);
export const clock = (t, d = 1) => {
  const q = Math.round(t * 10 ** d) / 10 ** d;
  return `${Math.floor(q / 60)}:${dec((q % 60).toFixed(d).padStart(3 + d, '0'))}`;
}; // първо закръгля, за да няма 0:60,0
export const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; // 1:07
const pop = (e, c) => {
  e.classList.remove(c);
  void e.offsetWidth;
  e.classList.add(c);
};

// Очертание на трасето в правоъгълник w на h; връща точките и функция за място на кола
export function outline(P, w, h, pad = 6) {
  let x0 = 1e9,
    x1 = -1e9,
    z0 = 1e9,
    z1 = -1e9;
  const n = P.closed ? P.n : P.n;
  for (let i = 0; i < n; i++) {
    x0 = Math.min(x0, P.x[i]);
    x1 = Math.max(x1, P.x[i]);
    z0 = Math.min(z0, P.z[i]);
    z1 = Math.max(z1, P.z[i]);
  }
  const turn = !P.closed && (x1 - x0) / w < (z1 - z0) / h; // дългите трасета лягат хоризонтално
  const A = turn ? z1 - z0 : x1 - x0,
    B = turn ? x1 - x0 : z1 - z0,
    k = Math.min((w - 2 * pad) / A, (h - 2 * pad) / B);
  const at = (x, z) =>
    turn
      ? [(w - A * k) / 2 + (z - z0) * k, (h - B * k) / 2 + (x - x0) * k]
      : [w - ((w - A * k) / 2 + (x - x0) * k), h - ((h - B * k) / 2 + (z - z0) * k)];
  const pts = [];
  for (let i = 0; i < n; i += 3) pts.push(at(P.x[i], P.z[i]));
  if (P.closed) pts.push(pts[0]);
  return { at, pts };
}

export class Hud {
  constructor(input) {
    this.input = input;
    this.e = Object.fromEntries(
      [
        'jobs',
        'joblist',
        'jobtab',
        'done',
        'cb',
        'cbn',
        'cbt',
        'pos',
        'of',
        'win',
        'l1',
        'l2',
        'dl',
        'spd',
        'gear',
        'msg',
        'big',
        'boost',
        'fill',
        'map',
        'near',
        'cop',
        'arr',
        'whl',
        'spoke',
        'gas',
        'brk',
        'both',
        'flash',
        'hint',
        'race',
        'fps',
        'kfill',
        'gapup',
      ].map(k => [k, $('r-' + k)]),
    );
    this.txt = {};
    this.until = 0;
    this.frames = [];
    // С палец върху газта няма click, затова се хваща самото докосване
    this.e.jobs.addEventListener('pointerdown', e => {
      e.preventDefault();
      this.drawer(!this.dr);
    });
    this.e.jobs.onclick = e => {
      if (!e.detail) this.drawer(!this.dr);
    };
    this.e.hint.addEventListener('pointerdown', () => this.note('', 0));
  }

  // Мисиите между колите: чекмедже най-горе. В началото се показва за малко, после се прибира само; отваря се и се затваря с докосване
  drawer(open, till = Infinity) {
    this.dr = open;
    this.drT = till;
    this.e.jobs.classList.toggle('open', open);
    this.e.jobs.setAttribute('aria-expanded', open);
    if (open) {
      if (this.txt.hint) this.note('', 0);
      this.jobT = 0;
      this.jobRows();
    }
    this.crowd();
  }
  jobRows() {
    // докъде е стигнала всяка мисия в сегашното каране
    const L = jobs(),
      W = this.play.watch,
      box = this.e.joblist;
    while (box.children.length < L.length) {
      const r = document.createElement('span');
      r.className = 'job';
      r.append(document.createElement('span'), document.createElement('em'));
      box.append(r);
    }
    L.forEach((j, i) => {
      const r = box.children[i],
        q = jobPart(j, W),
        a = jobText(j),
        b = q.part > 0 ? q.text : '+' + money(jobPay(j));
      if (r.firstChild.textContent !== a) r.firstChild.textContent = a;
      if (r.lastChild.textContent !== b) r.lastChild.textContent = b;
      r.style.setProperty('--v', q.part.toFixed(3));
      r.classList.toggle('ok', q.part >= 1);
    });
  }
  // Дръжката на чекмеджето: най-близката до края мисия, докъде е стигнала и синя лента. Мръдне ли напред, светва
  tab() {
    const q = nearJob(this.play.watch, this.play.traffic.score, this.job),
      [, say, em] = this.e.jobtab.children;
    if (q.id !== this.job) say.textContent = q.say;
    if (em.textContent !== q.text) {
      em.textContent = q.text;
      if (q.id === this.job && q.part > this.part && !/^(dist|drive|free|clean|anti|fast|score|big\d)/.test(q.id)) pop(this.e.jobtab, 'up');
    }
    this.job = q.id;
    this.part = q.part;
    this.e.jobtab.style.setProperty('--v', q.part.toFixed(3));
  }
  crowd() {
    this.e.race.classList.toggle('hinted', !!this.txt.hint || !!this.dr);
  } // горе има табелка: другите надписи слизат под нея

  set(k, v) {
    if (this.txt[k] !== v) {
      this.txt[k] = v;
      this.e[k].textContent = v;
    }
  }

  // Нареждане на бутоните според размера на екрана и настройката за завиване
  layout() {
    const z = this.input.zones(),
      e = this.e,
      put = (n, r) => Object.assign(n.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }),
      st = this.input.opt.steer;
    e.race.style.setProperty('--pad', this.input.opt.pad || 1);
    put(e.arr, z.arrows);
    put(e.gas, z.gas);
    put(e.brk, z.brake);
    put(e.both, z.both);
    put(e.boost, z.boost);
    put(e.flash, z.flash);
    put(e.whl, { x: z.wheel.x - z.wheel.r, y: z.wheel.y - z.wheel.r, w: z.wheel.r * 2, h: z.wheel.r * 2 });
    e.arr.hidden = st !== 'arrows' && !(st === 'tilt' && !this.input.tiltOn);
    e.whl.hidden = st !== 'wheel';
    e.flash.hidden = !this.input.road;
    e.boost.hidden = e.both.hidden = this.input.road; // между колите няма турбо и плъзгане
    e.race.classList.toggle('bigp', this.input.opt.pad > 1.05); // при големи бутони камерата е до паузата, за да не опира в турбото
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    e.race.classList.toggle('high', !!this.input.road && this.input.q.st + rem * 8.1 > z.flash.y); // при волан и най-големи бутони мястото не стига за поредицата
    // скоростта стои между завиването и спирачката, а ако там е тясно, се смалява
    const from = e.arr.hidden ? (e.whl.hidden ? (e.flash.hidden ? 0 : z.flash.x + z.flash.w) : z.wheel.x + z.wheel.r) : z.arrows.x + z.arrows.w,
      room = z.brake.x - from - 12,
      wide = e.spd.parentNode.offsetWidth || 150,
      up = room < wide * (this.input.opt.pad > 1.05 ? 0.75 : 0.5),
      k = up ? 0.8 : Math.min(1, room / wide),
      half = (wide * k) / 2,
      box = e.spd.parentNode.style,
      road = this.input.road;
    // няма ли място между бутоните, застава вляво над завиването (или до фаровете), а не върху колата
    box.left =
      (up
        ? (road ? z.flash.x + z.flash.w : this.input.q.sl + 2) + 8 + half
        : Math.min(z.brake.x - 6 - half, Math.max(from + 6 + half, this.input.q.W / 2))) + 'px';
    box.scale = k;
    const dx = z.flash.x + z.flash.w + 8 - z.wheel.x,
      arc = z.wheel.y - Math.sqrt(Math.max(0, z.wheel.r ** 2 - dx * dx)); // до фаровете слиза, колкото позволява воланът
    box.marginBottom = up
      ? this.input.q.H -
        (road ? (e.whl.hidden ? z.flash.y + z.flash.h : Math.min(arc, z.brake.y) + 16) : e.arr.hidden ? z.wheel.y - z.wheel.r : z.arrows.y) -
        6 +
        'px'
      : '';
    e.flash.classList.toggle('big', st === 'tilt' && this.input.tiltOn);
  }

  open(play, hint) {
    this.play = play;
    this.txt = {};
    this.set('msg', '');
    this.set('big', '');
    this.until = 0;
    this.teach();
    this.note(hint || '', 7);
    this.e.race.classList.remove('fin');
    this.e.race.classList.toggle('road', (this.input.road = !!play.traffic));
    this.e.near.replaceChildren();
    this.e.race.classList.toggle('slip', !!play.slide || !!play.trial);
    this.e.race.classList.toggle('learn', !!play.learn);
    this.e.jobs.hidden = !play.traffic;
    this.e.cop.hidden = !play.police;
    this.e.race.classList.toggle('chase', !!play.police);
    this.e.race.classList.toggle('demo', !!play.demo);
    this.stars = -1;
    this.won = [];
    this.plate();
    this.job = null;
    this.set('win', '');
    this.set('dl', ''); // разликата с призрака от миналото каране
    this.set('of', '');
    this.drawer(false);
    this.e.cb.classList.remove('on');
    const c = this.e.map,
      d = Math.min(2, devicePixelRatio || 1),
      w = c.clientWidth || 130,
      h = c.clientHeight || 92;
    c.width = w * d;
    c.height = h * d;
    this.m = { ...outline(play.P, w, h, 9), w, h, d };
    const b = (this.m.bg = document.createElement('canvas'));
    b.width = c.width;
    b.height = c.height;
    const x = b.getContext('2d');
    x.scale(d, d);
    x.lineJoin = x.lineCap = 'round';
    for (const [lw, col] of [
      [6.5, 'rgba(20,26,40,.72)'],
      [3, 'rgba(251,245,241,.92)'],
    ]) {
      x.lineWidth = lw;
      x.strokeStyle = col;
      x.beginPath();
      this.m.pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...p));
      x.stroke();
    }
    this.mapT = 0;
    this.layout();
  }

  // Табелка най-горе: съвет, мисии или спечелена награда
  note(text, till, title) {
    this.txt.hint = text;
    this.hintT = till;
    const b = document.createElement('b');
    b.textContent = title || '';
    this.e.hint.replaceChildren(...(title ? [b, text] : [text]));
    this.crowd();
    this.e.hint.classList.toggle('gold', !!title);
  }
  award(a) {
    this.drawer(false);
    (this.won ||= []).push(a);
    if (this.won.length === 1) this.plate();
  }
  // Зелена лента точно на мястото на мисията горе, на един ред, за да не пречи на пътя. Ако са няколко, излизат една след друга
  plate() {
    const a = this.won[0],
      box = this.e.done;
    clearTimeout(this.plT);
    if (!a) return box.replaceChildren();
    const n = document.createElement('div'),
      mk = (tag, x) => {
        const e = document.createElement(tag);
        e.textContent = x;
        return e;
      },
      pay = mk('em', '+' + money(a.coins + (a.extra || 0)));
    n.className = a.big ? 'big' : '';
    n.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><path d="M13.5 25l7.500 7.500L35 17.500"/></svg>';
    const c = document.createElement('i');
    c.className = 'coin';
    pay.prepend(c);
    n.append(mk('span', a.big ? tr('{0} точки!', money(a.big)) : a.day ? tr('Задачата за деня е готова') : a.text), pay);
    box.replaceChildren(n);
    this.plT = setTimeout(
      () => {
        this.won.shift();
        this.plate();
      },
      a.big ? 4200 : 3400,
    );
  }

  // Обучението: какво да се натисне сега; светят нужните бутони
  teach(text = '', i, n, look = []) {
    this.note(text, 1e9, text ? tr('Стъпка {0} от {1}', i, n) : '');
    for (const k of ['gas', 'brk', 'both', 'arr', 'whl', 'boost']) this.e[k].classList.toggle('look', look.includes(k));
  }
  taught(part) {
    this.e.hint.style.setProperty('--v', part.toFixed(2));
  }

  say(t, d = 1.1) {
    this.e.msg.className = '';
    this.set('msg', t);
    this.until = this.play ? this.play.t + d : 0;
  }
  // пътният знак: при блокада стрелката сочи дупката (0 направо, -90 наляво, 90 надясно), при шипове (null) са три остриета
  aim(turn, on) {
    if (!this.way || this.e.msg.className !== 'sign') return;
    if (!on) {
      this.way = false;
      this.until = this.play.t;
      return;
    }
    this.until = this.play.t + 0.3;
    const g = this.e.msg.querySelector('svg');
    if (g) g.style.transform = `rotate(${turn}deg)`;
  }
  sign(t, turn, d) {
    this.way = false;
    this.say(t, d);
    this.e.msg.className = 'sign';
    const s = document.createElement('span');
    s.innerHTML = `<svg viewBox="0 0 24 24"><path d="${turn === null ? 'M2 20h20M4 16l3-10 3 10M9 16l3-12 3 12M14 16l3-10 3 10' : 'M12 21V5M5 11.5 12 4.500l7 7'}"/></svg>`;
    s.firstChild.style.transform = `rotate(${turn || 0}deg)`;
    this.e.msg.prepend(s);
  }
  big(t) {
    this.set('big', t);
    pop(this.e.big, 'pop');
    clearTimeout(this.bt);
    if (t === tr('Давай!')) this.bt = setTimeout(() => this.set('big', ''), 900);
  }
  got() {
    pop(this.e.boost, 'got');
  }
  boosted() {
    pop(this.e.boost, 'got');
  }
  topLap(t, pay) {
    this.say(tr('Нов рекорд. {0}', clock(t, 2)) + (pay ? ', +' + pay : ''), 2.8);
  }
  lap(l, of, t, best) {
    if (l < of) this.say(l === of - 1 ? tr('Последна обиколка. {0}', clock(t, 2)) : best ? tr('{0}, най-бърза', clock(t, 2)) : clock(t, 2), 2.2);
  }
  // gate: мина между две коли и точките и от двете са двойни
  near(pts, combo, hair, gate) {
    const n = document.createElement('div');
    n.innerHTML = '<b></b><span></span>';
    n.classList.toggle('gate', !!gate);
    n.firstChild.textContent = '+' + money(pts);
    n.lastChild.textContent = gate
      ? tr('Между две коли')
      : hair
        ? combo > 1
          ? tr('На косъм, {0} поред', combo)
          : tr('На косъм')
        : combo > 1
          ? tr('Наблизо, {0} поред', combo)
          : tr('Наблизо');
    this.e.near.replaceChildren(n);
    this.got();
  }
  // Мина на косъм, но под 200 км/ч: без точки, с ясна причина
  slow() {
    const n = document.createElement('div');
    n.className = 'slow';
    n.textContent = tr('Точки само над 200 км/ч');
    this.e.near.replaceChildren(n);
  }
  // Полицията: точки за блъснат полицай или мината блокада
  // coin: числото е в монети, а не в точки
  bonus(pts, text, coin) {
    const n = document.createElement('div');
    n.className = 'gate';
    n.innerHTML = '<b></b><span></span>';
    n.firstChild.textContent = '+' + money(pts);
    n.lastChild.textContent = text;
    if (coin) n.firstChild.insertAdjacentHTML('afterend', '<i class="coin"></i>');
    this.e.near.replaceChildren(n);
    this.got();
  }
  star() {
    pop(this.e.cop.querySelector('p'), 'cop-up');
  }
  cops(p, m) {
    const Q = p.police,
      e = this.e.cop,
      [a, b, c, st, hold] = e.children;
    if (this.stars !== Q.star) {
      this.stars = Q.star;
      st.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 1.800l3.100 6.500 7.100.9-5.200 4.900 1.300 7.100L12 17.800 5.700 21.200 7 14.100 1.800 9.200l7.100-.9z"/></svg>'.repeat(5);
      [...st.children].forEach((x, i) => x.classList.toggle('on', i <= Q.star));
    }
    const on = Q.bust > 0.03 && !m.done;
    hold.classList.toggle('on', on);
    if (on) {
      hold.lastChild.firstChild.style.transform = `scaleX(${Q.bust.toFixed(3)})`;
      const s = tr(Q.bust > 0.12 ? 'Дай назад и ги заобиколи!' : 'Задържат те!'); // съветът е над лентата, за да не застъпва точките
      if (hold.firstChild.textContent !== s) hold.firstChild.textContent = s;
    }
    // светлината на колите зад теб, долу на екрана
    const behind = Q.list.filter(o => o.st !== 'out').sort((x, y) => x.n - y.n);
    [a, b, c].forEach((x, i) => {
      const q = behind[i],
        k = q && q.d < -3.5 && q.d > -75 && !m.done ? clamp(1.15 + q.d / 70, 0.12, 1) : 0;
      x.style.opacity = (k * (0.35 + 0.65 * Math.max(Q.fr || 0, Q.fb || 0))).toFixed(2);
      if (!k) return;
      x.style.transform = `translateX(${(clamp((m.l - q.l) * 5.5, -42, 42)).toFixed(1)}vw) scale(${(0.6 + 0.6 * k).toFixed(2)})`;
      x.classList.toggle('cop-r', (Q.fr || 0) > (Q.fb || 0));
    });
  }
  // Прибрана серия в нивото за плъзгане
  bank(pts, lost) {
    const n = document.createElement('div');
    n.innerHTML = '<b></b><span></span>';
    n.firstChild.textContent = '+' + money(pts);
    n.lastChild.textContent = lost ? tr('Стена: серията свърши, точките остават') : tr('Прибрани');
    this.e.near.replaceChildren(n);
  }
  finish(place, text) {
    this.e.race.classList.add('fin');
    this.set('msg', '');
    this.set('big', text || tr(place ? ['Победа!', 'Втори!', 'Трети!', 'Четвърти!', 'Пети!', 'Шести!', 'Седми!', 'Осми!'][place - 1] : 'Край!'));
    pop(this.e.big, 'pop');
  }

  update(now, dt) {
    const p = this.play,
      m = p.me.r,
      e = this.e,
      i = this.input,
      held = i.held || {};
    e.race.classList.toggle('hood', p.view === 2 && !m.done); // върху светъл капак цифрите имат тъмна сянка отзад
    e.race.classList.toggle('cab', p.view === 3 && !m.done && !m.wreck); // отвътре скоростта е на таблото
    this.set('spd', String(pace(Math.abs(m.sp) * 3.6)));
    this.set('gear', tr(m.sp < -0.5 ? 'назад' : ['', '1-ва', '2-ра', '3-та', '4-та', '5-а', '6-а'][m.gear]));
    if (p.police) this.cops(p, m);
    if (p.traffic) {
      e.flash.classList.toggle('rdy', !m.done && !!p.traffic.aim(m)); // свети, когато колата отпред ще го види
      this.set('pos', money(p.traffic.score));
      // над 200 км/ч и насрещно; до знака пише и защо е двойно
      this.set('of', p.traffic.k > 1 && !m.done ? '×' + p.traffic.k : '');
      const why = p.traffic.k > 1 ? tr(p.traffic.wrong ? (p.traffic.k > 2 ? 'над 200 км/ч и насрещно' : 'насрещно') : 'над 200 км/ч') : '';
      if (e.of.dataset.why !== why) e.of.dataset.why = why;
      const left = p.traffic.left;
      e.cb.classList.toggle('on', left > 0);
      if (left > 0) {
        this.set('cbn', '×' + p.traffic.combo);
        e.cbt.style.transform = `scaleX(${left.toFixed(3)})`;
      }
      this.set('l1', p.police ? mmss(p.police.t) : tr('{0} км', dec((p.traffic.dist / 1000).toFixed(1))));
      this.set('l2', p.best ? tr('Рекорд {0}', money(p.best)) : '');
    } else if (p.slide) {
      const L = p.slide;
      this.set('pos', money(L.score));
      const c = L.coins();
      this.set('win', money(Math.min(p.cap, c[0] + c[1])));
      this.set('l1', clock(Math.max(0, L.of ? L.time - Math.max(0, p.t) : p.t))); // без край времето върви напред
      this.set('l2', p.best ? tr('Рекорд {0}', money(p.best)) : '');
      e.cb.classList.toggle('on', L.left > 0);
      if (L.left > 0) {
        this.set('cbn', '×' + L.k);
        e.cbt.style.transform = `scaleX(${L.left.toFixed(3)})`;
      }
    } else {
      const o = p.order(),
        k = o.indexOf(p.me);
      if (p.trial)
        this.set('pos', clock(Math.max(0, p.mark()[0]), 1)); // голямото число е времето на тази обиколка
      else {
        this.set('pos', String(k + 1));
        this.set('of', '/' + o.length);
        this.set('win', o.length > 1 && !p.learn ? money(p.prize(k + 1)) : ''); // толкова носи мястото, ако финишира така
      }
      this.set(
        'l1',
        p.laps
          ? tr('Обиколка {0} от {1}', clamp((p.me.lap ?? 0) + 1, 1, p.laps), p.laps)
          : tr('Още {0} км', dec(Math.max(0, (p.goal - m.S) / 1000).toFixed(1))),
      );
      this.set('l2', p.trial ? (p.o.vs ? `${p.o.vs.name || tr('Приятел')} ${clock(p.o.vs.time, 2)}` : tr('Рекорд {0}', clock(p.trial.time, 2))) : clock(Math.max(0, p.t)));
      if ((this.gapT = (this.gapT || 0) - dt) < 0) {
        // разликата с призрака, пет пъти в секунда
        this.gapT = 0.2;
        const q = p.spirit && !p.spirit.off && !m.done && p.t > 0.5 ? p.spirit.gap(...p.mark()) : null;
        this.set('dl', q === null ? '' : (q > 0 ? '+' : '−') + dec(Math.abs(q).toFixed(2)));
        e.dl.classList.toggle('up', q < 0);
      }
    }
    const f = m.boost.toFixed(3);
    if (this.f !== f) {
      this.f = f;
      e.fill.style.transform = e.kfill.style.transform = `scaleX(${f})`;
    }
    e.boost.classList.toggle('rdy', m.boost > 0.14);
    e.boost.classList.toggle('on', !!m.burn);
    for (const [k, v] of [
      ['gas', held.g],
      ['brk', held.b],
      ['both', held.both],
      ['flash', held.h],
    ])
      e[k].classList.toggle('dn', !!v);
    e.arr.classList.toggle('l', !!held.l);
    e.arr.classList.toggle('r', !!held.r);
    if (i.opt.steer === 'wheel') e.spoke.style.transform = `rotate(${(-i.out.s * 110).toFixed(1)}deg)`;
    if (this.until && p.t > this.until) {
      this.set('msg', '');
      this.until = 0;
    }
    if (p.t > 0 && !m.done && !this.until)
      this.set(
        'msg',
        p.slide
          ? p.slide.sum > 20
            ? `+${money(Math.round(p.slide.sum / 10) * 10)}${p.slide.rim ? '  ' + tr('По ръба') : ''}`
            : ''
          : m.dr
            ? tr('Плъзгане')
            : m.draft > 0.5
              ? tr('Въздушна струя')
              : '',
      );
    if (this.txt.hint && p.t > this.hintT) this.note('', 0);
    if (this.dr) {
      if (p.t > this.drT) this.drawer(false);
      else if ((this.jobT -= dt) < 0) {
        this.jobT = 0.25;
        this.jobRows();
      }
    }
    if (p.traffic && (this.tabT = (this.tabT || 0) - dt) < 0) {
      this.tabT = 0.2;
      this.tab();
    }
    if (!p.traffic && (this.mapT -= dt) < 0) {
      this.mapT = 0.07;
      this.drawMap();
    }
    if (this.fps) {
      this.frames.push(now);
      while (this.frames[0] < now - 1000) this.frames.shift();
      this.set('fps', tr('{0} к/с, {1}', this.frames.length, this.fps()));
    } else this.set('fps', '');
  }

  drawMap() {
    const { bg, d, at } = this.m,
      x = this.e.map.getContext('2d'),
      p = this.play;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, bg.width, bg.height);
    x.drawImage(bg, 0, 0);
    x.scale(d, d);
    const dot = (r, a, b) => {
      const [X, Y] = at(r.x, r.z);
      x.fillStyle = a;
      x.beginPath();
      x.arc(X, Y, b, 0, 7);
      x.fill();
    };
    for (const k of p.cars)
      if (!k.me && !k.r.out) {
        dot(k.r, '#26060f', 4);
        dot(k.r, '#8fb2f2', 2.9);
      }
    if (p.spirit?.c.root.visible) {
      dot(p.spirit.r, '#26060f', 3.6);
      dot(p.spirit.r, '#ffe2a6', 2.5);
    }
    dot(p.me.r, '#f3e9ea', 5.2);
    dot(p.me.r, '#ffb21e', 3.8);
  }
}
