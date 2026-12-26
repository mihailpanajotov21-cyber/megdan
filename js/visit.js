// Брои отварянията на играта в GoatCounter: без бисквитки, без имена и без нещо от адреса (кодовете на стаите не се пращат).
// Само на истинския сайт. Без интернет просто не се брои.
export const visit = (loc, ref, w, bot) => {
  if (loc.hostname !== 'playsixthgear.com') return null;
  let r = '';
  try { const u = new URL(ref); if (u.host !== loc.host) r = u.protocol + '//' + u.host; } catch { /* отворена направо */ }
  return 'https://sixthgear.goatcounter.com/count?' + new URLSearchParams({ p: '/', t: 'Sixth Gear', r, s: w, b: bot ? 153 : 0, rnd: Math.random().toString(36).slice(2) });
};
if (globalThis.document) {
  const u = visit(location, document.referrer, screen.width, navigator.webdriver);
  if (u) fetch(u, { mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', keepalive: true }).catch(() => {});
}
