// Пази играта в телефона, за да тръгва и без интернет. VERSION и FILES се попълват при подготовка на страницата.
// FILES: файл и отпечатък. При нова версия се теглят само променените файлове, останалите се взимат от старата.
const VERSION = 'megdan-06df986a72';
const FILES = {
  "./": "bd8cfe459eb0a2ccdcc56218aeb8b5220e9e895f",
  "admin.json": "",
  "fonts.css": "fefc8c6f61cfca86d85a75309dd5c2c4bdbbaa2e",
  "index.html": "bd8cfe459eb0a2ccdcc56218aeb8b5220e9e895f",
  "manifest.webmanifest": "0c84fb17f849352ab9cdf7b08a282b411b883838",
  "server.json": "",
  "style.css": "f513e06577c37dc2b73aa30b98515f2a004cac48",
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
  "js/ai.js": "3b0ff5106223fb984ea07bd73eeadf1b8a6a32f3",
  "js/audio.js": "7da59c8a8a7b79b0996de39f69169eb34847f6b1",
  "js/autos.js": "676df6e2da631cc9085984147d0dd021f19daf69",
  "js/cabin.js": "c99bbb194380f7276bd781a8b873844cb6223a3a",
  "js/cars.js": "901c70d24ffed6dc3f52c1165478467e1cc860b9",
  "js/dress.js": "98196858c22d82a3068390a2051e547be627279d",
  "js/fx.js": "caba1e404862915d46507b018cc11539cf6a25d9",
  "js/garage.js": "f8a3489a1d349a4a1050ce3d15b44396599a3c10",
  "js/goals.js": "d620342584873aaa1e59aff407cd0f2b9ea89494",
  "js/hud.js": "f87b619ee7d141af7cd13c9c114c065eafe2540d",
  "js/input.js": "faa2a7ddd93e28a5c10dfa8fbb95c991876c54f0",
  "js/lang.js": "c7540257c64a2f985b603055617a7d0a6d4965c9",
  "js/looks.js": "5dcb95c666e00a49d59e33a841f103df73df427f",
  "js/main.js": "31585e4e2ecdbeb97ad0c625fc46bbe3af72cc97",
  "js/mats.js": "954bf60147b0197775b0331953f53df249eda652",
  "js/net.js": "11c415588ea261115d2d3762c4c92c40e20c0496",
  "js/play.js": "c6cce87cef37a9d31f62d9dbb5b51694b256aaff",
  "js/props.js": "f74fb015c4bd572e1c1a6a48cc574b7b2def03c4",
  "js/race.js": "b6be110ca3d9b57a60e5a942c232d3f06789eae7",
  "js/stage.js": "a44b61df7e99c3f888f965156ff32a0433bf0790",
  "js/store.js": "7700656b28f4e63eccbc6db6b2e53e32bfb27cde",
  "js/track.js": "b44011151e11b14d0ac3468cd71319b313096ffc",
  "js/traffic.js": "9e0e2628d78a614f2270ba7f6a620805e4dd3535",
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
