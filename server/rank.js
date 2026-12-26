// Правилата на Ranked: рангове, точки, сезони. Ползват ги и сървърът, и играта, за да смятат еднакво.
// at: от колко точки; win: монети за победа срещу човек; end: монети в края на сезона. Нов ранг (Mythic) се добавя накрая
export const RANKS = [
  { id: 'Bronze', at: 0, win: 400, end: 2000 },
  { id: 'Silver', at: 300, win: 600, end: 4000 },
  { id: 'Gold', at: 700, win: 800, end: 6000 },
  { id: 'Diamond', at: 1200, win: 1000, end: 10000 },
  { id: 'Legend', at: 1800, win: 1200, end: 20000 },
];
export const LOSS = 100; // монети за загуба срещу човек
export const BOTTOP = 3; // срещу компютър не се влиза в този ранг и нагоре
export const LAST = 13.83; // класът на най-бързата кола, която се купува (js/cars.js)
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const rankOf = pts => RANKS.findLastIndex(r => pts >= r.at);

// Колко бърза е колата: класът ѝ плюс частите за двигателя; тайната кола се брои колкото най-бързата
export const paceOf = (cls, eng) => clamp(+cls || 0, 0, LAST) + 0.6 * clamp(Math.round(+eng) || 0, 0, 3);

// Промяната в точките. diff: с колко колата на другия е по-бърза от моята
export function change(pts, win, diff = 0, bot = false) {
  const d = win ? clamp(Math.round(30 + 2 * diff), 15, 45) : -clamp(Math.round(20 - 1.5 * diff), 8, 30);
  if (!bot) return Math.max(-pts, d);
  const top = RANKS[BOTTOP].at - 1;
  return pts > top ? 0 : clamp(Math.round(d / 2), -pts, top - pts);
}
export const coinsFor = (pts, win, bot = false) => (win ? RANKS[rankOf(pts)].win : LOSS) / (bot ? 2 : 1);

// Сезонът е календарен месец по Гринуич
export const seasonOf = ms => {
  const d = new Date(ms);
  return d.getUTCFullYear() * 12 + d.getUTCMonth();
};
export const seasonEnd = s => Date.UTC(Math.floor(s / 12), (s % 12) + 1, 1);

export const fresh = s => ({ pts: 0, s, w: 0, l: 0, best: -1, gift: null });
// Нов месец: награда според ранга от стария и с един ранг надолу за всеки изминал месец
export function roll(q, s) {
  if (q.s >= s) return q;
  const played = q.w + q.l > 0,
    rank = rankOf(q.pts);
  let pts = q.pts;
  for (let i = q.s; i < s && pts > 0; i++) pts = RANKS[Math.max(0, rankOf(pts) - 1)].at;
  return { ...q, pts, s, w: 0, l: 0, gift: played ? { s: q.s, rank, coins: RANKS[rank].end + (q.gift?.coins || 0) } : q.gift };
}
export function apply(q, d, win) {
  const pts = Math.max(0, q.pts + d);
  return { ...q, pts, w: q.w + (win ? 1 : 0), l: q.l + (win ? 0 : 1), best: Math.max(q.best, rankOf(pts)) };
}

// Трасетата и най-доброто възможно време на всяко: 85% от това на идеален компютър с най-бързата кола. По-бързото е измислено
export const STAGES = {
  yazovira: 66,
  letishte: 75,
  karierata: 62,
  predela: 33,
  koncheto: 30,
  kaliakra: 32,
  defileto: 42,
  okolovrastno: 36,
};
