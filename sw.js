// Пази играта в телефона, за да тръгва и без интернет. VERSION и FILES се попълват при подготовка на страницата.
// FILES: файл и отпечатък. При нова версия се теглят само променените файлове, останалите се взимат от старата.
const VERSION = 'megdan-c112185871';
const FILES = {
  "./": "815cf7b4de7cdb1dffc5cb65731180c197351928",
  "admin.json": "",
  "fonts.css": "072812bea781ed76883d1351d3aa69998db304e2",
  "index.html": "815cf7b4de7cdb1dffc5cb65731180c197351928",
  "logo.svg": "19b8228c0099e0d387e0d1145d8bfdc1ec3ea18f",
  "manifest.webmanifest": "5f41befb73579845689b15c362126c81d51eb47a",
  "server.json": "",
  "style.css": "5503bdf48d5966dd8af74e9e48897c57c33d6849",
  "thumb.jpg": "59de7be9e366124830c6d39c72818ba777722029",
  "data/cars.txt": "b05895d18520cf898cebef4a0bf0078f41ede7cb",
  "data/cars2.txt": "c485d9e03c2481e30b478e906fb0ed38a717247c",
  "fonts/ccn.woff2": "5d2050fbf07e364f3887946de73e9226e2c03d01",
  "fonts/cln.woff2": "fb0983fa96f42a90553a59144b15236e32f0ddde",
  "fonts/tkc.woff2": "fdc5bf8f617508c0fa599f9cb1ceb5193b01d18c",
  "fonts/tkl.woff2": "4855f878ca7de61459b6612eceb36f84d04c4cd6",
  "fonts/xci.woff2": "b8fa6ce218e39fdb64f12f1660a27a7f82572e23",
  "fonts/xcn.woff2": "c0a6104926c574c052627de656a18f9c01d1ba5f",
  "fonts/xli.woff2": "075489482e3200c21ecec4ffca3351114aebc663",
  "fonts/xln.woff2": "6050766c9ffcbdbcf905b341194153cd5cfe89af",
  "icons/icon-192.png": "d7b028f0432789e454b3d517776f6e8bab683d7b",
  "icons/icon-512.png": "643c14bd2281243d9a17ede6a9fd536df7618769",
  "icons/icon-mask-512.png": "beed2f06eb1b1eb120e95ff7c1f1220930c60b92",
  "js/ai.js": "5361faba7035dd1df906d29620d9ef4716f7fde0",
  "js/audio.js": "43ad016d00b356185fb539dc56bc6058edbfeb0a",
  "js/autos.js": "eb929ca4e86c6cb027320dc530cc114487466b85",
  "js/cabin.js": "3bbb2bce5306180be5c83ffed596a6546d57a6ac",
  "js/cars.js": "e477e302146bc3d3477fb5cc5ae8d2f9a4493d49",
  "js/dress.js": "d31f06b410e502a4d336839880289e917afafb89",
  "js/fx.js": "6a84399ba46d1ab97334dc82bdf93905727a106e",
  "js/garage.js": "6b9e752fdfef5adfc45ad3922746dad7c3bb1362",
  "js/goals.js": "c835fd3ee0a18234509e41ef4b0dba5cd85055fb",
  "js/hud.js": "2841b0c13231e738df495def243162603af2f18f",
  "js/input.js": "0511f995631990d1babd5f77604eb4a9a454a062",
  "js/lang.js": "0f68dd96dbf51fa4cf624d0ec4dab4a241e99629",
  "js/lesson.js": "80efcce2b9d00b9ddd2fa676f2135f4c971a02ca",
  "js/line.js": "be1626b4c52bf2af9e909c9c10a5d8b0af4caf4c",
  "js/looks.js": "69a8d4f296b31df84bb648926f5f0e64e286e05f",
  "js/main.js": "cb12c2cf0697b0244d43680d376a072e617df677",
  "js/mats.js": "954bf60147b0197775b0331953f53df249eda652",
  "js/net.js": "0ba464648c523b5d6dea93daa9c00231afd22528",
  "js/online.js": "503e5d38563512ce2c0bd918eeadc3f7755134c6",
  "js/play.js": "0a3b0acc29dafc1db322b82d64aa5b4ef6fa6085",
  "js/props.js": "c7ee532d62195f8f34fa23084ed22f30bdf7faef",
  "js/race.js": "180363ef04fd661b2aa86f4ba8dcfae19ba4a7fc",
  "js/records.js": "50dcb3802302ba31458c5734d0d4d6556ca222f7",
  "js/slide.js": "87cec2080fe4162dd739f09a159cea33462bb647",
  "js/spirit.js": "9003a7954f26aa1237f21319182eab1835902297",
  "js/stage.js": "7137130f103dbac26d7b00e8c8848af184d2761e",
  "js/store.js": "10c83e90124b375706e8f37af2366addf9082ba7",
  "js/tidy.js": "a038d00341f512879727b964cc762fc21dfc6da6",
  "js/track.js": "6844e3277c757f9a2e6c53493887bfa9135310db",
  "js/traffic.js": "4270022f09152d3d1fc3a1820c048927d1422cae",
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
