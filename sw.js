// Пази играта в телефона, за да тръгва и без интернет. VERSION и FILES се попълват при подготовка на страницата.
// FILES: файл и отпечатък. При нова версия се теглят само променените файлове, останалите се взимат от старата.
const VERSION = 'megdan-f7556408c5';
const FILES = {
  "./": "37f8e0453b355d88c6d88c08e5e601da046c6405",
  "admin.json": "",
  "fonts.css": "fefc8c6f61cfca86d85a75309dd5c2c4bdbbaa2e",
  "index.html": "37f8e0453b355d88c6d88c08e5e601da046c6405",
  "manifest.webmanifest": "a436cb644d8022c5233db4633fc241384311db3f",
  "server.json": "",
  "style.css": "0abf967ca08af0ca946a816e7d1b1964064e3389",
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
  "js/ai.js": "b0c4e10dcef5fc6b2de39b86f1a755866cd5cd8b",
  "js/audio.js": "43ad016d00b356185fb539dc56bc6058edbfeb0a",
  "js/autos.js": "74b086c60738feaf5d7b964871c84d715815eeda",
  "js/cabin.js": "c99bbb194380f7276bd781a8b873844cb6223a3a",
  "js/cars.js": "bd58dd556b9bb180213bafc1c205e7b9aec52c86",
  "js/dress.js": "98196858c22d82a3068390a2051e547be627279d",
  "js/fx.js": "caba1e404862915d46507b018cc11539cf6a25d9",
  "js/garage.js": "1925b60a25ee4eab06b681df8a37f55896c362aa",
  "js/goals.js": "107610e8751fc1310f320c421479b532b472224d",
  "js/hud.js": "32cc5307366e3ebc182768a728bc28ac9c4c7b90",
  "js/input.js": "9e4f293ad03568a4480db2e99ba9b1d3f9106dc9",
  "js/lang.js": "432f3e0b10a5dd8afa339af99a7e3a5e7960e499",
  "js/looks.js": "5acddde2f9f23aff5e551e7c0a7302bfe795877e",
  "js/main.js": "caeeab6e57b0d952f3edd209919e24a5e1b2c42b",
  "js/mats.js": "954bf60147b0197775b0331953f53df249eda652",
  "js/net.js": "085b35e501f3af43fa0ea71aac489f092c4b3786",
  "js/play.js": "d088579dbe1121bb8ed6469a99d854bb5f5a853f",
  "js/props.js": "c7ee532d62195f8f34fa23084ed22f30bdf7faef",
  "js/race.js": "89ec14b21644d303c42c9026280c42bca5dde5d8",
  "js/stage.js": "d00062c90ec255b950f35d7722eb13654174e7ca",
  "js/store.js": "fe6726c15ac5f894fe02489f04ef17822fc33255",
  "js/tidy.js": "ddb7e0edd480bcee3ff14420d4878fa13a5f3a85",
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
