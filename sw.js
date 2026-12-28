// Пази играта в телефона, за да тръгва и без интернет. VERSION и FILES се попълват при подготовка на страницата.
// FILES: файл и отпечатък. При нова версия се теглят само променените файлове, останалите се взимат от старата.
const VERSION = 'megdan-cc20c9a473';
const FILES = {
  "./": "02c6f9a4cbf4b0865a5e41fc06904d75dac323aa",
  "admin.json": "",
  "fonts.css": "f11b899cdb45e5c2dd7b8c5f35ba8ccd91612892",
  "index.html": "02c6f9a4cbf4b0865a5e41fc06904d75dac323aa",
  "logo.svg": "0ad87e03f75c21cb8836d2338f224750b0fe3c83",
  "manifest.webmanifest": "371001d06e1eccab5fe1d39f2413d1fb00487f67",
  "server/rank.js": "1225d9300c39f108dac56c1a543a464c52e2e32a",
  "server.json": "",
  "winners.json": "",
  "account.json": "",
  "style.css": "0fe3c01b0d48f56d356a59a244af008fb142f58f",
  "thumb.jpg": "55a9b5616a863132fe7640a823f35c3a8ea78bc7",
  "js/motors.js": "256a72e4822710ca86ed1e8a58628db2c302c037",
  "data/snd/brasnach.bin": "dbdda05294ee3bc50ac7bee0ba73ac3f04a7acb5",
  "data/snd/common.bin": "c5eaaae8d1a527ae90e6fcc3165d25b1f36f8dbc",
  "data/snd/donka.bin": "aea938534d4b3f529caca2b56b6e2c633dc3f354",
  "data/snd/glarus.bin": "3b4b11bf31f5e4c43a2c8fa053bd328643090c87",
  "data/snd/hala.bin": "29c71b42552852743719fdc23900b75f2869276f",
  "data/snd/krivets.bin": "d1923da7654e2ed73755d2b6343180a70602cd55",
  "data/snd/musala.bin": "d6c76d4bd869d0c0590d0f10f9f0a0e6b04c8501",
  "data/snd/overkill.bin": "9a5e6800c0a6590f02b4ad9c7d36489c77d3ddcf",
  "data/snd/petrohan.bin": "13b38c4c7ef4cabf6ae14237a4b639edda93e1da",
  "data/snd/sharkolia.bin": "466a4a1ef02fa3426c7eaa5aa427b6ef00feb21a",
  "data/snd/smyana.bin": "d4cfb3b9db9639bc1f0d49e998b362d20715f262",
  "data/snd/sokol.bin": "cbd90c1861d876cfff6e24c62696668b312f75b4",
  "data/snd/tenekiata.bin": "f40949154fb177588ff7076dcce825a3ed6c1825",
  "data/snd/trakia.bin": "9beedad12eed2cd58d67fb73edccc9ffd7c268ad",
  "data/snd/vihren.bin": "94bc229b69ac6b7fffda8cff06c8fc122a56fe30",
  "data/snd/zmey.bin": "0bf17827f584096af0b05b36f46c6a80925f8d55",
  "data/cars.txt": "b05895d18520cf898cebef4a0bf0078f41ede7cb",
  "data/cars2.txt": "c485d9e03c2481e30b478e906fb0ed38a717247c",
  "data/cars3.txt": "5d69e4332ab2c95bd3d4fc1003d52f5c5a990018",
  "fonts/ctn.woff2": "6579b7fcaa2e57b0dfbe6ed314601816b30aefa0",
  "fonts/tkt.woff2": "5dd9c75cb59029bee2879f904077d048b786f2c1",
  "fonts/xti.woff2": "14fed68ae3913c1001c8bd0abdc6004c7af7b3e3",
  "fonts/xtn.woff2": "31bd3d9fba3b01ea44114e00dd03205208826c89",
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
  "js/move.js": "f2fa8c101dc0fb7aaecad142b508eb14fd321239",
  "js/account.js": "8edc950ff7fdf4a325c569b9890ef173d51ff15c",
  "js/profile.js": "a473c9a4383d2a5dfe79e32a20f12f129db1f05d",
  "js/ai.js": "c87e3043b2e61a44229eb54852b1dd20f4cd6094",
  "js/audio.js": "572aa8944461127798969a77503c9501626762a4",
  "js/autos.js": "acbdd815f1792dbd1183a9dc1db2f34d1e69ea18",
  "js/badge.js": "9d59053f4d7699b8e25512a59a73f4aeade8b88a",
  "js/cabin.js": "57f40dc2fe74b63771e40fe30b8214fd7cb5903f",
  "js/cars.js": "48fc058edf8b28d0f321eb7506eb4cbc55013943",
  "js/dress.js": "e83b32d05d756e0732293055f86f1d860ebb7ed8",
  "js/fx.js": "c57e1a4dd7c019b9e3348a9344c2019cbd469bba",
  "js/garage.js": "90064e90c3c666ab646219d3475f9df51b975764",
  "js/goals.js": "633c4d14edeeb0a908c6a4e830d2dc4edf31608c",
  "js/hud.js": "813ae06781aa85a02a714d8b12110ec596abf957",
  "js/input.js": "0055bda99f1a0d156556add5754e2a12410bf7d4",
  "js/ru.js": "e61d0b215bc9a2ea2be91f0c06530c5edca2277b",
  "js/tr.js": "96eb53834cc7b6a9d0d3bc3fdb8313cc7a1828c2",
  "js/fr.js": "0000000000000000000000000000000000000000",
  "js/es.js": "0000000000000000000000000000000000000000",
  "js/de.js": "2d9e5b9f5f6e18a2405b3d3730404e7f8b6ef396",
  "js/lang.js": "83eab3a57c8e1ac98a1cd09bc81b1849c6e1474e",
  "js/lesson.js": "ffe013eddf3f2f8af82ed76cf9564c1d78554699",
  "js/line.js": "be1626b4c52bf2af9e909c9c10a5d8b0af4caf4c",
  "js/looks.js": "08edfc8dcbde448d43c702241e7721d082498762",
  "js/main.js": "1763b494d46f71891295fe8d54ab4768432fcede",
  "js/mats.js": "0372287cadafd7d70fcd2557a4cded05c4d6c678",
  "js/net.js": "0ba464648c523b5d6dea93daa9c00231afd22528",
  "js/online.js": "7a6b12076cc906b318d5eedd9543bfff42891673",
  "js/places.js": "c82d7405cdd9186abc209547fa3b93a05e487c74",
  "js/play.js": "5c5dbad257efa6d74f9cb6c2862bff90af3c4494",
  "js/props.js": "c7ee532d62195f8f34fa23084ed22f30bdf7faef",
  "js/race.js": "6eccb145cb4431498183ee8e356d970a70c1c04a",
  "js/ranked.js": "15c29d3a272da3a2f0b96f47873659c7c2465af4",
  "js/rise.js": "c7bb0b53ef1cbb0db26dc82dc5962f10bfc873a7",
  "js/records.js": "579fd127e05583348e784f2726279f2bc2c535a7",
  "js/slide.js": "305c4ff1c4330a15eb237b4f3d450b29b2ce773b",
  "js/spirit.js": "9003a7954f26aa1237f21319182eab1835902297",
  "js/stage.js": "92b9ec82b1233eb963bc5ba23a64ccf516c19d3b",
  "js/store.js": "b3d99612a87f68f0c5882461d0fe51cd1e1e2efa",
  "js/tidy.js": "1ac3b683e83957b4501fc40b7ce5a77937a16aa8",
  "js/track.js": "662e2f836e1c1da1d16d83feca4c123aa5af832b",
  "js/traffic.js": "8b9deb752fc2f372a750aface1d3fc69ea89c9a9",
  "js/visit.js": "dc7db3246b2670a10f4ef52629c1b1ed0844ac25",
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
  const home = e.request.mode === 'navigate' && /\/(index\.html)?$/.test(u.pathname); // privacy.html и delete.html са отделни страници
  e.respondWith(caches.match(home ? './' : e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
