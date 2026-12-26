// Екранът на един ранг: щитът, наградите и колата в неговата боя. При нов ранг: старият щит се чупи, новият се сглобява, а боята му залива колата
import { badgeSvg, TINTS } from './badge.js';
import { RKFIN, RKRIM } from './cars.js';
import { admin, save, store, money, tuneOf } from './store.js';
import { mine, unlocked } from './ranked.js';
import { rankOf, RANKS } from '../server/rank.js';
import { t } from './lang.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  part = (T, a, b) => clamp((T - a) / (b - a)), // каква част от времето между a и b е минала
  out = k => 1 - (1 - k) ** 3,
  inn = k => k ** 3,
  back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; // минава малко отвъд и се връща
// Кога какво става, в секунди
const CRACK = [0.55, 0.82, 1.08],
  BOOM = 1.32,
  MAKE = 1.68,
  WHOLE = 2.4,
  LEFT = 3.0, // щитът се мести наляво и колата се показва
  POUR = 3.35,
  NAME = 4.0,
  END = 5;

// Случайни, но винаги същите числа
const rnd = n => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
// Парчетата на щита в неговите координати (0 до 100): десет лъча от средата, всеки счупен на две
const RAYS = 11,
  SH = [];
{
  const ang = k => ((k + 0.7 * (rnd(k % RAYS) - 0.5)) / RAYS) * 2 * Math.PI,
    at = (k, r) => [50 + Math.cos(ang(k)) * r, 52 + Math.sin(ang(k)) * r],
    mid = k => 17 + 13 * rnd((k % RAYS) + 40),
    bend = k => {
      const a = ang(k) + 0.55 * (rnd((k % RAYS) + 20) - 0.5); // лъчът се чупи по средата
      return [50 + Math.cos(a) * mid(k), 52 + Math.sin(a) * mid(k)];
    };
  for (let k = 0; k < RAYS; k++) {
    SH.push([at(k, 0), bend(k), bend(k + 1)]);
    SH.push([bend(k), at(k, 95), at(k + 1, 95), bend(k + 1)]);
  }
  for (const [i, s] of SH.entries()) {
    const n = i % 2 ? [s[0], s[3], at((i - 1) / 2 + 0.5, 42)] : s; // средата му е върху щита, а не извън него
    s.c = [n.reduce((a, p) => a + p[0], 0) / 3, n.reduce((a, p) => a + p[1], 0) / 3];
    s.a = Math.atan2(s.c[1] - 52, s.c[0] - 50);
    s.r = [rnd(i + 80), rnd(i + 160), rnd(i + 240)];
  }
}

export function rankScreen(A) {
  const { $, el, btn, snd, plaza, calm } = A,
    cv = $('k-fx'),
    g = cv.getContext('2d'),
    pics = {};
  let T = 0,
    from = -1, // старият ранг, -1: само разглеждам
    i = 0,
    leave = null,
    text = false,
    dim = -1;

  const pic = (k, p) =>
    (pics[k + p] ||= (() => {
      const m = new Image();
      m.src = 'data:image/svg+xml,' + encodeURIComponent(badgeSvg(k, 560, p));
      return m;
    })());
  const ready = k =>
    Promise.all(
      ['l', 'r', 'c', 'b', ''].map(p =>
        pic(k, p)
          .decode()
          .catch(() => {}),
      ),
    );

  // Слага боята или джантите на ранга върху избраната кола, както го прави гаражът
  const paint = () => ({ paint: RKFIN[i].c, fin: RKFIN[i].id }),
    rims = () => ({ rim: RKRIM[i].id, rimF: RKRIM[i].id }),
    worn = q => Object.keys(q).every(k => tuneOf(save.car)[k] === q[k]);
  function wear(q) {
    save.tune[save.car] = { ...tuneOf(save.car), ...q };
    store();
    snd.coins();
    write();
  }
  // Надписите и бутоните
  function write() {
    const r = RANKS[i],
      q = mine(),
      has = from >= 0 || admin.on || unlocked(i),
      left = r.at - q.pts,
      tx = $('k-txt'),
      pay = el('p', 'k-pay');
    pay.append(el('i', 'coin'), t('победа {0}', money(r.win)), el('i', 'coin'), t('край на сезона {0}', money(r.end)));
    tx.replaceChildren(
      ...[
        from >= 0 ? el('p', 'k-new', t('Нов ранг')) : null,
        el('h2', '', r.id),
        el(
          'p',
          '',
          from >= 0
            ? t('Отключи боята и джантите му')
            : has
              ? i === rankOf(q.pts)
                ? t('Твоят ранг')
                : t('Боята и джантите са твои')
              : t('Още {0} точки', money(Math.max(0, left))),
        ),
        pay,
      ].filter(Boolean),
    );
    tx.style.setProperty('--t', TINTS[i][1]);
    const put = (c, q, a, z) => {
        const b = btn(c, worn(q) ? z : a, () => wear(q));
        b.disabled = worn(q);
        return b;
      },
      B =
        from >= 0
          ? [put('go red', { ...paint(), ...rims() }, t('Сложи всичко'), t('Сложени са'))]
          : [put('go red', paint(), t('Сложи тази боя'), t('Сложена е')), put('go red', rims(), t('Сложи джантите'), t('Сложени са'))];
    $('k-btn').replaceChildren(...(has ? B : []), ...(from >= 0 ? [btn('go white', t('Продължи|ранг'), () => close())] : []));
    [...$('k-tabs').children].forEach((x, k) => x.setAttribute('aria-pressed', k === i));
  }
  function open() {
    A.go('rank');
    $('rank').classList.toggle('rise', from >= 0);
    $('k-txt').style.opacity = $('k-btn').style.opacity = 0;
    text = false;
  }
  function close() {
    snd.tick();
    snd.revOff?.();
    plaza().car?.flood(-1, 9);
    plaza().show(save.car, tuneOf(save.car));
    leave?.();
  }
  const dress = () => plaza().show(save.car, { ...tuneOf(save.car), ...paint(), ...rims() });

  // Разглеждане на ранг k; done връща на предишния екран
  async function view(k, done) {
    i = k;
    from = -1;
    leave = done;
    dress();
    $('k-tabs').replaceChildren(
      ...RANKS.map((r, n) => {
        const b = el('button');
        b.innerHTML = badgeSvg(n);
        b.setAttribute('aria-label', r.id);
        b.onclick = () => {
          if (n === i) return;
          snd.tick();
          i = n;
          dress();
          write();
          T = calm ? END : WHOLE;
        };
        return b;
      }),
    );
    T = calm ? END : WHOLE; // само крилата се разперват
    plaza().face(-0.8);
    open();
    write();
    for (let n = 0; n < RANKS.length; n++) ready(n);
  }
  // Нов ранг: от a на b
  async function up(a, b, done) {
    await Promise.all([ready(a), ready(b)]);
    from = a;
    i = b;
    leave = done;
    plaza().show(save.car, tuneOf(save.car));
    plaza().face(-0.95);
    T = calm ? END : 0;
    open();
    snd.hush(true); // двигателите от състезанието мълчат
    write();
    if (calm) dress();
  }
  // Докосване: направо в края
  function skip() {
    if (from < 0 || T >= END) return false;
    T = END;
    snd.forge();
    plaza().car?.flood(-1, 9);
    dress();
    return true;
  }

  // --- рисуване ---
  let W = 1,
    H = 1,
    K = 1;
  // Точка от щита в екранни координати се получава с превод към левия му горен ъгъл; s: височина в пиксели
  const put = (m, x, y, s) => g.drawImage(m, x - (s * 1.077) / 2, y - s / 2, s * 1.077, s);
  function wing(p, x, y, s, k) {
    if (k <= 0) return;
    const q = p === 'r' ? 1 : -1,
      u = s / 104,
      px = x + q * 17 * u,
      py = y + 2 * u;
    g.save();
    g.translate(px, py);
    g.rotate(q * (1 - k) * 1.5);
    g.scale(0.25 + 0.75 * k, 0.25 + 0.75 * k);
    g.translate(-px, -py);
    g.globalAlpha = clamp(k * 3);
    put(pic(i, p), x, y, s);
    g.restore();
  }
  function shards(k, x, y, s, fly) {
    const u = s / 104,
      X = v => x + (v - 50) * u,
      Y = v => y + (v - 48) * u,
      m = pic(k, k === from ? '' : 'b');
    for (const q of SH) {
      const f = fly(q);
      if (f.a <= 0) continue;
      const cx = X(q.c[0]),
        cy = Y(q.c[1]);
      g.save();
      g.globalAlpha = f.a;
      g.translate(cx + f.x * s, cy + f.y * s);
      g.rotate(f.w);
      g.scale(f.s, f.s * f.t);
      g.translate(-cx, -cy);
      g.beginPath();
      q.forEach((p, n) => (n ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))));
      g.clip();
      put(m, x, y, s);
      g.restore();
    }
  }
  // Пукнатините са само върху самия щит
  function cracks(x, y, s) {
    const u = s / 104,
      grow = CRACK.reduce((a, c) => a + out(part(T, c, c + 0.12)), 0) / 3;
    if (!grow) return;
    g.save();
    g.globalCompositeOperation = 'source-atop';
    g.lineCap = g.lineJoin = 'round';
    for (const [w, c] of [
      [2.6, 'rgba(24,4,9,.8)'],
      [0.9, '#fffaf0'],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = w * u;
      g.beginPath();
      SH.forEach((q, n) => {
        if (n % 2 || rnd(n + 7) > grow * 1.3) return;
        // от средата към ръба, на зигзаг
        const L = [],
          far = SH[n + 1][1],
          k = clamp(grow * 1.5 - 0.5 * rnd(n));
        for (const [a, b] of [
          [q[0], q[1]],
          [q[1], [q[1][0] + (far[0] - q[1][0]) * 0.55, q[1][1] + (far[1] - q[1][1]) * 0.55]],
        ])
          for (let m = 0; m < 4; m++) {
            const f = m / 4,
              z = m ? (rnd(n * 9 + m + L.length) - 0.5) * 6 : 0;
            L.push([a[0] + (b[0] - a[0]) * f - ((b[1] - a[1]) / 20) * z * 0.6, a[1] + (b[1] - a[1]) * f + ((b[0] - a[0]) / 20) * z * 0.6]);
          }
        L.slice(0, 1 + Math.round(k * (L.length - 1))).forEach((p, m) => g[m ? 'lineTo' : 'moveTo'](x + (p[0] - 50) * u, y + (p[1] - 48) * u));
      });
      g.stroke();
    }
    g.restore();
  }
  function sparks(x, y, s, age, n, life, tint, seed, pow = 1) {
    if (age <= 0 || age >= life) return;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    for (let k = 0; k < n; k++) {
      const a = rnd(k + seed) * 6.283,
        v = (0.35 + 1.3 * rnd(k + seed + 300)) * pow * s,
        l = life * (0.45 + 0.55 * rnd(k + seed + 600)),
        f = 1 - age / l;
      if (f <= 0) continue;
      const pos = q => {
        const d = (v * (1 - Math.exp(-q * 2.6))) / 2.6;
        return [x + Math.cos(a) * d * 1.7, y + Math.sin(a) * d * 1.3 + 0.42 * s * q * q];
      };
      const [x1, y1] = pos(age),
        [x0, y0] = pos(Math.max(0, age - 0.045));
      g.strokeStyle = k % 3 ? tint : '#fff6e0';
      g.globalAlpha = f;
      g.lineWidth = (0.006 + 0.012 * rnd(k + seed + 900)) * s * f + 0.5;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    }
    g.restore();
  }
  function light(x, y, s, k, tint) {
    if (k <= 0) return;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.translate(x, y);
    g.rotate(T * 0.22);
    const c = g.createRadialGradient(0, 0, s * 0.12, 0, 0, s * 1.05);
    c.addColorStop(0, tint + '66');
    c.addColorStop(1, tint + '00');
    g.fillStyle = c;
    g.globalAlpha = k;
    g.beginPath();
    for (let n = 0; n < 11; n++) {
      const a = (n / 11) * 6.283,
        w = 0.1 + 0.07 * Math.sin(n * 2.3 + T);
      g.moveTo(0, 0);
      g.lineTo(Math.cos(a - w) * s * 1.05, Math.sin(a - w) * s * 1.05);
      g.lineTo(Math.cos(a + w) * s * 1.05, Math.sin(a + w) * s * 1.05);
    }
    g.fill();
    g.restore();
  }
  function ring(x, y, s, k, tint) {
    if (k <= 0 || k >= 1) return;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = tint;
    g.globalAlpha = (1 - k) * 0.8;
    g.lineWidth = s * 0.07 * (1 - k) + 1;
    g.beginPath();
    g.arc(x, y, s * (0.3 + 1.5 * out(k)), 0, 6.283);
    g.stroke();
    g.restore();
  }

  const cue = (t0, was, fn) => was < t0 && T >= t0 && fn();
  // Един кадър; w и h са в точките на играта, d е плътността на екрана
  function frame(dt, w, h, d) {
    K = Math.min(2, d);
    if (cv.width !== Math.round(w * K) || cv.height !== Math.round(h * K)) {
      cv.width = Math.round(w * K);
      cv.height = Math.round(h * K);
    }
    W = w;
    H = h;
    const was = T,
      rise = from >= 0,
      tint = TINTS[i][1];
    T += dt;
    if (rise && was < END) {
      CRACK.forEach((c, n) => cue(c, was, () => (snd.crack(0.5 + n * 0.25), A.buzz(15))));
      cue(BOOM, was, () => (snd.shatter(), A.buzz(60)));
      cue(MAKE, was, () => snd.sweep(300, 2600, 1.2, 0.65, 0.28));
      cue(WHOLE, was, () => (snd.forge(), A.buzz(40)));
      cue(POUR - 0.45, was, () => snd.rev(save.car, true));
      cue(NAME, was, () => snd.hit(0.8));
      const k = part(T, POUR, POUR + 1.15);
      plaza().car?.flood(k > 0 && T < END ? i : -1, 3 - 6.3 * k);
      if (k >= 1 && !text) dress();
      cue(END, was, () => (plaza().car?.flood(-1, 9), dress()));
    }
    // фонът: при чупенето е тъмен, после се отваря към колата
    const n = rise ? 0.9 * part(T, 0, 0.25) * (1 - out(part(T, LEFT, LEFT + 0.7))) : 0;
    if (Math.abs(n - dim) > 0.004 || (n === 0 && dim)) $('rank').style.setProperty('--dim', (dim = n).toFixed(3));
    // надписите
    const seen = rise ? out(part(T, NAME, NAME + 0.22)) : 1,
      tx = $('k-txt').style;
    tx.opacity = seen;
    tx.transform = `translateX(-50%) scale(${1 + 0.7 * (1 - seen)})`;
    const btns = rise ? part(T, END - 0.3, END) : 1;
    $('k-btn').style.opacity = btns;
    $('k-btn').style.pointerEvents = btns < 0.5 ? 'none' : '';
    text = rise && T >= POUR + 1.15;

    g.setTransform(K, 0, 0, K, 0, 0);
    g.clearRect(0, 0, W, H);
    const go = rise ? out(part(T, LEFT, LEFT + 0.6)) : 1,
      x = W * (0.5 - 0.255 * go),
      y = H * (0.5 - (rise ? 0.17 : 0.105) * go),
      s = H * (0.64 - (rise ? 0.12 : 0.13) * go);
    if (rise && T < BOOM) {
      const a = back(part(T, 0, 0.35)),
        j = inn(part(T, 0.35, BOOM)) * 0.022 * s;
      const sx = x + Math.sin(T * 91) * j,
        sy = y + Math.sin(T * 77 + 1) * j;
      if (a > 0) {
        put(pic(from, ''), sx, sy, s * (0.6 + 0.4 * a));
        cracks(sx, sy, s);
      }
      return;
    }
    if (rise) {
      const e = T - BOOM,
        ox = W * 0.5,
        oy = H * 0.5,
        os = H * 0.64;
      if (e < 1.1)
        shards(from, ox, oy, os, q => {
          const v = 0.8 + 1.5 * q.r[0],
            z = 1 - Math.exp(-e * 2.4);
          return {
            x: Math.cos(q.a) * v * z * 0.95,
            y: Math.sin(q.a) * v * z * 0.7 + 0.75 * e * e,
            w: (q.r[1] - 0.5) * 11 * e,
            s: 1 + q.r[2] * 0.35 * z,
            t: Math.cos(e * (3 + 7 * q.r[2])),
            a: 1 - part(e, 0.45, 1.05),
          };
        });
      sparks(ox, oy, os, e, 70, 1.25, TINTS[from][1], 0, 1.35);
      ring(ox, oy, os, part(e, 0, 0.55), TINTS[from][0]);
    }
    if (!rise || T >= WHOLE) {
      const e = T - WHOLE,
        breath = 0.985 + 0.015 * Math.sin(T * 1.9),
        lift = calm ? 1 : clamp(back(part(e, 0.04, 0.6)), 0, 1.12) * breath,
        hit = rise ? 0.1 * (1 - out(part(e, 0, 0.3))) : 0;
      light(x, y, s * 1.35, part(e, 0, 0.4), tint);
      wing('l', x, y, s, lift);
      wing('r', x, y, s, lift);
      const c = out(part(e, 0.35, 0.65));
      if (i === RANKS.length - 1 && c > 0) {
        g.save();
        g.globalAlpha = c;
        put(pic(i, 'c'), x, y - (1 - c) * s * 0.5, s);
        g.restore();
      }
      put(pic(i, 'b'), x, y, s * (1 + hit));
      if (rise) {
        ring(x, y, s, part(e, 0, 0.6), tint);
        sparks(x, y, s, e, 54, 1.1, tint, 1000, 1.1);
      }
    } else if (T >= MAKE) {
      const k = part(T, MAKE, WHOLE);
      shards(i, x, y, s, q => {
        const f = 1 - inn(clamp(k * 1.25 - 0.25 * q.r[0])),
          v = 1.1 + 0.9 * q.r[1];
        return {
          x: Math.cos(q.a + f * 0.9) * v * f,
          y: Math.sin(q.a + f * 0.9) * v * f * 0.8,
          w: (q.r[2] - 0.5) * 7 * f,
          s: 1 + 0.5 * f,
          t: 1,
          a: clamp((1 - f) * 4),
        };
      });
    }
    // двата проблясъка: счупването и сглобяването
    const fl = rise ? 0.5 * (1 - part(T, BOOM, BOOM + 0.28)) * (T >= BOOM) + 0.35 * (1 - part(T, WHOLE, WHOLE + 0.3)) * (T >= WHOLE) : 0;
    if (fl > 0.005) {
      g.fillStyle = `rgba(255,250,240,${fl.toFixed(3)})`;
      g.fillRect(0, 0, W, H);
    }
  }
  $('rank').querySelector('.back').onclick = () => {
    if (!skip()) close();
  };
  return { view, up, skip, frame };
}
