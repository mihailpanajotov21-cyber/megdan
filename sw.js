// Пази играта в телефона, за да тръгва и без интернет. VERSION и FILES се попълват при подготовка на страницата.
// FILES: файл и отпечатък. При нова версия се теглят само променените файлове, останалите се взимат от старата.
const VERSION = 'megdan-cacda35d2f';
const FILES = {
  "./": "360e48aedaa0ba2ced3e8ba7e3f120fbe088dba5",
  "admin.json": "",
  "fonts.css": "072812bea781ed76883d1351d3aa69998db304e2",
  "index.html": "360e48aedaa0ba2ced3e8ba7e3f120fbe088dba5",
  "logo.svg": "0ad87e03f75c21cb8836d2338f224750b0fe3c83",
  "manifest.webmanifest": "371001d06e1eccab5fe1d39f2413d1fb00487f67",
  "server.json": "",
  "winners.json": "",
  "account.json": "",
  "style.css": "04f9483745cc634cc6bd4dcbd00c0b8276775b7c",
  "thumb.jpg": "55a9b5616a863132fe7640a823f35c3a8ea78bc7",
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
  "icons/icon-192.png": "67d3ee4b5824f32de840897809a6bbe858764864",
  "icons/icon-512.png": "60855f4c76413d560aa854e0bdcf7bfdbfbe3724",
  "icons/icon-mask-512.png": "259b2b5310c2e30fa9ce9c1856a841c2cad7be71",
  "js/account.js": "346d5152836a43976ade8791c9ff1a5f5bd961ed",
  "js/profile.js": "4a409df5a26901afd0799e3cfb8abe96b16b3111",
  "js/ai.js": "b70c7d9f1ea4f432aae35e84a23b75d235193f9d",
  "js/audio.js": "43ad016d00b356185fb539dc56bc6058edbfeb0a",
  "js/autos.js": "656dc8037248e088aae2e9dec0adae0a1e6da9f8",
  "js/cabin.js": "662617895c081ddac8fc033980df69125f000fcb",
  "js/cars.js": "ec83d3de954f0a1af624d9ed9d2a210959ce7223",
  "js/dress.js": "1018465126245665342ccd186b7f786bea704e4b",
  "js/fx.js": "6a84399ba46d1ab97334dc82bdf93905727a106e",
  "js/garage.js": "1fe57669fbe785dbac38bc14ae8153c6a93cc2f4",
  "js/goals.js": "7ff5e6f26a98dceec95d7272366ad24442d77b27",
  "js/hud.js": "2841b0c13231e738df495def243162603af2f18f",
  "js/input.js": "0511f995631990d1babd5f77604eb4a9a454a062",
  "js/lang.js": "4a0185767ff3ae7c254f1861228169632ef9b036",
  "js/lesson.js": "80efcce2b9d00b9ddd2fa676f2135f4c971a02ca",
  "js/line.js": "be1626b4c52bf2af9e909c9c10a5d8b0af4caf4c",
  "js/looks.js": "69a8d4f296b31df84bb648926f5f0e64e286e05f",
  "js/main.js": "dc34a5ceb8f36d427c4970e4fa048d21692be68f",
  "js/mats.js": "954bf60147b0197775b0331953f53df249eda652",
  "js/net.js": "0ba464648c523b5d6dea93daa9c00231afd22528",
  "js/online.js": "c9a7227f17f7d361f65969bcad2bbaa2d4caa0bb",
  "js/play.js": "69f0488e6674418c080dd42ccf38933b75fbb199",
  "js/props.js": "c7ee532d62195f8f34fa23084ed22f30bdf7faef",
  "js/race.js": "180363ef04fd661b2aa86f4ba8dcfae19ba4a7fc",
  "js/records.js": "8463011e4d46e1a1e1c5cccda5460d5e5e10dd02",
  "js/slide.js": "87cec2080fe4162dd739f09a159cea33462bb647",
  "js/spirit.js": "9003a7954f26aa1237f21319182eab1835902297",
  "js/stage.js": "7137130f103dbac26d7b00e8c8848af184d2761e",
  "js/store.js": "fd8ca9114b510a7b2974749b204ad3c8b5bd284a",
  "js/tidy.js": "555cdb459170751c53317ecbdb6ec47ec5743a19",
  "js/track.js": "6844e3277c757f9a2e6c53493887bfa9135310db",
  "js/traffic.js": "4270022f09152d3d1fc3a1820c048927d1422cae",
  "js/world.js": "72f602009369f6bc5d8083a734234de28f56fffb",
  "lib/three.core.min.js": "d82ca54347b8a9c8056c07b25dd3b65144e53c1e",
  "lib/three.module.min.js": "4e5a663f7ba2e26e43c8cfe5fa5dc9259e0ba6e8"
};
const LIVE = ['server.json', 'admin.json', 'winners.json', 'account.json']; // тези винаги се питат първо от мрежата и могат да се сменят отделно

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
