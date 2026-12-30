// Ranked 1 срещу 1: екранът с ранга, търсенето, двубоят, резултатът и световната класация. Правилата са в server/rank.js
import { Net } from './net.js';
import { carOf, RKFIN } from './cars.js';
import { save, store, admin, tuneOf, upOf, money } from './store.js';
import { tidyName, tidyRank } from './tidy.js';
import { acc, pass } from './account.js';
import { STAGES } from './track.js';
import { badge, tintOf } from './badge.js';
import { t } from './lang.js';
import { RANKS, LOSS, rankOf, change, coinsFor, apply, roll, seasonOf, seasonEnd, STAGES as TIMES } from '../server/rank.js';

const WAIT = 20; // сек: после пита дали да е срещу компютър
const nameOf = pts => RANKS[rankOf(pts)].id;
const sign = d => (d > 0 ? '+' + d : d < 0 ? '−' + -d : '±0');

// Рангът на телефона; без интернет и той минава в новия месец
const real = () => (save.rk ||= tidyRank(null)); // при отваряне го е прегледал tidy()
// admin.rk: рангът за проба. С него се кара като без акаунт, затова истинският и топ 100 не се променят
export const mine = () => admin.rk || real();
const user = () => (admin.rk ? '' : acc.uid);
// i: ранг, null е истинският; how: '' от началото му, 'near' една победа до следващия, 'end' с награда от миналия сезон
export function trial(i, how = '') {
  if (i === null) return (admin.rk = null);
  const s = seasonOf(Date.now()),
    next = RANKS[i + 1];
  return (admin.rk = {
    ...tidyRank({ pts: how === 'near' && next ? next.at - 10 : RANKS[i].at, s: how === 'end' ? s - 1 : s, w: 12, l: 5, best: i, warn: 1 }),
    try: i,
    how,
  });
}
const keep = q => {
  const m = mine();
  Object.assign(m, { pts: q.pts, s: q.s, w: q.w, l: q.l, best: Math.max(m.best, q.best) });
  store();
};
// Пуснат ли е Ranked. Докато не е, вижда го само админ
export const ranks = () => admin.on;
// Акаунтът на автора има всички награди от Ranked, без да е админ; познава се по отпечатъка на имейла
const OWNER = '75c2b0ef4a3e8fa96e7e05fdbe9a239145231b20a556a69b3474277c61d3fb2e';
let seen = '',
  owner = false;
export function prizes() {
  const m = (acc.uid && acc.email ? acc.email : '').trim().toLowerCase();
  if (m !== seen) {
    seen = m;
    owner = false;
    if (m)
      crypto.subtle
        ?.digest('SHA-256', new TextEncoder().encode(m))
        .then(b => (owner = m === seen && [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') === OWNER))
        .catch(() => {});
  }
  return ranks() || owner;
}
export const unlocked = i => owner || !!real().all || real().best >= i;
// Рангът, който другите виждат; -1: още не е карал Ranked
export const shown = () => (!ranks() || mine().best < 0 ? -1 : rankOf(mine().pts));

// A: помощните функции от main.js; O: връзката и стаята от online.js
export function ranked(A, O) {
  const { $, el, btn, row, snd } = A;
  let ready = false, // сървърът вече знае кой съм
    find = null, // { t0, ask }: търся от t0, след ask секунди питам за компютър
    last = null, // последният резултат: { win, d, was, pts, coins, bot, why, same }
    bot = null, // { stage } докато карам срещу компютър
    told = 0, // номерът на състезанието, за което вече казах времето си
    pos = 0,
    note = '',
    gift = null,
    list = null,
    page = '',
    line = null, // редът за връзката
    clock = 0;

  const up = () => ready && O.net?.open;
  const say = x => {
    note = x;
    if (line) line.textContent = x;
  };
  const show = (name, ...n) => {
    page = name;
    clearInterval(clock);
    O.title('Ranked');
    O.view(...n.filter(Boolean));
    $('duo-rows').scrollTop = 0;
  };

  // --- връзка: започва още с отварянето на екрана, защото безплатният сървър се буди бавно
  async function link() {
    if (O.net) return;
    if (navigator.onLine === false) return say(t('Няма връзка със сървъра. Провери интернета и пробвай пак.'));
    const q = await O.info(),
      here = A.mode === 'duo' || A.mode === 'rank' || A.mode === 'race' || A.mode === 'result';
    if (O.net || !here) return;
    if (!q.url) return say(t(q.off ? 'Няма връзка със сървъра. Провери интернета и пробвай пак.' : 'Ranked работи в приложението.'));
    say(t('Свързвам се…'));
    const n = new Net(q.url, (e, d) => {
      if (O.net === n) got(e, d);
    });
    O.plug(n);
    if (!(await n.connect())) {
      if (O.net === n) {
        O.plug(null);
        say(t('Няма връзка със сървъра. Провери интернета и пробвай пак.'));
        if (find) stop();
      }
      return;
    }
    if (O.net === n) hello();
  }
  async function hello() {
    const q = mine(),
      n = O.net;
    if (q.live) {
      // последният двубой е прекъснат по средата: с акаунт го е отчел сървърът, без акаунт го отчитам тук
      if (!user()) keep(apply(q, -Math.min(q.pts, q.live), false));
      q.live = 0;
      store();
    }
    let tok = '';
    if (user())
      try {
        tok = await pass();
      } catch {
        if (O.net === n) {
          O.hangUp();
          say(t('Няма връзка със сървъра. Провери интернета и пробвай пак.'));
        }
        return;
      }
    if (O.net === n) n.raw({ t: 'rkin', tok, no: q.no, name: save.opt.name || '', me: { pts: q.pts, s: q.s, w: q.w, l: q.l, best: q.best } });
  }

  function got(e, d) {
    if (e === 'state') return say(t('Събуждам сървъра. След почивка това отнема до минута. Минаха {0} сек.', d));
    if (e === 'rkme') {
      const q = mine();
      ready = true;
      pos = d.pos;
      say('');
      keep(d.q);
      if (d.q.gift) {
        if (d.q.gift.s > q.got) {
          q.got = d.q.gift.s;
          save.coins += d.q.gift.coins;
          gift = d.q.gift;
          store();
          snd.coins();
        }
        O.net.raw({ t: 'rkgift', s: d.q.gift.s });
      }
      if (q.pend) {
        O.net.raw({ t: 'rkbot', late: 1, ...q.pend });
        q.pend = null;
        store();
      }
      if (find) ask();
      else if (A.mode === 'duo' && page === 'home') home();
      return;
    }
    if (e === 'rkbad') {
      if (d.why === 'NET') {
        O.hangUp();
        ready = false;
        if (find) stop();
        say(t('Рангът ти не се отваря в момента. Пробвай пак след малко.'));
      }
      return;
    }
    if (e === 'rktop') {
      list = d;
      pos = d.pos;
      if (page === 'top') top();
      return;
    }
    if (e === 'rkoff') {
      O.empty();
      A.end();
      search(t('Съперникът се отказа преди старта. Търся друг.'));
      return;
    }
    if (e === 'rkend') {
      keep(d.q);
      if (d.bot) return; // сметнато е и тук, веднага след финала
      mine().live = 0;
      store();
      last = { ...d, pts: d.q.pts };
      if (A.mode === 'result' && A.play?.o.rank) A.result();
      else if (A.mode === 'race' && A.play?.o.rank && !A.play.me.r.done) A.hud.say(t(d.win ? 'Победа!' : 'Загуба'), 3);
      return;
    }
    if (e === 'lost') {
      ready = false;
      if (O.room) return O.signal(e, d);
      O.plug(null);
      if (find) {
        say(t('Връзката прекъсна.'));
        return link();
      }
      if (A.mode === 'duo') say(t('Връзката прекъсна.'));
      return;
    }
    if (e === 'room') find = null;
    O.signal(e, d);
  }

  // --- екрани ---
  function open(msg = '') {
    A.end();
    if (O.room || (O.net && !ready)) O.hangUp();
    if (O.net) O.net.raw({ t: 'rkstop' });
    find = bot = null;
    if (!O.net) ready = false;
    note = msg;
    A.plaza.show(save.car, tuneOf(save.car));
    home();
    link();
  }
  // Лентата до следващия ранг. from: колко точки е имал преди; тогава лентата се мести пред очите му, спечеленото свети, загубеното е червено
  function meter(pts, from = pts) {
    const i = rankOf(pts),
      next = RANKS[i + 1],
      at = q => (next ? Math.max(0, Math.min(1, (q - RANKS[i].at) / (next.at - RANKS[i].at))) : 1) * 100,
      a = at(from),
      b = at(pts),
      w = el('div', 'rkbar' + (a === b ? '' : b > a ? ' plus' : ' minus')),
      d = el('u');
    w.style.setProperty('--a', a + '%');
    w.style.setProperty('--b', b + '%');
    d.style.left = Math.min(a, b) + '%';
    d.style.setProperty('--d', Math.abs(b - a) + '%');
    w.style.setProperty('--tint', tintOf(i));
    w.append(el('i'), d, el('em', '', next ? `${pts} / ${next.at}` : money(pts)));
    return w;
  }
  function home() {
    const s = seasonOf(Date.now()),
      q = roll(mine(), s),
      i = rankOf(q.pts),
      next = RANKS[i + 1],
      days = Math.max(1, Math.ceil((seasonEnd(s) - Date.now()) / 864e5));
    const big = el('div', 'rkme'),
      tx = el('div'),
      side = el('div', 'rkside');
    tx.append(
      el('b', 'rkname', RANKS[i].id),
      el('span', '', next ? t('{0} точки, още {1} до {2}', q.pts, next.at - q.pts, next.id) : t('{0} точки', money(q.pts))),
      meter(q.pts),
      el(
        'span',
        'dim',
        [t('Победи {0}, загуби {1}', q.w, q.l), pos ? t('{0} място в света', pos) : '', t(days === 1 ? 'Сезонът свършва днес' : 'Сезонът свършва след {0} дни', days)]
          .filter(Boolean)
          .join(' · '),
      ),
    );
    big.append(badge(i, 7), tx);
    const go = btn('go red', t('Търси съперник'), () => {
      A.full();
      snd.tick();
      if (!user() && !mine().warn) return warn();
      search();
    });
    const pay = el('small');
    pay.append(el('i', 'coin'), t('победа {0}', money(RANKS[i].win)));
    go.append(pay);
    go.classList.add('tall');
    side.append(
      go,
      btn('bt', t('Топ 100'), () => {
        snd.tick();
        top();
      }),
    );
    big.append(side);
    const name = el('input');
    Object.assign(name, { type: 'text', maxLength: 10, value: save.opt.name || '', placeholder: t('Без име'), autocomplete: 'off', spellcheck: false });
    name.setAttribute('aria-label', t('Прякор'));
    name.onchange = () => {
      name.value = save.opt.name = tidyName(name.value);
      store();
      if (up()) hello();
    };
    name.onkeydown = e => {
      e.stopPropagation();
      if (e.key === 'Enter') name.blur();
    };
    line = el('p', 'dim', note);
    line.setAttribute('role', 'status');
    let won = null;
    if (gift) {
      won = el('p', 'rkgift');
      won.append(el('i', 'coin'), t('Награда за сезона, {0}: +{1}', RANKS[gift.rank].id, money(gift.coins)));
      gift = null;
    }
    const two = el('div', 'rktwo');
    two.append(
      row(t('Прякор'), t('Виждат го всички. Без истинско име.'), name),
      row(
        t('Твоята кола'),
        t('Карат се истинските скорости и части.'),
        btn('bt', t(carOf(save.car).name), () => {
          snd.tick();
          A.garage('duo');
        }),
      ),
    );
    // всички рангове: от колко точки са, колко носи победата и коя боя отключват
    const steps = el('div', 'rksteps');
    RANKS.forEach((r, k) => {
      const d = el('button', k === i ? 'on' : k > q.best && k > i ? 'off' : ''),
        c = el('small'),
        f = RKFIN[k];
      c.append(el('i', 'coin'), money(r.win));
      const p = el('i', 'dot');
      if (f) p.style.backgroundImage = `linear-gradient(115deg, ${f.c} 25%, ${f.e} 55%, ${f.c} 80%)`;
      d.append(badge(k, 2.6), el('b', '', r.id), el('span', '', t('{0} т.', money(r.at))), c, p);
      d.onclick = () => {
        snd.tick();
        A.rank.view(k, () => {
          A.go('duo');
          home();
        });
      };
      steps.append(d);
    });
    if (admin.rk) line.append(el('b', '', t('Проба от админ: истинският ти ранг не се променя.')));
    show('home', won, big, steps, two, line);
  }
  function warn() {
    show(
      'warn',
      el('h2', '', t('Караш без акаунт')),
      el('p', '', t('Рангът ти ще стои само на този телефон: смениш ли го или изчистиш браузъра, изчезва. Няма да влезеш и в световната класация.')),
      (() => {
        const w = el('div', 'inline');
        w.append(
          btn('go red', t('Направи акаунт'), () => {
            snd.tick();
            O.hangUp();
            A.profile();
          }),
          btn('go white', t('Карай без акаунт'), () => {
            snd.tick();
            mine().warn = 1;
            store();
            search();
          }),
        );
        return w;
      })(),
    );
  }
  const stop = () => {
    find = null;
    O.net?.raw({ t: 'rkstop' });
    if (A.mode === 'duo') home();
  };
  const ask = () => O.net.raw({ t: 'rkfind', cls: carOf(save.car).cls, eng: upOf(save.car).e });
  function search(msg = '') {
    find = { t0: performance.now(), ask: WAIT };
    note = msg;
    look();
    if (up()) ask();
    else link();
  }
  function look() {
    const n = el('b', 'rkclock', '0:00'),
      w = el('div', 'inline'),
      head = el('h2', '', t('Търся съперник')),
      tx = el('p', '', ''),
      sec = () => Math.floor((performance.now() - find.t0) / 1000);
    line = el('p', 'dim', note);
    line.setAttribute('role', 'status');
    let asked = null;
    const draw = () => {
      if (!find) return;
      const s = sec(),
        q = s >= find.ask;
      n.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      if (q === asked) return;
      asked = q;
      if (q) snd.tick();
      head.textContent = q ? t('Засега няма друг играч') : t('Търся съперник');
      tx.textContent = q
        ? mine().pts >= RANKS[3].at
          ? t('Можеш да чакаш или да караш срещу Grandpa Pencho. На твоя ранг той носи монети, но не и точки.')
          : t('Можеш да чакаш или да караш срещу Grandpa Pencho за половината точки и монети.')
        : t('Първо търся човек с твоя ранг и с близка кола, после всеки, който чака.');
      w.replaceChildren(
        ...(q
          ? [
              btn('go red', t('Срещу компютъра'), () => {
                A.full();
                snd.tick();
                duel();
              }),
              btn('go white', t('Чакам още'), () => {
                snd.tick();
                find.ask = sec() + WAIT;
                draw();
              }),
            ]
          : []),
        btn('bt', t('Откажи'), () => {
          snd.tick();
          stop();
        }),
      );
    };
    const top = el('div', 'rkfind');
    top.append(badge(rankOf(mine().pts), 5), n);
    show('find', top, head, tx, w, line);
    draw();
    clock = setInterval(draw, 250);
  }
  function top() {
    const box = el('div', 'rktop');
    if (!list) box.append(el('p', '', t('Момент…')));
    else if (!list.on) box.append(el('p', '', t('Класацията още не е включена.')));
    else if (!list.list.length) box.append(el('p', '', t('Още никой няма точки този месец. Бъди първи.')));
    else
      list.list.forEach((q, i) => {
        const d = el('div', q.me ? 'me' : '');
        d.append(el('b', '', i + 1), badge(rankOf(q.p), 1.7), el('span', '', q.n), el('em', '', money(q.p)));
        box.append(d);
      });
    show(
      'top',
      el('h2', '', t('Топ 100 този месец')),
      !user() ? el('p', 'dim', t('В класацията влизат само играчи с акаунт.')) : pos > 100 ? el('p', 'dim', t('Ти си на {0} място.', money(pos))) : null,
      box,
    );
    if (page === 'top' && !top.t) {
      top.t = setTimeout(() => {
        top.t = 0;
      }, 5000);
      if (up()) O.net.raw({ t: 'rktop' });
    }
  }

  // --- срещу човек ---
  // Двамата са намерени: кой срещу кого, на кое трасе и за колко
  function versus() {
    const R = O.room.rank,
      him = [...O.room.men.values()][0],
      st = STAGES.find(s => s.id === R.stage),
      box = el('div', 'rkvs'),
      man = (name, pts, car) => {
        const d = el('div');
        d.append(badge(rankOf(pts), 5), el('b', '', name), el('span', '', `${nameOf(pts)}, ${pts}`), el('span', 'dim', car ? t(carOf(car).name) : '…'));
        return d;
      };
    box.append(man(save.opt.name || t('Ти'), mine().pts, save.car), el('em', '', 'VS'), man(R.foe.name, R.foe.pts, him?.car));
    show(
      'vs',
      box,
      el('h2', '', t(st.name)),
      el('p', '', t('Победа {0} точки и {1} монети. Загуба {2} точки и {3} монети.', sign(R.win), money(coinsFor(mine().pts, true)), sign(R.loss), LOSS)),
    );
  }
  // Домакинът пуска сам, щом другият се е представил
  function begin(v) {
    if (O.room.rank.go) return;
    O.room.rank.go = true;
    snd.coins();
    if (v) setTimeout(O.start, 2600);
  }
  const live = () => {
    // тръгнахме: ако изляза оттук нататък, губя
    mine().live = Math.max(1, -O.room.rank.loss);
    last = null;
    store();
    O.net?.raw({ t: 'rkgo' });
  };
  function done(run, time) {
    if (told === run || !time) return;
    told = run;
    O.net?.raw({ t: 'rkdone', time });
  }

  // --- срещу компютър ---
  function duel() {
    const L = Object.keys(TIMES),
      stage = L[Math.floor(Math.random() * L.length)],
      p = mine().pts;
    find = null;
    clearInterval(clock);
    if (up()) O.net.raw({ t: 'rkstop' });
    bot = { stage, on: false };
    last = null;
    A.duel({ stage, lvl: Math.min(2, rankOf(p)), pay: [coinsFor(p, true, true), coinsFor(p, false, true)] });
  }
  // Състезанието е пред очите ми: започва да се брои
  function started() {
    if (!bot) return;
    bot.on = true;
    if (up()) O.net.raw({ t: 'rkbot', on: 1 });
    else bot.late = true;
  }
  function botDone(win, time) {
    if (!bot) return;
    const b = bot,
      q = mine(),
      was = q.pts,
      r = { win: win ? 1 : 0, time: time || 0, stage: b.stage };
    bot = null;
    if (!b.on) return;
    const d = change(was, win, 0, true);
    keep(apply(q, d, win));
    last = { win: r.win, d, was, pts: q.pts, coins: coinsFor(was, win, true), bot: 1 };
    if (up() && !b.late) O.net.raw({ t: 'rkbot', ...r });
    else q.pend = r;
    store();
  }

  // --- резултат ---
  // Какво стана с ранга; сложено под класирането
  function verdict() {
    if (!last) return null;
    const a = rankOf(last.was),
      b = rankOf(last.pts),
      w = el('div', 'rkend' + (last.win ? ' up' : '')),
      tx = el('div');
    tx.append(
      el('b', '', a === b ? RANKS[b].id : b > a ? t('Нов ранг: {0}!', RANKS[b].id) : t('Падаш в {0}', RANKS[b].id)),
      meter(last.pts, last.seen ? last.pts : last.was),
      el(
        'span',
        '',
        last.same
          ? t('Днес вече карахте 5 пъти един срещу друг, затова точките спират до утре.')
          : last.bot && last.d === 0 && last.win
            ? t('Нагоре се стига само с победи срещу хора.')
            : t('{0} точки, имаш {1}', sign(last.d), money(last.pts)),
      ),
    );
    w.append(badge(b, 4), tx);
    const q = last; // резултатът може да се нарисува пак, докато другият финишира: лентата се мести само веднъж
    setTimeout(() => (q.seen = 1), 2200);
    return w;
  }
  // Качих се: [от, на], но само веднъж за всеки двубой
  function rose() {
    if (!last || last.told) return null;
    last.told = 1;
    const a = rankOf(last.was),
      b = rankOf(last.pts);
    return b > a ? [a, b] : null;
  }
  const buttons = () => [
    btn('go white', t('Търси пак'), () => {
      A.full();
      snd.tick();
      O.leave();
      search();
    }),
    btn('bt', 'Ranked', () => {
      snd.tick();
      open();
    }),
    btn('bt', t('Излез'), () => A.home()),
  ];
  return {
    open,
    search,
    versus,
    begin,
    live,
    done,
    started,
    botDone,
    verdict,
    rose,
    buttons,
    top,
    back() {
      // от „Топ 100“, предупреждението или търсенето се връща в Ranked, а оттам към онлайн
      if (page === 'home') return false;
      open();
      return true;
    },
    get last() {
      return last;
    },
    get page() {
      return page;
    },
    reset() {
      ready = false;
      find = null;
      clearInterval(clock);
    },
  };
}
