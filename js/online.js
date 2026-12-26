// „С приятели“: стая с код от четири цифри, до петима на пистата. Домакинът избира трасето и пуска старта
import { Net } from './net.js';
import { Play, NAMES, crew } from './play.js';
import { STAGES } from './track.js';
import { CARS, carOf, rivalsFor, fair } from './cars.js';
import { save, store, tuneOf, upOf } from './store.js';
import { tidyTune, tidyName } from './tidy.js';
import { opened } from './goals.js';
import { ranked, mine as myRank, shown as myBadge } from './ranked.js';
import { badge } from './badge.js';
import { RANKS, rankOf, coinsFor, LOSS } from '../server/rank.js';
import { t } from './lang.js';

export const DUO = STAGES.filter(s => s.mode === 'laps' || s.mode === 'race');
export const SEATS = 5;
const VER = 10; // версия на уговорката между телефоните: с различна не могат да се карат заедно
const NONET = 'Няма връзка със сървъра. Провери интернета и пробвай пак.';
const RULES = { eq: 'Равни', real: 'Истински' }; // равни: всички коли са с класа на най-бързата, частите не важат
const BOTS = ['Без|места', 'Лесно', 'Средно', 'Трудно']; // колко са трудни компютърните съперници, които заемат празните места
const LATE = 30000; // след толкова домакинът може да пусне ново състезание, макар че някой още кара
const MUTE = 5000; // който не се представи дотогава, е със стара версия

// A: помощните функции на екраните от main.js
export function online(A) {
  const { $, el, btn, seg, row, snd } = A;
  let net = null,
    room = null,
    asked = 0,
    where = 'hub', // hub: избор между двете; friends: стаите; rank: Ranked
    last = '';
  // room: { code, you, host, men: Map място -> { name, car, tune, v }, at: кога е дошъл всеки, set: { stage, rule, bots }, run: състезанието, on: кара ли се }
  // run: { no, me: заредил съм, ready: кои са заредили, rest: на кои телефонът е заспал, in: кои са в състезанието, still: кои още карат, till: докога се чакат,
  //   boss: този от каращите, чийто телефон кара компютърните съперници и дава старта; term: колко пъти се е сменял,
  //   at и by: „Давай!“ по часовника на този, който го е дал; zero: същото по моя часовник }
  // Домакинът избира в стаята, но може и да не кара (дошъл е по-късно), затова boss е отделно

  async function info() {
    const q = new URLSearchParams(location.search).get('server');
    if (q) return { url: q };
    if (!info.v)
      try {
        const r = await fetch('server.json', { cache: 'no-store', signal: AbortSignal.timeout?.(8000) });
        info.v = r.ok ? await r.json() : {};
      } catch {
        return { off: true };
      } // без мрежа: следващия път пита пак
    return info.v;
  }
  const view = (...n) => {
    $('duo-rows').replaceChildren(...n);
    if (A.mode !== 'duo') A.go('duo');
  };
  const title = x => {
    $('duo-t').textContent = x;
    $('duo-link').hidden = !room || !!room.rank;
  };
  const hangUp = () => {
    const n = net;
    RK.reset();
    net = room = null;
    if (n) {
      n.raw({ t: 'leave' });
      n.close();
    }
  };
  const nameOf = id => room?.men.get(id)?.name || t('Играч {0}', id + 1);
  const allowed = id => (DUO.some(s => s.id === id && opened(id)) ? id : (DUO.find(s => opened(s.id)) || DUO[0]).id); // трасе, което мога да пусна
  const isHost = () => room && room.you === room.host;
  const hi = () => ({ name: save.opt.name || '', car: save.car, tune: tuneOf(save.car), v: VER, rk: myBadge() });

  // --- онлайн: Ranked или с приятели ---
  function hub() {
    A.end();
    hangUp();
    typing = false;
    where = 'hub';
    asked++;
    A.plaza.show(save.car, tuneOf(save.car));
    title(t('Онлайн'));
    const q = myRank(),
      box = el('div', 'hub'),
      tile = (pic, name, sub, fn) => {
        const b = el('button'),
          tx = el('span');
        tx.append(el('b', '', name), el('small', '', sub));
        b.append(pic, tx);
        b.onclick = () => {
          A.full();
          snd.tick();
          fn();
        };
        return b;
      },
      two = el('span', 'pals');
    two.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="currentColor"><circle cx="34" cy="34" r="15"/><circle cx="68" cy="38" r="12"/><path d="M6 84c0-18 11-30 28-30s28 12 28 30z"/><path d="M68 84h27c0-16-10-27-26-27-4 0-7 1-10 2 6 6 9 15 9 25z"/></g></svg>';
    box.append(
      tile(badge(rankOf(q.pts), 6), 'Ranked', `${RANKS[rankOf(q.pts)].id}, ${t('{0} точки', q.pts)}. ${t('Един срещу един с непознат.')}`, () => rank()),
      tile(two, t('С приятели'), t('До петима в стая с код или линк.'), () => open()),
    );
    view(box);
  }
  const rank = msg => {
    where = 'rank';
    typing = false;
    asked++;
    RK.open(msg);
  };
  const oops = msg => (where === 'rank' ? RK.open(msg) : open(msg));

  // --- вход ---
  async function open(msg = '') {
    where = 'friends';
    A.end();
    hangUp();
    A.plaza.show(save.car, tuneOf(save.car));
    const note = msg ? [el('p', '', msg)] : [],
      my = ++asked;
    typing = false;
    title(t('С приятели'));
    view(...note, el('p', '', t('Момент…')));
    const q = await info();
    if (my !== asked || A.mode !== 'duo') return; // междувременно е отишъл другаде
    if (q.off)
      return view(
        el('p', '', t(NONET)),
        btn('go white', t('Пробвай пак'), () => {
          snd.tick();
          open();
        }),
      );
    if (!q.url) {
      const l = el('a', 'go blue link');
      if (q.app) {
        l.href = q.app;
        l.target = '_blank';
        l.rel = 'noopener';
        l.append(el('span', '', t('Отвори приложението')));
      }
      return view(
        ...note,
        el('p', '', t('С приятели се кара в приложението: оттук страницата не може да се свърже с другите телефони.')),
        q.app ? l : btn('go red', t('Всички режими'), () => A.solo()),
      );
    }
    const w = el('div', 'inline'),
      name = el('input');
    w.append(
      btn('go blue', t('Направи стая'), () => {
        A.full();
        snd.tick();
        make();
      }),
      btn('go white', t('Влез с код'), () => {
        A.full();
        snd.tick();
        keypad();
      }),
    );
    if (last)
      w.append(
        btn('bt', t('Пак в стая {0}', last), () => {
          A.full();
          snd.tick();
          join(last);
        }),
      );
    Object.assign(name, {
      type: 'text',
      maxLength: 10,
      value: save.opt.name || '',
      placeholder: t('Без име'),
      autocomplete: 'off',
      spellcheck: false,
    });
    name.setAttribute('aria-label', t('Твоето име'));
    name.onchange = () => {
      save.opt.name = tidyName(name.value);
      name.value = save.opt.name;
      store();
    };
    name.onkeydown = e => {
      e.stopPropagation();
      if (e.key === 'Enter') name.blur();
    };
    view(
      ...note,
      el('p', '', t('Един прави стая и праща кода или линка на другите. До 5 души на пистата. Който прави стаята, избира трасето и пуска старта.')),
      w,
      row(t('Твоето име'), '', name),
      row(
        t('Твоята кола'),
        '',
        btn('bt', t(carOf(save.car).name), () => {
          snd.tick();
          A.garage('duo');
        }),
      ),
    );
  }

  async function dial(then) {
    // свързване със сървъра, после then()
    const tx = el('p', '', t('Свързвам се…')),
      my = ++asked;
    hangUp();
    title(t('С приятели'));
    view(
      tx,
      btn('bt', t('Откажи'), () => open()),
    );
    const q = await info();
    if (my !== asked || A.mode !== 'duo') return;
    if (!q.url || navigator.onLine === false) return open(t(NONET));
    const n = (net = new Net(q.url, (e, d) => {
      if (net === n) signal(e, d, tx);
    }));
    if (!(await n.connect())) {
      if (net === n) open(t(NONET));
      return;
    }
    if (net === n) then();
  }
  const make = () => dial(() => net.raw({ t: 'make' }));
  const join = code => dial(() => net.raw({ t: 'join', code }));
  async function invited(code) {
    if (/^\d{4}$/.test(code) && (await info()).url) {
      A.go('duo');
      join(code);
    }
  }

  let typing = false; // отворен е екранът за код: „Назад“ връща в „С приятели“
  function keypad(code = '') {
    typing = true;
    const slots = el('div', 'code'),
      keys = el('div', 'abc'),
      put = c => {
        code = c;
        snd.tick();
        if (code.length === 4) join(code);
        else keypad(code);
      };
    for (let i = 0; i < 4; i++) slots.append(el('b', i === code.length ? 'cur' : '', code[i] || ''));
    for (const c of '1234567890') {
      const b = el('button', '', c);
      b.onclick = () => put(code + c);
      keys.append(b);
    }
    const del = el('button', 'del', t('Изтрий'));
    del.onclick = () => {
      snd.tick();
      code ? keypad(code.slice(0, -1)) : open();
    };
    slots.append(del);
    view(el('p', '', t('Кодът от приятеля ти:')), slots, keys);
  }
  async function share() {
    snd.tick();
    const text = t('Ела да караме в „Sixth Gear“. Стая {0}', room.code),
      url = `${location.origin}${location.pathname}?s=${room.code}`,
      b = $('duo-link').firstChild;
    try {
      if (navigator.share) return await navigator.share({ text, url });
      await navigator.clipboard.writeText(`${text} ${url}`);
      b.textContent = t('Копирано');
      setTimeout(() => {
        b.textContent = t('Прати линк');
      }, 1600);
    } catch {
      /* отказано */
    }
  }
  $('duo-link').onclick = share;

  // --- съобщения ---
  function signal(e, d, tx) {
    if (e === 'state') {
      tx.textContent = t('Сървърът се буди. След почивка първото свързване чака около минута. Минаха {0} сек.', d);
      return;
    }
    if (e === 'none') {
      last = '';
      return open(t('Няма стая с такъв код. Провери цифрите.'));
    }
    if (e === 'busy') return open(t('Стаята е пълна, вече сте петима.'));
    if (e === 'full') return open(t('Сървърът е пълен. Пробвай след малко.'));
    if (e === 'room') {
      const o = save.opt;
      const men = d.men.filter(i => i !== d.you),
        now = performance.now();
      room = {
        code: d.code,
        you: d.you,
        host: d.host,
        men: new Map(men.map(i => [i, null])),
        at: new Map(men.map(i => [i, now])),
        rank: d.rank || null, // Ranked: { stage, foe, win, loss }
        set: d.rank ? { stage: d.rank.stage, rule: 'real', bots: 0 } : { stage: allowed(o.duo), rule: o.rule, bots: o.bots },
        run: null,
        on: false,
      };
      if (!d.rank) last = d.code;
      net.follow(d.host, d.you);
      net.send('hi', hi());
      net.sync();
      snd.coins();
      setTimeout(again, MUTE + 100);
      return lobby();
    }
    if (e === 'lost') {
      const why = t('Връзката прекъсна.');
      net = null;
      if (!A.play?.net || A.mode === 'wait') return oops(why);
      room = null;
      A.play.alone(why);
      return shown();
    }
    if (!room) return;
    if (e === 'come') {
      room.men.set(d.id, null);
      room.at.set(d.id, performance.now());
      setTimeout(again, MUTE + 100);
      net.to(d.id, 'hi', hi());
      if (isHost()) net.to(d.id, 'set', { ...room.set, on: room.on, run: free() ? undefined : { no: room.run.no, still: [...room.run.still] } });
      snd.tick();
      return again();
    }
    if (e === 'gone') {
      const who = nameOf(d.id),
        why = d.lost ? t('{0} изгуби връзка.', who) : t('{0} излезе.', who),
        R = room.run;
      room.men.delete(d.id);
      const same = room.host === d.host;
      room.host = d.host;
      if (!same && (!R?.in.has(room.you) || R.at)) {
        net.follow(d.host, room.you);
        net.sync();
      }
      if (R) {
        R.still.delete(d.id);
        R.ready.delete(d.id);
        const was = R.in.delete(d.id) && d.id === R.boss && R.in.size;
        if (was) {
          R.term++;
          R.boss = Math.min(...R.in);
        }
        if (A.play?.o.run === R) A.play.left(d.id, why, !!d.lost);
        if (was) turn();
        else fire();
      }
      if (A.mode === 'result') A.result();
      return again();
    }
    if (e !== 'msg') return;
    const [k, v, from] = d;
    if (k === 'hi') {
      const fresh = !room.men.get(from);
      room.men.set(from, { name: tidyName(v?.name), car: carOf(v?.car) ? v.car : CARS[0].id, tune: tidyTune(v?.tune), v: +v?.v || 0, rk: Number.isInteger(v?.rk) && v.rk >= 0 && v.rk < RANKS.length ? v.rk : -1 });
      if (fresh && A.mode === 'duo') snd.tick();
      if (room.rank && fresh) {
        if (+v?.v !== VER) return rank(t('Съперникът е с друга версия на играта. Ако се повтаря, затвори своята и пак я отвори.'));
        RK.begin(isHost());
      }
      return again();
    }
    const R = room.run,
      on = R && A.play?.o.run === R; // on: състезанието вече е на екрана
    if (k === 'ready') {
      if (R && v === R.no) {
        R.ready.add(from);
        fire();
      }
      return;
    }
    if (k === 'go') {
      // „Давай!“; ако са двама, важи по-новият
      if (!R || v?.no !== R.no || !Number.isFinite(v.at) || !obey(from, v.term) || (R.at && R.by === from)) return;
      R.at = v.at;
      R.by = from;
      R.zero = net.peer === from && net.best < 1e8 ? net.toMine(v.at) : undefined;
      return launch();
    }
    if (k === 'b') {
      if (R && Array.isArray(v) && v[0] === R.no && obey(from, v[1]) && on) A.play.hear('b', v.slice(2));
      return;
    }
    if (k === 'rest') {
      // излиза или телефонът му заспива: друг да поеме веднага
      if (!R || v !== R.no || from !== R.boss) return;
      R.rest.add(from); // няма да го чакаме да зареди
      if (R.at) {
        if (on) A.play.silent = 2.05;
      } else
        setTimeout(
          () => {
            if (room?.run === R && R.boss === from && !R.at) claim();
          },
          1000 + 400 * [...R.in].filter(i => i !== from && i < room.you).length,
        );
      return;
    }
    if (k === 'lead') {
      if (R && v?.[0] === R.no) obey(from, v[1]);
      return;
    }
    if (k === 'out') {
      if (R && v === R.no) {
        R.still.delete(from);
        again();
        if (A.mode === 'result') A.result();
      }
      return;
    }
    if (from === room.host) {
      // само домакинът решава
      if (k === 'set') {
        if (DUO.some(s => s.id === v?.stage))
          Object.assign(room.set, { stage: v.stage, rule: v.rule === 'real' ? 'real' : 'eq', bots: BOTS[v.bots] ? v.bots : 0 });
        room.on = !!v?.on;
        if (!R && v?.run && Array.isArray(v.run.still)) {
          room.run = {
            ...fresh(
              v.run.no,
              v.run.still.filter(i => room.men.has(i)),
            ),
            till: performance.now() + LATE * 6,
          };
          setTimeout(again, LATE * 6 + 50);
        } // дошъл съм по средата: знам кой още кара
        return again();
      }
      if (k === 'race') {
        if (DUO.some(s => s.id === v?.stage) && Array.isArray(v.grid)) race(v);
        return;
      }
    }
    if (k === 'f') {
      if (!(v?.[0] > 0 && v[0] < 1e5) || (v[1] !== undefined && !(v[2] === R?.no && obey(from, v[3])))) return; // компютърен съперник: казва го само този, който го кара
      if (v[1] === undefined) {
        R?.still.delete(from);
        again();
      }
    }
    if (on) A.play.hear(k, v, from);
    if (k === 'f' && A.mode === 'result' && on) A.result(); // финишира, докато гледам резултата
  }

  // --- кой кара компютърните съперници ---
  const fresh = (no, ids) => ({
    no,
    boss: room.host,
    term: 0,
    in: new Set(ids),
    still: new Set(ids),
    ready: new Set(),
    rest: new Set(),
    at: 0,
    me: false,
    till: Infinity,
  });
  // from твърди, че е той. По-новата смяна печели, а при еднаква по-малкото място: така всички телефони стигат до един и същ
  function obey(from, term) {
    const R = room.run;
    if (!R.in.has(from) || !Number.isInteger(term) || term < R.term || (term === R.term && from > R.boss)) return false;
    R.term = term;
    if (from !== R.boss) {
      R.boss = from;
      turn();
    }
    return true;
  }
  function helm() {
    const R = room?.run,
      me = R?.boss === room?.you;
    if (R && A.play?.o.run === R) A.play.lead(me);
    else if (R?.at && me) net.send('rest', R.no); // паднало се е на мен, а вече съм в стаята или още зареждам
  }
  function turn() {
    // друг е: ако още не сме тръгнали, него чакаме да даде старта
    const R = room.run,
      boss = R.boss;
    helm();
    if (R.at || !R.in.has(room.you)) return;
    net.follow(boss, room.you);
    if (!R.me) return; // още зареждам
    if (boss === room.you) ready();
    else
      net.sync(6).then(() => {
        if (room?.run === R && R.boss === boss && !R.at) ready();
      });
  }
  function claim(now) {
    // boss мълчи: поемам аз; now: и тръгваме, без да чакаме който още зарежда
    const R = room?.run;
    if (!R?.in.has(room.you) || R.boss === room.you) return;
    R.term++;
    R.boss = room.you;
    helm();
    if (now) R.wait = true;
    if (R.at) return;
    net.send('lead', [R.no, R.term]); // още зареждаме: другите да ми кажат, когато са готови
    if (R.me) ready();
  }
  const rest = () => {
    const R = room?.run;
    if (R && R.boss === room.you && R.in.size > 1) net?.send('rest', R.no);
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) rest();
  });
  const shown = () => {
    if (A.mode === 'result') A.result();
    else if (A.mode !== 'race') {
      A.hud.layout();
      A.go('race');
    }
  };
  const again = () => {
    if (room && A.mode === 'duo') lobby();
  };

  // --- стаята ---
  const free = () => {
    const R = room?.run;
    return !R || !R.still.size || performance.now() > R.till;
  }; // може ли да се пуска ново състезание
  function setting(k, v) {
    room.set[k] = v;
    if (k === 'stage') save.opt.duo = v;
    else save.opt[k] = v;
    store();
    snd.tick();
    net.send('set', { ...room.set, on: room.on });
    lobby();
  }
  function lobby() {
    if (!room) return oops();
    if (room.rank) return RK.versus();
    const h = isHost(),
      S = room.set,
      box = el('div', 'strip'),
      men = el('div', 'men'),
      low = el('div', 'inline low'),
      ids = [room.you, ...room.men.keys()].sort((a, b) => a - b),
      at = $('duo-rows').querySelector('.strip')?.scrollLeft;
    if (A.play) {
      rest();
      A.end();
    }
    if (h && room.on && free()) {
      room.on = false;
      net.send('set', { ...S, on: false });
    }
    if (h && allowed(S.stage) !== S.stage) {
      S.stage = allowed(S.stage);
      net.send('set', { ...S, on: room.on });
    } // предишният домакин е избрал трасе, което аз нямам
    title(t('Стая {0}', room.code));
    for (const s of DUO) {
      const b = A.card(s, !h);
      b.setAttribute('aria-pressed', s.id === S.stage);
      b.disabled = s.id !== S.stage && (!h || !opened(s.id)); // избира домакинът, от трасетата, които е отключил
      b.onclick = () => {
        if (h) setting('stage', s.id);
      };
      box.append(b);
    }
    let old = false,
      mine = false,
      wait = !free(),
      n = 0; // n: колко души ще карат
    for (let i = 0; i < SEATS; i++) {
      const id = ids[i],
        me = id === room.you,
        m = me ? hi() : room.men.get(id),
        d = el(me ? 'button' : 'div', me ? 'man me' : 'man'),
        bot = id === undefined && S.bots;
      const quiet = m === null && performance.now() - room.at.get(id) > MUTE,
        bad = quiet || (m && m.v !== VER);
      if (bad)
        m && m.v > VER ? (mine = true) : (old = true); // ако неговата е по-нова, старата е моята
      else if (m) n++;
      else if (m === null) wait = true;
      const who = el('b', '', id === undefined ? (bot ? t('Компютър') : t('Свободно')) : me ? save.opt.name || t('Ти') : nameOf(id));
      if (m?.rk >= 0) who.prepend(badge(m.rk, 1.5, RANKS[m.rk].id));
      d.append(who);
      d.append(
        el(
          'span',
          '',
          id === undefined
            ? bot
              ? t(BOTS[S.bots])
              : t('чака приятел')
            : bad
              ? t(m && m.v > VER ? 'по-нова версия' : 'стара версия')
              : !m
                ? '…'
                : t(carOf(m.car).name) + (id === room.host ? ', ' + t('домакин') : ''),
        ),
      );
      d.classList.toggle('off', id === undefined);
      if (me) {
        d.setAttribute('aria-label', t('Смени колата'));
        d.onclick = () => {
          snd.tick();
          A.garage('duo');
        };
      }
      men.append(d);
    }
    const pick = (n, list, cur, fn) => {
      const w = el('div', 'fld');
      w.append(el('span', '', n), seg(list, cur, fn));
      return w;
    };
    if (h) {
      const b = btn('go red', t('Старт'), () => {
        A.full();
        start();
      });
      low.append(
        pick(
          S.rule === 'eq' ? t('Коли: никой няма предимство') : t('Коли: по-скъпата е по-бърза'),
          Object.entries(RULES).map(([k, n]) => [k, t(n)]),
          S.rule,
          v => setting('rule', v),
        ),
      );
      low.append(
        pick(
          t('Празните места'),
          BOTS.map((n, i) => [i, t(n)]),
          S.bots,
          v => setting('bots', v),
        ),
        b,
      );
      b.disabled = wait || (n < 2 && !S.bots);
      if (!free()) low.prepend(el('p', '', t('Другите още карат. Старт може, щом свършат.')));
      else if (mine) low.prepend(el('p', '', t('Твоята игра е със стара версия. Затвори я и пак я отвори.')));
      else if (old) low.prepend(el('p', '', t('Който е със стара версия, няма да кара. Нека затвори играта и пак да я отвори.')));
    } else
      low.append(
        el(
          'p',
          '',
          mine
            ? t('Твоята игра е със стара версия. Затвори я и пак я отвори.')
            : room.on
              ? t('Другите карат. Влизаш в следващото състезание.')
              : `${t('{0} избира трасето и пуска старта.', nameOf(room.host))} ${S.rule === 'eq' ? t('Колите са равни.') : t('По-скъпата кола е по-бърза.')}`,
        ),
      );
    view(box, men, low);
    const on = box.querySelector('[aria-pressed=true]');
    box.scrollLeft = at ?? 0;
    const L = on.offsetLeft - box.offsetLeft - 12;
    if (!h || at === undefined || L < box.scrollLeft || L + on.offsetWidth > box.scrollLeft + box.clientWidth) box.scrollLeft = L; // избраното трасе да се вижда
  }

  // --- състезание ---
  const mix = l => {
    for (let i = l.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [l[i], l[j]] = [l[j], l[i]];
    }
    return l;
  };
  // Домакинът раздава решетката: хората и компютърните съперници, разбъркани
  function start() {
    if (!isHost() || !free()) return;
    const S = room.set,
      men = [room.you, ...[...room.men].filter(([, m]) => m?.v === VER).map(([id]) => id)],
      car = id => (id === room.you ? save.car : room.men.get(id).car);
    const best = men.map(id => carOf(car(id))).sort((a, b) => b.cls - a.cls)[0],
      cls = S.rule === 'eq' ? fair(best.cls) : undefined,
      who = crew(SEATS - men.length);
    const bots = S.bots ? rivalsFor(best.id, SEATS - men.length, A.has).map((c, i) => ({ bot: i, car: c.id, cls: cls ?? c.cls, who: who[i] })) : [];
    const v = {
      no: Math.floor(Math.random() * 1e9),
      stage: S.stage,
      rule: S.rule,
      lvl: S.bots ? S.bots - 1 : 0,
      cls,
      grid: mix([...men.map(id => ({ id })), ...bots]),
    };
    room.on = true;
    net.send('race', v);
    race(v);
  }
  async function race(v) {
    const list = v.grid.filter(q => q && typeof q === 'object').slice(0, SEATS),
      mine = () => room?.run === R;
    const R = (room.run = fresh(
      v.no,
      list.map(q => q.id).filter(id => id === room.you || room.men.has(id)),
    ));
    room.on = true;
    const grid = list.map(q => {
      if (q.id === undefined) return { bot: q.bot, car: carOf(q.car) ? q.car : CARS[0].id, cls: +q.cls || 0, boss: q.who === 0, name: NAMES[q.who] || NAMES[1] };
      const me = q.id === room.you,
        m = me ? hi() : room.men.get(q.id) || { car: CARS[0].id, tune: {} };
      return { id: q.id, me, rk: room.rank && !me ? rankOf(room.rank.foe.pts) : (m.rk ?? -1), car: m.car, tune: m.tune, cls: room.rank ? fair(carOf(m.car).cls) : v.cls, name: me ? t('Ти') : room.rank ? room.rank.foe.name : nameOf(q.id) };
    });
    if (!grid.some(q => q.me)) return again();
    net.follow(R.boss, room.you);
    const st = A.stageOf(v.stage);
    if (
      !(await A.prepare(
        st,
        S =>
          new Play(A.ctx(), S, {
            net,
            grid,
            run: R,
            claim,
            rank: !!room?.rank,
            pay: room?.rank ? [coinsFor(myRank().pts, true), LOSS] : null,
            car: save.car,
            rule: v.rule,
            lvl: v.lvl,
            up: upOf(save.car),
            view: save.opt.view,
            line: save.opt.line,
          }),
        '',
        grid.flatMap(q => [q.car, q.tune?.rim]),
      ))
    )
      return;
    if (!mine()) return;
    for (const q of grid) if (q.id !== undefined && !q.me && !R.in.has(q.id)) A.play.left(q.id, t('{0} излезе.', q.name)); // излязъл е, докато зареждах
    helm();
    $('w-t').textContent = t(st.name);
    $('w-s').textContent = t('Чакам другите да заредят.');
    $('w-b').style.transform = 'scaleX(1)';
    await net?.sync(6);
    if (!mine() || !A.play) return;
    R.me = true;
    if (R.at) {
      if (net?.peer === R.by && net.best < 1e8) R.zero = net.toMine(R.at);
      return launch();
    } // вече са тръгнали без мен
    ready();
    setTimeout(() => {
      if (mine()) {
        R.wait = true;
        fire();
      }
    }, 25000); // който не е заредил дотогава, тръгва по-късно
    setTimeout(
      () => {
        if (mine() && !R.at) claim(true);
      },
      33000 + room.you * 2000,
    ); // и този, който дава старта, може да е заспал
  }
  function ready() {
    const R = room.run;
    if (R.boss === room.you) {
      R.ready.add(room.you);
      fire();
    } else net?.to(R.boss, 'ready', R.no);
  }
  function fire() {
    // всички са заредили: казвам кога е „Давай!“
    const R = room?.run;
    if (!R?.me || R.at || R.boss !== room.you || !net || (!R.wait && [...R.in].some(id => !R.ready.has(id) && !R.rest.has(id)))) return;
    R.at = R.zero = performance.now() + 4400;
    R.by = room.you;
    net.send('go', { no: R.no, at: R.at, term: R.term });
    launch();
  }
  async function launch() {
    const R = room.run,
      p = A.play,
      by = R.by,
      mine = () => room?.run === R && A.play === p && net && R.by === by,
      fix = () => {
        p.zero = R.zero = net.toMine(R.at);
      };
    if (!R.me || p?.o.run !== R) return; // още зарежда: ще тръгне, щом е готов
    if (R.zero === undefined) {
      net.follow(by, room.you);
      await net.sync(6);
      if (!mine()) return;
      fix();
    }
    p.zero = R.zero;
    if (by !== room.you && net.peer === by)
      net.sync(8).then(() => {
        if (mine() && net.peer === by && net.best < 1e8) fix();
      }); // докато тече броенето, часовниците се сверяват още веднъж
    if (A.mode === 'wait') A.begin();
    if (room.rank && !R.told) {
      R.told = true;
      RK.live();
    }
  }
  // Финиширах: ако някой много се бави, след половин минута домакинът пак може да пуска
  function finished() {
    const R = room?.run,
      m = A.play?.me.r;
    if (room?.rank && R && m?.done && !m.quit) RK.done(R, m.done);
    if (!R || !R.still.delete(room.you)) return;
    net?.send('out', R.no);
    R.till = performance.now() + LATE;
    setTimeout(() => {
      if (room?.run === R) A.mode === 'result' ? A.result() : again();
    }, LATE + 50);
  }

  // Бутоните под резултата
  function buttons() {
    if (A.play?.o.rank || A.play?.o.duel) return RK.buttons();
    const out = btn('bt', t('Излез'), () => A.home());
    if (!room)
      return [
        btn('go white', t('Пак в стаята'), () => {
          A.full();
          snd.tick();
          join(last);
        }),
        out,
      ]; // връзката е прекъснала
    const h = isHost(),
      more = btn('go white', h ? t('Още веднъж') : t('Чакам старт'), () => {
        A.full();
        start();
      }),
      back = btn('bt', t('Към стаята'), () => {
        snd.tick();
        lobby();
      });
    more.disabled = !h || !free();
    return [more, back, out];
  }

  // Връщане от гаража: другите научават с каква кола съм
  function back() {
    if (where === 'rank') return RK.open();
    if (!room) return open();
    net.send('hi', hi());
    lobby();
  }

  const RK = ranked(A, {
    info,
    view,
    title,
    signal,
    start,
    hangUp,
    plug(n) {
      net = n;
    },
    // стаята вече я няма, връзката остава
    empty() {
      room = null;
    },
    leave() {
      if (room) net?.raw({ t: 'leave' });
      room = null;
    },
    get net() {
      return net;
    },
    get room() {
      return room;
    },
  });
  // Стрелката назад: от стая към „С приятели“, от подекран към Ranked, оттам към избора, а от него към началото
  function up() {
    if (where === 'hub') return false;
    if (where === 'rank') {
      if (!RK.back()) hub();
    } else room || typing ? open() : hub();
    return true;
  }
  return {
    hub,
    up,
    rk: RK,
    rank,
    open: () => (where === 'rank' ? RK.open() : open()),
    lobby,
    back,
    invited,
    hangUp,
    buttons,
    finished,
    make,
    join,
    start,
    get net() {
      return net;
    },
    get room() {
      return room;
    },
    get typing() {
      return typing;
    },
  };
}
