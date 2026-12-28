// Мили и мили в час: в САЩ и Великобритания пътят и скоростта се показват така, навсякъде другаде в километри.
// Държавата се познава по часовата зона на телефона, нищо не се праща никъде. Самата игра смята винаги в километри
export const MILE = 0.621371;
const zone = (() => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    return '';
  }
})();
export const miles =
  /^(US\/|America\/(New_York|Detroit|Chicago|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Metlakatla|Yakutat|Nome|Adak|Menominee|Indiana|Kentucky|North_Dakota|Fort_Wayne|Indianapolis|Louisville|Shiprock)|Pacific\/Honolulu|Europe\/(London|Belfast|Jersey|Guernsey|Isle_of_Man)|GB)/.test(
    zone,
  );

const NAME = { bg: ['мили/ч', 'мили'], ru: ['миль/ч', 'миль'], tr: ['mil/sa', 'mil'] };
// Скорост от км/ч: праговете 200 и 250 от текстовете стават 125 и 155
export const pace = v => (miles ? Math.round(v * MILE) : Math.round(v));
const round = v => ({ 200: 125, 250: 155 })[v] || Math.round(v * MILE);
const read = (s, dot) => +(dot ? s.replace(/,/g, '') : s.replace(/[.\s\u202f\u00a0](?=\d{3}\b)/g, '').replace(',', '.'));
function far(s, dot) {
  const v = read(s, dot) * MILE,
    x = v >= 100 || !v ? String(Math.round(v)) : v.toFixed(1).replace(/\.0$/, '');
  const [a, b] = x.split('.'),
    g = a.replace(/\B(?=(\d{3})+$)/g, dot ? ',' : '\u202f');
  return b ? g + (dot ? '.' : ',') + b : g;
}
const N = '\\d[\\d.,\\u202f\\u00a0]*';
const SPEED = new RegExp(`(\\d+)([\\s\\u00a0]?)(?:км/ч|km/h|km/sa)`, 'g'),
  PAIR = new RegExp(`(${N})( (?:от|of|von|из|de|sur) | / )(${N}) (?:км|km)(?![/\\p{L}])`, 'gu'),
  ROAD = new RegExp(`(${N}) (?:км|km)(?![/\\p{L}])`, 'gu');
// Готов надпис на който и да е език: сменя километрите в него с мили
export function local(s, lang) {
  if (!miles || !/км|km/.test(s)) return s;
  const [h, m] = NAME[lang] || ['mph', 'mi'],
    dot = lang === 'en';
  if (/^(км\/ч|km\/h|km\/sa)$/.test(s)) return h;
  if (/^(км|km)$/.test(s)) return m;
  return s
    .replace(SPEED, (_, n, g) => round(+n) + (g || ' ') + h)
    .replace(PAIR, (_, a, w, b) => far(a, dot) + w + far(b, dot) + ' ' + m)
    .replace(ROAD, (_, a) => far(a, dot) + ' ' + m)
    .replace(/\bkilometres\b/gi, 'miles');
}
