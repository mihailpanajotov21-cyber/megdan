// Пази играта в телефона, за да тръгва и без интернет. VERSION и FILES се попълват при подготовка на страницата.
// FILES: файл и отпечатък. При нова версия се теглят само променените файлове, останалите се взимат от старата.
const VERSION = 'megdan-cdbbfc59ef';
const FILES = {
  "./": "e595048018eeff65a0bea77cc9652d2fa272c337",
  "admin.json": "",
  "fonts.css": "f11b899cdb45e5c2dd7b8c5f35ba8ccd91612892",
  "index.html": "e595048018eeff65a0bea77cc9652d2fa272c337",
  "logo.svg": "0ad87e03f75c21cb8836d2338f224750b0fe3c83",
  "manifest.webmanifest": "371001d06e1eccab5fe1d39f2413d1fb00487f67",
  "server/rank.js": "1225d9300c39f108dac56c1a543a464c52e2e32a",
  "server.json": "",
  "winners.json": "",
  "account.json": "",
  "style.css": "164b8abf314f2248547fb42614c8dca09583ef90",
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
  "js/medals.js": "7c9fe43d1143a05896db0642f82ce7e0f8cf5c87",
  "icons/b/d1.webp": "f63edc43b490c9735fefb763c5b75b7e23989903",
  "icons/b/d120.webp": "72ab4eb5a88c2d12cd8bd45161d3b4909281c35b",
  "icons/b/d30.webp": "9eee9587a1a313ac470df5c00589dd01f8afc3a5",
  "icons/b/d365.webp": "6ceb40b839e7c00bbe374b90955e9128eae78c76",
  "icons/b/d7.webp": "50df8ea0593da3296b1031cdde5dab84aba31928",
  "icons/b/d730.webp": "792aea47cc6453af706ecca554e12c17e7ceab66",
  "icons/b/k_gora.webp": "412627780efa8cc3a5026c57f534836b7e104ede",
  "icons/b/k_grad.webp": "7ee661a9e8f20dbf17b7539e20eac75c460c799e",
  "icons/b/k_more.webp": "a57c9d750ac61a37ed7f147a095d795012fad177",
  "icons/b/k_planina.webp": "2523e02670e48cef2669724138278c631376cc08",
  "icons/b/k_pustinya.webp": "9eb166ee3328e460bc4fff061d33b69340fc9169",
  "icons/b/k_zalez.webp": "247a56efad31c2975600634fa36759a743ae44e0",
  "icons/b/r1.webp": "adee2a9d3e5fafdf48c3dd240d14e8e28e128b68",
  "icons/b/r2.webp": "3ca6f65b0afefef1516523fe9ef56f0ffcaebd78",
  "icons/b/t1.webp": "5d7cd31a3185bd7e0300180106b75e93b4e4a0dc",
  "icons/b/t2.webp": "9f1fb67e48ab196ad6b9391d7196effd22ae8e85",
  "icons/b/t3.webp": "3efb41f307df090931fe5f598bc23aa62dda4bcc",
  "icons/b/v.webp": "138402cc6c7a28eeeb5f7584a3cdab891c2ea1bf",
  "js/keys.js": "e00af398c60d5e4db594cd45e630a651c02907df",
  "js/units.js": "d843f76ccab87ffdad111530e559e0194a077d09",
  "js/times.js": "d551be6ff0447c06091cfa4bdc54a119cdba90a6",
  "js/move.js": "f2fa8c101dc0fb7aaecad142b508eb14fd321239",
  "js/account.js": "8edc950ff7fdf4a325c569b9890ef173d51ff15c",
  "js/profile.js": "12e0e393ad4ad68035f46fe4cac61f514a1cc7ce",
  "js/ai.js": "72ea297b9182dd46464b8360d0ca9b3e746286cc",
  "js/audio.js": "9fd85d162d8b837e63587afedd42c72473ebffab",
  "js/autos.js": "acbdd815f1792dbd1183a9dc1db2f34d1e69ea18",
  "js/badge.js": "9d59053f4d7699b8e25512a59a73f4aeade8b88a",
  "js/cabin.js": "57f40dc2fe74b63771e40fe30b8214fd7cb5903f",
  "js/cars.js": "a7cb90275ae25e3535108f726e501026a2d2f252",
  "js/dress.js": "e83b32d05d756e0732293055f86f1d860ebb7ed8",
  "js/fx.js": "c57e1a4dd7c019b9e3348a9344c2019cbd469bba",
  "js/garage.js": "87af40b181af2ea6e3e9f3387bdf88a2374ef7c6",
  "js/goals.js": "95a65c4089e50b970fd9b8304a7dd32d19c1a8b8",
  "js/hud.js": "553e4e6292edd16b6cccb42d7b83f4631d07b0fd",
  "js/input.js": "c51f22e53c43ae7abd069a5d97de2b499225da17",
  "js/ru.js": "3e1ce8506a590733180fb8e9ade341e5f8f028f1",
  "js/tr.js": "3de0ec5bf24c0825a743fe30658aa2b0759a077a",
  "js/es.js": "0000000000000000000000000000000000000000",
  "js/fr.js": "0000000000000000000000000000000000000000",
  "js/de.js": "a747c3d76d47ef3487c5e3d709c90a0071580a47",
  "js/lang.js": "33dfa46b0f8f4494d34a346d98c5dc1f6290daf8",
  "js/lesson.js": "492e2d976929696279868a33713d4d5aac5612f8",
  "js/line.js": "be1626b4c52bf2af9e909c9c10a5d8b0af4caf4c",
  "js/looks.js": "08edfc8dcbde448d43c702241e7721d082498762",
  "js/main.js": "b75fde487887353928f4736fd870a2aea331b98e",
  "js/mats.js": "0372287cadafd7d70fcd2557a4cded05c4d6c678",
  "js/net.js": "0ba464648c523b5d6dea93daa9c00231afd22528",
  "js/online.js": "7a6b12076cc906b318d5eedd9543bfff42891673",
  "js/places.js": "c82d7405cdd9186abc209547fa3b93a05e487c74",
  "js/play.js": "73695fda3ae4f95751d147cea3d4b709f8aa3bd2",
  "js/props.js": "c7ee532d62195f8f34fa23084ed22f30bdf7faef",
  "js/race.js": "cccf0259cdbc7a91a3015255343a11ca5d056cf1",
  "js/ranked.js": "e72e60d757ff4ad4218a0200295800a0f237c95f",
  "js/rise.js": "c7bb0b53ef1cbb0db26dc82dc5962f10bfc873a7",
  "js/records.js": "579fd127e05583348e784f2726279f2bc2c535a7",
  "js/slide.js": "4b708ef7be51caeed399b0f68a10b2823b48b0f2",
  "js/spirit.js": "9003a7954f26aa1237f21319182eab1835902297",
  "js/stage.js": "92b9ec82b1233eb963bc5ba23a64ccf516c19d3b",
  "js/store.js": "42d0e74377470f3a1b53ab65f65899676d5bb6a8",
  "js/tidy.js": "4e16115972fa294fbf7410b072f9e0ebbf81ff1c",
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
