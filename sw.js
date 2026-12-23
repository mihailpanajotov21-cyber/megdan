// Пази играта в телефона, за да тръгва и без интернет. VERSION и FILES се попълват при подготовка на страницата.
// FILES: файл и отпечатък. При нова версия се теглят само променените файлове, останалите се взимат от старата.
const VERSION = 'megdan-f3b670dfca';
const FILES = {
  "./": "0a46a8e990dd624be61c22797187b90573706085",
  "admin.json": "",
  "fonts.css": "fefc8c6f61cfca86d85a75309dd5c2c4bdbbaa2e",
  "index.html": "0a46a8e990dd624be61c22797187b90573706085",
  "manifest.webmanifest": "0c84fb17f849352ab9cdf7b08a282b411b883838",
  "server.json": "",
  "style.css": "23357a8bf373ed163fc99da4b30e9a4c43621692",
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
  "js/audio.js": "41610c98c79726f3d184a8e0e2d1915091c84053",
  "js/autos.js": "a1d56499aee120b326df406c598f632de3d05eca",
  "js/cabin.js": "c99bbb194380f7276bd781a8b873844cb6223a3a",
  "js/cars.js": "901c70d24ffed6dc3f52c1165478467e1cc860b9",
  "js/dress.js": "98196858c22d82a3068390a2051e547be627279d",
  "js/fx.js": "1d1041c6092801728392577866f13c9e13e72850",
  "js/garage.js": "0390a5ff5c963a7cbf44bc3d6b3081186aeee6bd",
  "js/hud.js": "a78a91bbb0bd80ff4da868c166a44cfa447ac3ba",
  "js/input.js": "faa2a7ddd93e28a5c10dfa8fbb95c991876c54f0",
  "js/lang.js": "1efe51c81ad1ca84b7608de427887c6c08fc154e",
  "js/looks.js": "c91044e358da6b1086cacb178ee4cf3127836fc6",
  "js/main.js": "05b2ff456e43ef556900a395b61b49e461b17867",
  "js/mats.js": "79efe3a92d7412d759da21666b2c34995a90938d",
  "js/net.js": "11c415588ea261115d2d3762c4c92c40e20c0496",
  "js/play.js": "a135bb4ad841005dd1b05d06b08f77624edf0ede",
  "js/props.js": "f74fb015c4bd572e1c1a6a48cc574b7b2def03c4",
  "js/race.js": "b6be110ca3d9b57a60e5a942c232d3f06789eae7",
  "js/stage.js": "6217484dde0f60c92902fc88be1930a98d8058b0",
  "js/store.js": "c726d5f5de8944c06cb75e16791c8192bb268a24",
  "js/track.js": "c942387df427ad6cd59abd6b712811c2daa53a55",
  "js/traffic.js": "d74b06758b19f25fe7c0e92ed99cc65d56af59ca",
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
