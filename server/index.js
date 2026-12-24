// Сървър за „С приятели“: събира до пет души в стая с код от четири цифри и препраща съобщенията между тях.
// Стаята изчезва, когато излезе и последният. Пази и най-бързото каране на всяко трасе за „Рекорди“, но само в паметта:
// след почивка е празен и го научава пак от телефоните, които го помнят.
//
// От телефона: {t:'make'} прави стая, {t:'join', code} влиза, {t:'leave'} излиза, {t:'ping'} пита дали има връзка;
//   #… отива при всички други в стаята, @N… само при човека на място N.
// Към телефона: {t:'room', code, you, host, men} влязъл си; {t:'come', id} дойде още някой; {t:'gone', id, lost, host} някой го няма;
//   none няма такава стая, busy пълна е, full сървърът е пълен; #N… съобщение от човека на място N.
// Който е влязъл пръв, е домакин. Излезе ли, домакин става този с най-малкото място.
import http from 'node:http';
import { WebSocketServer } from 'ws';

const PORT = process.env.PORT || 8787;
const ALLOW = (process.env.ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean); // празно: всички адреси
const SEATS = 5, MAX_ROOMS = 400, MAX_MSG = 4096, MAX_RATE = 80; // съобщения в секунда от един човек
const MAX_SAME = 40; // телефони от един адрес, за да не напълни един компютър всички стаи
const rooms = new Map(); // код -> { men: [човек или null], host: място }

function newCode() {
  for (let i = 0; i < 300; i++) {
    const k = String(1000 + Math.floor(Math.random() * 9000));
    if (!rooms.has(k)) return k;
  }
  return null;
}
const send = (ws, o) => { if (ws?.readyState === 1) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); };
const others = (r, ws) => r.men.filter(o => o && o !== ws);

function leave(ws, lost) { // lost: връзката му е прекъснала, не е излязъл сам
  const r = rooms.get(ws.code), id = ws.seat;
  if (!r) return;
  r.men[id] = null;
  if (r.host === id) r.host = r.men.findIndex(Boolean);
  if (r.host < 0) rooms.delete(ws.code);
  ws.code = null;
  for (const o of others(r, ws)) send(o, { t: 'gone', id, lost: lost ? 1 : 0, host: r.host });
}
function enter(ws, code, r) {
  ws.code = code;
  ws.seat = r.men.indexOf(null);
  r.men[ws.seat] = ws;
  send(ws, { t: 'room', code, you: ws.seat, host: r.host, men: r.men.flatMap((o, i) => (o ? [i] : [])) });
  for (const o of others(r, ws)) send(o, { t: 'come', id: ws.seat });
}

// --- рекорди ---
// GET /best списък; GET /best?id=…&road=… едно каране със записа му; POST /best ново каране, остава само ако е по-бързо
const best = new Map(), posts = new Map(); // „трасе:точки по пътя“ -> каране; адрес -> колко е пратил тази минута
const HZ = 10, FAST = 135, MAX_BODY = 40000; // записи в секунда; повече от толкова м/с не кара никоя кола; байта
const text = (v, n) => (typeof v === 'string' ? [...v.replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, n).join('') : '');
function check(o) { // връща чисто каране или нищо
  if (!o || !/^[a-z]{3,20}$/.test(o.id) || !Number.isInteger(o.road) || o.road < 50 || o.road > 20000 || !Number.isInteger(o.v) || !(o.time > 5 && o.time < 900) || !/^[a-z]{2,20}$/.test(o.car) || typeof o.d !== 'string') return null;
  const b = Buffer.from(o.d, 'base64'), n = b.length / 16;
  if (!Number.isInteger(n) || Math.abs(n - o.time * HZ) > 4) return null;
  let p = null;
  for (let i = 0; i < n; i++) {
    const q = [0, 4, 8, 12].map(k => b.readFloatLE(i * 16 + k));
    if (!q.every(Number.isFinite) || (p && Math.hypot(q[0] - p[0], q[1] - p[1]) > FAST / HZ)) return null; // скача от място на място
    p = q;
  }
  const len = b.readFloatLE((n - 1) * 16 + 12) - b.readFloatLE(12);
  if (len < o.road * 4 * .5 || len / o.time > FAST) return null;
  const tune = JSON.stringify(o.tune && typeof o.tune === 'object' ? o.tune : {});
  return { id: o.id, road: o.road, v: o.v, time: Math.round(o.time * 1000) / 1000, name: text(o.name, 10), car: o.car, tune: tune.length < 400 ? JSON.parse(tune) : {}, d: o.d };
}
const HEAD = { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', 'cache-control': 'no-store' };
const server = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), say = (code, o) => { r.writeHead(code, HEAD); r.end(JSON.stringify(o)); };
  if (u.pathname !== '/best') {
    r.writeHead(200, { ...HEAD, 'content-type': 'text/plain; charset=utf-8' });
    return r.end('Пети ход: буден съм\n');
  }
  if (q.method === 'GET') {
    const id = u.searchParams.get('id');
    if (id) { const o = best.get(id + ':' + u.searchParams.get('road') + ':' + u.searchParams.get('v')); return say(o ? 200 : 404, o || {}); }
    return say(200, [...best.values()].map(({ d, tune, ...o }) => o));
  }
  if (q.method !== 'POST') return say(405, {});
  const ip = String(q.headers['cf-connecting-ip'] || q.headers['x-forwarded-for'] || q.socket.remoteAddress).split(',')[0].trim();
  posts.set(ip, (posts.get(ip) || 0) + 1);
  if (posts.get(ip) > 40) return say(429, {});
  let s = '';
  q.setEncoding('utf8');
  q.on('data', c => { if ((s += c).length > MAX_BODY) { say(413, {}); q.destroy(); } });
  q.on('end', () => {
    let o = null;
    try { o = check(JSON.parse(s)); } catch { /* не е каране */ }
    if (!o) return say(400, {});
    const k = o.id + ':' + o.road + ':' + o.v, old = best.get(k);
    if (!old && best.size >= 64) return say(507, {});
    if (!old || o.time < old.time || (o.time === old.time && !old.name)) best.set(k, o); // същото каране, но вече с име
    const { time, name } = best.get(k);
    say(200, { time, name });
  });
});
setInterval(() => posts.clear(), 60000);
const wss = new WebSocketServer({ server, maxPayload: MAX_MSG, verifyClient: ({ origin }) => !ALLOW.length || ALLOW.includes(origin) });

const from = new Map(); // адрес -> колко връзки има

wss.on('connection', (ws, q) => {
  const ip = String(q.headers['cf-connecting-ip'] || q.headers['x-forwarded-for'] || q.socket.remoteAddress).split(',')[0].trim(), n = (from.get(ip) || 0) + 1;
  from.set(ip, n);
  ws.on('error', () => {});
  ws.on('close', () => { const k = from.get(ip) - 1; k > 0 ? from.set(ip, k) : from.delete(ip); });
  if (n > MAX_SAME) return ws.close();
  ws.alive = true;
  ws.code = null;
  ws.n = 0;
  ws.tries = 0;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('close', () => leave(ws, true));
  ws.on('message', (data, bin) => {
    ws.alive = true;
    if (bin || ++ws.n > MAX_RATE) return;
    const s = data.toString(), r = rooms.get(ws.code);
    if (s[0] === '#') { if (r) for (const o of others(r, ws)) send(o, '#' + ws.seat + s.slice(1)); return; }
    if (s[0] === '@') { const o = r?.men[+s[1]]; if (o && o !== ws) send(o, '#' + ws.seat + s.slice(2)); return; }
    let m;
    try { m = JSON.parse(s); } catch { return; }
    if (m?.t === 'ping') return send(ws, { t: 'pong' });
    if (m?.t === 'make') {
      leave(ws);
      const k = rooms.size < MAX_ROOMS ? newCode() : null;
      if (!k) return send(ws, { t: 'full' });
      const q = { men: Array(SEATS).fill(null), host: 0 };
      rooms.set(k, q);
      return enter(ws, k, q);
    }
    if (m?.t === 'join') {
      if (++ws.tries > 30) return ws.close(); // който налучква кодове
      const k = String(m.code || '').slice(0, 4), q = rooms.get(k);
      if (!q || q === r) return send(ws, { t: 'none' });
      if (!q.men.includes(null)) return send(ws, { t: 'busy' });
      leave(ws);
      ws.tries = 0;
      return enter(ws, k, q);
    }
    if (m?.t === 'leave') leave(ws);
  });
});

setInterval(() => { for (const ws of wss.clients) ws.n = 0; }, 1000);
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 5000); // изчезналият телефон освобождава мястото си до 10 секунди
server.listen(PORT, () => console.log('Пети ход слуша на порт', PORT));
