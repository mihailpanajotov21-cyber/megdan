// Иконите на ранговете: щит с лоста от логото. С всеки ранг крилата растат, а Legend носи корона
const TINT = [
  ['#ffd9b0', '#e39a5c', '#a85a26', '#5a2a0e'],
  ['#ffffff', '#e8eef5', '#9fadbd', '#4b5968'],
  ['#fff6c4', '#ffd84f', '#d99608', '#7a4a02'],
  ['#ffffff', '#a9f0ff', '#3aa6f0', '#173f8a'],
  ['#ffe27a', '#ff7a3c', '#d4071f', '#4d0212'],
];
export const TINTS = TINT;
export const tintOf = i => TINT[Math.max(0, i)][1];
let no = 0;
// Картинката като текст; px: размер, когато се рисува върху платно; part: само l или r крило, c корона, b щит
export function badgeSvg(i, px, part) {
  i = Math.max(0, Math.min(TINT.length - 1, i));
  const [h, a, b, c] = TINT[i],
    id = 'bdg' + no++,
    g = `url(#${id})`,
    s = `stroke="${c}" stroke-width="2.6" stroke-linejoin="round"`;
  let st = '';
  const w = { 1: '', '-1': '' };
  for (let k = 0; k < i; k++) {
    const y = 30 + k * 11,
      L = 26 - k * 2 + i * 2;
    for (const q of [1, -1])
      w[q] += `<path d="M${50 + q * 20} ${y}C${50 + q * (24 + L * 0.6)} ${y - 14} ${50 + q * (26 + L * 0.8)} ${y - 16} ${50 + q * (22 + L)} ${y - 20} ${50 + q * (24 + L)} ${y - 4} ${50 + q * (20 + L * 0.6)} ${y + 10} ${50 + q * 18} ${y + 13}z" fill="${g}" ${s}/>`;
  }
  for (let k = 0; k <= i; k++)
    st += `<path d="M0-6 1.8-1.9 6-1.6 2.8 1.2 3.8 5.4 0 3.1-3.8 5.4-2.8 1.2-6-1.6-1.8-1.9z" transform="translate(${50 + (k - i / 2) * 9} 80) scale(.62)" fill="${h}"/>`;
  const crown = i === 4 ? `<path d="M34 18 30 2 41 10 50 0 59 10 70 2 66 18z" fill="${h}" ${s}/>` : '';
  const see = p => !part || part === p,
    body = `<path d="M50 14 78 22V52C78 74 64 88 50 96 36 88 22 74 22 52V22z" fill="${c}"/><path d="M50 20 72 26V52C72 70 61 82 50 89 39 82 28 70 28 52V26z" fill="${g}"/><path d="M38 34V66M50 34V66M62 34V50M38 50H62" stroke="${c}" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="62" cy="64" r="6.5" fill="${h}" stroke="${c}" stroke-width="2"/>${st}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -4 112 104"${px ? ` width="${Math.round(px * 1.077)}" height="${px}"` : ''} aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${h}"/><stop offset=".35" stop-color="${a}"/><stop offset=".62" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>${see('r') ? w[1] : ''}${see('l') ? w[-1] : ''}${see('c') ? crown : ''}${see('b') ? body : ''}</svg>`;
}
// size в rem; name: рангът, прочетен от екранен четец
export function badge(i, size = 3, name) {
  const s = document.createElement('span');
  s.className = 'badge';
  s.style.cssText = `width:${size * 1.077}rem;height:${size}rem`;
  s.innerHTML = badgeSvg(i);
  if (name) {
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', name);
  }
  return s;
}
