// Седмичният турнир: коя писта и коя кола са тази седмица. Смята се еднакво в телефона и на сървъра, без да се пита никой.
// Седмицата започва в понеделник в 00:00 по Гринуич.
const DAY = 864e5;
export const weekNo = (t = Date.now()) => Math.floor((t / DAY - 4) / 7); // 5 януари 1970 е понеделник
export const weekEnd = n => ((n + 1) * 7 + 4) * DAY;
const ROADS = ['kanyona', 'kaliakra', 'letishte', 'defileto', 'dyunite', 'koncheto', 'gradat', 'okolovrastno', 'solnitsite', 'predela', 'yazovira', 'karierata', 'prohoda'],
  CARS = ['zmey', 'tenekiata', 'sokol', 'donka', 'hala', 'sharkolia', 'vihren', 'smyana', 'musala', 'brasnach', 'krivets'];
const at = (L, n) => L[((n % L.length) + L.length) % L.length];
export const week = (n = weekNo()) => ({ n, id: 'w' + n, st: at(ROADS, n), car: at(CARS, n), up: { e: 3, t: 3, b: 3 }, end: weekEnd(n) });
export const isWeek = id => /^w\d{4}$/.test(id);
