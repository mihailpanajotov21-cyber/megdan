// „С приятели“: стая с код от четири цифри, до петима на пистата. Домакинът избира трасето и пуска старта
import { Net } from './net.js';
import { Play, NAMES } from './play.js';
import { STAGES } from './track.js';
import { CARS, carOf, rivalsFor } from './cars.js';
import { save, store, tuneOf, upOf } from './store.js';
import { tidyTune, tidyName } from './tidy.js';
import { t } from './lang.js';

export const DUO = STAGES.filter(s => s.mode === 'laps' || s.mode === 'race');
export const SEATS = 5;
const VER = 5; // версия на уговорката между телефоните: с различна не могат да се карат заедно
const NONET = 'Няма връзка със сървъра. Провери интернета и пробвай пак.';
const RULES = { eq: 'Равни', real: 'Истински' }; // равни: всички коли са с класа на най-бързата, частите не важат
const BOTS = ['Без|места', 'Неделни шофьори', 'Таксиджии', 'Рали пилоти']; // кой заема празните места
const LATE = 30000; // след толкова домакинът може да пусне ново състезание, макар че някой още кара

// A: помощните функции на екраните от main.js
export function online(A) {
  const { $, el, btn, seg, row, snd } = A;
  let net = null,
    room = null,
    asked = 0,
    last = '';
  // room: { code, you, host, men: Map място -> { name, car, tune, v }, set: { stage, rule, bots }, run: състезанието, on: кара ли се }
  // run: { no, grid, ready, at, still: кои хора още карат, till }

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
    $('duo-link').hidden = !room;
  };
  const hangUp = () => {
    const n = net;
    net = room = null;
    if (n) {
      n.raw({ t: 'leave' });
      n.close();
    }
  };
  const nameOf = id => room?.men.get(id)?.name || t('Играч {0}', id + 1);
  const isHost = () => room && room.you === room.host;
  const hi = () => ({ name: save.opt.name || '', car: save.car, tune: tuneOf(save.car), v: VER });

  // --- вход ---
  async function open(msg = '') {
    A.end();
    hangUp();
    A.plaza.show(save.car, tuneOf(save.car));
    const note = msg ? [el('p', '', msg)] : [],
      my = ++asked;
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
        q.app ? l : btn('go red', t('Сам'), () => A.solo()),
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

  function keypad(code = '') {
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
    const text = t('Ела да се караме в Мегдан. Стая {0}', room.code),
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
      room = {
        code: d.code,
        you: d.you,
        host: d.host,
        men: new Map(d.men.filter(i => i !== d.you).map(i => [i, null])),
        set: { stage: DUO.some(s => s.id === o.duo) ? o.duo : DUO[0].id, rule: o.rule, bots: o.bots },
        run: null,
        on: false,
      };
      last = d.code;
      net.follow(d.host, d.you);
      net.send('hi', hi());
      net.sync();
      snd.coins();
      return lobby();
    }
    if (e === 'lost') {
      const why = t('Връзката прекъсна.');
      net = null;
      if (!A.play?.net || A.mode === 'wait') return open(why);
      room = null;
      A.play.alone(why);
      return shown();
    }
    if (!room) return;
    if (e === 'come') {
      room.men.set(d.id, null);
      net.to(d.id, 'hi', hi());
      if (isHost()) net.to(d.id, 'set', { ...room.set, on: room.on });
      snd.tick();
      return again();
    }
    if (e === 'gone') {
      const who = nameOf(d.id),
        why = d.lost ? t('{0} изгуби връзка.', who) : t('{0} излезе.', who),
        was = room.host;
      room.men.delete(d.id);
      room.host = d.host;
      net.follow(d.host, room.you);
      if (was !== d.host && d.host !== room.you) net.sync();
      const R = room.run;
      R?.still.delete(d.id);
      R?.ready.delete(d.id);
      if (A.play?.net) {
        if (was !== d.host && isHost()) A.play.adopt();
        A.play.left(d.id, why, !!d.lost);
        if (A.mode === 'wait') {
          if (was !== d.host && R?.me) ready();
          else fire();
        }
      }
      if (A.mode === 'result') A.result();
      return again();
    }
    if (e !== 'msg') return;
    const [k, v, from] = d;
    if (k === 'hi') {
      const fresh = !room.men.get(from);
      room.men.set(from, { name: tidyName(v?.name), car: carOf(v?.car) ? v.car : CARS[0].id, tune: tidyTune(v?.tune), v: +v?.v || 0 });
      if (fresh && A.mode === 'duo') snd.tick();
      return again();
    }
    if (k === 'ready') {
      const R = room.run;
      if (R && v === R.no) {
        R.ready.add(from);
        fire();
      }
      return;
    }
    if (from === room.host) {
      // само домакинът решава
      if (k === 'set') {
        if (DUO.some(s => s.id === v?.stage))
          Object.assign(room.set, { stage: v.stage, rule: v.rule === 'real' ? 'real' : 'eq', bots: BOTS[v.bots] ? v.bots : 0 });
        room.on = !!v?.on;
        return again();
      }
      if (k === 'race') {
        if (DUO.some(s => s.id === v?.stage) && Array.isArray(v.grid)) race(v);
        return;
      }
      if (k === 'go') {
        const R = room.run;
        if (R && v.no === R.no) {
          R.at = v.at;
          launch();
        }
        return;
      }
    }
    if (k === 'f' && v?.[1] === undefined) {
      room.run?.still.delete(from);
      again();
    }
    A.play?.net && A.play.hear(k, v, from);
    if (k === 'f' && A.mode === 'result' && A.play?.net) A.result(); // финишира, докато гледам резултата
  }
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
    if (!room) return open();
    const h = isHost(),
      S = room.set,
      box = el('div', 'strip'),
      men = el('div', 'men'),
      low = el('div', 'inline low'),
      ids = [room.you, ...room.men.keys()].sort((a, b) => a - b),
      at = $('duo-rows').querySelector('.strip')?.scrollLeft;
    if (A.play) {
      if (h && !free()) return A.result();
      A.end();
    }
    if (h && room.on && free()) {
      room.on = false;
      net.send('set', { ...S, on: false });
    }
    title(t('Стая {0}', room.code));
    for (const s of DUO) {
      const b = A.card(s);
      b.setAttribute('aria-pressed', s.id === S.stage);
      b.disabled = !h && s.id !== S.stage;
      b.onclick = () => {
        if (h) setting('stage', s.id);
      };
      box.append(b);
    }
    let old = false;
    for (let i = 0; i < SEATS; i++) {
      const id = ids[i],
        me = id === room.you,
        m = me ? hi() : room.men.get(id),
        d = el(me ? 'button' : 'div', me ? 'man me' : 'man'),
        bot = id === undefined && S.bots;
      if (m && m.v !== VER) old = true;
      d.append(el('b', '', id === undefined ? (bot ? t('Компютър') : t('Свободно')) : me ? save.opt.name || t('Ти') : nameOf(id)));
      d.append(
        el(
          'span',
          '',
          id === undefined
            ? bot
              ? t(BOTS[S.bots])
              : t('чака приятел')
            : !m
              ? '…'
              : m.v !== VER
                ? t('стара версия')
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
      b.disabled = old || (ids.length < 2 && !S.bots) || [...room.men.values()].includes(null);
      if (old) low.prepend(el('p', '', t('Някой е със стара версия. Нека затвори играта и пак да я отвори.')));
    } else
      low.append(
        el(
          'p',
          '',
          room.on
            ? t('Другите карат. Влизаш в следващото състезание.')
            : `${t('{0} избира трасето и пуска старта.', nameOf(room.host))} ${S.rule === 'eq' ? t('Колите са равни.') : t('По-скъпата кола е по-бърза.')}`,
        ),
      );
    view(box, men, low);
    const on = box.querySelector('[aria-pressed=true]');
    box.scrollLeft = at ?? 0;
    if (!h || at === undefined) box.scrollLeft = on.offsetLeft - box.offsetLeft - 12; // избраното трасе да се вижда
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
      men = [room.you, ...[...room.men].filter(([, m]) => m).map(([id]) => id)],
      car = id => (id === room.you ? save.car : room.men.get(id).car);
    const best = men.map(id => carOf(car(id))).sort((a, b) => b.cls - a.cls)[0],
      cls = S.rule === 'eq' ? best.cls : undefined,
      who = mix(NAMES.map((_, i) => i));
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
    const R = (room.run = {
        no: v.no,
        ready: new Set(),
        at: 0,
        me: false,
        still: new Set(v.grid.filter(q => q.id !== undefined).map(q => q.id)),
        till: Infinity,
      }),
      mine = () => room?.run === R;
    room.on = true;
    const grid = v.grid.slice(0, SEATS).map(q => {
      if (q.id === undefined) return { bot: q.bot, car: carOf(q.car) ? q.car : CARS[0].id, cls: +q.cls || 0, name: t(NAMES[q.who] || NAMES[0]) };
      const me = q.id === room.you,
        m = me ? hi() : room.men.get(q.id) || { car: CARS[0].id, tune: {} };
      return { id: q.id, me, car: m.car, tune: m.tune, cls: v.cls, name: me ? t('Ти') : nameOf(q.id) };
    });
    if (!grid.some(q => q.me)) return;
    const st = A.stageOf(v.stage);
    if (
      !(await A.prepare(
        st,
        S => new Play(A.ctx(), S, { net, grid, host: isHost(), car: save.car, rule: v.rule, lvl: v.lvl, up: upOf(save.car), view: save.opt.view }),
        '',
        grid.flatMap(q => [q.car, q.tune?.rim]),
      ))
    )
      return;
    for (const q of grid) if (q.id !== undefined && !q.me && room && !room.men.has(q.id)) A.play.left(q.id, t('{0} излезе.', q.name)); // излязъл е, докато зареждах
    $('w-t').textContent = t(st.name);
    $('w-s').textContent = t('Чакам другите да заредят.');
    $('w-b').style.transform = 'scaleX(1)';
    await net?.sync(6);
    if (!mine() || !A.play) return;
    R.me = true;
    if (R.at) return launch(); // вече са тръгнали без мен
    ready();
    setTimeout(() => {
      if (mine()) {
        R.wait = true;
        fire();
      }
    }, 25000); // който не е заредил дотогава, тръгва по-късно
  }
  function ready() {
    const R = room.run;
    if (isHost()) {
      R.ready.add(room.you);
      fire();
    } else net.to(room.host, 'ready', R.no);
  }
  function fire() {
    // всички са заредили: домакинът казва кога е „Давай!“
    const R = room?.run;
    if (!R || !R.me || R.at || !isHost() || (!R.wait && [...R.still].some(id => !R.ready.has(id)))) return;
    R.at = performance.now() + 4400;
    net.send('go', { no: R.no, at: R.at });
    launch();
  }
  function launch() {
    const R = room.run,
      p = A.play;
    if (!R.me || !p?.net) return; // още зарежда: ще тръгне, щом е готов
    p.zero = net.toMine(R.at);
    if (!isHost())
      net.sync(8).then(() => {
        if (A.play === p && net) p.zero = net.toMine(R.at);
      }); // докато тече броенето, часовниците се сверяват още веднъж
    if (A.mode === 'wait') A.begin();
  }
  // Финиширах: ако някой много се бави, след половин минута домакинът пак може да пуска
  function finished() {
    const R = room?.run;
    if (!R || !R.still.delete(room.you)) return;
    R.till = performance.now() + LATE;
    setTimeout(() => {
      if (room?.run === R && A.mode === 'result') A.result();
    }, LATE + 50);
  }

  // Бутоните под резултата
  function buttons() {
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
    back.disabled = h && !free(); // докато другите карат, компютърните съперници са на неговия телефон
    return [more, back, out];
  }

  // Връщане от гаража: другите научават с каква кола съм
  function back() {
    if (!room) return open();
    net.send('hi', hi());
    lobby();
  }

  return {
    open,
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
  };
}
