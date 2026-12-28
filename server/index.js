// Сървър за „С приятели“: събира до пет души в стая с код от четири цифри и препраща съобщенията между тях.
// Нищо не записва. Стаята изчезва, когато излезе и последният.
//
// От телефона: {t:'make'} прави стая, {t:'join', code} влиза, {t:'leave'} излиза, {t:'ping'} пита дали има връзка;
//   #… отива при всички други в стаята, @N… само при човека на място N.
// Към телефона: {t:'room', code, you, host, men} влязъл си; {t:'come', id} дойде още някой; {t:'gone', id, lost, host} някой го няма;
//   none няма такава стая, busy пълна е, full сървърът е пълен; #N… съобщение от човека на място N.
// Съобщенията rk… са за Ranked (ranked.js): сървърът сам събира двама непознати в стая.
// Който е влязъл пръв, е домакин. Излезе ли, домакин става този с най-малкото място.
import http from 'node:http';
import { times } from './times.js';
import { WebSocketServer } from 'ws';
import { ranked } from './ranked.js';
import { start } from './base.js';

const PORT = process.env.PORT || 8787;
const ALLOW = (process.env.ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean); // празно: всички адреси
if (ALLOW.length) ALLOW.push('https://playsixthgear.com'); // адресът на играта е пуснат винаги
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
function enter(ws, code, r, rank) { // rank: само в Ranked, срещу кого и на кое трасе
  ws.code = code;
  ws.seat = r.men.indexOf(null);
  r.men[ws.seat] = ws;
  send(ws, { t: 'room', code, you: ws.seat, host: r.host, men: r.men.flatMap((o, i) => (o ? [i] : [])), rank });
  for (const o of others(r, ws)) send(o, { t: 'come', id: ws.seat });
}

// Двамата от Ranked сядат в стая, в която никой друг не може да влезе
const duel = ranked({
  send,
  seat(a, b, x, y) {
    leave(a);
    leave(b);
    const k = rooms.size < MAX_ROOMS ? newCode() : null;
    if (!k) return null;
    const q = { men: [null, null], host: 0, duel: true };
    rooms.set(k, q);
    enter(a, k, q, x);
    enter(b, k, q, y);
    return k;
  },
  unseat: ws => leave(ws),
});

const server = http.createServer((q, r) => {
  const ip = String(q.headers['cf-connecting-ip'] || q.headers['x-forwarded-for'] || q.socket.remoteAddress).split(',')[0].trim();
  if (times(q, r, ip)) return;
  r.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'access-control-allow-origin': '*', 'cache-control': 'no-store' });
  r.end('Sixth Gear: буден съм\n');
});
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
  ws.ip = ip;
  ws.on('close', () => { duel.gone(ws); leave(ws, true); });
  ws.on('message', (data, bin) => {
    ws.alive = true;
    if (bin || ++ws.n > MAX_RATE) return;
    const s = data.toString(), r = rooms.get(ws.code);
    if (s[0] === '#') { if (r) for (const o of others(r, ws)) send(o, '#' + ws.seat + s.slice(1)); return; }
    if (s[0] === '@') { const o = r?.men[+s[1]]; if (o && o !== ws) send(o, '#' + ws.seat + s.slice(2)); return; }
    let m;
    try { m = JSON.parse(s); } catch { return; }
    if (m?.t === 'ping') return send(ws, { t: 'pong' });
    if (typeof m?.t === 'string' && m.t.startsWith('rk')) return void Promise.resolve(duel.got(ws, m)).catch(e => console.log('Ranked:', e.message));
    if (m?.t === 'make') {
      duel.gone(ws);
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
      if (!q || q === r || q.duel) return send(ws, { t: 'none' });
      if (!q.men.includes(null)) return send(ws, { t: 'busy' });
      duel.gone(ws);
      leave(ws);
      ws.tries = 0;
      return enter(ws, k, q);
    }
    if (m?.t === 'leave') { duel.gone(ws); leave(ws); }
  });
});

setInterval(() => { for (const ws of wss.clients) ws.n = 0; }, 1000);
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 5000); // изчезналият телефон освобождава мястото си до 10 секунди
start();
server.listen(PORT, () => console.log('Sixth Gear слуша на порт', PORT));
