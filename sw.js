// Пази играта в телефона, за да тръгва и без интернет. VERSION и FILES се попълват при подготовка на страницата.
const VERSION = 'megdan-86a43c81ab';
const FILES = [
  "./",
  "admin.json",
  "fonts.css",
  "index.html",
  "manifest.webmanifest",
  "server.json",
  "style.css",
  "thumb.jpg",
  "data/cars.txt",
  "fonts/ccn.woff2",
  "fonts/cln.woff2",
  "fonts/xci.woff2",
  "fonts/xcn.woff2",
  "fonts/xli.woff2",
  "fonts/xln.woff2",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-mask-512.png",
  "js/ai.js",
  "js/audio.js",
  "js/cabin.js",
  "js/cars.js",
  "js/dress.js",
  "js/fx.js",
  "js/garage.js",
  "js/hud.js",
  "js/input.js",
  "js/looks.js",
  "js/main.js",
  "js/mats.js",
  "js/net.js",
  "js/play.js",
  "js/props.js",
  "js/race.js",
  "js/stage.js",
  "js/store.js",
  "js/track.js",
  "js/traffic.js",
  "js/world.js",
  "lib/three.core.min.js",
  "lib/three.module.min.js"
];
const LIVE = ['server.json', 'admin.json']; // тези винаги се питат първо от мрежата

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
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
