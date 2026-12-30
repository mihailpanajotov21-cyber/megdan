// Правилата на Traffic: шест карти с рисунка отгоре. Излиза само веднъж преди първото каране, после от бутона „Правила“
import { t } from './lang.js';
import { pace } from './units.js';

// кола, гледана отгоре, предницата е нагоре
const auto = (x, y, c, o = '') =>
  `<g transform="translate(${x} ${y}) ${o}"><rect x="-8.500" y="-16" width="17" height="32" rx="5" fill="#0008" transform="translate(1.500 2)"/><rect x="-8.500" y="-16" width="17" height="32" rx="5" fill="${c}"/><path d="M-6.500-6.500Q0-10 6.500-6.500L5.500-1.500H-5.500zM-5.500 9H5.500L6.500 12.500H-6.500z" fill="#1a1420"/><rect x="-5.500" y="-.5" width="11" height="8.500" rx="2" fill="#ffffff2e"/><path d="M-7-15h4M3-15h4" stroke="#fff6cf" stroke-width="2.200" stroke-linecap="round"/><path d="M-7 15h4M3 15h4" stroke="#ff5a4a" stroke-width="2" stroke-linecap="round"/></g>`;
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
  coin: () => {
    const c = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#b97a10"/><circle cx="${x}" cy="${y - 1.5}" r="${r}" fill="#ffc93c"/><circle cx="${x}" cy="${y - 1.5}" r="${r * 0.62}" fill="none" stroke="#b97a10" stroke-width="2.500"/>`;
    return `<rect width="96" height="96" rx="9" fill="#26121a"/>${c(34, 60, 19)}${c(63, 66, 15)}${c(56, 32, 17)}`;
  },
};
const CARDS = [
  ['fast', () => t('Над 200 км/ч'), () => t('Точките за пътя стават двойни. Под 200 км/ч разминаванията не носят нищо.')],
  ['near', () => t('Мини на косъм'), () => t('Първата кола носи 100 точки, следващата 200, после 300 и така до 2000. Имаш 7 секунди до следващата.')],
  ['gate', () => t('Между две коли'), () => t('Минеш ли между две наведнъж, точките и от двете са двойни.')],
  ['light', () => t('Фарове'), () => t('Присветни и колата с триъгълника се дръпва от пътя ти. Насрещните не се дръпват.')],
  ['crash', () => t('Удар'), () => t('Силен удар е край на карането. Пуснеш ли газта под 200 км/ч, ударът е лек и продължаваш.')],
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
  // cop: правилото за удара е друго
  // yes: какво става след бутона, away: след стрелката назад (ако е различно), label: какво пише на бутона
  const rules = {
    away: null,
    open(label, yes, away, cop) {
      done = yes;
      rules.away = away;
      $('ru-go').firstChild.textContent = label;
      $('ru-box').replaceChildren(
        ...CARDS.map(([k, name, text]) => {
          const d = el('div'),
            p = el('div', 'pic'),
            q = el('p');
          p.innerHTML = `<svg viewBox="0 0 96 96" aria-hidden="true">${PIC[k]()}</svg>`;
          q.append(el('b', '', name()), el('span', '', cop && k === 'crash' ? t('Ударът само те бави. Хващат те чак когато полицията спре пред теб и не можеш да продължиш.') : text()));
          d.append(p, q);
          return d;
        }),
      );
      $('ru-box').scrollTop = 0;
      go('rules');
      $('ru-go').focus({ preventScroll: true });
    },
  };
  return rules;
}
