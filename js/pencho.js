// Grandpa Pencho от клиповете: целият е от код, без файл за сваляне
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const wob = (t, s = 0) => Math.sin(t * 7.1 + s) * 0.5 + Math.sin(t * 11.7 + s * 2.3) * 0.3 + Math.sin(t * 19.3 + s * 5.1) * 0.2;

// без лак и мъх: на телефон не се виждат, а тежат
const phys = (color, { sheen, sheenColor, sheenRoughness, clearcoat, clearcoatRoughness, ...o } = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, envMapIntensity: 0.75, ...o });
const skinMat = c => phys(c, { roughness: 0.52, emissive: new THREE.Color(c).multiply(new THREE.Color('#ff6a4a')), emissiveIntensity: 0.07 });
// густота на мрежите: 1 за подаръка, по-малко зад волана по време на каране
let Q = 1;
const sg = (n, a = 5) => Math.max(a, Math.round(n * Q)),
  sph = (r, w, h, ...a) => new THREE.SphereGeometry(r, sg(w, 6), sg(h, 4), ...a),
  tor = (r, t, a, b) => new THREE.TorusGeometry(r, t, sg(a, 4), sg(b, 10)),
  cyl = (a, b, h, n, m) => new THREE.CylinderGeometry(a, b, h, sg(n, 7), m);
const M = (g, m, p, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); p.add(q); return q; };
const ball = (r, n = 32) => sph(r, n, Math.round(n * 0.75));
// тръба по точки с различна дебелина: rf(0..1); fl: сплескване
function taper(pts, rf, n = 14, m = 8, fl = 1) {
  n = sg(n, 3);
  m = sg(m, 4);
  const c = new THREE.CatmullRomCurve3(pts), fr = c.computeFrenetFrames(n, false), P = [], I = [], N = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, p = c.getPointAt(u), r = rf(u);
    for (let j = 0; j < m; j++) {
      const a = (j / m) * TAU, d = fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a) * fl);
      P.push(p.x + d.x * r, p.y + d.y * r, p.z + d.z * r);
      N.push(d.x, d.y, d.z);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m); I.push(a, b, a + m, b, b + m, a + m); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
const cnv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const irisTex = (a, b, R = 78) => cnv(1024, 512, (x, w, h) => {
  x.fillStyle = '#fbf8f4'; x.fillRect(0, 0, w, h);
  const cx = w * 0.25, cy = h / 2; // към +z
  for (const [r, c] of [[R + 5, '#1c1410'], [R, a]]) { x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, r, r, 0, 0, TAU); x.fill(); }
  for (let i = 0; i < 90; i++) { const q = (i / 90) * TAU; x.strokeStyle = b; x.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(i * 7.7)); x.lineWidth = 2; x.beginPath(); x.moveTo(cx + Math.cos(q) * R * 0.46, cy + Math.sin(q) * R * 0.46); x.lineTo(cx + Math.cos(q) * (R - 8), cy + Math.sin(q) * (R - 8)); x.stroke(); }
  x.globalAlpha = 1; x.fillStyle = '#080506'; x.beginPath(); x.arc(cx, cy, R * 0.49, 0, TAU); x.fill();
});

class Head {
  constructor(o) {
    this.o = o; this.g = new THREE.Group(); this.rx = o.rx; this.ry = o.ry; this.rz = o.rz;
    this.skin = skinMat(o.skin); this.jaw = 0;
    const N = 56, geo = (this.geo = sph(1, N, 44)); this.src = geo.attributes.position.array.slice();
    this.mesh = M(geo, this.skin, this.g); this.shape(0);
    const { ex, ey, er } = o; this.eyes = [];
    const wm = new THREE.MeshStandardMaterial({ map: irisTex(...o.iris), roughness: 0.12 });
    for (const s of [1, -1]) {
      const g = new THREE.Group(); g.position.set(s * ex, ey, this.z(s * ex, ey) - er * o.ed); g.scale.set(1, o.eh || 1.18, 1); g.rotation.y = s * 0.16; this.g.add(g);
      const b = M(ball(er, 40), wm, g);
      const lid = r => sph(er * r, 32, 16, 0, TAU, 0, Math.PI / 2);
      const up = M(lid(1.07), this.skin, g), lo = M(lid(1.055), this.skin, g); up.material.side = THREE.DoubleSide;
      const hl = M(ball(er * 0.13, 12), new THREE.MeshBasicMaterial({ color: '#fff' }), g, er * 0.3, er * 0.36, er * 0.93);
      this.eyes.push({ g, b, up, lo, hl, s });
    }
    // нос, бузи, уши
    const n = o.nose; this.nose = M(ball(n[0], 28), o.noseCol ? skinMat(o.noseCol) : this.skin, this.g, 0, n[1], this.z(0, n[1]) + n[0] * n[2]); this.nose.scale.set(n[3] || 1, n[4] || 0.9, 1);
    this.cheeks = [1, -1].map(s => { const c = M(ball(o.cheek[0], 24), o.cheekCol ? skinMat(o.cheekCol) : this.skin, this.g); c.userData.s = s; return c; });
    for (const s of [1, -1]) {
      const e = M(ball(o.ear, 24), this.skin, this.g, s * (this.rx * this.w(0) + o.ear * 0.12), -0.01, -0.012); e.scale.set(0.42, 1.1, 0.8); e.rotation.y = s * 0.5;
      const q = M(ball(o.ear * 0.62, 18), skinMat(o.earIn), this.g, s * (this.rx * this.w(0) + o.ear * 0.36), -0.012, 0.004); q.scale.set(0.3, 1.05, 0.72); q.rotation.y = s * 0.5;
    }
    this.mouthInit(); this.pose({});
  }
  // колко широка е главата на височина y (в дялове)
  w(y) { const q = y / this.ry, J = this.o.jawW; return q > 0 ? 1 - 0.06 * q * q : lerp(1, J, sm(0, -0.85, q)); }
  z(x, y) { if (y < 0) y /= 1 + this.jaw; const v = 1 - (y / this.ry) ** 2 - (x / (this.rx * this.w(y))) ** 2; return this.rz * this.w(y) ** 0.6 * Math.sqrt(Math.max(0.0004, v)); }
  shape(j) {
    this.jaw = j; const S = this.src, P = this.geo.attributes.position.array;
    for (let i = 0; i < S.length; i += 3) { const y = S[i + 1] * this.ry * (S[i + 1] < 0 ? 1 + j : 1), yy = S[i + 1] * this.ry, w = this.w(yy); P[i] = S[i] * this.rx * w; P[i + 1] = y; P[i + 2] = S[i + 2] * this.rz * (S[i + 2] > 0 ? w ** 0.6 : 1.04); }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals();
  }
  mouthInit() {
    this.mn = 28; this.mm = 8; const a = new THREE.BufferGeometry(), I = [], c = [];
    const n = this.mn, m = this.mm; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const v = j / m, k = v > 0.6 ? sm(0.6, 0.8, v) : 0; c.push(lerp(0.09, 0.75, k), lerp(0.012, 0.13, k), lerp(0.015, 0.13, k)); }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = i * (m + 1) + j; I.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); }
    a.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(c.length), 3)); a.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); a.setIndex(I);
    this.hole = M(a, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide }), this.g);
    const t = new THREE.BufferGeometry(), J = []; for (let i = 0; i < n; i++) J.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    t.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((n + 1) * 6), 3)); t.setIndex(J);
    this.teeth = M(t, phys('#fffaf0', { roughness: 0.25, side: THREE.DoubleSide, clearcoat: 1 }), this.g);
    this.lip = M(new THREE.BufferGeometry(), skinMat(this.o.lip), this.g);
  }
  // w ширина, o отваряне, s усмивка (+) или тъга (-), k накриво
  mouth({ w = 0.5, o = 0, s = 0.3, k = 0, y = 0, teeth = 1, r = 1 }) {
    const R = this.rx, W = w * R, cy = this.o.my + y * R - o * R * 0.12, n = this.mn, m = this.mm, P = this.hole.geometry.attributes.position.array, T = this.teeth.geometry.attributes.position.array, up = [], lo = [];
    const at = (u, v) => { // u -1..1, v 0 горе 1 долу
      const e = Math.pow(1 - Math.min(1, Math.abs(u)) ** 2.4, 0.62), x = u * W * (1 - 0.12 * o), base = cy + s * R * 0.34 * (u * u - 0.35) + k * u * R * 0.16;
      return [x, base + o * R * 0.17 * e - v * o * R * 0.98 * e];
    };
    const zz = (x, y, d) => this.z(x, y) + d;
    let q = 0, g = 0;
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * 2 - 1;
      for (let j = 0; j <= m; j++) { const [x, y] = at(u, j / m); P[q++] = x; P[q++] = y; P[q++] = zz(x, y, 0.002); }
      const a = at(u, 0), h = Math.min(0.34, (0.16 * R) / Math.max(0.001, o * R)) * teeth, b = at(u, h); T[g++] = a[0]; T[g++] = a[1]; T[g++] = zz(...a, 0.0045); T[g++] = b[0]; T[g++] = b[1]; T[g++] = zz(...b, 0.0045);
      up.push(a); lo.push(at(u, 1));
    }
    for (const x of [this.hole, this.teeth]) { x.geometry.attributes.position.needsUpdate = true; x.geometry.computeVertexNormals(); x.visible = o > 0.03; }
    const L = [...up, ...(o > 0.03 ? lo.reverse().slice(1, -1) : [])].filter((_, i) => i % 2 === 0 || o < 0.03).map(([x, y]) => V(x, y, zz(x, y, 0.001)));
    this.lip.geometry.dispose();
    if (o > 0.03) { const c = new THREE.CatmullRomCurve3(L, true); this.lip.geometry = new THREE.TubeGeometry(c, sg(60, 14), R * 0.036 * r, sg(7, 4), true); }
    else this.lip.geometry = taper(L, u => R * 0.034 * r * (0.35 + 0.65 * Math.sin(Math.PI * clamp(u, 0.02, 0.98))), 24, 7);
  }
  // look [наляво, нагоре] в радиани, lid 0 отворени 1 затворени, wide ококорени
  pose({ look = [0, 0], lid = 0.12, lidL, lidR, wide = 0, low = 0.1, jaw = 0, mouth = {}, brow = [0, 0], browL, browR, puff = 0, pupil = 1 }) {
    this.shape(jaw);
    this.mouth(mouth);
    this.eyes.forEach((e, i) => {
      const L = i ? (lidR ?? lid) : (lidL ?? lid);
      e.b.rotation.set(-look[1] , look[0] - e.s * 0.16, 0); e.g.scale.set(1 + wide * 0.1, (this.o.eh || 1.18) * (1 + wide * 0.16), 1 + wide * 0.05);
      e.up.rotation.x = lerp(-0.82 - wide * 0.45, 0.5, clamp(L)); // полукълбо отгоре, върти се напред
      e.lo.rotation.x = Math.PI + lerp(0.95 + wide * 0.35, 0.05, clamp(Math.max(low, L * 0.5)));
      e.hl.visible = L < 0.6; e.hl.position.set(this.o.er * (0.3 + 0), this.o.er * (0.3), this.o.er * 0.94);
    });
    const sml = Math.max(0, mouth.s ?? 0.3), c = this.o.cheek;
    for (const q of this.cheeks) { const s = q.userData.s, x = s * c[1], y = c[2] + sml * this.rx * 0.1; q.position.set(x, y, this.z(x, y) - c[0] * c[3] + sml * 0.006); q.scale.set(1.05 + puff * 0.3, 0.85 + sml * 0.12 + puff * 0.3, 0.8 + puff * 0.4); }
    this.brows?.forEach((b, i) => { const v = (i ? browR : browL) ?? brow; b.position.y = b.userData.y + v[0] * this.ry * (this.o.bk || 0.2); b.rotation.z = b.userData.s * v[1]; b.position.z = b.userData.z - Math.max(0, v[0]) * this.rz * 0.05; });
    this.nose.position.y = this.o.nose[1] + sml * 0.003;
  }
}
// вежда от няколко кичура
function brow(h, s, mat, { x, y, L, r, n, bush = 0 }) {
  const g = new THREE.Group(), z = h.z(s * x, y); g.position.set(s * x, y, z + r * 0.4); g.userData = { y, z: z + r * 0.4, s };
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) - 0.5 : 0, X = u * L, dz = X2 => h.z(s * (x + X2), y) - z;
    if (n === 1) { M(taper([V(-s * L / 2, -r * 0.5, dz(-L / 2)), V(0, r * 0.7, dz(0)), V(s * L / 2, -r * 0.6, dz(L / 2))], q => r * (0.55 + 0.6 * Math.sin(Math.PI * clamp(q, 0.05, 0.9))), 16, 10, 0.75), mat, g); break; }
    M(taper([V(s * X, -r * 0.5, dz(X)), V(s * (X + L * 0.08), r * (0.7 + bush), dz(X) + r * 0.7), V(s * (X + L * 0.2), r * (1.1 + bush * 1.5 + (i % 2) * 0.5), dz(X) + r * (0.6 + bush))], q => r * 0.62 * (1 - q * 0.82), 8, 7), mat, g);
  }
  h.g.add(g); return g;
}
const hairMat = c => phys(c, { roughness: 0.55, sheen: 1, sheenColor: new THREE.Color(c).lerp(new THREE.Color('#fff'), 0.35), sheenRoughness: 0.35 });

// ръка с лакът: мишница, предмишница, маншет и длан (grip върху волана, fist юмрук, open отворена)
function limb(p, mat, handMat, r) {
  const a = M(new THREE.BufferGeometry(), mat, p), h = new THREE.Group(), K3 = {}; p.add(h);
  const kind = n => { const g = new THREE.Group(); h.add(g); K3[n] = g; return g; }, fing = (g, P, R0, k = 0.2) => M(taper(P.map(q => V(q[0] * r, q[1] * r, q[2] * r)), q => R0 * r * (1 - q * k) * (q > 0.9 ? 1 - (q - 0.9) * 4 : 1), 12, 10), handMat, g);
  let g = kind('grip'); M(ball(r * 1.18, 20), handMat, g).scale.set(0.9, 0.75, 1.15);
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.56; fing(g, [[x, 0, 0.35], [x, 0.35, 1.1], [x, -0.2, 1.7], [x, -0.8, 1.45]], 0.36, 0.25); }
  fing(g, [[0.7, 0, 0], [0.7, 0.2, 0.6], [0.7, 0.1, 1.0]], 0.4, 0.3);
  g = kind('fist'); { const q = M(ball(r, 24), handMat, g, 0, -0.1 * r, 0.72 * r); q.scale.set(1.22, 0.92, 1.05); }
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.6, z = i === 0 || i === 3 ? -0.08 : 0.04; fing(g, [[x, 0.52, 0.75], [x, 0.62, 1.45 + z], [x, 0.02, 1.86 + z], [x, -0.74, 1.6 + z], [x * 0.96, -0.98, 0.98]], 0.37, 0.08); }
  fing(g, [[1.02, -0.1, 0.35], [1.16, -0.75, 0.82], [0.6, -1.26, 1.28], [-0.18, -1.32, 1.36]], 0.38, 0.12);
  g = kind('open'); { const q = M(ball(r, 24), handMat, g, 0, 0, 0.7 * r); q.scale.set(1.12, 0.52, 1.1); }
  [[-0.84, 1.95], [-0.28, 2.45], [0.28, 2.6], [0.84, 2.4]].forEach(([x, l]) => fing(g, [[x, 0, 0.9], [x * 1.18, 0.1, 1.6], [x * 1.42, -0.06, l]], 0.32, 0.18)); fing(g, [[0.8, 0, 0.2], [1.55, -0.12, 0.72], [1.98, -0.2, 1.38]], 0.37, 0.22);
  const cuff = M(cyl(r * 1.02, r * 1.16, r * 0.95, 28, 1), handMat, h, 0, 0, -r * 0.45); cuff.rotation.x = Math.PI / 2; M(tor(r * 1.12, r * 0.17, 10, 28), handMat, h, 0, 0, -r * 0.92);
  const X = V(), Y = V(), Z = V(), m4 = new THREE.Matrix4(); h.scale.setScalar(1.12);
  // pole: накъде сочи лакътят; rot: ъгли, или { roll, face } и дланта сама продължава предмишницата
  return { h, set(S, E, pole, rot, side = 1, k = 'grip') {
    for (const n in K3) K3[n].visible = n === k;
    const D = E.clone().sub(S), d = D.length(), L = Math.max(0.205, d * 0.53); D.divideScalar(d); const P = pole.clone().addScaledVector(D, -pole.dot(D)).normalize(), el = S.clone().lerp(E, 0.5).addScaledVector(P, Math.sqrt(Math.max(0, L * L - (d * d) / 4)));
    a.geometry.dispose(); a.geometry = taper([S, S.clone().lerp(el, 0.5), S.clone().lerp(el, 0.86).addScaledVector(P, 0.004), el.clone().addScaledVector(P, -0.006), el.clone().lerp(E, 0.16).addScaledVector(P, 0.003), el.clone().lerp(E, 0.55), E], q => r * (1.5 - 0.36 * sm(0, 0.42, q) + 0.1 * Math.exp(-(((q - 0.5) / 0.09) ** 2)) + 0.05 * Math.exp(-(((q - 0.66) / 0.12) ** 2)) - 0.2 * sm(0.62, 1, q)), 40, 16);
    h.position.copy(E); if (Array.isArray(rot)) h.rotation.set(...rot); else { Z.copy(E).sub(el).normalize(); Y.set(...(rot?.face || [0, 0, 1])).multiplyScalar(-1); Y.addScaledVector(Z, -Y.dot(Z)).normalize(); X.crossVectors(Y, Z); m4.makeBasis(X, Y, Z); h.quaternion.setFromRotationMatrix(m4); if (rot?.roll) h.rotateZ(rot.roll); }
    for (const n in K3) K3[n].scale.x = side;
  } };
}
function wheel(R) {
  const g = new THREE.Group(), lea = phys('#1b1a1d', { roughness: 0.5 }), al = phys('#c9ccd2', { metalness: 1, roughness: 0.3 });
  M(tor(R, R * 0.11, 12, 40), lea, g); for (let i = 0; i < 3; i++) { const s = M(new THREE.BoxGeometry(R, R * 0.16, R * 0.05), al, g); s.rotation.z = [0, Math.PI, -Math.PI / 2][i]; s.position.set([R / 2, -R / 2, 0][i], [0, 0, -R / 2][i], 0); }
  M(cyl(R * 0.24, R * 0.24, R * 0.12, 24), lea, g).rotation.x = Math.PI / 2; return g;
}

function build() {
  const g = new THREE.Group(), white = hairMat('#f4f1ea'), neck = new THREE.Group(); g.add(neck);
  const h = new Head({ rx: 0.15, ry: 0.165, rz: 0.15, jawW: 1.02, skin: '#f0a880', lip: '#c96a55', earIn: '#d8705a', iris: ['#4f8fd0', '#bfe2ff'], ex: 0.056, ey: 0.03, er: 0.042, ed: 0.35, eh: 1.12, nose: [0.05, -0.022, 0.55, 1.08, 0.95], noseCol: '#ee8a68', cheek: [0.052, 0.085, -0.045, 0.62], cheekCol: '#f29474', ear: 0.052, bk: 0.1, my: -0.098 });
  neck.add(h.g);
  h.brows = [1, -1].map(s => brow(h, s, white, { x: 0.058, y: 0.094, L: 0.08, r: 0.0135, n: 8, bush: 0.7 }));
  // мустаци
  const mus = [1, -1].map(s => { const q = new THREE.Group(), y = -0.066, z = h.z(0, y) + 0.018; q.position.set(s * 0.004, y, z); h.g.add(q); q.userData.F = [];
    for (let i = 0; i < 17; i++) { const f = i / 16, L = 0.075 + 0.05 * Math.sin(Math.PI * (0.2 + 0.65 * f)), a = lerp(0.42, -0.95, f), z1 = lerp(0.012, -0.004, f);
      const k = M(taper([V(0, 0, -0.012 + (i % 3) * 0.004), V(s * L * 0.42 * Math.cos(a), L * 0.42 * Math.sin(a) + 0.012, z1 + 0.012 - (i % 2) * 0.006), V(s * L * 0.85 * Math.cos(a), L * 0.8 * Math.sin(a) - 0.004, z1 - 0.022), V(s * L * 1.12 * Math.cos(a), L * 0.95 * Math.sin(a) + 0.02 * (1 - f), z1 - 0.042)], u => 0.0135 * (0.55 + 0.75 * Math.sin(Math.PI * Math.min(0.96, 0.18 + u * 0.82))), 12, 8), white, q); q.userData.F.push(k); }
    return q; });
  // коса зад ушите
  const tuft = []; for (const s of [1, -1]) for (let i = 0; i < 12; i++) { const a = i / 11, y = lerp(0.045, -0.075, a), x = s * 0.142; const k = M(taper([V(x, y, -0.03 - 0.02 * (i % 3)), V(x + s * 0.028, y - 0.004, -0.062 - 0.012 * (i % 3)), V(x + s * (0.034 + 0.016 * (i % 2)), y - 0.016, -0.105)], u => 0.021 * (1 - u * 0.8), 8, 7), white, h.g); tuft.push(k); }
  M(sph(0.155, 32, 20, 0, TAU, 1.2, 1.1), white, h.g, 0, 0, -0.012).scale.set(0.99, 1.02, 0.97), (h.g.children.at(-1).position.z = -0.022);
  // очила
  const gl = new THREE.Group(), fm = phys('#c79a3a', { metalness: 1, roughness: 0.25 }), ez = h.z(0.056, 0.03) + 0.034; h.g.add(gl); gl.position.set(0, 0.026, ez);
  for (const s of [1, -1]) { M(tor(0.053, 0.0045, 10, 44), fm, gl, s * 0.06, 0, 0).rotation.y = s * 0.14; const le = M(new THREE.CircleGeometry(0.052, 36), new THREE.MeshStandardMaterial({ color: '#fff', transparent: true, opacity: 0.12, roughness: 0.02 }), gl, s * 0.06, 0, 0.001); le.rotation.y = s * 0.14; le.renderOrder = 5;
    M(taper([V(s * 0.112, 0.004, -0.008), V(s * 0.15, 0.006, -0.06), V(s * 0.155, 0, -0.14)], () => 0.0036, 8, 6), fm, gl); }
  M(taper([V(-0.011, 0.012, 0), V(0, 0.018, 0.004), V(0.011, 0.012, 0)], () => 0.0045, 6, 6), fm, gl);
  // каскет
  const plaid = cnv(512, 512, (x, w) => { x.fillStyle = '#6d5238'; x.fillRect(0, 0, w, w); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#4a35249a' : '#94765090'; x.fillRect(i * 64, 0, 34, w); x.fillRect(0, i * 64, w, 34); x.fillStyle = '#c9a25a88'; x.fillRect(i * 64 + 48, 0, 4, w); x.fillRect(0, i * 64 + 48, w, 4); } for (let i = 0; i < 26000; i++) { x.fillStyle = Math.random() > 0.5 ? '#ffffff14' : '#00000020'; x.fillRect(Math.random() * w, Math.random() * w, 2, 3); } });
  plaid.repeat.set(3, 1.6); const cm = phys('#ffffff', { map: plaid, roughness: 0.95, sheen: 0.6, sheenColor: new THREE.Color('#caa57a') }), cap = new THREE.Group(); h.g.add(cap); cap.position.set(0, 0.113, -0.014); cap.rotation.x = -0.06;
  const cg = sph(1, 48, 24, 0, TAU, 0, 1.75), cp = cg.attributes.position; for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i); cp.setXYZ(i, x * 0.17, (y > 0 ? y * 0.078 : y * 0.06) + z * 0.012 * (y > 0 ? 1 : 0), z * 0.176 + 0.01); } cg.computeVertexNormals(); M(cg, cm, cap);
  const bg = sph(1, 40, 10, 0, Math.PI, 0, Math.PI), bp = bg.attributes.position; for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i); bp.setXYZ(i, x * 0.128, y * 0.0085 - x * x * 0.026 - z * 0.012, 0.105 + z * 0.088); } bg.computeVertexNormals(); const brim = M(bg, cm, cap, 0, -0.006, 0); brim.material.side = THREE.DoubleSide; M(ball(0.012, 14), cm, cap, 0, 0.082, 0.01);
  // тяло: плетена жилетка, риза, шал
  const knit = cnv(256, 256, (x, w) => { x.fillStyle = '#2f6b52'; x.fillRect(0, 0, w, w); for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { x.strokeStyle = (j >> 2) % 2 ? '#e8d9b0' : '#3f8a69'; x.lineWidth = 4.5; x.beginPath(); x.moveTo(i * 16 + 2, j * 16 + 2); x.lineTo(i * 16 + 8, j * 16 + 13); x.lineTo(i * 16 + 14, j * 16 + 2); x.stroke(); } }); knit.repeat.set(5, 4);
  const vest = phys('#ffffff', { map: knit, roughness: 1 }), shirt = phys('#f3ead8', { roughness: 0.9 }), glove = phys('#7a4522', { roughness: 0.55 });
  const tg = new THREE.Group(); g.add(tg); M(ball(0.17, 36), vest, tg, 0, -0.33, -0.02).scale.set(1.12, 1.25, 0.86);
  for (const s of [1, -1]) M(ball(0.068, 24), shirt, tg, s * 0.155, -0.258, -0.02);
  const red = phys('#d6321f', { roughness: 1, sheen: 1, sheenColor: new THREE.Color('#ff9a80') }), sc = M(tor(0.095, 0.042, 14, 36), red, g, 0, -0.185, -0.01); sc.rotation.x = Math.PI / 2 + 0.12; sc.scale.z = 1.05;
  const tail = [0, 1].map(() => M(new THREE.BufferGeometry(), red, g));
  const arms = [1, -1].map(() => limb(g, shirt, glove, 0.036));
  const out = { g, h, neck, cap, mus, arms, tg, gl, tail };
  // t време, wind сила на вятъра
  out.air = (t, wind) => {
    mus.forEach((q, i) => { const s = i ? -1 : 1; q.rotation.y = s * (0.05 + 0.1 * wind + 0.09 * wind * wob(t * 2.2, i * 3)); q.rotation.z = s * (0.1 * wind + 0.07 * wind * wob(t * 1.9, 4 + i)); q.userData.F.forEach((k, j) => { k.rotation.z = s * 0.09 * wind * wob(t * 3.1, j * 0.55); k.rotation.y = s * 0.07 * wind * wob(t * 3.7, j * 0.9); }); });
    tuft.forEach((k, j) => { k.rotation.x = 0.1 * wind * wob(t * 2.7, j); });
    tail.forEach((m, j) => { const P = []; for (let i = 0; i <= 9; i++) { const f = i / 9; P.push(V((j ? -0.05 : 0.02) + 0.09 * f * wind * wob(t * 1.6 - f * 1.4, j * 2), -0.17 + 0.03 * j + f * lerp(-0.3, 0.1, wind) + 0.1 * f * wind * Math.sin(t * 15 - f * 6 + j), -0.09 - f * lerp(0.05, 0.62 - j * 0.12, wind))); } m.geometry.dispose(); m.geometry = taper(P, u => 0.045 * (0.75 + 0.35 * u), 26, 10, 0.24); });
  };
  out.air(0, 0.3); return out;
}

// двете ръце на волана: c център, R радиус, a завъртане
function hold(ch, c, R, a, tilt = -0.45, off = {}) {
  ch.arms.forEach((A, i) => { const s = i ? -1 : 1; if (off[i]) { A.set(V(s * 0.165, -0.25, -0.02), off[i][0], off[i][1] || V(s * 0.6, -0.8, 0), off[i][2], s, off[i][3]); return; }
    const q = a + (i ? Math.PI - 0.35 : 0.35), E = V(Math.cos(q) * R, Math.sin(q) * R * Math.cos(tilt), Math.sin(q) * R * Math.sin(tilt) * -1 - 0.03).add(c); A.set(V(s * 0.17, -0.25, -0.02), E, V(s * 0.75, -0.6, -0.1), [0.5, -s * 0.25, s * 0.5], s); });
}

// Grandpa Pencho: кара Tin Can или стои до нея. g се слага в колата, pose(t, o) го движи
export function pencho() {
  const G = build(),
    w = wheel(0.1),
    g = new THREE.Group(),
    at = V(0, -0.25, 0.25),
    legs = new THREE.Group(),
    cloth = phys('#4d4038', { roughness: 0.95 }),
    shoe = phys('#2a1a12', { roughness: 0.5 }),
    hand = (i, [x, y, z], pole, rot, kind) => [V(x, y, z), V(...pole), rot, kind];
  w.position.copy(at);
  w.rotation.x = -0.45;
  G.g.add(w, legs);
  // краката ги има само когато стои
  M(ball(0.15, 28), cloth, legs, 0, -0.49, -0.02).scale.set(1.1, 0.62, 0.84);
  for (const x of [1, -1]) {
    M(taper([V(x * 0.075, -0.48, -0.02), V(x * 0.088, -0.66, 0), V(x * 0.09, -0.85, -0.01)], u => 0.074 - 0.018 * u, 10, 14), cloth, legs);
    M(ball(0.06, 20), shoe, legs, x * 0.094, -0.862, 0.035).scale.set(0.95, 0.62, 1.55);
  }
  g.add(G.g);
  return {
    g,
    foot: 0.9, // толкова над земята е средата на главата, когато стои, при мащаб 1
    // stand: стои ли; yaw, nod, tilt: главата; face: лицето; steer: воланът; wind: вятърът;
    // hands: двете ръце, [къде, лакътят, завъртане, длан]; бъде ли null, държи волана
    pose(t, { stand = false, yaw = 0, nod = 0, tilt = 0, lean = 0, face = {}, steer = 0, wind = 0.15, hands } = {}) {
      G.g.rotation.z = lean;
      G.neck.rotation.set(0.02 + nod, yaw + 0.03 * wob(t, 2), 0.04 * wob(t, 1) + tilt);
      G.h.pose({ lid: 0.12, look: [0, 0], mouth: { w: 0.5, o: 0.1, s: 0.6, k: 0.3 }, brow: [0.2, 0.1], ...face });
      G.air(t, wind);
      w.rotation.z = steer;
      w.visible = !stand;
      legs.visible = stand;
      hold(G, at, 0.1, steer, -0.45, hands ? hands.map((q, i) => hand(i, ...q)) : {});
    },
    dispose() {
      g.traverse(q => {
        q.geometry?.dispose();
        for (const m of [q.material].flat()) if (m) (m.map?.dispose(), m.dispose());
      });
    },
  };
}

// Зад волана по време на каране: същият човек, но слят в три леки мрежи с една картинка: тяло с ръцете, глава и край на шала
const baked = {};
function bake(q) {
  Q = q;
  const G = build(),
    w = wheel(0.1),
    at = V(0, -0.25, 0.25),
    size = 512,
    cv = document.createElement('canvas'),
    x = cv.getContext('2d'),
    spots = new Map(); // картинка -> къде е в общата
  w.position.copy(at);
  w.rotation.x = -0.45;
  G.g.add(w);
  G.neck.rotation.x = 0.02;
  G.h.pose({ lid: 0.14, look: [0, 0], mouth: { w: 0.55, o: 0.16, s: 0.8, k: 0.3 }, brow: [0.15, 0.05] });
  G.air(0, 0.75);
  hold(G, at, 0.1, 0, -0.45);
  Q = 1;
  cv.width = cv.height = size;
  x.fillStyle = '#fff';
  x.fillRect(0, 0, size, size);
  const put = (map, X, Y, W, H, nx, ny) => {
    x.save();
    x.beginPath();
    x.rect(X, Y, W, H);
    x.clip();
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) x.drawImage(map.image, X + (i * W) / nx, Y + H - ((j + 1) * H) / ny, W / nx, H / ny);
    x.restore();
    spots.set(map, [(X + 2) / size, 1 - (Y + H - 2) / size, (W - 4) / size, (H - 4) / size]);
  };
  G.g.updateMatrixWorld(true);
  const L = [[], [], []];
  G.g.traverse(o => {
    if (!o.isMesh) return;
    for (let p = o; p; p = p.parent) if (!p.visible) return;
    const m = o.material;
    if (m.transparent || (q < 0.3 && (o === G.h.teeth || w.children.includes(o)))) return; // стъклата на очилата; отдалече и воланът
    let h = 0;
    for (let p = o; p; p = p.parent) if (p === G.neck) h = 1;
    if (G.tail.includes(o)) h = 2;
    if (m.map && !spots.has(m.map)) {
      const r = m.map.repeat;
      if (m.map.image.width > m.map.image.height) put(m.map, 0, 0, 256, 128, 1, 1);
      else if (r.x === 3) put(m.map, 0, 256, 512, 256, 3, 1.6);
      else put(m.map, 256, 0, 256, 224, 5, 4);
    }
    L[h].push(o);
  });
  const c = new THREE.Color(),
    n3 = new THREE.Matrix3(),
    v = V(),
    white = [0.1, 1 - 200 / size];
  const geos = L.map(list => {
    const P = [], N = [], C = [], U = [], I = [];
    for (const o of list) {
      const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, k = g.attributes.color, m = o.material, s = m.map && spots.get(m.map), i0 = P.length / 3;
      n3.getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        P.push(v.x, v.y, v.z);
        v.fromBufferAttribute(n, i).applyMatrix3(n3).normalize();
        N.push(v.x, v.y, v.z);
        c.copy(m.color);
        if (k) c.setRGB(k.getX(i), k.getY(i), k.getZ(i));
        if (m.emissive) c.lerp(m.emissive, 0.05 * (m.emissiveIntensity ?? 0) * 10 * (m.emissive.r > 0 ? 1 : 0));
        C.push(c.r, c.g, c.b);
        U.push(s ? s[0] + s[2] * u.getX(i) : white[0], s ? s[1] + s[3] * u.getY(i) : white[1]);
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) I.push(i0 + g.index.getX(i));
      else for (let i = 0; i < p.count; i++) I.push(i0 + i);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    if (list === L[2]) g.translate(0, 0.17, 0.09);
    return g;
  });
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.7, metalness: 0, envMapIntensity: 0.8, side: THREE.DoubleSide });
  G.g.traverse(o => {
    o.geometry?.dispose();
    if (o.isMesh) (o.material.map?.dispose(), o.material.dispose());
  });
  return { geos, mat };
}
// lod: при съперниците и на „Ниско“
export function driver(lod) {
  const { geos, mat } = (baked[lod ? 1 : 0] ??= bake(lod ? 0.16 : 0.48)),
    g = new THREE.Group(),
    [, head, tail] = geos.map(q => {
      const x = new THREE.Mesh(q, mat);
      x.userData.keep = true; // общи са за всички
      g.add(x);
      return x;
    });
  g.scale.setScalar(1.4);
  g.position.set(0, 1, -0.2);
  tail.position.set(0, -0.17, -0.09);
  let yaw = 0, nod = 0, lean = 0, t = 0;
  return {
    g,
    tris: geos.map(q => q.index.count / 3),
    // steer накъде завива, ax и ay ускорението напред и настрани, v скоростта
    move(dt, { steer = 0, ax = 0, ay = 0, v = 0 }) {
      const k = Math.min(1, dt * 7);
      t += dt;
      yaw += (clamp(steer * 1.1, -0.55, 0.55) - yaw) * k;
      nod += (clamp(-ax * 0.012, -0.16, 0.2) - nod) * k;
      lean += (clamp(ay * 0.006, -0.12, 0.12) - lean) * k;
      const w = Math.min(1, v / 45);
      head.rotation.set(nod + 0.012 * w * wob(t * 1.4, 3), yaw + 0.02 * wob(t * 0.5, 2), lean + 0.015 * w * wob(t, 1));
      g.rotation.z = lean * 0.5;
      tail.rotation.set(0.7 * (1 - w) + 0.08 * w * wob(t * 2.1, 5), 0.16 * w * wob(t * 1.7, 2) - yaw * 0.3, 0.1 * w * wob(t * 1.3, 7));
    },
  };
}
