// Сървър за „Двама онлайн“: събира двама души в стая с код от четири букви и препраща съобщенията между тях.
// Нищо не записва. Стаята изчезва, когато единият излезе.
import http from 'node:http';
import { WebSocketServer } from 'ws';
import { proba } from './proba.js';

const PORT = process.env.PORT || 8787;
const ALLOW = (process.env.ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean); // празно: всички адреси
const MAX_ROOMS = 400, MAX_MSG = 4096, MAX_RATE = 80; // съобщения в секунда от един човек

const C = 'БВГДЖЗКЛМНПРСТФХЦЧШ', V = 'АЕИОУ', BAD = /^(КУР|ШИБ|ПУТ|ПИКА|ЦИЦ|СЕР|ФАШ)/;
const pick = s => s[Math.floor(Math.random() * s.length)];
const rooms = new Map(); // код -> [хост, гост]

function newCode() { // съгласна, гласна, съгласна, гласна: лесно се казва на глас
  for (let i = 0; i < 200; i++) {
    const k = pick(C) + pick(V) + pick(C) + pick(V);
    if (!rooms.has(k) && !BAD.test(k)) return k;
  }
  return null;
}
const send = (ws, o) => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); };

function leave(ws, lost) { // lost: връзката му е прекъснала, не е излязъл сам
  const r = rooms.get(ws.code);
  if (!r) return;
  rooms.delete(ws.code);
  for (const o of r) if (o) { o.code = null; if (o !== ws) send(o, { t: 'bye', lost: lost ? 1 : 0 }); }
}

const server = http.createServer((q, r) => {
  if (proba(q, r)) return;
  r.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'access-control-allow-origin': '*', 'cache-control': 'no-store' });
  r.end('Мегдан: буден съм\n');
});
const wss = new WebSocketServer({ server, maxPayload: MAX_MSG, verifyClient: ({ origin }) => !ALLOW.length || ALLOW.includes(origin) });

wss.on('connection', ws => {
  ws.alive = true;
  ws.code = null;
  ws.n = 0;
  ws.tries = 0;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  ws.on('close', () => leave(ws, true));
  ws.on('message', (data, bin) => {
    ws.alive = true;
    if (bin || ++ws.n > MAX_RATE) return;
    const s = data.toString();
    if (s[0] === '#') { // всичко, което започва с #, отива направо при другия
      const r = rooms.get(ws.code), o = r && r[r[0] === ws ? 1 : 0];
      if (o?.readyState === 1) o.send(s);
      return;
    }
    let m;
    try { m = JSON.parse(s); } catch { return; }
    if (m.t === 'ping') return send(ws, { t: 'pong' });
    if (m.t === 'make') {
      leave(ws);
      const k = rooms.size < MAX_ROOMS ? newCode() : null;
      if (!k) return send(ws, { t: 'full' });
      rooms.set(k, [ws, null]);
      ws.code = k;
      return send(ws, { t: 'room', code: k });
    }
    if (m.t === 'join') {
      if (++ws.tries > 30) return ws.close();
      const k = String(m.code || '').toUpperCase().slice(0, 4), r = rooms.get(k);
      if (!r || r[0] === ws) return send(ws, { t: 'none' });
      if (r[1]) return send(ws, { t: 'busy' });
      leave(ws);
      r[1] = ws;
      ws.code = k;
      ws.tries = 0;
      send(r[0], { t: 'pair', you: 0, code: k });
      return send(ws, { t: 'pair', you: 1, code: k });
    }
    if (m.t === 'leave') leave(ws);
  });
});

setInterval(() => { for (const ws of wss.clients) ws.n = 0; }, 1000);
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 10000);
server.listen(PORT, () => console.log('Мегдан слуша на порт', PORT));
