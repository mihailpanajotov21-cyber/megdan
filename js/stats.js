// Страницата със статистиката (stats.html). Чете GoatCounter с ключ само за четене, който собственикът слага сам и стои само на телефона му.
const API = 'https://sixthgear.goatcounter.com/api/v0/', KEY = 'megdan-stats', FIRST = '2026-12-26', LATER = '2026-12-28';
// Трите броения: име в GoatCounter, надпис и какво значи. Последните две започнаха на 28.12.2026 вечерта.
const WAYS = [
  ['/', 'на 8 часа', 'Същият телефон се брои пак чак след 8 часа.'],
  ['day', 'веднъж на ден', 'Един телефон се брои веднъж на ден, колкото и пъти да пусне играта.'],
  ['open', 'всяко отваряне', 'Брои се всяко пускане на играта, без почивка.'],
];
export const GEARS = [10, 100, 500, 1000, 5000, 10000];
const $ = id => document.getElementById(id),
  el = (tag, txt = '', o = {}) => { const e = document.createElement(tag); e.textContent = txt; for (const k in o) k.startsWith('--') ? e.style.setProperty(k, o[k]) : e.setAttribute(k, o[k]); return e; },
  num = n => (n < 10000 ? String(n) : n.toLocaleString('bg').replace(/\s/g, '\u00a0')),
  ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
  back = n => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() - n); return d; },
  long = s => new Date(s + 'T12:00').toLocaleDateString('bg', { weekday: 'long', day: 'numeric', month: 'long' }),
  short = s => new Date(s + 'T12:00').toLocaleDateString('bg', { day: 'numeric', month: 'short' }),
  times = n => (n === 1 ? 'посещение' : 'посещения'), sum = a => a.reduce((x, y) => x + y, 0), ord = n => n + ['', '-ва', '-ра', '-та', '-та', '-та', '-та'][n];

// ---------- числата ----------
let key = '', last = 0, line = Promise.resolve();
try { key = localStorage.getItem(KEY) || ''; } catch { /* няма памет */ }
const wait = ms => new Promise(r => setTimeout(r, ms));
// GoatCounter пуска до 4 заявки в секунда, а браузърът праща по две за всеки въпрос (първо пита може ли). Затова въпросите са през 0,7 сек.
const once = async (path, q) => {
  await wait(Math.max(0, last + 700 - Date.now()));
  last = Date.now();
  const r = await fetch(API + path + '?' + new URLSearchParams(q), { headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, cache: 'no-store', signal: AbortSignal.timeout?.(20000) });
  if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { status: r.status });
  return r.json();
};
const ask = (path, q) => (line = line.catch(() => {}).then(async () => { // ако откаже за малко, пита пак до три пъти
  for (let n = 1; ; n++) {
    try { return await once(path, q); } catch (e) {
      if (n > 3 || navigator.onLine === false || (e.status && e.status !== 429 && e.status < 500)) throw e;
      await wait(n * 1200);
    }
  }
}));
const span = from => { const e = new Date(Date.now() + 36e5); e.setMinutes(0, 0, 0); return { start: from + 'T00:00:00Z', end: e.toISOString().slice(0, 19) + 'Z' }; };

// ---------- предавките ----------
const X = [40, 180, 320], T = 48, M = 109, B = 170;
const LEG = [[[X[0], M], [X[0], T]], [[X[0], T], [X[0], B]], [[X[0], B], [X[0], M], [X[1], M], [X[1], T]], [[X[1], T], [X[1], B]], [[X[1], B], [X[1], M], [X[2], M], [X[2], T]], [[X[2], T], [X[2], B]]];
export const shift = n => { const g = GEARS.filter(v => n >= v).length, a = g ? GEARS[g - 1] : 0; return { g, f: g === 6 ? 0 : (n - a) / (GEARS[g] - a), left: g === 6 ? 0 : GEARS[g] - n }; };
export function along(p, f) { // точките по пътя до дял f
  const L = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])), out = [p[0]];
  let left = sum(L) * f;
  for (let i = 0; i < L.length && left > 0; i++) { const k = Math.min(1, left / L[i]); out.push([p[i][0] + (p[i + 1][0] - p[i][0]) * k, p[i][1] + (p[i + 1][1] - p[i][1]) * k]); left -= L[i]; }
  return out;
}
function gate(n) {
  const s = shift(n), leg = s.g === 6 ? [[X[2], B]] : along(LEG[s.g], s.f), [bx, by] = leg.at(-1), d = p => 'M' + p.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L');
  const lab = GEARS.map((v, i) => `<text x="${X[i >> 1]}" y="${i % 2 ? 214 : 18}" class="${n >= v ? 'ok' : ''}">${num(v)}</text>`).join('');
  $('gate').innerHTML = `<path class="r" d="M40 48V170M180 48V170M320 48V170M40 109H320"/>${LEG.slice(0, s.g).map(p => `<path class="d" d="${d(p)}"/>`).join('')}${leg.length > 1 ? `<path class="d" d="${d(leg)}"/>` : ''}${lab}<circle class="ball" cx="${bx}" cy="${by}" r="25"/><text x="${bx}" y="${by + 12}">${s.g || 'N'}</text>`;
  $('gate').setAttribute('aria-label', `Скоростен лост: ${s.g ? ord(s.g) + ' скорост' : 'още на свободна'}`);
  $('gear').textContent = s.g === 6 ? 'Шестата скорост е включена' : `Още ${num(s.left)} до ${ord(s.g + 1)} скорост`;
}

// ---------- имената ----------
const REFS = [[/youtube|youtu\.be/i, 'YouTube'], [/tiktok/i, 'TikTok'], [/instagram/i, 'Instagram'], [/facebook|fb\.com/i, 'Facebook'], [/com\.sixthgear/i, 'Приложението от Google Play'], [/reddit/i, 'Reddit'], [/discord/i, 'Discord'], [/whatsapp|wa\.me/i, 'WhatsApp'], [/^t\.co|twitter|^x\.com/i, 'X'], [/play\.google/i, 'Google Play'], [/google/i, 'Google']];
export const refName = s => (s ? REFS.find(r => r[0].test(s))?.[1] || s.replace(/^\w[\w+.-]*:\/\//, '') : 'Направо, с адреса');
const LANG = { English: 'английски', German: 'немски', Bulgarian: 'български', Spanish: 'испански', French: 'френски', Russian: 'руски', Portuguese: 'португалски', Italian: 'италиански', Polish: 'полски', Turkish: 'турски', Hindi: 'хинди', Dutch: 'нидерландски', Romanian: 'румънски', Greek: 'гръцки', Danish: 'датски', Hungarian: 'унгарски', Ukrainian: 'украински', Serbian: 'сръбски', Arabic: 'арабски', Japanese: 'японски', Korean: 'корейски', Chinese: 'китайски', Indonesian: 'индонезийски', Vietnamese: 'виетнамски' };
export const land = s => { const c = /^[A-Z]{2}/.exec(s.id || '')?.[0]; let n = s.name; try { if (c) n = new Intl.DisplayNames('bg', { type: 'region' }).of(c); } catch { /* остава английското */ } return { flag: c ? String.fromCodePoint(...[...c].map(x => 127397 + x.charCodeAt())) : '🏁', name: n || 'Неизвестна' }; };
export const kind = s => (/android/i.test(s) ? 'Android' : /ios|iphone|ipad/i.test(s) ? 'iPhone и iPad' : /windows|mac|linux|chrome ?os|bsd/i.test(s) ? 'Компютър' : 'Друго');
export const group = (list, f) => { const m = new Map(); for (const s of list) { const k = f(s); m.set(k, (m.get(k) || 0) + s.count); } return [...m].map(([name, n]) => ({ name, n })).filter(x => x.n).sort((a, b) => b.n - a.n); };

// ---------- стълбчетата ----------
function bars(box, list, say, rest) {
  const max = Math.max(1, ...list.map(x => x.n)), best = list.findIndex(x => x.n === max && x.n);
  box.replaceChildren(...list.map((x, i) => {
    const b = el('button', '', { type: 'button', 'aria-label': say(x), 'aria-pressed': false });
    b.append(el('i', '', { '--v': x.n / max }));
    if (i === best) b.className = 'best';
    b.onclick = () => { const on = b.getAttribute('aria-pressed') === 'true'; for (const o of box.children) o.setAttribute('aria-pressed', o === b && !on); rest(on ? null : x, list[best]); };
    return b;
  }));
  rest(null, list[best]);
}

// ---------- страницата ----------
const PER = [['Днес', 0], ['7 дни', 6], ['30 дни', 29], ['Всичко', null]];
let per = 1, way = 0, D = null, was = null, busy = 0, parts = 0;
const from = () => (PER[per][1] === null ? FIRST : [ymd(back(PER[per][1])), FIRST].sort()[1]);
const dayOf = (s, w = 0) => D.w[w]?.get(s) || { daily: 0, hourly: [] };

function top() {
  const now = new Date(), h = now.getHours(), a = dayOf(ymd(now)), y = dayOf(ymd(back(1))), n = a.daily,
    then = Math.round(sum(y.hourly.slice(0, h)) + (y.hourly[h] || 0) * (now.getMinutes() / 60)), d = n - then;
  $('h').textContent = n ? `${num(n)} ${times(n)} днес` : 'Днес пистата е празна';
  $('cmp').textContent = was !== null && n > was ? `Току-що ${n - was === 1 ? 'влезе още един' : `влязоха още ${n - was}`}` : !y.daily ? (n ? 'Вчера по това време нямаше никой' : 'Пусни клип и гледай как се пълни') : d > 0 ? `${num(d)} повече от вчера по това време` : d < 0 ? `${num(-d)} по-малко от вчера по това време` : 'Точно колкото вчера по това време';
  was = n;
  gate(D.total);
  const first = [...D.w[0]].filter(x => x[1].daily).map(x => x[0]).sort()[0];
  $('since').textContent = first ? `Общо ${num(D.total)} ${times(D.total)} от ${new Date(first + 'T12:00').toLocaleDateString('bg', { day: 'numeric', month: 'long', year: 'numeric' })}` : 'Още няма нито едно посещение';
}
function ways() { // трите числа за избрания период; натиснатото е на графиката отдолу
  const start = from();
  $('ways').replaceChildren(...WAYS.map(([, name], i) => {
    const b = el('button', '', { type: 'button', 'aria-pressed': i === way }), m = D.w[i];
    b.append(el('b', m ? num(sum([...m].filter(([s]) => s >= start).map(([, v]) => v.daily))) : '…'), el('span', name));
    b.onclick = () => { way = i; ways(); chart(); };
    return b;
  }));
  $('way').textContent = WAYS[way][2] + (way && start <= LATER ? ' Броенето започна на 28 декември вечерта.' : '');
}
function chart() {
  const today = PER[per][1] === 0;
  let list = [];
  if (today) list = Array.from({ length: 24 }, (_, i) => ({ n: dayOf(ymd(new Date()), way).hourly[i] || 0, k: `между ${i} и ${i + 1} ч.` }));
  else {
    const start = PER[per][1] === null ? FIRST : ymd(back(PER[per][1])); // седмицата е винаги 7 стълбчета, а месецът 30, и преди да има посещения
    for (let i = 0; ; i++) { const s = ymd(back(i)); if (s < start) break; list.unshift({ n: dayOf(s, way).daily, s, k: long(s) }); }
    if (list.length > 45) { const w = []; for (let i = list.length; i > 0; i -= 7) { const c = list.slice(Math.max(0, i - 7), i); w.unshift({ n: sum(c.map(x => x.n)), s: c[0].s, k: `седмицата от ${short(c[0].s)}` }); } list = w; }
  }
  const week = list[0]?.k.startsWith('сед');
  $('young').hidden = today || ymd(back(6)) >= FIRST;
  $('bt').textContent = today ? 'Днес по часове' : week ? 'По седмици' : 'По дни';
  bars($('bars'), list, x => `${x.k}: ${num(x.n)}`, (x, best) => { $('read').textContent = x ? `${x.k[0].toUpperCase() + x.k.slice(1)}: ${num(x.n)}` : best ? `Рекорд: ${num(best.n)}, ${best.k}` : D.w[way] ? 'Още няма посещения' : 'Зарежда се'; });
  const clock = () => [0, 6, 12, 18, 23].map(h => el('span', h ? h : '0 ч.', { '--h': h }));
  $('hax').replaceChildren(...clock());
  $('ax').replaceChildren(...(today ? clock() : [list[0], list.length > 2 && list[(list.length - 1) >> 1], list.length > 1 && list.at(-1)].filter(Boolean).map(x => el('span', short(x.s)))));
  const hrs = Array.from({ length: 24 }, (_, i) => ({ n: sum([...D.w[0]].filter(([s]) => s >= from()).map(([, v]) => v.hourly[i] || 0)), i }));
  $('hr').hidden = today || sum(hrs.map(x => x.n)) < 30; // при малко хора часът нищо не значи
  if (!$('hr').hidden) bars($('hbars'), hrs, x => `${x.i} ч.: ${num(x.n)}`, (x, best) => { $('ht').textContent = x ? `Около ${x.i} ч.: ${num(x.n)} ${times(x.n)}` : `Най-силният час е ${best.i} ч.`; });
}
const PART = {
  toprefs(refs) {
    const R = group(refs.stats || [], s => refName(s.name)).slice(0, 6), rm = R[0]?.n || 1;
    $('refsay').textContent = R.length ? 'Колкото по-напред е колата, толкова повече хора е довела.' : 'Още никой не е излязъл на старта.';
    $('refs').replaceChildren(...R.map((x, i) => { const li = el('li'), p = el('p'), s = el('span'); p.append(el('b', x.name), el('b', num(x.n))); s.append(el('i', '', { '--v': x.n / rm, '--n': i })); li.append(p, s); return li; }));
  },
  locations(lands) {
    const L = (lands.stats || []).filter(s => s.count), lm = L[0]?.count || 1;
    $('lt').textContent = L.length === 1 ? 'Играят я в една държава' : L.length ? `Играят я в ${lands.more ? 'над ' : ''}${L.length} държави` : 'Още няма държави';
    $('lands').replaceChildren(...L.slice(0, 8).map(s => { const c = land(s), li = el('li'); li.append(el('em', c.flag, { 'aria-hidden': true }), el('b', c.name), el('b', num(s.count)), el('i', '', { '--v': s.count / lm })); return li; }));
    $('more').textContent = L.length > 8 ? `И още: ${L.slice(8, 20).map(s => land(s).name).join(', ')}` : '';
  },
  systems(sys) {
    const S = group(sys.stats || [], s => kind(s.name)), st = sum(S.map(x => x.n)) || 1, K = { Android: '#ffb21e', 'iPhone и iPad': '#f3e9ea', Компютър: '#c0637c', Друго: '#7d5663' };
    $('ph').hidden = !S.length;
    $('mix').replaceChildren(...S.map(x => el('i', '', { '--v': x.n, '--k': K[x.name] })));
    $('mk').replaceChildren(...S.map(x => { const li = el('li'); li.append(el('i', '', { '--k': K[x.name] }), `${x.name} `, el('b', Math.round((x.n / st) * 100) + '%')); return li; }));
  },
  languages(langs) {
    const G = group((langs.stats || []).filter(s => s.name), s => LANG[s.name.replace(/ \(.*/, '')] || s.name);
    $('langs').textContent = G.length ? `Телефоните им са на ${G.slice(0, 4).map(x => x.name).join(', ')}` : '';
  },
};
const SAID = { toprefs: 'refsay', locations: 'lt', languages: 'langs' }, WAIT = 'Зарежда се';
const clock = () => `в ${new Date().toLocaleTimeString('bg', { hour: '2-digit', minute: '2-digit' })}`;
const say = (s, ok) => { $('now').className = ok ? 'now' : 'now off'; $('now').replaceChildren(el('i'), s); };
function door(msg = '') { $('all').hidden = $('sum').hidden = true; $('door').hidden = false; $('bad').textContent = msg; $('now').textContent = ''; }

// all: и откъде, къде и на какво; само числата се опресняват на 2 минути, другото на 8, защото GoatCounter дава до 500 заявки на час
async function load(all = true) {
  const id = ++busy;
  say('Чета числата', false);
  try {
    const map = t => new Map((t.stats || []).map(s => [s.day.slice(0, 10), { daily: s.daily || 0, hourly: s.hourly || [] }])),
      only = p => ({ include_paths: p, path_by_name: true }), t = await ask('stats/total', { ...span(FIRST), ...only('/') });
    if (id !== busy) return;
    D = { total: t.total || 0, w: [map(t), D?.w[1], D?.w[2]] };
    try { localStorage.setItem(KEY, key); } catch { /* ще се иска пак */ }
    $('door').hidden = true; $('all').hidden = $('sum').hidden = false; $('key').value = '';
    top(); ways(); chart();
    let bad = 0;
    for (const i of [1, 2]) {
      try { const x = await ask('stats/total', { ...span(FIRST), ...only(WAYS[i][0]) }); if (id !== busy) return; D.w[i] = map(x); ways(); if (way === i) chart(); }
      catch (e) { if (id !== busy) return; if (e.status === 401 || e.status === 403) throw e; bad++; }
    }
    const q = { ...span(from()), limit: 50, ...only('/') };
    if (!all && Date.now() - parts < 48e4) return say(bad ? 'Част от числата не дойдоха' : clock(), !bad);
    parts = 0;
    for (const p in SAID) if (!$(SAID[p]).textContent || /^Не се/.test($(SAID[p]).textContent)) $(SAID[p]).textContent = WAIT;
    for (const p in PART) {
      try {
        const x = await ask('stats/' + p, q);
        if (id !== busy) return;
        PART[p](x);
      } catch (e) { // една част не дойде: другите пак се показват
        if (id !== busy) return;
        if (e.status === 401 || e.status === 403) throw e;
        bad++;
        if (SAID[p] && $(SAID[p]).textContent === WAIT) $(SAID[p]).textContent = 'Не се зареди. Пробвам пак след малко.';
      }
    }
    if (!bad) parts = Date.now();
    say(bad ? 'Част от числата не дойдоха' : clock(), !bad);
  } catch (e) {
    if (id !== busy) return;
    if (e.status === 401 || e.status === 403) { try { localStorage.removeItem(KEY); } catch { /* няма памет */ } key = ''; return door(e.status === 401 ? 'GoatCounter не позна ключа. Копирай го целия и пробвай пак.' : 'Този ключ няма право да чете. Направи нов с отметка на Read statistics.'); }
    const s = navigator.onLine === false ? 'Няма интернет' : 'GoatCounter не отговаря';
    D ? say(s, false) : key && $('all').hidden ? door(s + '. Пробвай пак след малко.') : 0;
  }
}

if (globalThis.document) {
  $('seg').replaceChildren(...PER.map(([n], i) => { const b = el('button', n, { type: 'button', 'aria-pressed': i === per }); b.onclick = () => { per = i; [...$('seg').children].forEach((o, k) => o.setAttribute('aria-pressed', k === i)); if (D) chart(); load(); }; return b; }));
  $('door').onsubmit = async e => { e.preventDefault(); const v = $('key').value.trim(); if (!/^[\x21-\x7e]{10,}$/.test(v)) return ($('bad').textContent = 'Това не прилича на ключ. Копирай го целия.'); key = v; $('bad').textContent = ''; const b = e.submitter; if (b) b.disabled = true; await load(); if (b) b.disabled = false; };
  $('out').onclick = () => { try { localStorage.removeItem(KEY); } catch { /* няма памет */ } key = ''; D = was = null; busy++; door(); scrollTo(0, 0); };
  key ? load() : door();
  setInterval(() => key && D && !document.hidden && load(false), 120000);
  document.addEventListener('visibilitychange', () => !document.hidden && key && D && load(false));
}
