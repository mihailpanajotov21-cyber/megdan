// „Предизвикай приятел“: карането се побира в линк. Приятелят гони прозрачната ти кола със същата кола и същите части.
// Записът е 4 пъти в секунда по 3 байта: изминато, встрани и накъде гледа носът. С акаунт линкът е къс (Firestore, колекция duels), без акаунт целият запис е в самия линк.
import { STAGES, STEP } from './track.js';
import { carOf } from './cars.js';
import { tidyName, tidyTune } from './tidy.js';
import { acc, bearer } from './account.js';

const HZ = 4, // записи в секунда в линка
  LOUD = 10, // и в самата игра
  DS = 0.15, // стъпка напред, м
  DL = 0.1, // стъпка встрани, м
  ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
  DAY = 86400000;
export const DARES = STAGES.filter(s => (s.mode === 'laps' || s.mode === 'race') && !s.jet);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
  wrap = a => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

// Точката от пътя на s метра от началото му
function spot(P, s) {
  const f = s / STEP,
    i = Math.floor(f),
    a = P.closed ? ((i % (P.n - 1)) + P.n - 1) % (P.n - 1) : clamp(i, 0, P.n - 2),
    b = a + 1,
    t = P.closed ? f - i : clamp(f - a, 0, 1);
  return { x: P.x[a] + (P.x[b] - P.x[a]) * t, z: P.z[a] + (P.z[b] - P.z[a]) * t, h: P.h[a] + wrap(P.h[b] - P.h[a]) * t };
}
const base = P => (P.closed ? P.line * STEP : 0);

// Най-бързата обиколка, изрязана от записа на цяло състезание: d през 1/10 сек, t0 кога започва, s0 откъде
export function lapOf(d, t0, time, s0) {
  const out = [],
    n = d.length / 4;
  for (let j = 0; j <= Math.ceil(time * LOUD) + 1; j++) {
    const q = Math.max(0, (t0 + j / LOUD) * LOUD),
      i = Math.min(Math.floor(q), n - 2), // след края продължава със същата скорост
      f = q - i,
      a = i * 4,
      mix = k => d[a + k] + (d[a + 4 + k] - d[a + k]) * f;
    out.push(mix(0), mix(1), d[a + 2] + wrap(d[a + 6] - d[a + 2]) * f, mix(3) - s0);
  }
  return out;
}

// g: { st, time, car, tune, up, name, d }; P: пътят. Връща текста за линка
export function pack(g, P) {
  const n = Math.min(Math.ceil(g.time * HZ) + 2, 1200),
    N = g.d.length / 4,
    B = base(P),
    u = new Uint8Array(n * 3);
  let S = 0,
    L = 0,
    o = 0; // откъде тръгва
  for (let j = 0; j < n; j++) {
    const q = (j / HZ) * LOUD,
      i = Math.min(Math.floor(q), N - 2),
      f = q - i,
      a = i * 4,
      mix = k => g.d[a + k] + (g.d[a + 4 + k] - g.d[a + k]) * f,
      x = mix(0),
      z = mix(1),
      h = g.d[a + 2] + wrap(g.d[a + 6] - g.d[a + 2]) * f;
    let s = mix(3),
      p = spot(P, B + s);
    // точно под колата, а не до най-близката точка
    for (let r = 0; r < 3; r++) {
      s += (x - p.x) * Math.sin(p.h) + (z - p.z) * Math.cos(p.h);
      p = spot(P, B + s);
    }
    if (!j) o = Math.round(s * 100) / 100;
    const l = (x - p.x) * Math.cos(p.h) - (z - p.z) * Math.sin(p.h),
      e = wrap(h - p.h) / Math.PI,
      ds = clamp(Math.round((s - o) / DS) - S, 0, 255),
      dl = clamp(Math.round(l / DL) - L, -128, 127);
    S += ds;
    L += dl;
    u[j * 3] = ds;
    u[j * 3 + 1] = dl;
    u[j * 3 + 2] = Math.round(Math.sign(e) * Math.sqrt(Math.abs(e)) * 127);
  }
  const { e = 0, t = 0, b = 0, h = 0 } = g.up || {},
    head = { s: g.st, t: Math.round(g.time * 1000), c: g.car, n: g.name || '', u: g.tune || {}, p: [e, t, b, h], o };
  return b64(new TextEncoder().encode(JSON.stringify(head))) + '.' + b64(u);
}

// Обратно; null, ако е повредено. d се прави после, когато трасето е построено: restore()
export function unpack(text) {
  try {
    const [a, b] = String(text).split('.'),
      q = JSON.parse(new TextDecoder().decode(un64(a))),
      u = un64(b),
      st = DARES.find(s => s.id === q.s),
      time = q.t / 1000,
      car = carOf(q.c);
    if (!st || !car || !(time > 10 && time < 300) || u.length % 3 || u.length < 3 * 8 || u.length / 3 < time * HZ) return null;
    const up = [0, 1, 2, 3].map(i => clamp(Math.round(+q.p?.[i]) || 0, 0, 3));
    return { st: st.id, time, car: car.id, name: tidyName(q.n), tune: tidyTune(q.u, car.id), up: { e: up[0], t: up[1], b: up[2], h: up[3] }, o: Number.isFinite(q.o) ? q.o : 0, u };
  } catch {
    return null;
  }
}
export function restore(g, P) {
  const n = g.u.length / 3,
    B = base(P),
    A = [];
  let S = 0,
    L = 0;
  for (let j = 0; j < n; j++) {
    const s8 = x => (x << 24) >> 24;
    S += g.u[j * 3];
    L += s8(g.u[j * 3 + 1]);
    const q = s8(g.u[j * 3 + 2]) / 127;
    A.push([g.o + S * DS, L * DL, Math.sign(q) * q * q * Math.PI]);
  }
  const d = [],
    near = (a, b) => a.map((x, k) => 2 * x - b[k]), // извън записа продължава по същия начин
    at = i => (i < 0 ? near(A[0], A[1]) : i > n - 1 ? near(A[n - 1], A[n - 2]) : A[i]),
    // плавна крива през записите
    cr = (k, i, f) => {
      const [a, b, c, e] = [at(i - 1)[k], at(i)[k], at(i + 1)[k], at(i + 2)[k]];
      return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - e + f * (3 * (b - c) + e - a)));
    };
  for (let j = 0; j <= Math.ceil(g.time * LOUD) + 2; j++) {
    const q = Math.min((j / LOUD) * HZ, n - 1.001),
      i = Math.floor(q),
      f = q - i,
      s = cr(0, i, f),
      l = cr(1, i, f),
      e = at(i)[2] + wrap(at(i + 1)[2] - at(i)[2]) * f,
      p = spot(P, B + s);
    d.push(p.x + Math.cos(p.h) * l, p.z - Math.sin(p.h) * l, p.h + e, s);
  }
  return Float32Array.from(d);
}

// --- линкът ---
const doc = () => `https://firestore.googleapis.com/v1/projects/${acc.cfg.projectId}/databases/(default)/documents/duels`;
const home = () => location.origin + location.pathname.replace(/index\.html$/, '');
// Къс линк, ако мога; иначе целият запис е в него
export async function link(text) {
  if (acc.uid && acc.cfg)
    try {
      const id = Array.from(crypto.getRandomValues(new Uint8Array(7)), x => ABC[x % ABC.length]).join(''),
        r = await fetch(`${doc()}?documentId=${id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(await bearer()) },
          body: JSON.stringify({ fields: { v: { stringValue: text } } }),
          signal: AbortSignal.timeout?.(6000),
        });
      if (r.ok) return home() + '?vs=' + id;
    } catch {
      /* без къс линк */
    }
  return home() + '#vs=' + text;
}
// Какво пише в адреса: предизвикателството или null
export function asked() {
  const id = new URLSearchParams(location.search).get('vs'),
    all = /^#vs=([\w.-]+)$/.exec(location.hash)?.[1];
  return all || (/^[A-Z0-9]{7}$/.test(id || '') ? id : null);
}
export async function fetchDuel(q) {
  if (q.includes('.')) return unpack(q);
  const cfg = acc.cfg || (await (await fetch('account.json')).json()),
    r = await fetch(`https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents/duels/${q}?key=${cfg.apiKey}`, { signal: AbortSignal.timeout?.(12000) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('NET');
  return unpack((await r.json()).fields?.v?.stringValue);
}
export const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / DAY);
