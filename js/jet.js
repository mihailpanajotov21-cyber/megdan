// Изтребителят от „Срещу изтребителя“: измислен модел, целият от код, без файл за сваляне.
// Кара се сам: накрая е на финала точно за T секунди, а по средата се отлепя от пистата.
import * as THREE from 'three';
import { Racer, clamp } from './race.js';
import { STEP } from './track.js';

export const JETS = [24.6, 22.2, 19.6]; // за колко секунди минава милята: Лесно, Средно, Трудно
const FAST = 1.5, // колко по-силно дърпа към края
  SIDE = 7, // на колко метра вляво от средата е
  UP = 0.6; // коя част от времето е на земята
const smooth = (x, a, b) => ((x = clamp((x - a) / (b - a), 0, 1)), x * x * (3 - 2 * x));
const V = (x, y, z) => new THREE.Vector3(x, y, z),
  TAU = Math.PI * 2,
  rnd = Math.random,
  lerp = (a, b, k) => a + (b - a) * k;
const cnv = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
const mesh = (g, m, p, x = 0, y = 0, z = 0) => {
  const q = new THREE.Mesh(g, m);
  q.position.set(x, y, z);
  p.add(q);
  return q;
};
// тръба по точки с различна дебелина
const taper = (pts, rf, n = 14, m = 8, fl = 1) => {
  const c = new THREE.CatmullRomCurve3(pts),
    fr = c.computeFrenetFrames(n, false),
    P = [],
    I = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      p = c.getPointAt(u),
      r = rf(u);
    for (let j = 0; j < m; j++) {
      const a = (j / m) * TAU,
        d = fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a) * fl);
      P.push(p.x + d.x * r, p.y + d.y * r, p.z + d.z * r);
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = i * m + j,
        b = i * m + ((j + 1) % m);
      I.push(a, b, a + m, b, b + m, a + m);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
};

const flM = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 1 }, b: { value: 0 } }, vertexShader: 'varying vec2 u; varying vec3 n,e; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(position,1.0); n=normalize(normalMatrix*normal); e=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
  fragmentShader: `varying vec2 u; varying vec3 n,e; uniform float t,k,b; void main(){ float v=1.0-u.y, f=pow(abs(dot(n,e)),1.6), d=.72+.28*sin(v*34.0-1.0)*exp(-v*1.4), s=.86+.14*sin(t*71.0+v*13.0)*sin(t*43.0+u.x*18.0); vec3 c=mix(vec3(1.0,.93,.80),mix(vec3(1.0,.50,.12),vec3(.45,.50,1.0),b),smoothstep(0.0,.30,v)); c=mix(c,mix(vec3(1.0,.20,.05),vec3(.55,.22,1.0),b),smoothstep(.35,.9,v)); float a=f*pow(1.0-v,1.25)*d*s*smoothstep(0.0,.03,v+.02); gl_FragColor=vec4(c*a*k,1.0); }` });
const flameGeo = (r0, r1) => { const P = []; for (let i = 0; i <= 24; i++) { const v = i / 24; P.push(new THREE.Vector2(Math.max(0.004, lerp(r0, r1, v ** 0.8) * (1 + 0.24 * Math.sin(Math.min(1, v * 3.2) * Math.PI)) * (1 - 0.55 * v ** 3)), -v)); } const g = new THREE.LatheGeometry(P, 32); g.rotateX(Math.PI / 2); const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setY(i, 1 - U.getY(i)); return g; };

function model() {
  const JET = {},
    jet = new THREE.Group(),
    jb = new THREE.Group(),
    glowT = cnv(128, 128, x => {
      const g = x.createRadialGradient(64, 64, 1, 64, 64, 63);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.18, 'rgba(255,255,255,.55)');
      g.addColorStop(0.5, 'rgba(255,255,255,.13)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 128);
    });
  const glow = (c, s, k = 1) => {
    const q = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowT, color: new THREE.Color(c).multiplyScalar(k), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }),
    );
    q.scale.setScalar(s);
    return q;
  };
  jet.add(jb);
{ const sect = (list, tex, col, o = {}) => { // z, полуширина, полувисочина, център y, форма n, център x
    const N = 56, P = [], U = [], I = [], S = []; const M2 = 40, K2 = i => list.map(q => [q[0], q[i]]); const z0 = list[0][0], z1 = list.at(-1)[0];
    const at = (z, i) => { let k = 1; while (k < list.length - 1 && z < list[k][0]) k++; const a = list[k - 1], b = list[k], f = clamp((a[0] - z) / (a[0] - b[0])); const p0 = list[Math.max(0, k - 2)], p3 = list[Math.min(list.length - 1, k + 1)]; const m1 = (b[i] - p0[i]) / Math.max(1e-3, p0[0] - b[0]) * (a[0] - b[0]), m2 = (p3[i] - a[i]) / Math.max(1e-3, a[0] - p3[0]) * (a[0] - b[0]); const f2 = f * f, f3 = f2 * f; return (2 * f3 - 3 * f2 + 1) * a[i] + (f3 - 2 * f2 + f) * m1 + (-2 * f3 + 3 * f2) * b[i] + (f3 - f2) * m2; };
    for (let j = 0; j <= M2; j++) { const z = lerp(z0, z1, (j / M2) ** (o.p || 1)), w = Math.max(0.004, at(z, 1)), h = Math.max(0.004, at(z, 2)), cy = at(z, 3), n = at(z, 4), cx = at(z, 5) || 0; for (let i = 0; i <= N; i++) { const a = (i / N) * TAU - Math.PI / 2, c = Math.cos(a), s = Math.sin(a); P.push(cx + Math.sign(c) * Math.abs(c) ** (2 / n) * w, cy + Math.sign(s) * Math.abs(s) ** (2 / n) * h, z); U.push(i / N, (z0 - z) / (z0 - z1)); } }
    for (let j = 0; j < M2; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; I.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const nn = g.attributes.normal; for (let j = 0; j <= M2; j++) { const a = j * (N + 1), b = a + N, x = nn.getX(a) + nn.getX(b), y = nn.getY(a) + nn.getY(b), z = nn.getZ(a) + nn.getZ(b), l = Math.hypot(x, y, z) || 1; nn.setXYZ(a, x / l, y / l, z / l); nn.setXYZ(b, x / l, y / l, z / l); } return g; };
  const paint = (w, h, f) => { const k = 0.3, t = cnv(w * k, h * k, x => { x.scale(k, k); f(x, w, h); }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.flipY = false; return t; };
  const BASE = '#8b95a3', DARK = '#5d6878', LINE = 'rgba(24,28,38,.75)', RED = '#ff5a1f';
  const grime = (x, w, h, n = 900) => { for (let i = 0; i < n; i++) { x.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(10,14,24,.05)'; x.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 60, 1 + rnd() * 14); } };
  // u: 0 долу, .25 дясно (+x), .5 горе, .75 ляво
  const ft = paint(2048, 4096, (x, w, h) => { x.fillStyle = BASE; x.fillRect(0, 0, w, h); x.fillStyle = DARK; x.beginPath(); x.moveTo(w * 0.36, h * 0.12); for (let i = 0; i <= 30; i++) x.lineTo(w * (0.345 + 0.02 * Math.sin(i * 1.3)), h * (0.12 + i * 0.03)); for (let i = 30; i >= 0; i--) x.lineTo(w * (0.655 + 0.02 * Math.sin(i * 1.7)), h * (0.12 + i * 0.03)); x.fill(); grime(x, w, h, 2200);
    x.fillStyle = '#3d4552'; x.fillRect(0, 0, w, h * 0.105); x.strokeStyle = LINE; x.lineWidth = 5; for (const v of [0.105, 0.2, 0.3, 0.42, 0.5, 0.58, 0.66, 0.76, 0.86]) { x.beginPath(); x.moveTo(0, h * v); x.lineTo(w, h * v); x.stroke(); } x.lineWidth = 3; for (const u of [0.12, 0.2, 0.3, 0.38, 0.62, 0.7, 0.8, 0.88]) { x.beginPath(); x.moveTo(w * u, h * 0.105); x.lineTo(w * u, h); x.stroke(); }
    x.fillStyle = 'rgba(24,28,38,.7)'; for (const v of [0.107, 0.203, 0.303, 0.423]) for (let i = 0; i < 90; i++) { x.beginPath(); x.arc((i / 90) * w, h * v + 12, 3.2, 0, 7); x.fill(); }
    // акулска уста и око от двете страни
    for (const s of [1, -1]) { const X = u => (s > 0 ? u : 1 - u) * w, Yv = v => v * h; const up = [[0.205, 0.055], [0.215, 0.085], [0.222, 0.12], [0.232, 0.155], [0.262, 0.195]], lo = [[0.075, 0.055], [0.085, 0.09], [0.11, 0.13], [0.16, 0.17], [0.262, 0.195]]; x.beginPath(); x.moveTo(X(up[0][0]), Yv(0.05)); up.forEach(q => x.lineTo(X(q[0]), Yv(q[1]))); [...lo].reverse().forEach(q => x.lineTo(X(q[0]), Yv(q[1]))); x.closePath(); x.fillStyle = '#b3131c'; x.fill(); x.strokeStyle = '#14151a'; x.lineWidth = 16; x.stroke();
      const at = (L, f) => { const k = f * (L.length - 1), i = Math.min(L.length - 2, k | 0), g = k - i; return [lerp(L[i][0], L[i + 1][0], g), lerp(L[i][1], L[i + 1][1], g)]; }; x.fillStyle = '#fbfaf5'; for (let i = 0; i < 9; i++) { const f0 = i / 9.6, f1 = (i + 1) / 9.6; let a = at(up, f0), b = at(up, f1), c = at(lo, (f0 + f1) / 2), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let t = [lerp(m[0], c[0], 0.46), lerp(m[1], c[1], 0.46)]; x.beginPath(); x.moveTo(X(a[0]), Yv(a[1])); x.lineTo(X(b[0]), Yv(b[1])); x.lineTo(X(t[0]), Yv(t[1])); x.fill(); a = at(lo, f0); b = at(lo, f1); c = at(up, (f0 + f1) / 2); m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; t = [lerp(m[0], c[0], 0.42), lerp(m[1], c[1], 0.42)]; x.beginPath(); x.moveTo(X(a[0]), Yv(a[1])); x.lineTo(X(b[0]), Yv(b[1])); x.lineTo(X(t[0]), Yv(t[1])); x.fill(); }
      x.save(); x.translate(X(0.315), Yv(0.135)); x.rotate(s * 0.3); x.fillStyle = '#fbfaf5'; x.beginPath(); x.ellipse(0, 0, 62, 96, 0, 0, 7); x.fill(); x.strokeStyle = '#14151a'; x.lineWidth = 12; x.stroke(); x.fillStyle = '#14151a'; x.beginPath(); x.arc(s * -8, -14, 34, 0, 7); x.fill(); x.lineWidth = 26; x.beginPath(); x.moveTo(s * 66, -110); x.lineTo(s * 60, 90); x.stroke(); x.restore(); } });
  const met = o => new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.25, roughness: 0.42, ...o });
  mesh(sect([[7.3, 0.02, 0.02, 1.62, 2, 0], [6.9, 0.15, 0.14, 1.63, 2, 0], [6.1, 0.33, 0.31, 1.68, 2, 0], [5.0, 0.5, 0.47, 1.76, 2, 0], [3.6, 0.62, 0.56, 1.82, 2.2, 0], [2.0, 0.74, 0.62, 1.86, 2.5, 0], [0, 0.86, 0.62, 1.88, 2.7, 0], [-2.6, 0.86, 0.52, 1.86, 2.8, 0], [-5.0, 0.6, 0.36, 1.84, 2.6, 0], [-6.6, 0.24, 0.14, 1.86, 2.2, 0]], 0, 0, { p: 1.15 }), met({ map: ft }), jb);
  { const q = mesh(new THREE.CylinderGeometry(0.012, 0.022, 1.0, 8), std('#2a2c33', { metalness: 0.7, roughness: 0.3 }), jb, 0, 1.62, 7.7); q.rotation.x = Math.PI / 2; }
  // гърбица зад кабината
  mesh(sect([[2.0, 0.32, 0.3, 2.42, 2, 0], [1.0, 0.4, 0.34, 2.38, 2.1, 0], [-1.0, 0.36, 0.3, 2.3, 2.1, 0], [-3.2, 0.22, 0.18, 2.2, 2, 0], [-4.6, 0.05, 0.05, 2.1, 2, 0]]), met({ color: DARK }), jb);
  const pan = paint(1024, 2048, (x, w, h) => { x.fillStyle = BASE; x.fillRect(0, 0, w, h); x.fillStyle = DARK; x.fillRect(w * 0.36, 0, w * 0.3, h); grime(x, w, h, 900); x.strokeStyle = LINE; x.lineWidth = 5; for (const v of [0.02, 0.16, 0.3, 0.46, 0.62, 0.8, 0.93]) { x.beginPath(); x.moveTo(0, v * h); x.lineTo(w, v * h); x.stroke(); } for (const u of [0.16, 0.34, 0.66, 0.84]) { x.beginPath(); x.moveTo(w * u, 0); x.lineTo(w * u, h); x.stroke(); } x.fillStyle = RED; x.fillRect(0, h * 0.02, w, h * 0.028); });
  const dkm = std('#1a1b21', { metalness: 0.7, roughness: 0.45, side: THREE.DoubleSide }); JET.noz = [];
  for (const s of [1, -1]) { // въздухозаборник и мотор
    mesh(sect([[2.7, 0.36, 0.5, 1.6, 7, s * 0.98], [1.8, 0.4, 0.52, 1.6, 6, s * 0.98], [0, 0.46, 0.54, 1.66, 4.5, s * 0.92], [-2.6, 0.5, 0.54, 1.74, 3, s * 0.78], [-5.0, 0.52, 0.52, 1.8, 2.2, s * 0.68], [-6.3, 0.5, 0.5, 1.82, 2, s * 0.66]]), met({ map: pan }), jb);
    const mo = mesh(sect([[2.72, 0.3, 0.43, 1.6, 7, s * 0.98], [2.2, 0.28, 0.4, 1.6, 6, s * 0.98], [1.2, 0.02, 0.02, 1.6, 2, s * 0.98]]), new THREE.MeshBasicMaterial({ color: '#07070a', side: THREE.DoubleSide }), jb); mo.castShadow = false;
    const n = new THREE.Group(); n.position.set(s * 0.66, 1.82, -6.3); jb.add(n); const pts = [[0.5, 0], [0.5, -0.12], [0.485, -0.45], [0.42, -0.95], [0.38, -0.95], [0.43, -0.45], [0.42, 0]].map(q => new THREE.Vector2(...q)); const lg = new THREE.LatheGeometry(pts, 40); lg.rotateX(Math.PI / 2); mesh(lg, dkm, n); for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, q = mesh(new THREE.BoxGeometry(0.022, 0.03, 0.85), std('#4b4a50', { metalness: 0.8, roughness: 0.35 }), n, Math.cos(a) * 0.468, Math.sin(a) * 0.468, -0.5); q.rotation.z = a; }
    const hot = new THREE.MeshBasicMaterial({ color: '#000', fog: false }); const d = mesh(new THREE.CircleGeometry(0.4, 32), hot, n, 0, 0, -0.3, 0); d.rotation.y = Math.PI; JET.noz.push({ n, hot }); }
  // криле и опашки: тънък профил между корен и връх
  const wing = (root, tip, th, mat, y0 = 0) => { // [x, y, zПредно, zЗадно]
    const NX = 14, NZ = 18, P = [], U = [], I = []; for (const sd of [1, -1]) for (let i = 0; i <= NX; i++) for (let j = 0; j <= NZ; j++) { const a = i / NX, b = j / NZ, x = lerp(root[0], tip[0], a), y = lerp(root[1], tip[1], a), z = lerp(lerp(root[2], root[3], b), lerp(tip[2], tip[3], b), a), t = lerp(th, th * 0.3, a) * (b < 0.35 ? Math.sqrt(Math.max(0, b / 0.35)) : 1 - ((b - 0.35) / 0.65) ** 1.4) * (i === NX ? 0.2 : 1); const nx = -(tip[1] - root[1]), ny = tip[0] - root[0], l = Math.hypot(nx, ny); P.push(x + (nx / l) * t * sd * 0.5, y + (ny / l) * t * sd * 0.5, z); U.push(a, b); }
    const S = (NX + 1) * (NZ + 1); for (let q = 0; q < 2; q++) for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const a = q * S + i * (NZ + 1) + j, b = a + NZ + 1; q ? I.push(a, a + 1, b, a + 1, b + 1, b) : I.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); mat.side = THREE.DoubleSide; return mesh(g, mat, jb); };
  const wt = paint(1024, 1024, (x, w, h) => { x.fillStyle = BASE; x.fillRect(0, 0, w, h); x.fillStyle = DARK; x.beginPath(); x.moveTo(0, 0); x.lineTo(w * 0.55, 0); x.lineTo(w * 0.35, h * 0.5); x.lineTo(w * 0.6, h); x.lineTo(0, h); x.fill(); grime(x, w, h, 700); x.strokeStyle = LINE; x.lineWidth = 5; for (const u of [0.25, 0.5, 0.75]) { x.beginPath(); x.moveTo(w * u, 0); x.lineTo(w * u, h); x.stroke(); } for (const v of [0.12, 0.45, 0.8]) { x.beginPath(); x.moveTo(0, v * h); x.lineTo(w, v * h); x.stroke(); } x.fillStyle = RED; x.fillRect(w * 0.93, 0, w * 0.07, h); });
  const fin = m => paint(1024, 1024, (x, w, h) => { x.fillStyle = DARK; x.fillRect(0, 0, w, h); grime(x, w, h, 500); x.fillStyle = RED; x.fillRect(w * 0.80, 0, w * 0.2, h); x.fillStyle = '#ffd21a'; x.fillRect(w * 0.74, 0, w * 0.06, h); x.strokeStyle = LINE; x.lineWidth = 5; x.beginPath(); x.moveTo(0, h * 0.72); x.lineTo(w, h * 0.72); x.stroke(); });
  for (const s of [1, -1]) { wing([s * 1.2, 1.84, 0.9, -4.3], [s * 4.7, 1.76, -2.7, -4.1], 0.2, met({ map: wt })); wing([s * 0.55, 1.98, 4.4, 0.0], [s * 1.55, 1.86, 0.7, -0.4], 0.09, met({ color: DARK })); wing([s * 1.1, 1.8, -4.5, -6.7], [s * 3.0, 1.72, -6.2, -7.3], 0.12, met({ map: wt })); wing([s * 0.98, 2.1, -3.0, -6.1], [s * 1.62, 4.1, -5.3, -6.7], 0.13, met({ map: fin() })); 
    const rl = mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.0, 10), std('#caced6', { roughness: 0.4 }), jb, s * 4.74, 1.76, -3.2); rl.rotation.x = Math.PI / 2; const nv = glow(s > 0 ? '#ff3020' : '#30ff60', 1.1, 1.3); nv.position.set(s * 4.8, 1.8, -2.4); jb.add(nv); }
  // колесник
  const tyre = std('#131316', { roughness: 0.75 }), hub = std('#d5d8de', { metalness: 0.7, roughness: 0.35 }), leg = std('#e8e9ec', { roughness: 0.4 }); JET.wheels = [];
  const wh = (x, z, r, w) => { const g = new THREE.Group(); g.position.set(x, r, z); jet.add(g); const a = mesh(new THREE.TorusGeometry(r * 0.72, r * 0.3, 14, 32), tyre, g); a.rotation.y = Math.PI / 2; a.scale.z = w / (r * 0.6); const b = mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, w * 0.9, 20), hub, g); b.rotation.z = Math.PI / 2; for (let i = 0; i < 5; i++) { const c = mesh(new THREE.BoxGeometry(w * 0.96, r * 0.16, r * 0.16), tyre, g, 0, Math.cos(i * TAU / 5) * r * 0.32, Math.sin(i * TAU / 5) * r * 0.32); } JET.wheels.push({ g, r }); };
  for (const s of [1, -1]) { wh(s * 0.14, 3.9, 0.27, 0.14); wh(s * 1.55, -1.5, 0.4, 0.26); const q = mesh(taper([V(s * 0.95, 1.5, -1.3), V(s * 1.25, 0.95, -1.45), V(s * 1.36, 0.42, -1.5)], () => 0.075, 10, 10), leg, jet); mesh(new THREE.BoxGeometry(0.05, 0.6, 1.0), met({ color: BASE }), jet, s * 1.05, 1.0, -0.9).rotation.z = -s * 0.35; }
  mesh(taper([V(0, 1.45, 4.05), V(0, 0.9, 3.95), V(0, 0.27, 3.9)], () => 0.07, 10, 10), leg, jet); mesh(new THREE.BoxGeometry(0.42, 0.5, 0.05), met({ color: BASE }), jet, 0, 1.12, 4.22); const ll = glow('#fff2d0', 2.2, 1.2); ll.position.set(0, 0.95, 4.35); jet.add(ll); JET.lamp = ll; const lb = mesh(new THREE.SphereGeometry(0.1, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.4, 3.2) }), jet, 0, 0.95, 4.24, 0);
  // фенер на кабината
  const cg = new THREE.SphereGeometry(1, 48, 28, 0, TAU, 0, Math.PI * 0.56), cp = cg.attributes.position; for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i); cp.setXYZ(i, x * 0.5, y * (z > 0 ? 0.82 : 0.82 - 0.12 * z * z), z * (z > 0 ? 1.65 : 1.45)); } cg.computeVertexNormals();
  JET.can = new THREE.Group(); JET.can.position.set(0, 2.18, 3.25); jb.add(JET.can); const cgl = mesh(cg, new THREE.MeshStandardMaterial({ color: '#cfe4ee', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.2, depthWrite: false }), JET.can, 0, 0, 0, 0); cgl.renderOrder = 6; const fr = std('#3a424f', { metalness: 0.5, roughness: 0.4 }); const arc = (z, k) => { const P = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI; P.push(V(Math.cos(a) * 0.5 * k, Math.sin(a) * 0.82 * k - 0.03, z)); } mesh(taper(P, () => 0.032, 28, 8), fr, JET.can); }; { const P = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, z = Math.sin(a); P.push(V(Math.cos(a) * 0.5, -0.03, z * (z > 0 ? 1.65 : 1.45))); } mesh(taper(P, () => 0.035, 80, 8), fr, JET.can); }
  // кабина отвътре
  const dash = mesh(new THREE.SphereGeometry(1, 28, 18), std('#0b0b0e', { roughness: 1 }), jb, 0, 2.12, 4.2); dash.scale.set(0.34, 0.10, 0.3); const st2 = mesh(new THREE.BoxGeometry(0.44, 0.95, 0.16), std('#23252c'), jb, 0, 2.38, 2.62); st2.rotation.x = -0.2; const hr = mesh(new THREE.BoxGeometry(0.3, 0.26, 0.14), std('#b3131c', { roughness: 0.6 }), jb, 0, 2.86, 2.55); }
  // пилотът: само шлем с тъмно стъкло
  mesh(new THREE.SphereGeometry(0.27, 24, 18), std('#eef0f2', { roughness: 0.3 }), jb, 0, 2.52, 3.05).scale.set(0.92, 1.05, 1);
  mesh(new THREE.SphereGeometry(0.275, 24, 10, 0.5, 2.14, 1.15, 0.75), std('#2b1406', { roughness: 0.05, metalness: 0.8, side: THREE.DoubleSide }), jb, 0, 2.52, 3.07);
  mesh(new THREE.SphereGeometry(0.2, 18, 12), std('#5c6b45'), jb, 0, 2.12, 2.98);
  const flames = JET.noz.map(({ n }) => {
    const g = new THREE.Group();
    g.position.z = -0.75;
    n.add(g);
    const a = new THREE.Mesh(flameGeo(0.4, 0.16), flM()),
      b = new THREE.Mesh(flameGeo(0.24, 0.05), flM()),
      w = glow('#ffa045', 3.4, 1);
    w.position.z = -0.5;
    g.add(a, b, w);
    a.frustumCulled = b.frustumCulled = false;
    b.material.uniforms.b.value = 0.9;
    return { g, a, b, w };
  });
  const gear = jet.children.filter(q => q !== jb);
  return {
    root: jet,
    body: jb,
    wheels: JET.wheels,
    gear: on => gear.forEach(q => (q.visible = on)),
    // k: 0 тих ход, 1 пълна форсажна
    burn(k, t) {
      flames.forEach((f, i) => {
        const j = 0.93 + 0.07 * Math.sin(t * 57 + i * 2);
        f.g.visible = k > 0.01;
        f.a.scale.set(lerp(0.7, 1, k), lerp(0.7, 1, k), lerp(0.8, 7.2, k) * j);
        f.b.scale.set(0.9, 0.9, lerp(0.5, 4.6, k) * j);
        f.a.material.uniforms.t.value = f.b.material.uniforms.t.value = t + i;
        f.a.material.uniforms.k.value = 2.6 * k;
        f.b.material.uniforms.k.value = 3.4 * k;
        f.w.material.color.set('#ff9440').multiplyScalar(1.15 * k);
        f.w.scale.setScalar(2 + 2.6 * k * j);
      });
      JET.noz.forEach(q => q.hot.color.setRGB(0.25 + 5 * k, 0.05 + 2.2 * k, 0.02 + 0.6 * k));
    },
    dispose() {
      jet.traverse(o => {
        o.geometry?.dispose?.();
        for (const m of [o.material].flat()) if (m) (m.map?.dispose(), m.dispose());
      });
      glowT.dispose();
    },
  };
}

// Същото, което Play иска от всяка друга кола
export function makeJet(S, snd, lvl, dim, car) {
  const M = model(),
    T = JETS[lvl] ?? JETS[1],
    r = new Racer(car, dim, S, 0),
    s0 = S.P.line * STEP - 7.5, // носът му е точно на чертата
    way = S.P.end * STEP - s0,
    none = () => {};
  r.put(s0, SIDE, 0);
  let roar = null,
    quiet = false,
    t = 0;
  r.step = (dt, o) => {
    if (o.go) t += dt;
    r.t = t;
    const u = t / T,
      own = u <= 1 ? way * u ** FAST : way * (1 + FAST * (u - 1)),
      // по средата лети до теб, за да се вижда; в последната четвърт отива там, където му е мястото, и печели по-бързият
      near = o.me ? smooth(u, 0.12, 0.35) * (1 - smooth(u, 0.7, 0.98)) : 0,
      s = own + near * clamp(o.me.S + 7 - s0 - own, -90, 90),
      a = Math.max(0, t - T * UP),
      y = u <= 1 ? 7 * Math.min(1, a / (T * (1 - UP))) ** 1.7 : 7 + (t - T) * 11 + (t - T) ** 2 * 7;
    const was = r.S;
    r.sp = r.vf = t > 0 ? ((way * FAST) / T) * Math.min(1, u) ** (FAST - 1) : 0;
    r.maxV = Math.max(r.maxV, r.sp);
    r.x = S.P.x[S.P.line] + SIDE;
    r.z = Math.max(was, s0 + s) + (S.P.z[S.P.line] - S.P.line * STEP);
    r.S = r.s = Math.max(was, s0 + s);
    r.i = Math.min(S.P.n - 2, Math.floor(r.s / STEP));
    r.y = S.P.y[S.P.at(r.i)] + y;
    r.h = r.vd = r.rh = 0;
    r.l = SIDE;
    r.b = r.slip = r.grade = r.bank = 0;
  };
  const c = {
    name: 'Fighter Jet',
    root: M.root,
    body: new THREE.Group(), // Play накланя каросерията сам, тук няма
    setSteer: none,
    spin: none,
    brake: none,
    lamps: none,
    fade: none,
    hush() {
      roar?.stop();
      roar = null;
      quiet = true;
    },
    dispose() {
      this.hush();
      M.dispose();
      M.root.removeFromParent();
    },
  };
  return {
    r,
    c,
    // на всеки кадър: пламъците, колелата, наклонът и тътенът; me: къде е моята кола, cam: накъде гледа камерата
    look(time, me, yaw, over) {
      const u = t / T,
        k = time < -1.2 ? 0.12 : clamp(0.25 + (time + 1.2) * 0.9, 0, 1),
        air = t > T * UP;
      M.burn(k, time + 9);
      M.gear(!air || t < T * UP + 0.7);
      M.body.rotation.set(air ? -0.1 * clamp((t - T * UP) / 0.8, 0, 1) - (u > 1 ? Math.min(0.5, (t - T) * 0.35) : 0) : -0.012 * k, 0, u > 1 ? Math.min(0.7, (t - T) * 0.5) : 0);
      M.body.position.y = 0.012 * Math.sin(time * 41) * (time > -1.5 && !air ? 1 : 0);
      for (const w of M.wheels) w.g.rotation.x = ((r.S - s0) / w.r) % TAU;
      const d0 = Math.hypot(r.x - me.x, r.z - me.z, r.y - me.y);
      if (!roar && !quiet) roar = snd.jet();
      const dx = r.x - me.x,
        dz = r.z - me.z,
        d = d0;
      roar?.set(over ? 0 : k * clamp(1.15 - d / 330, 0.05, 1) * 0.9, k, clamp(-(dx * Math.cos(yaw) - dz * Math.sin(yaw)) / 22, -0.8, 0.8), clamp((r.sp - Math.abs(me.sp)) / 340, -0.12, 0.12) * Math.sign(-dz || 1));
      return k * clamp(1.1 - d / 45, 0, 1) * 0.16; // толкова трепери камерата до него
    },
  };
}
