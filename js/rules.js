// Правилата на Traffic: шест карти с рисунка отгоре, а за преследването други шест. Излизат само веднъж преди първото каране, после от бутона „Правила“
import { t } from './lang.js';
import { pace } from './units.js';

// кола, гледана отгоре, предницата е нагоре
const auto = (x, y, c, o = '') =>
  `<g transform="translate(${x} ${y}) ${o}"><rect x="-8.500" y="-16" width="17" height="32" rx="5" fill="#0008" transform="translate(1.500 2)"/><rect x="-8.500" y="-16" width="17" height="32" rx="5" fill="${c}"/><path d="M-6.500-6.500Q0-10 6.500-6.500L5.500-1.500H-5.500zM-5.500 9H5.500L6.500 12.500H-6.500z" fill="#1a1420"/><rect x="-5.500" y="-.5" width="11" height="8.500" rx="2" fill="#ffffff2e"/><path d="M-7-15h4M3-15h4" stroke="#fff6cf" stroke-width="2.200" stroke-linecap="round"/><path d="M-7 15h4M3 15h4" stroke="#ff5a4a" stroke-width="2" stroke-linecap="round"/></g>`;
// полицейска кола: черно-бяла, с червена и синя лампа
const cop = (x, y, o = '') => auto(x, y, '#15161c', o) + `<g transform="translate(${x} ${y}) ${o}"><rect x="-8.500" y="-3" width="17" height="11" fill="#f4f6fa"/><rect x="-6.500" y="0" width="6.500" height="4" fill="#ff2a2a"/><rect x="0" y="0" width="6.500" height="4" fill="#2a6bff"/></g>`;
const ME = '#ffb21e',
  A = '#e9edf2',
  B = '#4f9bff';
const road = (inner, lanes = [32, 64]) =>
  `<rect width="96" height="96" rx="9" fill="#34323c"/>${lanes.map(x => `<path d="M${x}-4V100" stroke="#ffffff66" stroke-width="2.200" stroke-dasharray="12 10"/>`).join('')}${inner}`;
const say = (x, y, s, c = '#fff', z = 17) => `<text x="${x}" y="${y}" fill="${c}" stroke="#1a0a10" stroke-width="4" paint-order="stroke" stroke-linejoin="round" font-size="${z}" font-weight="800" text-anchor="middle" font-family="SofiaX, sans-serif">${s}</text>`;
const PIC = {
  fast: () => {
    const p = (r, a) => [48 + r * Math.cos(a), 57 + r * Math.sin(a)].map(v => v.toFixed(1)).join(' '),
      arc = (a, b, c) => `<path d="M${p(35, a)}A35 35 0 ${b - a > Math.PI ? 1 : 0} 1 ${p(35, b)}" fill="none" stroke="${c}" stroke-width="9"/>`,
      s = 2.5,
      m = 5.2,
      e = 6.92;
    return `<rect width="96" height="96" rx="9" fill="#26121a"/>${arc(s, m, '#6b6570')}${arc(m, e, '#74f297')}<path d="M48 57L${p(27, 5.75)}" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="48" cy="57" r="5" fill="#fff"/>${say(60, 14, pace(200) === 200 ? 200 : 125, '#fff', 15)}${say(48, 88, '×2', '#74f297', 25)}`;
  },
  near: () => road(`${auto(35, 60, ME)}${auto(56, 42, A)}<path d="M45.500 26v44" stroke="#74f297" stroke-width="2.500" stroke-dasharray="4 3"/>${say(30, 24, '+100', '#74f297', 19)}`, [26, 66]),
  gate: () => road(`${auto(24, 44, A)}${auto(48, 56, ME)}${auto(72, 40, B)}${say(48, 27, '×2', '#74f297', 25)}`),
  light: () =>
    road(
      `<defs><linearGradient id="rul" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff3b8" stop-opacity=".95"/><stop offset="1" stop-color="#fff3b8" stop-opacity="0"/></linearGradient></defs><path d="M41 58L37 14H59L55 58z" fill="url(#rul)"/>${auto(48, 75, ME)}${auto(57, 25, A, 'rotate(16)')}<path d="M68 38Q80 34 81 20" fill="none" stroke="#74f297" stroke-width="3.500" stroke-linecap="round"/><path d="M75.500 23L81.500 15L86.500 23.500z" fill="#74f297"/><path d="M41 2H55L48 11z" fill="#ff4a3a" stroke="#1a0a10" stroke-width="1.500"/>`,
      [30, 66],
    ),
  crash: () => road(`${auto(48, 71, ME)}${auto(48, 30, A)}<path d="M48 36l4 9 10-4-5 9 9 5-10 2 2 10-8-6-7 7-1-10-10-1 8-6-6-8 10 3z" fill="#ff5a2a" stroke="#ffd34f" stroke-width="2.500" stroke-linejoin="round"/>`),
  stars: () => {
    const st = (x, y, r, c) => `<path transform="translate(${x} ${y}) scale(${r})" d="M0-10l3 6.600 7.100.8-5.200 4.900 1.400 7L0 5.800-6.300 9.300l1.400-7L-10.100-2.600-3-3.400z" fill="${c}" stroke="#7a3d00" stroke-width="1.200" stroke-linejoin="round"/>`;
    return `<rect width="96" height="96" rx="9" fill="#26121a"/>${[0, 1, 2, 3, 4].map(i => st(16 + i * 16, 26, 0.78, i < 4 ? '#ffcf3f' : '#5b4650')).join('')}${cop(26, 68)}${cop(48, 68)}${cop(70, 68)}`;
  },
  bust: () => road(`${auto(48, 68, ME)}${cop(48, 32)}${cop(22, 60)}<rect x="20" y="4" width="56" height="7" rx="2" fill="#0009"/><rect x="20" y="4" width="40" height="7" rx="2" fill="#ff3b30"/>`),
  block: () => road(`${cop(18, 30, 'rotate(80)')}${cop(50, 34, 'rotate(100)')}${auto(80, 70, ME)}<path d="M80 48V22M73 30l7-9 7 9" fill="none" stroke="#74f297" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`, [34, 66]),
  spikes: () =>
    road(`${cop(40, 18)}<rect x="17" y="46" width="46" height="6" fill="#ffb21e"/><path d="${Array.from({ length: 8 }, (_, i) => `M${18 + i * 5.7} 48l2.800-9 2.800 9z`).join('')}" fill="#fff" stroke="#1a0a10" stroke-width=".8"/>${auto(40, 78, ME)}<path d="M54 74Q76 68 78 40" fill="none" stroke="#74f297" stroke-width="4" stroke-linecap="round"/><path d="M71 44l7-9 7 9.500z" fill="#74f297"/>`, []),
  smash: () => road(`${cop(44, 29, 'rotate(9)')}${auto(40, 71, ME)}<path d="M36 40l4 8 9-3-4 8 8 5-9 1 1 9-7-5-7 6-1-9-9-1 7-5-5-7 9 2z" fill="#ff5a2a" stroke="#ffd34f" stroke-width="2.500" stroke-linejoin="round"/>${say(74, 54, '+50', '#74f297', 16)}<circle cx="74" cy="67" r="7" fill="#ffc93c" stroke="#b97a10" stroke-width="2.500"/>`),
  coin: () => {
    const c = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#b97a10"/><circle cx="${x}" cy="${y - 1.5}" r="${r}" fill="#ffc93c"/><circle cx="${x}" cy="${y - 1.5}" r="${r * 0.62}" fill="none" stroke="#b97a10" stroke-width="2.500"/>`;
    return `<rect width="96" height="96" rx="9" fill="#26121a"/>${c(34, 60, 19)}${c(63, 66, 15)}${c(56, 32, 17)}`;
  },
};
const CARDS = [
  ['fast', () => t('Над 200 км/ч'), () => t('Точките за пътя стават двойни. Под 200 км/ч разминаванията не носят нищо.')],
  ['near', () => t('Мини на косъм'), () => t('Първата кола носи 100 точки, следващата 200, после 300 и така до 2000. Имаш 7 секунди до следващата.')],
  ['gate', () => t('Между две коли'), () => t('Минеш ли между две наведнъж, точките и от двете са двойни.')],
  ['light', () => t('Фарове'), () => t('Присветни и колата пред теб се дръпва от пътя ти. Насрещните и полицаите не се дръпват.')],
  ['crash', () => t('Удар'), () => t('Силен удар е край на карането. Пуснеш ли газта под 200 км/ч, ударът е лек и продължаваш.')],
  ['coin', () => t('Монети'), () => t('По 2 за всяка подмината кола и по 1 за всяка секунда над 200 км/ч.')],
];
// същото за „Полицейско преследване“
const COPS = [
  ['stars', () => t('Звездите'), () => t('От 1 до 5, колкото по-дълго издържиш. При 1 те гони един полицай, при 2 и 3 двама, при 4 и 5 трима. Петата идва на 2:20.')],
  ['bust', () => t('Арест'), () => t('Ударът само те бави. Хващат те чак когато полицията спре пред теб и не можеш да продължиш.') + ' ' + t('Дай назад и ги заобиколи!')],
  ['block', () => t('Блокади'), () => t('От 3 звезди нататък. Мини през дупката: 500 точки. Закачиш ли само края, пак минаваш.')],
  ['spikes', () => t('Шипове'), () => t('От 4 звезди нататък полицай отпред ги хвърля на пътя. Минеш ли през тях, 5 секунди караш бавно.')],
  ['smash', () => t('Блъснати полицаи'), () => t('Блъсни този пред теб или го остави да се удари в кола: 50 монети. Един удар отстрани или два със засилка отзад и излиза от пътя.')],
  ['coin', () => t('Монети'), () => t('По 2 за всяка подмината кола и по 1 за всяка секунда над 200 км/ч.')],
];

export function rulesScreen({ $, el, snd, go }) {
  let done = null;
  $('ru-go').onclick = () => {
    snd.tick();
    done();
  };
  $('rules').querySelector('.back').onclick = () => {
    snd.tick();
    (rules.away || done)();
  };
  $('ru-demo').onclick = () => {
    snd.tick();
    rules.demo?.();
  };
  // chase: правилата на преследването
  // yes: какво става след бутона, away: след стрелката назад (ако е различно), label: какво пише на бутона
  const rules = {
    away: null,
    demo: null, // какво става след „Гледай урока“
    open(label, yes, away, chase) {
      done = yes;
      rules.away = away;
      $('ru-go').firstChild.textContent = label;
      $('ru-box').replaceChildren(
        ...(chase ? COPS : CARDS).map(([k, name, text]) => {
          const d = el('div'),
            p = el('div', 'pic'),
            q = el('p');
          p.innerHTML = `<svg viewBox="0 0 96 96" aria-hidden="true">${PIC[k]()}</svg>`;
          q.append(el('b', '', name()), el('span', '', text()));
          d.append(p, q);
          return d;
        }),
      );
      $('rules').querySelector('h2').textContent = chase ? t('Полицейско преследване') : t('Правила в „Между колите“');
      $('rules').querySelector('footer p').hidden = !!chase;
      $('ru-demo').hidden = !chase || !rules.demo;
      $('ru-demo').firstChild.textContent = t('Гледай урока');
      $('ru-box').scrollTop = 0;
      go('rules');
      $('ru-go').focus({ preventScroll: true });
    },
  };
  return rules;
}
