// Пази играта в телефона, за да тръгва и без интернет. VERSION и FILES се попълват при подготовка на страницата.
// FILES: файл и отпечатък. При нова версия се теглят само променените файлове, останалите се взимат от старата.
const VERSION = 'megdan-5f47bd331f';
const FILES = {
  "./": "b416d5453fb6dcb770131699db945393d2ff7425",
  "admin.json": "",
  "fonts.css": "fefc8c6f61cfca86d85a75309dd5c2c4bdbbaa2e",
  "index.html": "b416d5453fb6dcb770131699db945393d2ff7425",
  "manifest.webmanifest": "a436cb644d8022c5233db4633fc241384311db3f",
  "server.json": "",
  "style.css": "982171b74b39d51ba3c662a8e9bb7c920b0bd048",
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
  "js/ai.js": "0947734694e1506985220e835567a2d37a88664d",
  "js/audio.js": "43ad016d00b356185fb539dc56bc6058edbfeb0a",
  "js/autos.js": "74b086c60738feaf5d7b964871c84d715815eeda",
  "js/cabin.js": "c99bbb194380f7276bd781a8b873844cb6223a3a",
  "js/cars.js": "bd58dd556b9bb180213bafc1c205e7b9aec52c86",
  "js/dress.js": "98196858c22d82a3068390a2051e547be627279d",
  "js/fx.js": "1f9521b6362d78cdab96db948196d6593d7a9fb7",
  "js/garage.js": "1925b60a25ee4eab06b681df8a37f55896c362aa",
  "js/goals.js": "107610e8751fc1310f320c421479b532b472224d",
  "js/hud.js": "96010a4c16deef3dcef14038169aab58431874ba",
  "js/input.js": "9e4f293ad03568a4480db2e99ba9b1d3f9106dc9",
  "js/lang.js": "caa32aed808135de9de51a133af4dafeb71820e0",
  "js/looks.js": "5acddde2f9f23aff5e551e7c0a7302bfe795877e",
  "js/main.js": "229d1ede3b910e872e8c1acf75c62379e7aec361",
  "js/mats.js": "954bf60147b0197775b0331953f53df249eda652",
  "js/net.js": "63d0cef9356516f64e94c8b537e721610730107d",
  "js/online.js": "73f15fb75bfcf096bb211ccb07675d97b68c3889",
  "js/play.js": "6bb601b009c1ff524d93289085105f9cb1342ad3",
  "js/props.js": "c7ee532d62195f8f34fa23084ed22f30bdf7faef",
  "js/race.js": "89ec14b21644d303c42c9026280c42bca5dde5d8",
  "js/stage.js": "d00062c90ec255b950f35d7722eb13654174e7ca",
  "js/store.js": "d4ca42843aa52112cb5ee018331a34aaaeb7b56c",
  "js/tidy.js": "ebe2f6f6b2306ef7eef64b5ff1e2c2a2fc4470ac",
  "js/track.js": "2c2b3ff5790b9e11663dc1f8bb3887bbd4050e20",
  "js/traffic.js": "dd367571acef5e92f34c33f8ecc387dea8a699b0",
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
