// Пази играта в телефона, за да тръгва и без интернет. VERSION и FILES се попълват при подготовка на страницата.
// FILES: файл и отпечатък. При нова версия се теглят само променените файлове, останалите се взимат от старата.
const VERSION = 'megdan-a6dfb42a76';
const FILES = {
  "./": "b0bae5566336631d791971dbc65c8dc817853d38",
  "admin.json": "",
  "fonts.css": "fefc8c6f61cfca86d85a75309dd5c2c4bdbbaa2e",
  "index.html": "b0bae5566336631d791971dbc65c8dc817853d38",
  "manifest.webmanifest": "0c84fb17f849352ab9cdf7b08a282b411b883838",
  "server.json": "",
  "style.css": "b9428e2ad0c7ac39b23eb94ea7f740b45ce45d05",
  "thumb.jpg": "c3afffff048a84c815047b000e944bd34a812ec5",
  "data/cars.txt": "0c09e29bb9fbb1ae25effedebdd7910efe2075d2",
  "data/cars2.txt": "ae0811991642787a7b139543585ac40ae274dcae",
  "fonts/ccn.woff2": "5d2050fbf07e364f3887946de73e9226e2c03d01",
  "fonts/cln.woff2": "fb0983fa96f42a90553a59144b15236e32f0ddde",
  "fonts/xci.woff2": "b8fa6ce218e39fdb64f12f1660a27a7f82572e23",
  "fonts/xcn.woff2": "c0a6104926c574c052627de656a18f9c01d1ba5f",
  "fonts/xli.woff2": "075489482e3200c21ecec4ffca3351114aebc663",
  "fonts/xln.woff2": "6050766c9ffcbdbcf905b341194153cd5cfe89af",
  "icons/icon-192.png": "9f63bdfff33e4bf6f18d2833feeeb28b622c1a49",
  "icons/icon-512.png": "b59ececf8103c11b2622d16433def4fa96f00921",
  "icons/icon-mask-512.png": "c620ae27f8089bb970b79b666ba1ed29238c9e28",
  "js/ai.js": "880a60e12f3e7845b7094189719e333d201a550a",
  "js/audio.js": "8dd6c8a7d6964e2804ee12e6e4e72d5ca1b676fe",
  "js/cabin.js": "c99bbb194380f7276bd781a8b873844cb6223a3a",
  "js/cars.js": "901c70d24ffed6dc3f52c1165478467e1cc860b9",
  "js/dress.js": "c6d994d20a2acbe5c5116dce530e1e784a6b1eb5",
  "js/fx.js": "49ddddf748b69d56826468e16d6c2cc11f02185b",
  "js/garage.js": "0390a5ff5c963a7cbf44bc3d6b3081186aeee6bd",
  "js/hud.js": "8bd583f4f072b41f345adb96851bb6378c1f4b9a",
  "js/input.js": "c5136e49e2d239f9689de3a75b494cc96d1e5eab",
  "js/lang.js": "889944c6388f14805629932d510d4ef2818b8e97",
  "js/looks.js": "9a09f894c8fdf728268942e6bdd9e8de2d21c594",
  "js/main.js": "d950141d35aeb375fe761a3e117fd9b478cadf0a",
  "js/mats.js": "671f2cc5b4daf071ad0cf47cddcdea6830604e34",
  "js/net.js": "11c415588ea261115d2d3762c4c92c40e20c0496",
  "js/play.js": "aebba66cbe9b5ea689d0722becc3edd747bccbf0",
  "js/props.js": "f74fb015c4bd572e1c1a6a48cc574b7b2def03c4",
  "js/race.js": "3a44297fbee41c1275f934808cf524a56a15a9ee",
  "js/stage.js": "46618dc9222dde3d77c01ee11d1f418019fb7e03",
  "js/store.js": "c726d5f5de8944c06cb75e16791c8192bb268a24",
  "js/track.js": "318175f02555e465f166bdebf73a031eac01a9f9",
  "js/traffic.js": "58b36d66e680a249749ef0e17a4fdbdb8643f6f4",
  "js/world.js": "72f602009369f6bc5d8083a734234de28f56fffb",
  "lib/three.core.min.js": "d82ca54347b8a9c8056c07b25dd3b65144e53c1e",
  "lib/three.module.min.js": "4e5a663f7ba2e26e43c8cfe5fa5dc9259e0ba6e8"
};
const LIVE = ['server.json', 'admin.json']; // тези винаги се питат първо от мрежата и могат да се сменят отделно

const print = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-1', b))].map(x => x.toString(16).padStart(2, '0')).join('');
async function put(cache, old, file, hash) {
  const o = hash && (await old?.match(file));
  if (o && (await print(await o.clone().arrayBuffer())) === hash) return cache.put(file, o);
  const r = await fetch(new Request(file, { cache: 'reload' }));
  if (!r.ok) throw new Error(file + ' ' + r.status);
  if (hash && (await print(await r.clone().arrayBuffer())) !== hash) throw new Error(file + ' още е стар'); // сървърът не е сменил всичко, пробва се пак по-късно
  return cache.put(file, r);
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const was = (await caches.keys()).filter(n => n.startsWith('megdan-') && n !== VERSION).pop(), old = was && (await caches.open(was)), c = await caches.open(VERSION);
    await Promise.all(Object.entries(FILES).map(([f, h]) => put(c, old, f, h)));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (LIVE.some(f => u.pathname.endsWith('/' + f))) {
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(u.pathname, c)); return r; }).catch(() => caches.match(u.pathname)));
    return;
  }
  e.respondWith(caches.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
