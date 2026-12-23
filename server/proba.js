// Временна проба: отваря ли се от иконата приложение, което само иска цял екран? На някои телефони (Xiaomi) не тръгва.
// Ако тръгне, и Мегдан ще се отваря така и надписът на Chrome за цял екран няма да излиза.
const ICON = 'https://mihailpanajotov21-cyber.github.io/megdan/icons/';
const PAGE = `<!DOCTYPE html>
<html lang="bg"><head><meta charset="utf-8"><title>Мегдан проба</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#1b2436"><link rel="manifest" href="app.webmanifest"><link rel="icon" href="${ICON}icon-192.png">
<style>html,body{height:100%;margin:0}body{background:#1b2436;color:#fbf5f1;font:500 20px/1.35 system-ui,sans-serif;display:flex;flex-direction:column;justify-content:center;gap:18px;padding:0 max(28px,env(safe-area-inset-left));box-sizing:border-box}h1{font:italic 900 44px/1 system-ui,sans-serif;margin:0}p{margin:0;max-width:34rem}button{font:700 22px/1 system-ui,sans-serif;color:#fbf5f1;background:#d3261c;border:0;padding:16px 26px;align-self:flex-start}.ok{background:#1f7a45}small{opacity:.75}[hidden]{display:none!important}</style></head>
<body><h1 id="h">Проба</h1><p id="t"></p><button id="b" hidden>Инсталирай</button><small id="s"></small>
<script>
const $=i=>document.getElementById(i),app=matchMedia('(display-mode:fullscreen)').matches,win=matchMedia('(display-mode:standalone)').matches;
navigator.serviceWorker?.register('sw.js').catch(()=>{});
if(app||win){
  document.body.classList.toggle('ok',app);
  $('h').textContent=app?'Работи!':'Отвори се, но не на цял екран';
  $('t').textContent=app?'Отвори се от иконата направо на цял екран. Напиши на Клод: „пробата работи“. После може да я деинсталираш.':'Напиши на Клод: „пробата се отвори, но не на цял екран“.';
  $('s').textContent='Докосни екрана, за да пробваме и завъртането.';
  addEventListener('pointerup',()=>screen.orientation.lock('landscape').then(()=>{$('s').textContent='Завъртането също работи.'},e=>{$('s').textContent='Завъртането не работи: '+e.name}));
}else{
  $('t').textContent='1. Инсталирай тази проба. 2. Отвори я от новата икона „Мегдан проба“. Ако излезе зелен екран „Работи!“, играта също ще може да се отваря така, без надписа на Chrome.';
  $('s').textContent='Ако няма бутон: менюто с трите точки, „Добавяне към началния екран“, „Инсталиране“.';
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();$('b').hidden=false;$('b').onclick=()=>e.prompt()});
  addEventListener('appinstalled',()=>{$('b').hidden=true;$('t').textContent='Готово. Излез от Chrome и я отвори от новата икона „Мегдан проба“.'});
}
</script></body></html>`;
const MANIFEST = JSON.stringify({ name: 'Мегдан проба', short_name: 'Мегдан проба', id: '/proba/', start_url: '/proba/', scope: '/proba/', display: 'fullscreen', background_color: '#1b2436', theme_color: '#1b2436', icons: [192, 512].map(n => ({ src: `${ICON}icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) });
const SW = `self.addEventListener('install',e=>e.waitUntil(caches.open('proba1').then(c=>c.addAll(['./','app.webmanifest'])).then(()=>self.skipWaiting())));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});`;

export function proba(q, r) { // връща true, ако е отговорила
  const u = (q.url || '').split('?')[0], send = (type, body) => { r.writeHead(200, { 'content-type': type + '; charset=utf-8', 'cache-control': 'no-cache' }); r.end(body); return true; };
  if (u === '/proba') { r.writeHead(302, { location: '/proba/' }); r.end(); return true; }
  if (u === '/proba/') return send('text/html', PAGE);
  if (u === '/proba/app.webmanifest') return send('application/manifest+json', MANIFEST);
  if (u === '/proba/sw.js') return send('text/javascript', SW);
  return false;
}
