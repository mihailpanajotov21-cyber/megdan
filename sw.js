// Пази играта в телефона, за да тръгва и без интернет. VERSION и FILES се попълват при подготовка на страницата.
// FILES: файл и отпечатък. При нова версия се теглят само променените файлове, останалите се взимат от старата.
const VERSION = 'megdan-c8f97768af';
const FILES = {
  "./": "b6ca43720301bb206019d10171de9aae53d5697a",
  "admin.json": "",
  "fonts.css": "f11b899cdb45e5c2dd7b8c5f35ba8ccd91612892",
  "index.html": "b6ca43720301bb206019d10171de9aae53d5697a",
  "privacy.html": "b9fe206a1400ca5dee65b4d629a77cae227529d0",
  "logo.svg": "0ad87e03f75c21cb8836d2338f224750b0fe3c83",
  "manifest.webmanifest": "371001d06e1eccab5fe1d39f2413d1fb00487f67",
  "server/rank.js": "1225d9300c39f108dac56c1a543a464c52e2e32a",
  "server.json": "",
  "winners.json": "",
  "account.json": "",
  "style.css": "a9f2259052278510eac4411a8d4094460a8e2707",
  "thumb.jpg": "55a9b5616a863132fe7640a823f35c3a8ea78bc7",
  "js/motors.js": "67ef0c9aadd35fce4c8fcabb9c867edcbd1aceda",
  "data/snd/brasnach.bin": "6b7d7a2dd74014cb93a9fe8bd450e5a4df41766d",
  "data/snd/common.bin": "bdfb8f55163c09ecf534cafb14dfe8568b564434",
  "data/snd/donka.bin": "c98d6fb2ecf542a2d7a886dea8a7b7b26b8f90f2",
  "data/snd/glarus.bin": "ad4c4bd2334dd368829c812e02c9775d712048da",
  "data/snd/hala.bin": "03005210fe8a050e4e3f74e9e09ca55a9861120e",
  "data/snd/krivets.bin": "a9f0f0876da19c9ebe3c7987578db953f1cf6d80",
  "data/snd/musala.bin": "ce8901b16b10622adf7dd228d4fc593aa12ae598",
  "data/snd/overkill.bin": "23e102a38d8b1ae195b1da682aea51c183599bc8",
  "data/snd/petrohan.bin": "eccb28a77aa69ab0a12aef4660c0b35c897d0811",
  "data/snd/sharkolia.bin": "d0d8e2d18cd10c3a83a5ceff163b0b72699bf874",
  "data/snd/smyana.bin": "38aa75f043aa103b11ba289ba4eca9f6f79b23b4",
  "data/snd/sokol.bin": "6b7e3ed35de6566ceb457e94c8f067371d906bb5",
  "data/snd/tenekiata.bin": "e05b497370712ee85034e94ddb74df433ee67554",
  "data/snd/trakia.bin": "5465e33d7718412a62e02a121a5608376f7cc77a",
  "data/snd/vihren.bin": "57ac3694e67a1b85d82de16b7ba0d509207402af",
  "data/snd/zmey.bin": "0edb53190e75520fd3722ef86e0e02b8b2ecee8b",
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
  "js/medals.js": "b23063381423abd6f6118a323f9c65f1338823ef",
  "js/rules.js": "1c50bdc419b027e879b000381e8ac7dbe8f0a356",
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
  "icons/b/r3.webp": "0000000000000000000000000000000000000000",
  "icons/b/t1.webp": "5d7cd31a3185bd7e0300180106b75e93b4e4a0dc",
  "icons/b/t2.webp": "9f1fb67e48ab196ad6b9391d7196effd22ae8e85",
  "icons/b/t3.webp": "3efb41f307df090931fe5f598bc23aa62dda4bcc",
  "icons/b/v.webp": "138402cc6c7a28eeeb5f7584a3cdab891c2ea1bf",
  "js/keys.js": "e00af398c60d5e4db594cd45e630a651c02907df",
  "js/units.js": "d843f76ccab87ffdad111530e559e0194a077d09",
  "js/times.js": "d551be6ff0447c06091cfa4bdc54a119cdba90a6",
  "js/move.js": "f2fa8c101dc0fb7aaecad142b508eb14fd321239",
  "js/account.js": "e5bfe4a579c0af0bc597e0ed1a3477526e9687c7",
  "js/profile.js": "fc579c72bd26b56a57aa2a8d0a7629ef219e6df3",
  "js/ai.js": "f5a1b4ca225076e82e4cd8f515e4d6a628e87186",
  "js/audio.js": "ba39c072631a3748dd5790809e5899d09bd22321",
  "js/autos.js": "9cfc53051df8e849d8d2bb7432461d3982e332bd",
  "js/badge.js": "9d59053f4d7699b8e25512a59a73f4aeade8b88a",
  "js/cabin.js": "57f40dc2fe74b63771e40fe30b8214fd7cb5903f",
  "js/gifts.js": "4e11fb1250ea7953248b74ab3a2bed4a5caba68f",
  "js/book.js": "83e9b84bc8ea427a185fb1098d057bd278f03eb8",
  "js/cars.js": "640a25cd5a5133ff963050ab0bb02145c0851106",
  "js/dress.js": "fd315bf529c06f2e68119fd5167cb04fd75f13ba",
  "js/fx.js": "b67583986971f4c95bfdbf0726774f0927a43f6a",
  "js/garage.js": "50ed2c71f056cf03416ca567cfca1d698bd5b020",
  "js/goals.js": "345e0a84b3e697d78841ade4bbb144f3f559a620",
  "js/hud.js": "0fb2f17a9a7f84fa981dc706465885275ed6e26d",
  "js/jet.js": "0f892f86257ddf3fd52feb24511c68dd14b35de6",
  "js/pencho.js": "b5fd393e106dd9e4ae11069c64db59255e8a67d5",
  "js/police.js": "0000000000000000000000000000000000000000",
  "js/duel.js": "0000000000000000000000000000000000000000",
  "js/tourney.js": "0000000000000000000000000000000000000000",
  "js/rides.js": "0000000000000000000000000000000000000000",
  "js/winter.js": "0000000000000000000000000000000000000000",
  "icons/ride/sofa.webp": "0000000000000000000000000000000000000000",
  "icons/ride/sofa-s.webp": "0000000000000000000000000000000000000000",
  "icons/ride/tub.webp": "0000000000000000000000000000000000000000",
  "icons/ride/tub-s.webp": "0000000000000000000000000000000000000000",
  "icons/ride/tractor.webp": "0000000000000000000000000000000000000000",
  "icons/ride/tractor-s.webp": "0000000000000000000000000000000000000000",
  "icons/ride/cart.webp": "0000000000000000000000000000000000000000",
  "icons/ride/cart-s.webp": "0000000000000000000000000000000000000000",
  "icons/ride/mower.webp": "0000000000000000000000000000000000000000",
  "icons/ride/mower-s.webp": "0000000000000000000000000000000000000000",
  "server/week.js": "0000000000000000000000000000000000000000",
  "js/input.js": "c51f22e53c43ae7abd069a5d97de2b499225da17",
  "js/ru.js": "db5d2cf60e0ef3f96b4a78bd19533ba31a416f90",
  "js/tr.js": "028f722f59ca42d1cdc81955c1bb3428f31f8f79",
  "js/es.js": "450805c735b83e69d0335bdd6627fdb0bb686314",
  "js/fr.js": "b173c339bd515723dbd2a84f1806afd29787b264",
  "js/de.js": "6437b3fa71543125badedcba6cbee0ecbd92d7d6",
  "js/lang.js": "c602eaac856725bd498fe7f629b4905bd2228940",
  "js/lesson.js": "492e2d976929696279868a33713d4d5aac5612f8",
  "js/line.js": "be1626b4c52bf2af9e909c9c10a5d8b0af4caf4c",
  "js/lite.js": "a8c963970d53c6593bd79963a74ed4e16b382596",
  "js/looks.js": "9afc914c2823a36dcdf2deeebedffc6e8cf28b41",
  "js/main.js": "172975b974535a3a83c617f98abcf8e36c795259",
  "js/mats.js": "224fa7d5ccbd00317be2931948f5fc9f25f6b899",
  "js/net.js": "0ba464648c523b5d6dea93daa9c00231afd22528",
  "js/online.js": "df533daec6b2b9cfda39f3a78f62e5a9bff0448a",
  "js/places.js": "c82d7405cdd9186abc209547fa3b93a05e487c74",
  "js/play.js": "7d31646061560b04a3a643709cac4791f687efd8",
  "js/props.js": "c7ee532d62195f8f34fa23084ed22f30bdf7faef",
  "js/race.js": "cccf0259cdbc7a91a3015255343a11ca5d056cf1",
  "js/ranked.js": "09f233601ec11c5465efb5e9a4c88842679fbbbe",
  "js/rise.js": "c7bb0b53ef1cbb0db26dc82dc5962f10bfc873a7",
  "js/records.js": "4f9fee7ad874d0722e555d7231f01ac57f93c2b4",
  "js/slide.js": "4b708ef7be51caeed399b0f68a10b2823b48b0f2",
  "js/spirit.js": "9003a7954f26aa1237f21319182eab1835902297",
  "js/stage.js": "c6a7c219f8f872b3a2883921ce4eeafb95fb1d2d",
  "js/store.js": "968591401bc0b932aa911b36ab81589f7ff77c4a",
  "js/tidy.js": "59bf4d17ad959481610040d78f72bd3d19808b59",
  "js/track.js": "bb4d07f51cda7972b45d049bdeab972a4658c229",
  "js/traffic.js": "e1ce4d86f48c2350c8495090b02f9e9bff6f0c36",
  "js/views.js": "e651cd52bc7a9031cc107e9e2b34402553fddbe5",
  "js/visit.js": "dc7db3246b2670a10f4ef52629c1b1ed0844ac25",
  "js/world.js": "804a6b0013b5f71bc28986731322e22d4d0c3b68",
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
