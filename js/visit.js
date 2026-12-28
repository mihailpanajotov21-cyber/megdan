// Брои отварянията на играта в GoatCounter: без бисквитки, без имена и без нещо от адреса (кодовете на стаите не се пращат).
// Само на истинския сайт. Без интернет просто не се брои. Броенията са три:
//   „/“     посещение: същият телефон се брои пак чак след 8 часа (това го прави самият GoatCounter)
//   „day“   веднъж на ден от телефон, от полунощ до полунощ по българско време; телефонът помни само датата и не я праща
//   „open“  всяко отваряне, без почивка
const DAY = 'sg-day';
export const sofia = d => new Intl.DateTimeFormat('sv', { timeZone: 'Europe/Sofia' }).format(d); // 2026-12-28
export const visit = (loc, ref, w, bot, fresh) => {
  if (loc.hostname !== 'playsixthgear.com') return [];
  let r = '';
  try { const u = new URL(ref); if (u.host !== loc.host) r = u.protocol + '//' + u.host; } catch { /* отворена направо */ }
  const url = o => 'https://sixthgear.goatcounter.com/count?' + new URLSearchParams({ ...o, s: w, b: bot ? 153 : 0, rnd: Math.random().toString(36).slice(2) }),
    one = (p, t) => url({ p, t, e: true, ns: true });
  return [url({ p: '/', t: 'Sixth Gear', r }), one('open', 'Every open'), ...(fresh ? [one('day', 'Once a day')] : [])];
};
// Първо отваряне за деня ли е. Ако браузърът казва „не ме следи“, датата не се пази и дневното броене се пропуска.
export const firstToday = (box, nav, now = new Date()) => {
  if (nav.globalPrivacyControl || nav.doNotTrack === '1') return false;
  try {
    const d = sofia(now);
    if (box.getItem(DAY) === d) return false;
    box.setItem(DAY, d);
    return box.getItem(DAY) === d;
  } catch { return false; } // няма памет: не се брои, иначе всяко отваряне щеше да е нов ден
};
if (globalThis.document) {
  const real = location.hostname === 'playsixthgear.com';
  for (const u of visit(location, document.referrer, screen.width, navigator.webdriver, real && firstToday(localStorage, navigator)))
    fetch(u, { mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', keepalive: true }).catch(() => {});
}
