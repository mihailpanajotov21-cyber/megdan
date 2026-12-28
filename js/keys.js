// Клавишите на компютър и лаптоп: кое действие с кой клавиш е, как се казва клавишът и таблицата за смяна в „Настройки“
import { t } from './lang.js';

// l, r завиване; g газ; b спирачка; x плъзгане (газ и спирачка заедно); n турбо; h фарове; v изглед; p пауза. По два клавиша за всяко
export const DEF = {
  g: ['ArrowUp', 'KeyW'],
  b: ['ArrowDown', 'KeyS'],
  l: ['ArrowLeft', 'KeyA'],
  r: ['ArrowRight', 'KeyD'],
  x: ['KeyF', ''],
  n: ['ShiftLeft', 'Space'],
  h: ['KeyH', ''],
  v: ['KeyV', 'KeyC'],
  p: ['KeyP', ''],
};
const WHAT = () => ({
  g: t('Газ'),
  b: t('Спирачка'),
  l: t('Наляво'),
  r: t('Надясно'),
  x: t('Плъзгане'),
  n: t('Турбо'),
  h: t('Фарове'),
  v: t('Изглед'),
  p: t('Пауза'),
});
const NO = /^(Escape|Meta|OS|ContextMenu|F\d+|Tab|CapsLock|NumLock|ScrollLock|PrintScreen|Pause|Browser|Media|Audio|Launch)/; // тези браузърът или Windows ги взимат за себе си
const one = c => c.replace(/^(Shift|Control|Alt)Right$/, '$1Left'); // левият и десният Shift са едно и също

// Записаното, ако е цяло и без повторения, иначе обичайното
export function tidyKeys(k) {
  if (!k || typeof k !== 'object') return null;
  const out = {},
    seen = new Set();
  for (const a in DEF) {
    const L = Array.isArray(k[a]) ? k[a] : DEF[a];
    out[a] = [0, 1].map(i => {
      const c = typeof L[i] === 'string' && L[i].length < 24 && !NO.test(L[i]) && !seen.has(L[i]) ? L[i] : '';
      if (c) seen.add(c);
      return c;
    });
  }
  return JSON.stringify(out) === JSON.stringify(DEF) ? null : out;
}
export const keysOf = opt => opt.keys || DEF;
let map = {},
  from = null;
// Кое действие е този клавиш
export function actOf(opt, code) {
  const K = keysOf(opt);
  if (from !== K) {
    from = K;
    map = {};
    for (const a in K) for (const c of K[a]) if (c) map[c] = a;
  }
  return map[one(code)];
}

// Името на клавиша според подредбата на клавиатурата (на френска KeyW е Z)
let face = null;
navigator.keyboard
  ?.getLayoutMap?.()
  .then(m => (face = m))
  .catch(() => {});
export function cap(c) {
  if (!c) return '';
  const s = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: t('Интервал'), ShiftLeft: 'Shift', ControlLeft: 'Ctrl', AltLeft: 'Alt', Enter: 'Enter', Backspace: 'Backspace' }[c];
  return s || face?.get?.(c)?.toUpperCase() || c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');
}
const first = (opt, a) => cap(keysOf(opt)[a].find(Boolean) || '') || '?';
// Текстът с клавишите за началото на карането и за обучението
export const keyTip = opt =>
  t('{0} и {1} завиват, {2} е газ, {3} е спирачка. {4} пуска турбото, {5} сменя изгледа.', first(opt, 'l'), first(opt, 'r'), first(opt, 'g'), first(opt, 'b'), first(opt, 'n'), first(opt, 'v'));
export const stepKeys = (opt, s) => [...s].map(q => (/[a-z]/.test(q) ? first(opt, q) : q)).join(' ');

// Списък с клавишите: в паузата и в началото
export function legend(opt, el, road) {
  const box = el('div', 'kbs'),
    W = WHAT();
  for (const a in DEF) {
    if (a === (road ? 'x' : 'h') || (road && a === 'n')) continue;
    const L = keysOf(opt)[a].filter(Boolean);
    if (!L.length) continue;
    const d = el('p');
    d.append(...L.map(c => el('kbd', '', cap(c))), el('span', '', W[a]));
    box.append(d);
  }
  return box;
}

// Таблицата в „Настройки“: натискаш място, после клавиша
export function keyTable({ opt, el, btn, snd, save }) {
  const box = el('div', 'kbs set'),
    W = WHAT();
  let wait = null;
  const stop = () => {
    removeEventListener('keydown', grab, true);
    wait = null;
  };
  const grab = e => {
    if (!box.isConnected) return stop();
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    const c = one(e.code),
      [a, i] = wait;
    if (e.code === 'Escape') {
      stop();
      return draw();
    }
    if (e.code === 'Backspace' || e.code === 'Delete') return put(a, i, '');
    if (!e.code || NO.test(c)) {
      snd.no();
      return;
    }
    put(a, i, c);
  };
  const put = (a, i, c) => {
    const K = JSON.parse(JSON.stringify(keysOf(opt)));
    if (c) for (const q in K) K[q] = K[q].map(x => (x === c ? '' : x)); // клавишът се маха оттам, където е бил
    K[a][i] = c;
    // без газ, спирачка и завиване не може да се кара: остане ли действие без клавиш, връща си обичайния
    for (const q of ['g', 'b', 'l', 'r']) if (!K[q].some(Boolean)) K[q][0] = DEF[q].find(x => !Object.values(K).flat().includes(x)) || '';
    opt.keys = tidyKeys(K);
    save();
    snd.tick();
    stop();
    draw();
  };
  function draw() {
    box.replaceChildren(
      ...Object.keys(DEF).map(a => {
        const d = el('p');
        d.append(
          el('span', '', W[a]),
          ...[0, 1].map(i => {
            const on = wait?.[0] === a && wait[1] === i,
              b = el('button', on ? 'on' : '', on ? t('Натисни клавиш') : cap(keysOf(opt)[a][i]) || '+');
            b.type = 'button';
            b.setAttribute('aria-label', `${W[a]}, ${i + 1}: ${cap(keysOf(opt)[a][i]) || t('няма')}`);
            b.onclick = () => {
              snd.tick();
              if (!wait) addEventListener('keydown', grab, true);
              wait = [a, i];
              b.blur();
              draw();
            };
            return b;
          }),
        );
        return d;
      }),
    );
    if (opt.keys)
      box.append(
        btn('bt', t('Върни обичайните'), () => {
          snd.tick();
          opt.keys = null;
          save();
          stop();
          draw();
        }),
      );
  }
  draw();
  return box;
}
