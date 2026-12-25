// Пази играта в телефона, за да тръгва и без интернет. VERSION и FILES се попълват при подготовка на страницата.
// FILES: файл и отпечатък. При нова версия се теглят само променените файлове, останалите се взимат от старата.
const VERSION = 'megdan-c8d47ccdf9';
const FILES = {
  "./": "7fa7f7f406373e4ba0a0ef419c4a037ca166b3aa",
  "admin.json": "",
  "fonts.css": "072812bea781ed76883d1351d3aa69998db304e2",
  "index.html": "7fa7f7f406373e4ba0a0ef419c4a037ca166b3aa",
  "logo.svg": "abfe9da92ce7fbbaebfd048aeeca390af51b800d",
  "manifest.webmanifest": "cd33f79d9f0354019efa1e6537f1d1ae6bbb105c",
  "server.json": "",
  "winners.json": "",
  "style.css": "2ceba8376d2a6879e047267ecf096769bef27e95",
  "thumb.jpg": "2b093d4abecf9b420a15253969e30d79925c28b8",
  "data/cars.txt": "b05895d18520cf898cebef4a0bf0078f41ede7cb",
  "data/cars2.txt": "c485d9e03c2481e30b478e906fb0ed38a717247c",
  "data/cars3.txt": "5d69e4332ab2c95bd3d4fc1003d52f5c5a990018",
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
  "js/ai.js": "b70c7d9f1ea4f432aae35e84a23b75d235193f9d",
  "js/audio.js": "43ad016d00b356185fb539dc56bc6058edbfeb0a",
  "js/autos.js": "3afdb053f434857ac5b02c054e6a29cf37e5bd80",
  "js/cabin.js": "662617895c081ddac8fc033980df69125f000fcb",
  "js/cars.js": "86dd5c0fe3952e39981a92c1e793b5c965fcc9bb",
  "js/dress.js": "245b85b8b947002b8026426460dadf6915cfe71d",
  "js/fx.js": "6a84399ba46d1ab97334dc82bdf93905727a106e",
  "js/garage.js": "7222c8aac8964720c2eb116274afd9d0be8d5d28",
  "js/goals.js": "7ff5e6f26a98dceec95d7272366ad24442d77b27",
  "js/hud.js": "2841b0c13231e738df495def243162603af2f18f",
  "js/input.js": "0511f995631990d1babd5f77604eb4a9a454a062",
  "js/lang.js": "6095de5d1a2928471b93b44173ec8ae4696a7e25",
  "js/lesson.js": "80efcce2b9d00b9ddd2fa676f2135f4c971a02ca",
  "js/line.js": "be1626b4c52bf2af9e909c9c10a5d8b0af4caf4c",
  "js/looks.js": "69a8d4f296b31df84bb648926f5f0e64e286e05f",
  "js/main.js": "68a9ae8348542d438e921b42905c07a875a5b4df",
  "js/mats.js": "954bf60147b0197775b0331953f53df249eda652",
  "js/net.js": "0ba464648c523b5d6dea93daa9c00231afd22528",
  "js/online.js": "3e79af89bb9de15bd477751037f84a12fd1399ac",
  "js/play.js": "69f0488e6674418c080dd42ccf38933b75fbb199",
  "js/props.js": "c7ee532d62195f8f34fa23084ed22f30bdf7faef",
  "js/race.js": "180363ef04fd661b2aa86f4ba8dcfae19ba4a7fc",
  "js/records.js": "8463011e4d46e1a1e1c5cccda5460d5e5e10dd02",
  "js/slide.js": "87cec2080fe4162dd739f09a159cea33462bb647",
  "js/spirit.js": "9003a7954f26aa1237f21319182eab1835902297",
  "js/stage.js": "7137130f103dbac26d7b00e8c8848af184d2761e",
  "js/store.js": "8034422f78e10a079e0be091a2a8e6c44d6d4d49",
  "js/tidy.js": "a038d00341f512879727b964cc762fc21dfc6da6",
  "js/track.js": "6844e3277c757f9a2e6c53493887bfa9135310db",
  "js/traffic.js": "4270022f09152d3d1fc3a1820c048927d1422cae",
  "js/world.js": "72f602009369f6bc5d8083a734234de28f56fffb",
  "lib/three.core.min.js": "d82ca54347b8a9c8056c07b25dd3b65144e53c1e",
  "lib/three.module.min.js": "4e5a663f7ba2e26e43c8cfe5fa5dc9259e0ba6e8"
};
const LIVE = ['server.json', 'admin.json', 'winners.json']; // тези винаги се питат първо от мрежата и могат да се сменят отделно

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
